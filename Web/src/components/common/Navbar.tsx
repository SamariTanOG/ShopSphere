import React, { useState } from 'react';
import { ShoppingBagIcon, ShoppingCartIcon, HeartIcon, SearchIcon, XIcon } from './Icons';
import { ThemeToggle } from './ThemeToggle';
import type { User, AppPage } from '../../types';

interface NavbarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  cartCount: number;
  wishlistCount: number;
  onOpenCart: () => void;
  currentUser: User | null;
  onLogout: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  cartCount,
  wishlistCount,
  onOpenCart,
  currentUser,
  onLogout,
  searchQuery,
  onSearchChange,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const handleSectionScroll = (sectionId: string) => {
    if (currentPage !== 'landing') {
      onNavigate('landing');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="navbar-wrapper">
      <div className="navbar-announcement">
        <p>
          🎉 <strong>Special Launch Offer:</strong> Enjoy Free Worldwide Shipping on orders over $50 + 20% off with code <strong>SPHERE20</strong>
        </p>
      </div>

      <nav className="navbar container">
        {/* Brand / Logo */}
        <div className="navbar-brand" onClick={() => onNavigate('landing')} role="button" tabIndex={0}>
          <div className="brand-logo-icon">
            <ShoppingBagIcon size={24} className="brand-icon-svg" />
          </div>
          <div className="brand-text">
            <span className="brand-name">Shop<span className="brand-name-accent">Sphere</span></span>
            <span className="brand-sub">CURATED SHOPPING</span>
          </div>
        </div>

        {/* Search Bar */}
        <div className="navbar-search">
          <SearchIcon size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Search premium headphones, watches, decor..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="search-input"
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <XIcon size={14} />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <ul className="nav-links">
          <li>
            <button
              type="button"
              className={`nav-link ${currentPage === 'landing' ? 'active' : ''}`}
              onClick={() => onNavigate('landing')}
            >
              Shop
            </button>
          </li>
          <li>
            <button
              type="button"
              className="nav-link"
              onClick={() => handleSectionScroll('featured-products')}
            >
              Featured
            </button>
          </li>
          <li>
            <button
              type="button"
              className="nav-link"
              onClick={() => handleSectionScroll('deals')}
            >
              Deals
            </button>
          </li>
          <li>
            <button
              type="button"
              className="nav-link"
              onClick={() => handleSectionScroll('testimonials')}
            >
              Reviews
            </button>
          </li>
        </ul>

        {/* Action Controls */}
        <div className="navbar-actions">
          {/* Light / Dark Mode Toggle Button */}
          <div className="theme-toggle-container" title="Toggle Light / Dark mode">
            <ThemeToggle />
          </div>

          {/* Wishlist Button */}
          <button
            type="button"
            className={`action-icon-btn ${currentPage === 'wishlist' ? 'active-nav-btn' : ''}`}
            title="Wishlist"
            onClick={() => onNavigate('wishlist')}
            aria-label="View Wishlist"
          >
            <HeartIcon size={20} filled={wishlistCount > 0} />
            {wishlistCount > 0 && <span className="action-badge">{wishlistCount}</span>}
          </button>

          {/* Cart Button */}
          <button
            type="button"
            className="action-icon-btn cart-btn"
            onClick={onOpenCart}
            title="Shopping Cart"
            aria-label="Open Shopping Cart"
          >
            <ShoppingCartIcon size={20} />
            {cartCount > 0 && <span className="action-badge cart-badge">{cartCount}</span>}
          </button>

          {/* User Auth Section */}
          {currentUser ? (
            <div className="user-profile-menu">
              <button
                type="button"
                className="user-profile-btn"
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              >
                <div className="user-avatar-circle">
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
                <span className="user-profile-name">{currentUser.name.split(' ')[0]}</span>
              </button>

              {userDropdownOpen && (
                <div className="user-dropdown-card">
                  <div className="dropdown-user-info">
                    <p className="dropdown-user-name">{currentUser.name}</p>
                    <p className="dropdown-user-email">{currentUser.email}</p>
                    <span className="dropdown-user-role">Role: {currentUser.role}</span>
                  </div>
                  <hr className="dropdown-divider" />
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => {
                      onNavigate('orders');
                      setUserDropdownOpen(false);
                    }}
                  >
                    📦 My Orders & Tracking
                  </button>
                  {currentUser.role === 'admin' ? (
                    <button
                      type="button"
                      className="dropdown-item admin"
                      onClick={() => {
                        onNavigate('admin');
                        setUserDropdownOpen(false);
                      }}
                    >
                      🛡️ Admin Portal
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="dropdown-item"
                      onClick={() => {
                        onNavigate('admin');
                        setUserDropdownOpen(false);
                      }}
                    >
                      🛡️ Switch to Admin View
                    </button>
                  )}
                  <button
                    type="button"
                    className="dropdown-item logout"
                    onClick={() => {
                      onLogout();
                      setUserDropdownOpen(false);
                    }}
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="auth-nav-buttons">
              <button
                type="button"
                className={`auth-btn-ghost ${currentPage === 'auth' ? 'active' : ''}`}
                onClick={() => onNavigate('auth')}
              >
                <ShoppingBagIcon size={16} />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                className="auth-btn-primary"
                onClick={() => onNavigate('auth')}
              >
                Sign Up
              </button>
            </div>
          )}

          {/* Mobile hamburger toggle */}
          <button
            type="button"
            className="mobile-menu-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <XIcon size={24} /> : (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="mobile-nav-drawer">
          <div className="mobile-search">
            <SearchIcon size={18} className="search-icon" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
          <div className="mobile-nav-links">
            <button
              type="button"
              onClick={() => {
                onNavigate('landing');
                setMobileMenuOpen(false);
              }}
            >
              Shop Home
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate('wishlist');
                setMobileMenuOpen(false);
              }}
            >
              My Wishlist ({wishlistCount})
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate('orders');
                setMobileMenuOpen(false);
              }}
            >
              📦 My Orders
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate('admin');
                setMobileMenuOpen(false);
              }}
            >
              🛡️ Admin Portal
            </button>
            <button
              type="button"
              onClick={() => {
                handleSectionScroll('featured-products');
                setMobileMenuOpen(false);
              }}
            >
              Featured Collection
            </button>
            <button
              type="button"
              onClick={() => {
                handleSectionScroll('deals');
                setMobileMenuOpen(false);
              }}
            >
              Flash Deals
            </button>
            <button
              type="button"
              onClick={() => {
                handleSectionScroll('testimonials');
                setMobileMenuOpen(false);
              }}
            >
              Customer Reviews
            </button>
          </div>
          <div className="mobile-menu-bottom">
            <div className="mobile-theme-row">
              <span>Theme Appearance</span>
              <ThemeToggle showLabel />
            </div>
            {!currentUser ? (
              <button
                type="button"
                className="auth-btn-primary full-width"
                onClick={() => {
                  onNavigate('auth');
                  setMobileMenuOpen(false);
                }}
              >
                Sign In / Sign Up
              </button>
            ) : (
              <button
                type="button"
                className="auth-btn-ghost full-width"
                onClick={() => {
                  onLogout();
                  setMobileMenuOpen(false);
                }}
              >
                Sign Out ({currentUser.name})
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
