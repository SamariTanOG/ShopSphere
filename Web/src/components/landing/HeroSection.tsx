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
  const [selectedColor, setSelectedColor] = useState('Midnight Black');

  const heroColors = [
    { name: 'Midnight Black', hex: '#1e293b' },
    { name: 'Desert Dune', hex: '#b3927d' },
    { name: 'Deep Espresso', hex: '#443831' },
  ];

  return (
    <section className="hero-section">
      <div className="container hero-container">
        {/* Left Column: Inspiring Content mirroring Image 1 */}
        <div className="hero-content">
          <span className="hero-intro-label">Introducing</span>

          <h1 className="hero-title">
            BEATS STUDIO <span className="gradient-text">PRO</span>
          </h1>

          <p className="hero-subtitle">
            Premium over-ear noise cancelling headphones engineered for pure acoustic immersion, spatial audio, and bespoke comfort.
          </p>

          {/* Pricing Row */}
          <div className="hero-price-display">
            <span className="hero-currency-symbol">$</span>
            <span className="hero-price-val">199.99</span>
            <span className="hero-price-strike">$279.99</span>
          </div>

          {/* Color Dots */}
          <div className="hero-color-picker">
            <span className="hero-color-label">Selected Color: <strong>{selectedColor}</strong></span>
            <div className="hero-dots-row">
              {heroColors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  className={`hero-color-dot ${selectedColor === c.name ? 'active' : ''}`}
                  onClick={() => setSelectedColor(c.name)}
                  title={c.name}
                >
                  <span style={{ backgroundColor: c.hex }} />
                </button>
              ))}
            </div>
          </div>

          {/* Dual Action Buttons */}
          <div className="hero-actions">
            <button
              type="button"
              className="btn-primary hero-buy-pill"
              onClick={onBuyFeatured || onExploreClick}
            >
              Buy Now
            </button>
            <button
              type="button"
              className="btn-secondary hero-cart-pill"
              onClick={onAddFeaturedToCart || onDealsClick}
            >
              <ShoppingCartIcon size={18} />
              <span>Add to cart</span>
            </button>
          </div>

          {/* Feature Specs Badges (Inspiration Image 1) */}
          <div className="hero-feature-pills-row">
            <div className="hero-feature-pill">
              <span className="pill-ico">🎧</span>
              <span>Active Noise Cancellation</span>
            </div>
            <div className="hero-feature-pill">
              <span className="pill-ico">📡</span>
              <span>Transparency Mode</span>
            </div>
            <div className="hero-feature-pill">
              <span className="pill-ico">🔋</span>
              <span>Up to 40 hours of listening</span>
            </div>
            <div className="hero-feature-pill">
              <span className="pill-ico">📱</span>
              <span>Apple & Android Compatible</span>
            </div>
          </div>

          {/* Rating Stars Cluster */}
          <div className="hero-ratings-strip">
            <div className="hero-stars">
              {[1, 2, 3, 4, 5].map((s) => (
                <StarIcon key={s} size={15} filled />
              ))}
            </div>
            <span className="hero-rating-text">890 Verified Reviews</span>
          </div>
        </div>

        {/* Right Column: Hero Visual Showcase */}
        <div className="hero-visual">
          <div className="hero-card-main">
            <img
              src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80"
              alt="AeroPulse Studio Headphones"
              className="hero-main-img"
            />
            <div className="hero-floating-badge badge-top-right">
              <span className="badge-flair">🔥 Launch Special</span>
              <span className="badge-title">Up to 30% Off</span>
            </div>

            <div className="hero-floating-card badge-bottom-left">
              <div className="card-mini-meta">
                <span className="card-mini-tag">Featured Pick</span>
                <span className="card-mini-rating">★ 4.9 (1.4k+ reviews)</span>
              </div>
              <h4 className="card-mini-title">Spatial Audio Studio Edition</h4>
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
