import React, { useState } from 'react';
import { ShoppingBagIcon, CheckIcon } from './Icons';

export const Footer: React.FC = () => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim() && email.includes('@')) {
      setSubscribed(true);
      setEmail('');
      setTimeout(() => setSubscribed(false), 4000);
    }
  };

  return (
    <footer className="footer-section">
      <div className="container">
        {/* Newsletter Callout */}
        <div className="newsletter-card">
          <div className="newsletter-content">
            <span className="newsletter-pill">Insider Perks</span>
            <h3 className="newsletter-title">Subscribe & Save 15% On First Order</h3>
            <p className="newsletter-desc">
              Join 50,000+ tastemakers. Receive VIP discounts, early access to new releases, and style guides.
            </p>
          </div>
          <form className="newsletter-form" onSubmit={handleSubscribe}>
            <div className="newsletter-input-group">
              <input
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="newsletter-input"
              />
              <button type="submit" className="newsletter-submit-btn">
                Subscribe
              </button>
            </div>
            {subscribed && (
              <p className="newsletter-success-msg">
                <CheckIcon size={16} /> Thank you! Check your inbox for your 15% discount code.
              </p>
            )}
          </form>
        </div>

        {/* Footer Navigation Columns */}
        <div className="footer-grid">
          <div className="footer-col brand-col">
            <div className="footer-brand">
              <div className="brand-logo-icon">
                <ShoppingBagIcon size={22} className="brand-icon-svg" />
              </div>
              <span className="brand-name">Shop<span className="brand-name-accent">Sphere</span></span>
            </div>
            <p className="footer-tagline">
              Curated essentials engineered for modern aesthetics, daily durability, and thoughtful living.
            </p>
            <div className="footer-trust-badges">
              <span className="trust-chip">🔒 256-Bit SSL Encrypted</span>
              <span className="trust-chip">📦 30-Day Free Returns</span>
            </div>
          </div>

          <div className="footer-col">
            <h4 className="footer-heading">Collections</h4>
            <ul className="footer-links">
              <li><a href="#featured-products">Audio & Electronics</a></li>
              <li><a href="#featured-products">Minimalist Watches</a></li>
              <li><a href="#featured-products">Modern Home & Living</a></li>
              <li><a href="#featured-products">Eco Fashion & Apparel</a></li>
              <li><a href="#featured-products">Wellness Essentials</a></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-heading">Customer Care</h4>
            <ul className="footer-links">
              <li><a href="#support">Track Your Order</a></li>
              <li><a href="#support">Shipping & Delivery</a></li>
              <li><a href="#support">Returns & Exchanges</a></li>
              <li><a href="#support">Warranty Protection</a></li>
              <li><a href="#support">Help Center & FAQ</a></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-heading">Company</h4>
            <ul className="footer-links">
              <li><a href="#about">Our Story</a></li>
              <li><a href="#sustainability">Sustainability Pledge</a></li>
              <li><a href="#careers">Careers</a></li>
              <li><a href="#privacy">Privacy Policy</a></li>
              <li><a href="#terms">Terms of Service</a></li>
            </ul>
          </div>
        </div>

        {/* Bottom Sub-footer */}
        <div className="footer-bottom">
          <p className="footer-copyright">
            &copy; {new Date().getFullYear()} ShopSphere Inc. All rights reserved.
          </p>
          <div className="footer-payment-methods">
            <span className="payment-tag">Visa</span>
            <span className="payment-tag">Mastercard</span>
            <span className="payment-tag">Apple Pay</span>
            <span className="payment-tag">Google Pay</span>
            <span className="payment-tag">PayPal</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
