import React, { useState } from 'react';
import type { AuthMode, User } from '../types';
import { ApiError, api } from '../services/api';
import {
  LockIcon,
  MailIcon,
  UserIcon,
  EyeIcon,
  EyeOffIcon,
  CheckIcon,
  ArrowRightIcon,
  SparklesIcon,
  ShoppingBagIcon
} from '../components/common/Icons';
import { ThemeToggle } from '../components/common/ThemeToggle';

interface AuthPageProps {
  initialMode?: AuthMode;
  onSuccess: (user: User) => void;
  onBackToShop: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  initialMode = 'signin',
  onSuccess,
  onBackToShop,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [agreeTerms, setAgreeTerms] = useState(true);

  // UI States
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState(false);

  // Password strength calculation
  const getPasswordStrength = (pass: string) => {
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    return score; // 0 to 4
  };

  const passScore = getPasswordStrength(password);
  const strengthLabels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
  const strengthColors = ['#ef4444', '#f97316', '#eab308', '#3b82f6', '#10b981'];

  const handleFillDemo = (type: 'customer' | 'admin' = 'customer') => {
    if (type === 'admin') {
      setEmail('admin@shopsphere.io');
      setPassword('AdminSphere2026!');
    } else {
      setEmail('alex.morgan@shopsphere.io');
      setPassword('ShopSphere2026!');
    }
    setErrorMessage('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (mode === 'signin') {
      if (!email.trim() || !password.trim()) {
        setErrorMessage('Please enter both your email and password.');
        return;
      }
      setIsLoading(true);
      try {
        const res = await api.signIn(email.trim(), password);
        onSuccess(res.user);
      } catch (err) {
        setErrorMessage(
          err instanceof ApiError
            ? err.message
            : 'Unable to reach API Gateway. Please ensure backend is running on port 8000.'
        );
      } finally {
        setIsLoading(false);
      }
    } else {
      // Sign Up validation
      if (!fullName.trim()) {
        setErrorMessage('Please enter your full name.');
        return;
      }
      if (!email.trim() || !email.includes('@')) {
        setErrorMessage('Please enter a valid email address.');
        return;
      }
      if (password.length < 6) {
        setErrorMessage('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Passwords do not match. Please verify both fields.');
        return;
      }
      if (!agreeTerms) {
        setErrorMessage('Please agree to the Terms of Service to create an account.');
        return;
      }

      setIsLoading(true);
      try {
        const res = await api.signUp(fullName.trim(), email.trim(), password);
        onSuccess(res.user);
      } catch (err) {
        setErrorMessage(
          err instanceof ApiError
            ? err.message
            : 'Unable to reach API Gateway. Please ensure backend is running on port 8000.'
        );
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleSocialAuth = async (provider: 'Google' | 'Apple' | 'GitHub') => {
    setErrorMessage('');
    setIsLoading(true);
    try {
      const res = await api.socialAuth(provider);
      onSuccess(res.user);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Unable to reach API Gateway. Please ensure backend is running on port 8000.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (forgotEmail.includes('@')) {
      try {
        await api.forgotPassword(forgotEmail);
      } catch {
        // Show standard non-enumerating feedback
      }
      setForgotSuccess(true);
      setTimeout(() => {
        setForgotModalOpen(false);
        setForgotSuccess(false);
        setForgotEmail('');
      }, 3000);
    }
  };

  return (
    <div className="auth-page-root">
      {/* Top Header bar with Back button and Theme Toggle */}
      <header className="auth-top-bar container">
        <button
          type="button"
          className="auth-back-btn"
          onClick={onBackToShop}
        >
          &larr; <span>Back to Shopping</span>
        </button>

        <div className="auth-top-brand" onClick={onBackToShop}>
          <div className="brand-logo-icon">
            <ShoppingBagIcon size={20} className="brand-icon-svg" />
          </div>
          <span className="brand-name">Shop<span className="brand-name-accent">Sphere</span></span>
        </div>

        <div className="auth-top-theme">
          <ThemeToggle showLabel />
        </div>
      </header>

      <main className="auth-main-container container">
        <div className="auth-card-wrapper">
          {/* Left / Side Perk Banner */}
          <div className="auth-perks-side">
            <div className="auth-perks-top">
              <span className="auth-perks-pill">
                <SparklesIcon size={14} /> VIP Membership
              </span>
              <h2 className="auth-perks-title">
                Unlock exclusive member discounts & priority delivery.
              </h2>
              <p className="auth-perks-sub">
                Join our worldwide community of 200,000+ conscious shoppers enjoying elevated lifestyle products.
              </p>
            </div>

            <div className="auth-benefits-list">
              <div className="benefit-row">
                <div className="benefit-check"><CheckIcon size={14} /></div>
                <div>
                  <strong>Instant 15% Welcome Voucher</strong>
                  <p>Applied directly on your first checkout</p>
                </div>
              </div>
              <div className="benefit-row">
                <div className="benefit-check"><CheckIcon size={14} /></div>
                <div>
                  <strong>Free Express Courier Shipping</strong>
                  <p>Guaranteed on every order above $50</p>
                </div>
              </div>
              <div className="benefit-row">
                <div className="benefit-check"><CheckIcon size={14} /></div>
                <div>
                  <strong>Extended 2-Year Authentic Warranty</strong>
                  <p>Complimentary protection on all electronics</p>
                </div>
              </div>
              <div className="benefit-row">
                <div className="benefit-check"><CheckIcon size={14} /></div>
                <div>
                  <strong>Early Access to Drops & Sales</strong>
                  <p>Shop private sales 24h before the public</p>
                </div>
              </div>
            </div>

            <div className="auth-quote-box">
              <p className="quote-text">
                "The seamless sign-in and ultra-fast checkout made shopping here an absolute delight. Love the dark mode!"
              </p>
              <div className="quote-author">
                <span className="quote-name">Elena Rostova</span>
                <span className="quote-badge">Verified Prime Member</span>
              </div>
            </div>
          </div>

          {/* Right Form Card */}
          <div className="auth-form-side">
            {/* Tab Switcher */}
            <div className="auth-tabs-nav" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                className={`auth-tab-btn ${mode === 'signin' ? 'active' : ''}`}
                onClick={() => {
                  setMode('signin');
                  setErrorMessage('');
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                className={`auth-tab-btn ${mode === 'signup' ? 'active' : ''}`}
                onClick={() => {
                  setMode('signup');
                  setErrorMessage('');
                }}
              >
                Create Account
              </button>
            </div>

            {/* Header info */}
            <div className="auth-form-header">
              <h1 className="auth-heading">
                {mode === 'signin' ? 'Welcome Back' : 'Create Your Account'}
              </h1>
              <p className="auth-subheading">
                {mode === 'signin'
                  ? 'Enter your credentials to access your orders and saved wishlist.'
                  : 'Start your curated shopping journey with ShopSphere in less than a minute.'}
              </p>
            </div>

            {/* Error banner */}
            {errorMessage && (
              <div className="auth-error-banner" role="alert">
                <span>⚠️ {errorMessage}</span>
              </div>
            )}

            {/* Quick Demo Fill (for instant testing) */}
            {mode === 'signin' && (
              <div className="auth-demo-banner">
                <span>Instant testing?</span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    className="auth-demo-btn"
                    onClick={() => handleFillDemo('customer')}
                    title="Sign in as regular customer"
                  >
                    Customer Demo
                  </button>
                  <button
                    type="button"
                    className="auth-demo-btn admin"
                    onClick={() => handleFillDemo('admin')}
                    title="Sign in as Administrator"
                  >
                    Admin Demo
                  </button>
                </div>
              </div>
            )}

            {/* Main Form */}
            <form onSubmit={handleSubmit} className="auth-form">
              {mode === 'signup' && (
                <div className="form-group">
                  <label htmlFor="fullname">Full Name</label>
                  <div className="input-with-icon">
                    <UserIcon size={18} className="input-icon" />
                    <input
                      id="fullname"
                      type="text"
                      placeholder="e.g. Alex Morgan"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              <div className="form-group">
                <label htmlFor="email">Email Address</label>
                <div className="input-with-icon">
                  <MailIcon size={18} className="input-icon" />
                  <input
                    id="email"
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <div className="form-label-row">
                  <label htmlFor="password">Password</label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      className="forgot-password-link"
                      onClick={() => setForgotModalOpen(true)}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="input-with-icon">
                  <LockIcon size={18} className="input-icon" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder={mode === 'signin' ? 'Enter your password' : 'At least 8 characters'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                  </button>
                </div>

                {/* Password Strength Meter (Signup mode) */}
                {mode === 'signup' && password.length > 0 && (
                  <div className="password-strength-box">
                    <div className="strength-bars">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className="strength-bar-segment"
                          style={{
                            backgroundColor:
                              passScore >= step ? strengthColors[passScore] : 'var(--border-light)',
                          }}
                        />
                      ))}
                    </div>
                    <span
                      className="strength-label"
                      style={{ color: strengthColors[passScore] }}
                    >
                      {strengthLabels[passScore]}
                    </span>
                  </div>
                )}
              </div>

              {mode === 'signup' && (
                <div className="form-group">
                  <label htmlFor="confirmPassword">Confirm Password</label>
                  <div className="input-with-icon">
                    <LockIcon size={18} className="input-icon" />
                    <input
                      id="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    >
                      {showConfirmPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                    </button>
                  </div>
                </div>
              )}

              {/* Checkboxes */}
              {mode === 'signin' ? (
                <div className="form-options-row">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <span>Remember me for 30 days</span>
                  </label>
                </div>
              ) : (
                <div className="form-options-row">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                    />
                    <span>
                      I agree to the <a href="#terms" className="inline-link">Terms of Service</a> &{' '}
                      <a href="#privacy" className="inline-link">Privacy Policy</a>
                    </span>
                  </label>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                className="auth-submit-btn"
                disabled={isLoading}
              >
                {isLoading ? (
                  <span className="spinner-wrap">
                    <span className="spinner"></span>
                    <span>Processing...</span>
                  </span>
                ) : (
                  <>
                    <span>{mode === 'signin' ? 'Sign In' : 'Create Free Account'}</span>
                    <ArrowRightIcon size={18} />
                  </>
                )}
              </button>
            </form>

            {/* Social Divider */}
            <div className="auth-divider">
              <span>Or continue with</span>
            </div>

            {/* Social Auth Buttons */}
            <div className="social-auth-grid">
              <button
                type="button"
                className="social-btn"
                onClick={() => handleSocialAuth('Google')}
              >
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Google</span>
              </button>

              <button
                type="button"
                className="social-btn"
                onClick={() => handleSocialAuth('Apple')}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.84c.64-.78 1.08-1.87.96-2.96-.94.04-2.07.63-2.73 1.4-.58.67-1.09 1.76-.95 2.83 1.05.08 2.08-.49 2.72-1.27z" />
                </svg>
                <span>Apple</span>
              </button>

              <button
                type="button"
                className="social-btn"
                onClick={() => handleSocialAuth('GitHub')}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                </svg>
                <span>GitHub</span>
              </button>
            </div>

            {/* Bottom Switch Tab prompt */}
            <div className="auth-switch-prompt">
              {mode === 'signin' ? (
                <p>
                  Don't have an account yet?{' '}
                  <button
                    type="button"
                    className="inline-toggle-link"
                    onClick={() => {
                      setMode('signup');
                      setErrorMessage('');
                    }}
                  >
                    Sign up now
                  </button>
                </p>
              ) : (
                <p>
                  Already have an account?{' '}
                  <button
                    type="button"
                    className="inline-toggle-link"
                    onClick={() => {
                      setMode('signin');
                      setErrorMessage('');
                    }}
                  >
                    Sign in here
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Forgot Password Modal */}
      {forgotModalOpen && (
        <div className="modal-overlay" onClick={() => setForgotModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Reset Your Password</h3>
            <p className="modal-desc">
              Enter your email address and we'll send you a secure link to reset your account credentials.
            </p>

            {forgotSuccess ? (
              <div className="modal-success-banner">
                <CheckIcon size={18} /> Password reset link has been dispatched to <strong>{forgotEmail}</strong>!
              </div>
            ) : (
              <form onSubmit={handleForgotPasswordSubmit} className="modal-form">
                <div className="form-group">
                  <label htmlFor="forgot-email">Account Email</label>
                  <div className="input-with-icon">
                    <MailIcon size={18} className="input-icon" />
                    <input
                      id="forgot-email"
                      type="email"
                      placeholder="Enter your registered email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setForgotModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    Send Reset Link
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
