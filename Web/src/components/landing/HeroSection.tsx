import React, { useState } from 'react';
import { StarIcon, ShoppingCartIcon } from '../common/Icons';

interface HeroSectionProps {
  onExploreClick: () => void;
  onDealsClick: () => void;
  onBuyFeatured?: () => void;
  onAddFeaturedToCart?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onExploreClick,
  onDealsClick,
  onBuyFeatured,
  onAddFeaturedToCart,
}) => {
  const [selectedColor, setSelectedColor] = useState('Desert Dune');

  const heroColors = [
    { name: 'Slate Gray', hex: '#374151' },
    { name: 'Desert Dune', hex: '#bba28b' },
    { name: 'Espresso Brown', hex: '#59443b' },
  ];

  return (
    <section className="hero-section beats-inspired-hero">
      <div className="hero-ambient-glow" aria-hidden="true" />

      <div className="container hero-layout-container">
        {/* Left Column: Typography, Actions, Specs (Mirrors Image 1) */}
        <div className="beats-hero-content">
          <span className="beats-intro-pill">Introducing</span>

          <h1 className="beats-hero-title">
            BEATS STUDIO PRO
          </h1>

          <p className="beats-hero-subtitle">
            Premium over-ear noise cancelling headphones
          </p>

          {/* Dual Pill CTA Buttons */}
          <div className="beats-cta-row">
            <button
              type="button"
              className="beats-btn-buy"
              onClick={onBuyFeatured || onExploreClick}
            >
              Buy Now
            </button>
            <button
              type="button"
              className="beats-btn-cart"
              onClick={onAddFeaturedToCart || onDealsClick}
            >
              <ShoppingCartIcon size={18} />
              <span>Add to cart</span>
            </button>
          </div>

          {/* Large Bold Price */}
          <div className="beats-price-row">
            <span className="beats-price-tag">$199.99</span>
            <span className="beats-price-mrp">$279.99</span>
          </div>

          {/* Color Swatch Selector */}
          <div className="beats-color-strip">
            <div className="beats-color-dots">
              {heroColors.map((color) => (
                <button
                  key={color.name}
                  type="button"
                  className={`beats-dot ${selectedColor === color.name ? 'active' : ''}`}
                  onClick={() => setSelectedColor(color.name)}
                  title={color.name}
                  aria-label={color.name}
                >
                  <span style={{ backgroundColor: color.hex }} />
                </button>
              ))}
            </div>
            <span className="beats-color-name">{selectedColor}</span>
          </div>

          {/* 4 Feature Highlight Pills in 2x2 Grid (Image 1) */}
          <div className="beats-features-grid">
            <div className="beats-feature-pill">
              <span className="beats-pill-icon">🎧</span>
              <span>Active Noise Cancellation</span>
            </div>
            <div className="beats-feature-pill">
              <span className="beats-pill-icon">📡</span>
              <span>Transparency Mode</span>
            </div>
            <div className="beats-feature-pill">
              <span className="beats-pill-icon">🔋</span>
              <span>Up to 40 hours of listening</span>
            </div>
            <div className="beats-feature-pill">
              <span className="beats-pill-icon">📱</span>
              <span>Compatible with Apple & Android</span>
            </div>
          </div>

          {/* Star Ratings Cluster */}
          <div className="beats-ratings-row">
            <div className="beats-stars-group">
              {[1, 2, 3, 4, 5].map((s) => (
                <StarIcon key={s} size={16} filled />
              ))}
            </div>
            <span className="beats-rating-count">890 Ratings</span>
          </div>
        </div>

        {/* Right Column: Hero Floating Photographic Artwork */}
        <div className="beats-hero-visual">
          <div className="beats-image-wrapper">
            <img
              src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1100&q=85"
              alt="Beats Studio Pro Headphones"
              className="beats-hero-img"
            />
            <div className="beats-floating-chip">
              <span className="chip-fire">🔥 Flagship Audio</span>
              <span className="chip-discount">Save $80 Today</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
