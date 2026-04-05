/**
 * SearchBar.jsx — Domain input with validation and quick-select buttons
 * 
 * Features:
 * - Real-time input validation with visual feedback
 * - Submit button that shows loading state during trace
 * - Quick-select chips for popular domains
 * - Abort button during an active trace
 */

import { useState } from 'react';
import { Search, Loader2, X, Globe, Zap } from 'lucide-react';

const QUICK_DOMAINS = [
  { label: 'Google', domain: 'google.com' },
  { label: 'Cloudflare', domain: 'cloudflare.com' },
  { label: 'GitHub', domain: 'github.com' },
  { label: 'Amazon', domain: 'amazon.com' },
  { label: 'Netflix', domain: 'netflix.com' },
];

// Domain/IP validation regex
const DOMAIN_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;
const IP_REGEX = /^(\d{1,3}\.){3}\d{1,3}$/;

export default function SearchBar({ onTrace, onAbort, isTracing }) {
  const [domain, setDomain] = useState('');
  const [validationError, setValidationError] = useState('');

  function validate(value) {
    if (!value.trim()) {
      setValidationError('');
      return false;
    }
    const trimmed = value.trim();
    if (DOMAIN_REGEX.test(trimmed) || IP_REGEX.test(trimmed)) {
      setValidationError('');
      return true;
    }
    setValidationError('Enter a valid domain (e.g. google.com) or IP address');
    return false;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (isTracing) return;
    const trimmed = domain.trim();
    if (!trimmed) {
      setValidationError('Please enter a domain or IP address');
      return;
    }
    if (validate(trimmed)) {
      onTrace(trimmed);
    }
  }

  function handleQuickSelect(d) {
    setDomain(d);
    setValidationError('');
    if (!isTracing) {
      onTrace(d);
    }
  }

  return (
    <div className="glass-card-static" style={{ padding: '24px', marginBottom: '24px', borderRadius: '16px' }}>
      <form onSubmit={handleSubmit}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'stretch' }}>
          {/* Input wrapper */}
          <div style={{ flex: 1, position: 'relative' }}>
            <Globe
              size={18}
              style={{
                position: 'absolute',
                left: '14px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              id="domain-input"
              type="text"
              value={domain}
              onChange={(e) => {
                setDomain(e.target.value);
                if (validationError) validate(e.target.value);
              }}
              onBlur={() => domain && validate(domain)}
              placeholder="Enter domain or IP (e.g. google.com)"
              disabled={isTracing}
              style={{
                width: '100%',
                padding: '14px 14px 14px 42px',
                borderRadius: '12px',
                border: `1px solid ${validationError ? 'rgba(239,68,68,0.5)' : 'var(--border-color)'}`,
                background: 'var(--bg-secondary)',
                color: 'var(--text-primary)',
                fontSize: '15px',
                fontFamily: "'JetBrains Mono', monospace",
                outline: 'none',
                transition: 'all 0.2s ease',
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#10b981';
                e.target.style.boxShadow = '0 0 0 3px rgba(16,185,129,0.15)';
              }}
              onBlurCapture={(e) => {
                e.target.style.borderColor = validationError ? 'rgba(239,68,68,0.5)' : 'var(--border-color)';
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>

          {/* Action button */}
          {isTracing ? (
            <button
              type="button"
              onClick={onAbort}
              id="abort-button"
              style={{
                padding: '14px 24px',
                borderRadius: '12px',
                border: '1px solid rgba(239,68,68,0.4)',
                background: 'rgba(239,68,68,0.1)',
                color: '#ef4444',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.2s ease',
                whiteSpace: 'nowrap',
              }}
            >
              <X size={16} />
              Abort
            </button>
          ) : (
            <button
              type="submit"
              id="trace-button"
              style={{
                padding: '14px 28px',
                borderRadius: '12px',
                border: 'none',
                background: 'linear-gradient(135deg, #10b981, #059669)',
                color: 'white',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.2s ease',
                whiteSpace: 'nowrap',
                boxShadow: '0 4px 15px rgba(16,185,129,0.3)',
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'translateY(-1px)';
                e.currentTarget.style.boxShadow = '0 6px 20px rgba(16,185,129,0.4)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 15px rgba(16,185,129,0.3)';
              }}
            >
              <Search size={16} />
              Trace Route
            </button>
          )}
        </div>

        {/* Validation error */}
        {validationError && (
          <p style={{ color: '#ef4444', fontSize: '12px', marginTop: '8px', paddingLeft: '4px' }}>
            {validationError}
          </p>
        )}

        {/* Loading progress bar */}
        {isTracing && (
          <div style={{ marginTop: '12px', borderRadius: '4px', overflow: 'hidden', height: '3px', background: 'var(--bg-secondary)' }}>
            <div className="animate-shimmer" style={{ height: '100%', background: 'linear-gradient(90deg, transparent, #10b981, transparent)', backgroundSize: '200% 100%' }} />
          </div>
        )}
      </form>

      {/* Quick-select domains */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '16px' }}>
        <Zap size={14} style={{ color: 'var(--text-muted)', marginTop: '6px' }} />
        {QUICK_DOMAINS.map((item) => (
          <button
            key={item.domain}
            onClick={() => handleQuickSelect(item.domain)}
            disabled={isTracing}
            style={{
              padding: '6px 14px',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-secondary)',
              color: 'var(--text-secondary)',
              fontSize: '12px',
              fontWeight: '500',
              cursor: isTracing ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s ease',
              opacity: isTracing ? 0.5 : 1,
            }}
            onMouseOver={(e) => {
              if (!isTracing) {
                e.currentTarget.style.borderColor = '#10b981';
                e.currentTarget.style.color = '#10b981';
              }
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-color)';
              e.currentTarget.style.color = 'var(--text-secondary)';
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
