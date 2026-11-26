import React, { useState } from 'react';
import type { Product } from '../types';
import { PRODUCTS } from '../data/products';
import {
  StarIcon,
  HeartIcon,
  ShoppingCartIcon,
  CheckIcon,
  TruckIcon,
  ShieldCheckIcon,
  RefreshCwIcon,
  SparklesIcon
} from '../components/common/Icons';

interface ProductDetailPageProps {
  productId: string;
  onAddToCart: (product: Product, quantity?: number, color?: string) => void;
  onBuyNow: (product: Product, quantity?: number, color?: string) => void;
  isWishlisted: boolean;
  onToggleWishlist: (product: Product) => void;
  onSelectProduct: (productId: string) => void;
  onBackToShop: () => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  productId,
  onAddToCart,
  onBuyNow,
  isWishlisted,
  onToggleWishlist,
  onSelectProduct,
  onBackToShop,
}) => {
  const product = PRODUCTS.find((p) => p.id === productId) || PRODUCTS[0];

  const galleryImages = product.additionalImages && product.additionalImages.length > 0
    ? product.additionalImages
    : [product.image];

  const [activeImage, setActiveImage] = useState<string>(galleryImages[0]);
  const [selectedColor, setSelectedColor] = useState<string>(
    product.colors && product.colors.length > 0 ? product.colors[0].name : ''
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'features' | 'specs' | 'shipping'>('features');
  const [addedFeedback, setAddedFeedback] = useState(false);

  // If productId changes, update active image & color
  React.useEffect(() => {
    setActiveImage(galleryImages[0]);
    if (product.colors && product.colors.length > 0) {
      setSelectedColor(product.colors[0].name);
    }
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [productId]);

  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const handleAdd = () => {
    onAddToCart(product, quantity, selectedColor);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2000);
  };

  const handleInstantBuy = () => {
    onBuyNow(product, quantity, selectedColor);
  };

  const relatedProducts = PRODUCTS.filter(
    (p) => p.category === product.category && p.id !== product.id
  ).slice(0, 3);

  return (
    <div className="product-detail-page container">
      {/* Breadcrumb Navigation */}
      <nav className="detail-breadcrumb" aria-label="Breadcrumb">
        <button type="button" className="breadcrumb-link" onClick={onBackToShop}>
          Shop
        </button>
        <span className="breadcrumb-separator">/</span>
        <span className="breadcrumb-category">{product.category}</span>
        <span className="breadcrumb-separator">/</span>
        <span className="breadcrumb-current">{product.name}</span>
      </nav>

      {/* Main Product Showcase Section */}
      <div className="product-detail-grid">
        {/* Left Column: Image Gallery */}
        <div className="detail-gallery-column">
          <div className="main-image-container">
            <img
              src={activeImage}
              alt={product.name}
              className="detail-main-img"
            />
            {product.tag && (
              <span className="detail-tag-badge">{product.tag}</span>
            )}
            {discountPercent > 0 && (
              <span className="detail-discount-badge">Save {discountPercent}%</span>
            )}
            <button
              type="button"
              className={`detail-wishlist-float ${isWishlisted ? 'active' : ''}`}
              onClick={() => onToggleWishlist(product)}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            >
              <HeartIcon size={22} filled={isWishlisted} />
            </button>
          </div>

          {galleryImages.length > 1 && (
            <div className="thumbnail-gallery-row">
              {galleryImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`thumbnail-btn ${activeImage === img ? 'active' : ''}`}
                  onClick={() => setActiveImage(img)}
                >
                  <img src={img} alt={`${product.name} preview ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Product Actions & Specs */}
        <div className="detail-info-column">
          <div className="detail-category-meta">
            <span className="detail-category-pill">{product.category}</span>
            {product.inStock ? (
              <span className="detail-stock-status in-stock">
                <span className="status-dot"></span> In Stock ({product.stockCount || 10} available)
              </span>
            ) : (
              <span className="detail-stock-status out-of-stock">Backorder</span>
            )}
          </div>

          <h1 className="detail-product-title">{product.name}</h1>

          {/* Ratings & Social Proof */}
          <div className="detail-rating-row">
            <div className="rating-stars-cluster">
              {[1, 2, 3, 4, 5].map((star) => (
                <StarIcon key={star} size={16} filled={star <= Math.round(product.rating)} />
              ))}
            </div>
            <span className="detail-rating-score">{product.rating}</span>
            <span className="detail-rating-count">({product.reviewsCount} verified customer reviews)</span>
          </div>

          {/* Price Block */}
          <div className="detail-price-block">
            <span className="detail-price-current">${product.price.toFixed(2)}</span>
            {product.originalPrice && (
              <>
                <span className="detail-price-original">${product.originalPrice.toFixed(2)}</span>
                <span className="detail-savings-pill">
                  Save ${(product.originalPrice - product.price).toFixed(2)}
                </span>
              </>
            )}
          </div>

          <p className="detail-description">{product.description}</p>

          {/* Color Selection */}
          {product.colors && product.colors.length > 0 && (
            <div className="detail-color-selection">
              <label className="selection-label">
                Color Option: <strong>{selectedColor}</strong>
              </label>
              <div className="color-swatches-row">
                {product.colors.map((color) => (
                  <button
                    key={color.name}
                    type="button"
                    className={`color-swatch-btn ${selectedColor === color.name ? 'active' : ''}`}
                    onClick={() => setSelectedColor(color.name)}
                    title={color.name}
                  >
                    <span
                      className="color-swatch-circle"
                      style={{ backgroundColor: color.hex }}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity & CTA Actions */}
          <div className="detail-purchase-row">
            <div className="detail-quantity-box">
              <button
                type="button"
                className="qty-counter-btn"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
              >
                -
              </button>
              <span className="qty-counter-value">{quantity}</span>
              <button
                type="button"
                className="qty-counter-btn"
                onClick={() => setQuantity((q) => Math.min(product.stockCount || 10, q + 1))}
                disabled={quantity >= (product.stockCount || 10)}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>

            <button
              type="button"
              className={`detail-add-cart-btn ${addedFeedback ? 'added' : ''}`}
              onClick={handleAdd}
            >
              {addedFeedback ? (
                <>
                  <CheckIcon size={18} /> Added to Cart!
                </>
              ) : (
                <>
                  <ShoppingCartIcon size={18} /> Add to Cart
                </>
              )}
            </button>

            <button
              type="button"
              className="detail-buy-now-btn"
              onClick={handleInstantBuy}
            >
              Buy Now
            </button>
          </div>

          {/* Trust Guarantee Chips */}
          <div className="detail-perks-grid">
            <div className="detail-perk-card">
              <TruckIcon size={20} className="detail-perk-icon" />
              <div>
                <strong>Free Express Shipping</strong>
                <p>Delivery in 2-3 business days</p>
              </div>
            </div>
            <div className="detail-perk-card">
              <RefreshCwIcon size={20} className="detail-perk-icon" />
              <div>
                <strong>30-Day Risk-Free Returns</strong>
                <p>Easy contactless courier pickup</p>
              </div>
            </div>
            <div className="detail-perk-card">
              <ShieldCheckIcon size={20} className="detail-perk-icon" />
              <div>
                <strong>2-Year Authentic Warranty</strong>
                <p>Full manufacturer parts protection</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Deep Dive Tabs: Features, Specifications, Shipping */}
      <div className="detail-tabs-section">
        <div className="detail-tabs-header">
          <button
            type="button"
            className={`detail-tab-btn ${activeTab === 'features' ? 'active' : ''}`}
            onClick={() => setActiveTab('features')}
          >
            Key Highlights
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
            Delivery & Guarantees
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

      {/* Related Products Recommendation */}
      {relatedProducts.length > 0 && (
        <section className="related-products-section">
          <div className="related-header">
            <span className="section-pill">
              <SparklesIcon size={14} /> Similar Aesthetics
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
