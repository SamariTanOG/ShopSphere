import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { SunIcon, MoonIcon } from './Icons';

interface ThemeToggleProps {
  showLabel?: boolean;
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ showLabel = false, className = '' }) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`theme-toggle-btn ${isDark ? 'dark-active' : 'light-active'} ${className}`}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'Light' : 'Dark'} mode`}
    >
      <div className="toggle-track">
        <span className="toggle-thumb">
          {isDark ? <MoonIcon size={14} className="toggle-icon moon" /> : <SunIcon size={14} className="toggle-icon sun" />}
        </span>
        <span className="toggle-bg-icons">
          <SunIcon size={12} className="track-sun" />
          <MoonIcon size={12} className="track-moon" />
        </span>
      </div>
      {showLabel && (
        <span className="toggle-label-text">
          {isDark ? 'Dark Mode' : 'Light Mode'}
        </span>
      )}
    </button>
  );
};
