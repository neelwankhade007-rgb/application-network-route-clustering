/**
 * ThemeToggle.jsx — Dark/Light mode toggle button
 * 
 * Uses a sun/moon icon to toggle dark mode.
 * Applies the 'dark' class to the <html> element.
 * Persists the user's preference in localStorage.
 */

import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle({ isDark, onToggle }) {
  return (
    <button
      id="theme-toggle"
      onClick={onToggle}
      className="relative w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 hover:scale-110"
      style={{
        background: isDark
          ? 'rgba(250, 204, 21, 0.1)'
          : 'rgba(99, 102, 241, 0.1)',
        border: `1px solid ${isDark ? 'rgba(250, 204, 21, 0.3)' : 'rgba(99, 102, 241, 0.3)'}`,
      }}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? (
        <Sun size={18} style={{ color: '#facc15' }} />
      ) : (
        <Moon size={18} style={{ color: '#6366f1' }} />
      )}
    </button>
  );
}
