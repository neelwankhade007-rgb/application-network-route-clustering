/**
 * tracerouteService.js
 * 
 * Core networking service that handles:
 * 1. Input validation (domain/IP sanitization to prevent command injection)
 * 2. OS detection (Windows → tracert, Linux/Mac → traceroute)
 * 3. Traceroute execution via child_process.spawn
 * 4. Line-by-line parsing of traceroute output into structured hop objects
 * 
 * NETWORKING CONCEPTS:
 * - Traceroute works by sending packets with incrementing TTL (Time To Live) values.
 * - Each router that forwards the packet decrements the TTL by 1.
 * - When TTL reaches 0, the router sends back an ICMP "Time Exceeded" message.
 * - This reveals the IP address of each router (hop) along the path.
 * - Three probes are sent per hop to measure latency variance.
 */

const { spawn } = require('child_process');
const os = require('os');
const validator = require('validator');

// Maximum time to allow a traceroute to run (30 seconds)
const TRACEROUTE_TIMEOUT_MS = 30000;

// Maximum number of hops (prevents extremely long traces)
const MAX_HOPS = 30;

/**
 * Validates that the input is a safe domain name or IP address.
 * This is CRITICAL for security — prevents command injection attacks.
 * 
 * @param {string} input - The domain or IP to validate
 * @returns {{ valid: boolean, error?: string }}
 */
function validateInput(input) {
  if (!input || typeof input !== 'string') {
    return { valid: false, error: 'Domain or IP address is required' };
  }

  // Trim whitespace
  const trimmed = input.trim().toLowerCase();

  if (trimmed.length === 0) {
    return { valid: false, error: 'Domain or IP address cannot be empty' };
  }

  if (trimmed.length > 253) {
    return { valid: false, error: 'Domain name is too long (max 253 characters)' };
  }

  // Strict whitelist regex: only allow alphanumeric, dots, hyphens, and colons (for IPv6)
  // This prevents ANY shell metacharacters from being passed through
  const safePattern = /^[a-zA-Z0-9][a-zA-Z0-9.\-:]+$/;
  if (!safePattern.test(trimmed)) {
    return { valid: false, error: 'Invalid characters in domain/IP. Only alphanumeric, dots, hyphens allowed.' };
  }

  // Check if it's a valid FQDN (Fully Qualified Domain Name) or IP address
  const isFQDN = validator.isFQDN(trimmed, { allow_underscores: false });
  const isIPv4 = validator.isIP(trimmed, 4);
  const isIPv6 = validator.isIP(trimmed, 6);

  if (!isFQDN && !isIPv4 && !isIPv6) {
    return { valid: false, error: 'Please enter a valid domain name (e.g. google.com) or IP address' };
  }

  return { valid: true };
}

/**
 * Determines the correct traceroute command and arguments for the current OS.
 * 
 * Windows uses `tracert` with different flags than Unix `traceroute`:
 * - Windows `tracert -d -w 3000 -h 30 domain`
 *   -d = don't resolve hostnames (faster)
 *   -w = timeout per probe in ms
 *   -h = max hops
 * - Unix `traceroute -n -w 3 -m 30 domain`
 *   -n = numeric only (don't resolve)
 *   -w = timeout per probe in seconds
 *   -m = max hops
 * 
 * @param {string} domain - Validated domain/IP
 * @returns {{ cmd: string, args: string[] }}
 */
function getCommand(domain) {
  const platform = os.platform();

  if (platform === 'win32') {
    return {
      cmd: 'tracert',
      args: ['-d', '-w', '3000', '-h', String(MAX_HOPS), domain]
    };
  } else {
    // Linux, macOS, and other Unix-like systems
    return {
      cmd: 'traceroute',
      args: ['-n', '-w', '3', '-m', String(MAX_HOPS), domain]
    };
  }
}

/**
 * Parses a single line of traceroute output into a structured hop object.
 * 
 * Windows tracert output format:
 *   "  1     1 ms     1 ms     1 ms  192.168.1.1"
 *   "  2     *        *        *     Request timed out."
 * 
 * Unix traceroute output format:
 *   " 1  192.168.1.1  1.234 ms  1.123 ms  1.456 ms"
 *   " 2  * * *"
 * 
 * @param {string} line - A single line of traceroute output
 * @returns {object|null} Parsed hop object or null if line isn't a hop
 */
function parseHopLine(line) {
  if (!line || typeof line !== 'string') return null;

  const trimmed = line.trim();
  if (!trimmed) return null;

  const platform = os.platform();

  if (platform === 'win32') {
    return parseWindowsHop(trimmed);
  } else {
    return parseUnixHop(trimmed);
  }
}

/**
 * Parse Windows tracert output line.
 * 
 * Format examples:
 *   "1     1 ms     1 ms     1 ms  192.168.1.1"
 *   "2     *        *        *     Request timed out."
 *   "3    <1 ms    <1 ms    <1 ms  192.168.1.1"
 */
function parseWindowsHop(line) {
  // Match hop number at the start
  const hopMatch = line.match(/^\s*(\d+)\s+/);
  if (!hopMatch) return null;

  const hopNumber = parseInt(hopMatch[1], 10);
  if (isNaN(hopNumber) || hopNumber < 1 || hopNumber > MAX_HOPS) return null;

  // Check for timeout (all asterisks)
  if (line.includes('Request timed out') || /\*\s+\*\s+\*/.test(line)) {
    return {
      hopNumber,
      ipAddress: '*',
      hostname: '*',
      latencyMs: null,
      status: 'timeout'
    };
  }

  // Extract latency values — matches "123 ms" or "<1 ms"
  const latencyPattern = /(<?\d+)\s*ms/g;
  const latencies = [];
  let match;
  while ((match = latencyPattern.exec(line)) !== null) {
    const val = match[1];
    if (val.startsWith('<')) {
      latencies.push(0.5); // "<1 ms" → treat as 0.5ms
    } else {
      latencies.push(parseFloat(val));
    }
  }

  // Extract IP address (last group of digits with dots, or IPv6)
  const ipMatch = line.match(/(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})/);
  const ipAddress = ipMatch ? ipMatch[1] : '*';

  // Calculate average latency from the (usually 3) probes
  const avgLatency = latencies.length > 0
    ? Math.round((latencies.reduce((a, b) => a + b, 0) / latencies.length) * 100) / 100
    : null;

  return {
    hopNumber,
    ipAddress,
    hostname: ipAddress, // We use -d flag so hostname = IP
    latencyMs: avgLatency,
    status: avgLatency !== null ? 'success' : 'timeout'
  };
}

/**
 * Parse Unix traceroute output line.
 * 
 * Format examples:
 *   " 1  192.168.1.1  1.234 ms  1.123 ms  1.456 ms"
 *   " 2  * * *"
 *   " 3  10.0.0.1  12.345 ms !H  11.234 ms  12.456 ms"
 */
function parseUnixHop(line) {
  const hopMatch = line.match(/^\s*(\d+)\s+/);
  if (!hopMatch) return null;

  const hopNumber = parseInt(hopMatch[1], 10);
  if (isNaN(hopNumber) || hopNumber < 1 || hopNumber > MAX_HOPS) return null;

  // Check for full timeout
  if (/^\s*\d+\s+\*\s+\*\s+\*/.test(line)) {
    return {
      hopNumber,
      ipAddress: '*',
      hostname: '*',
      latencyMs: null,
      status: 'timeout'
    };
  }

  // Extract IP address
  const ipMatch = line.match(/(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})/);
  const ipAddress = ipMatch ? ipMatch[1] : '*';

  // Extract latency values
  const latencyPattern = /([\d.]+)\s*ms/g;
  const latencies = [];
  let match;
  while ((match = latencyPattern.exec(line)) !== null) {
    latencies.push(parseFloat(match[1]));
  }

  const avgLatency = latencies.length > 0
    ? Math.round((latencies.reduce((a, b) => a + b, 0) / latencies.length) * 100) / 100
    : null;

  return {
    hopNumber,
    ipAddress,
    hostname: ipAddress,
    latencyMs: avgLatency,
    status: avgLatency !== null ? 'success' : 'timeout'
  };
}

/**
 * Executes traceroute as a child process and streams results line by line.
 * 
 * HOW IT WORKS:
 * 1. Spawns tracert/traceroute as a child process
 * 2. Listens on stdout for each line of output
 * 3. Parses each line and calls onHop() for valid hop data
 * 4. Enforces a 30-second timeout to prevent hanging
 * 5. On completion, calls onComplete() with all collected hops
 * 
 * SECURITY: The domain is passed as a command argument (not string interpolation),
 * which prevents shell injection even if validation somehow fails.
 * 
 * @param {string} domain - Validated domain/IP to trace
 * @param {Function} onHop - Called with each parsed hop object
 * @param {Function} onComplete - Called when trace finishes with all hops
 * @param {Function} onError - Called on error with error message
 */
function executeTraceroute(domain, onHop, onComplete, onError) {
  const { cmd, args } = getCommand(domain);
  const hops = [];
  let lineBuffer = '';
  let isKilled = false;

  console.log(`[Traceroute] Executing: ${cmd} ${args.join(' ')}`);

  // Spawn the process — using args array prevents shell injection
  // shell: false is the default but we're explicit for security
  const child = spawn(cmd, args, {
    shell: false,
    stdio: ['pipe', 'pipe', 'pipe']
  });

  // Safety timeout — kill process after 30 seconds
  const timeout = setTimeout(() => {
    if (!isKilled) {
      isKilled = true;
      child.kill('SIGTERM');
      console.log('[Traceroute] Killed due to timeout');
      onComplete(hops, true); // true = timed out
    }
  }, TRACEROUTE_TIMEOUT_MS);

  // Process stdout line by line
  // stdout comes as a stream of chunks, not complete lines,
  // so we buffer and split on newlines
  child.stdout.on('data', (data) => {
    lineBuffer += data.toString();
    const lines = lineBuffer.split(/\r?\n/);
    
    // Keep the last incomplete line in the buffer
    lineBuffer = lines.pop() || '';

    for (const line of lines) {
      console.log(`[Traceroute] Raw: ${line}`);
      const hop = parseHopLine(line);
      if (hop) {
        hops.push(hop);
        onHop(hop);
      }
    }
  });

  // Capture stderr for debugging
  child.stderr.on('data', (data) => {
    console.error(`[Traceroute] stderr: ${data.toString()}`);
  });

  // Handle process completion
  child.on('close', (code) => {
    clearTimeout(timeout);

    // Process any remaining buffered data
    if (lineBuffer.trim()) {
      const hop = parseHopLine(lineBuffer);
      if (hop) {
        hops.push(hop);
        onHop(hop);
      }
    }

    if (!isKilled) {
      if (code !== 0 && hops.length === 0) {
        onError(`Traceroute exited with code ${code}. The command may not be available.`);
      } else {
        onComplete(hops, false);
      }
    }
  });

  // Handle spawn errors (e.g. command not found)
  child.on('error', (err) => {
    clearTimeout(timeout);
    console.error(`[Traceroute] Spawn error: ${err.message}`);
    onError(`Failed to execute traceroute: ${err.message}`);
  });

  // Return a kill function so callers can abort
  return () => {
    if (!isKilled) {
      isKilled = true;
      child.kill('SIGTERM');
      clearTimeout(timeout);
    }
  };
}

module.exports = {
  validateInput,
  getCommand,
  parseHopLine,
  executeTraceroute
};
