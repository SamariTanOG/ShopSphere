import React, { useState } from 'react';
import type { Product } from '../types';
import { PRODUCTS } from '../data/products';
import {
  HeartIcon,
  ShoppingCartIcon,
  CheckIcon,
  TruckIcon,
  ShieldCheckIcon,
  RefreshCwIcon,
  SparklesIcon
} from '../components/common/Icons';

interface ProductDetailPageProps {
  products?: Product[];
  productId: string;
  onAddToCart: (product: Product, quantity?: number, color?: string) => void;
  onBuyNow: (product: Product, quantity?: number, color?: string) => void;
  isWishlisted: boolean;
  onToggleWishlist: (product: Product) => void;
  onSelectProduct: (productId: string) => void;
  onBackToShop: () => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  products = PRODUCTS,
  productId,
  onAddToCart,
  onBuyNow,
  isWishlisted,
  onToggleWishlist,
  onSelectProduct,
  onBackToShop,
}) => {
  const product = products.find((p) => p.id === productId) || products[0];

  const galleryImages = product.additionalImages && product.additionalImages.length > 0
    ? product.additionalImages
    : [product.image];

  const [activeImage, setActiveImage] = useState<string>(galleryImages[0]);
  const [selectedColor, setSelectedColor] = useState<string>(
    product.colors && product.colors.length > 0 ? product.colors[0].name : 'Obsidian Black'
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'features' | 'specs' | 'shipping'>('features');
  const [addedFeedback, setAddedFeedback] = useState(false);

  React.useEffect(() => {
    setActiveImage(galleryImages[0]);
    if (product.colors && product.colors.length > 0) {
      setSelectedColor(product.colors[0].name);
    }
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [productId]);

  const handleAdd = () => {
    onAddToCart(product, quantity, selectedColor);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2000);
  };

  const handleInstantBuy = () => {
    onBuyNow(product, quantity, selectedColor);
  };

  const relatedProducts = products.filter(
    (p) => p.category === product.category && p.id !== product.id
  ).slice(0, 3);

  return (
    <div className="product-detail-page bose-inspired-detail container">
      {/* Breadcrumb Navigation (Image 2) */}
      <nav className="detail-breadcrumb" aria-label="Breadcrumb">
        <button type="button" className="breadcrumb-link" onClick={onBackToShop}>
          Home
        </button>
        <span className="breadcrumb-separator">&gt;</span>
        <button type="button" className="breadcrumb-link" onClick={onBackToShop}>
          Catalog
        </button>
        <span className="breadcrumb-separator">&gt;</span>
        <span className="breadcrumb-category">{product.category}</span>
        <span className="breadcrumb-separator">&gt;</span>
        <span className="breadcrumb-current">{product.name}</span>
      </nav>

      {/* Main Showcase Layout: Left Canvas + Right Info (Image 2) */}
      <div className="bose-detail-grid">
        {/* Left Column: Product Canvas with Vertical Color Bar & Thumbnails */}
        <div className="bose-canvas-column">
          <div className="bose-main-canvas">
            {/* Top-Left Bestseller Tag */}
            <span className="bose-badge-bestseller">
              {product.tag || 'Bestseller'}
            </span>

            {/* Top-Right Floating Heart Button */}
            <button
              type="button"
              className={`bose-wishlist-btn ${isWishlisted ? 'active' : ''}`}
              onClick={() => onToggleWishlist(product)}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            >
              <HeartIcon size={20} filled={isWishlisted} />
            </button>

            {/* Left Edge: Vertical Color Swatch Bar with Label */}
            {product.colors && product.colors.length > 0 && (
              <div className="bose-vertical-colors">
                <div className="bose-swatches-vertical">
                  {product.colors.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      className={`bose-swatch-circle ${selectedColor === c.name ? 'active' : ''}`}
                      onClick={() => setSelectedColor(c.name)}
                      title={c.name}
                    >
                      <span style={{ backgroundColor: c.hex }} />
                    </button>
                  ))}
                </div>
                <span className="bose-vertical-color-label">{selectedColor.toUpperCase()}</span>
              </div>
            )}

            {/* Main Center Image */}
            <div className="bose-image-wrapper">
              <img
                src={activeImage}
                alt={product.name}
                className="bose-product-image"
              />
            </div>

            {/* Bottom: Horizontal Thumbnails Bar */}
            {galleryImages.length > 1 && (
              <div className="bose-thumbnail-strip">
                {galleryImages.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`bose-thumb-card ${activeImage === img ? 'active' : ''}`}
                    onClick={() => setActiveImage(img)}
                  >
                    <img src={img} alt={`Angle ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Info, Specs, Actions (Image 2) */}
        <div className="bose-info-column">
          {/* Sub-brand / Maker */}
          <span className="bose-brand-maker">
            {product.category === 'electronics' ? 'BOSE & AUDIO ESSENTIALS' : 'SHOPSPHERE CURATED'}
          </span>

          {/* Uppercase Product Title */}
          <h1 className="bose-product-title">
            {product.name.toUpperCase()}
          </h1>

          {/* Rating Line */}
          <div className="bose-ratings-strip">
            <span className="bose-star-score">★ {product.rating}</span>
            <span className="bose-rating-divider">|</span>
            <span className="bose-review-count">
              {product.reviewsCount.toLocaleString()} reviews &gt;
            </span>
          </div>

          {/* Product Description */}
          <p className="bose-description-text">
            {product.description}
          </p>

          {/* Price */}
          <div className="bose-price-display">
            <span className="bose-price-current">${product.price.toFixed(2)}</span>
            {product.originalPrice && (
              <span className="bose-price-old">${product.originalPrice.toFixed(2)}</span>
            )}
          </div>

          {/* Key Features Bullet List (Image 2) */}
          <div className="bose-key-features-block">
            <h3 className="bose-features-heading">Key features</h3>
            <ul className="bose-bullet-list">
              {product.features && product.features.length > 0 ? (
                product.features.map((feat, idx) => (
                  <li key={idx} className="bose-bullet-item">
                    <span className="bose-bullet-dot">•</span>
                    <span>{feat}</span>
                  </li>
                ))
              ) : (
                <>
                  <li className="bose-bullet-item"><span className="bose-bullet-dot">•</span><span>World-class active noise cancellation with breakthrough spatialised audio</span></li>
                  <li className="bose-bullet-item"><span className="bose-bullet-dot">•</span><span>Up to 40 hours total battery life with fast charging case</span></li>
                  <li className="bose-bullet-item"><span className="bose-bullet-dot">•</span><span>CustomTune technology for personalised sound architecture</span></li>
                </>
              )}
            </ul>
          </div>

          {/* Dual Pill CTA Buttons (Image 2) */}
          <div className="bose-cta-actions">
            <button
              type="button"
              className="bose-btn-buy"
              onClick={handleInstantBuy}
            >
              Buy Now
            </button>

            <button
              type="button"
              className={`bose-btn-cart ${addedFeedback ? 'added' : ''}`}
              onClick={handleAdd}
            >
              {addedFeedback ? (
                <>
                  <CheckIcon size={18} />
                  <span>Added to Cart</span>
                </>
              ) : (
                <>
                  <ShoppingCartIcon size={18} />
                  <span>Add to Cart</span>
                </>
              )}
            </button>
          </div>

          {/* Guarantees Mini Strip */}
          <div className="bose-guarantees-strip">
            <div className="bose-guarantee-unit">
              <TruckIcon size={16} />
              <span>Free 2-day delivery</span>
            </div>
            <div className="bose-guarantee-unit">
              <RefreshCwIcon size={16} />
              <span>30-day risk-free trial</span>
            </div>
            <div className="bose-guarantee-unit">
              <ShieldCheckIcon size={16} />
              <span>2-year warranty</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs: Specifications & Shipping */}
      <div className="detail-tabs-section">
        <div className="detail-tabs-header">
          <button
            type="button"
            className={`detail-tab-btn ${activeTab === 'features' ? 'active' : ''}`}
            onClick={() => setActiveTab('features')}
          >
            Detailed Highlights
          </button>
          <button
            type="button"
            className={`detail-tab-btn ${activeTab === 'specs' ? 'active' : ''}`}
            onClick={() => setActiveTab('specs')}
          >
            Technical Specifications
          </button>
          <button
            type="button"
            className={`detail-tab-btn ${activeTab === 'shipping' ? 'active' : ''}`}
            onClick={() => setActiveTab('shipping')}
          >
            Shipping & Return Policies
          </button>
        </div>

        <div className="detail-tab-content">
          {activeTab === 'features' && (
            <div className="features-tab-panel">
              <h3 className="tab-panel-title">Engineered For Performance & Durability</h3>
              {product.features && product.features.length > 0 ? (
                <ul className="features-bullet-list">
                  {product.features.map((feat, idx) => (
                    <li key={idx} className="feature-bullet-item">
                      <div className="bullet-check"><CheckIcon size={14} /></div>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>{product.description}</p>
              )}
            </div>
          )}

          {activeTab === 'specs' && (
            <div className="specs-tab-panel">
              <h3 className="tab-panel-title">Product Specifications</h3>
              {product.specs ? (
                <div className="specs-table-wrapper">
                  <table className="specs-table">
                    <tbody>
                      {Object.entries(product.specs).map(([key, val]) => (
                        <tr key={key}>
                          <th className="spec-key">{key}</th>
                          <td className="spec-value">{val}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>Standard manufacturer specifications apply.</p>
              )}
            </div>
          )}

          {activeTab === 'shipping' && (
            <div className="shipping-tab-panel">
              <h3 className="tab-panel-title">Shipping, Delivery & Returns</h3>
              <div className="shipping-info-grid">
                <div className="shipping-info-card">
                  <h4>⚡ Fast Tracked Shipping</h4>
                  <p>All orders placed before 3:00 PM EST ship the same day. Tracking is emailed immediately upon dispatch.</p>
                </div>
                <div className="shipping-info-card">
                  <h4>🔄 30-Day Happiness Guarantee</h4>
                  <p>If you're not 100% satisfied with your item, return it within 30 days in original condition for a full refund.</p>
                </div>
                <div className="shipping-info-card">
                  <h4>🛡️ Warranty & Support</h4>
                  <p>Includes a 2-year warranty covering manufacturing and material defects with complimentary customer support.</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="related-products-section">
          <div className="related-header">
            <span className="section-pill">
              <SparklesIcon size={14} /> Curated Matches
            </span>
            <h2 className="related-title">You Might Also Love</h2>
          </div>

          <div className="related-grid">
            {relatedProducts.map((rel) => (
              <div
                key={rel.id}
                className="related-card"
                onClick={() => onSelectProduct(rel.id)}
                role="button"
                tabIndex={0}
              >
                <img src={rel.image} alt={rel.name} className="related-img" />
                <div className="related-card-info">
                  <span className="related-category">{rel.category}</span>
                  <h4 className="related-name">{rel.name}</h4>
                  <div className="related-price-row">
                    <span className="related-price">${rel.price.toFixed(2)}</span>
                    <span className="related-rating">★ {rel.rating}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
