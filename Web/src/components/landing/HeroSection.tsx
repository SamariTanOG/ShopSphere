import React from 'react';
import { ArrowRightIcon, SparklesIcon, ShieldCheckIcon, TruckIcon } from '../common/Icons';

interface HeroSectionProps {
  onExploreClick: () => void;
  onDealsClick: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onExploreClick, onDealsClick }) => {
  return (
    <section className="hero-section">
      <div className="container hero-container">
        <div className="hero-content">
          <div className="hero-badge">
            <SparklesIcon size={16} />
            <span>Spring & Summer Collection 2026</span>
          </div>

          <h1 className="hero-title">
            Curated Essentials Designed for <span className="gradient-text">Modern Living</span>
          </h1>

          <p className="hero-subtitle">
            Discover precision craftsmanship, sustainable materials, and sleek minimalist design. Elevate your everyday style with our handpicked collection.
          </p>

          <div className="hero-actions">
            <button
              type="button"
              className="btn-primary hero-cta-btn"
              onClick={onExploreClick}
            >
              <span>Explore Collection</span>
              <ArrowRightIcon size={18} />
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={onDealsClick}
            >
              View Flash Deals
            </button>
          </div>

          <div className="hero-perks">
            <div className="hero-perk-item">
              <TruckIcon size={18} className="perk-icon" />
              <span>Free global shipping over $50</span>
            </div>
            <div className="hero-perk-item">
              <ShieldCheckIcon size={18} className="perk-icon" />
              <span>2-Year Authentic Guarantee</span>
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-card-main">
            <img
              src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80"
              alt="AeroPulse Studio Headphones"
              className="hero-main-img"
            />
            <div className="hero-floating-badge badge-top-right">
              <span className="badge-flair">🔥 Hot Deal</span>
              <span className="badge-title">Up to 40% Off</span>
            </div>

            <div className="hero-floating-card badge-bottom-left">
              <div className="card-mini-meta">
                <span className="card-mini-tag">Featured Pick</span>
                <span className="card-mini-rating">★ 4.9 (1.4k+ reviews)</span>
              </div>
              <h4 className="card-mini-title">AeroPulse Wireless Studio</h4>
              <div className="card-mini-price">
                <span className="price-curr">$199.99</span>
                <span className="price-old">$279.99</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
