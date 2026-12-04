import React from 'react';
import type { Product } from '../types';
import { PRODUCTS } from '../data/products';
import {
  HeartIcon,
  ShoppingCartIcon,
  StarIcon,
  XIcon,
  ArrowRightIcon
} from '../components/common/Icons';

interface WishlistPageProps {
  products?: Product[];
  wishlistIds: string[];
  onToggleWishlist: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onMoveAllToCart: () => void;
  onSelectProduct: (productId: string) => void;
  onBackToShop: () => void;
}

export const WishlistPage: React.FC<WishlistPageProps> = ({
  products = PRODUCTS,
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
  onMoveAllToCart,
  onSelectProduct,
  onBackToShop,
}) => {
  const wishlistedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="wishlist-page container">
      {/* Page Header */}
      <div className="wishlist-header">
        <div className="wishlist-title-wrap">
          <div className="wishlist-icon-pill">
            <HeartIcon size={22} filled />
          </div>
          <div>
            <h1 className="wishlist-heading">My Wishlist</h1>
            <p className="wishlist-subtitle">
              {wishlistedProducts.length === 1
                ? '1 item saved for later'
                : `${wishlistedProducts.length} items saved for later`}
            </p>
          </div>
        </div>

        {wishlistedProducts.length > 0 && (
          <div className="wishlist-header-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={onBackToShop}
            >
              Continue Shopping
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={onMoveAllToCart}
            >
              <ShoppingCartIcon size={18} />
              <span>Move All to Cart</span>
            </button>
          </div>
        )}
      </div>

      {/* Empty State */}
      {wishlistedProducts.length === 0 ? (
        <div className="wishlist-empty-card">
          <div className="wishlist-empty-heart">🤍</div>
          <h2 className="wishlist-empty-title">Your wishlist is empty</h2>
          <p className="wishlist-empty-desc">
            Explore our curated catalog and tap the heart icon on any product to save items you love.
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={onBackToShop}
          >
            <span>Explore Collection</span>
            <ArrowRightIcon size={18} />
          </button>
        </div>
      ) : (
        /* Wishlist Items Grid */
        <div className="wishlist-grid">
          {wishlistedProducts.map((product) => {
            const discountPercent = product.originalPrice
              ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
              : 0;

            return (
              <div key={product.id} className="wishlist-item-card">
                <div className="wishlist-card-media">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="wishlist-item-img"
                    onClick={() => onSelectProduct(product.id)}
                  />
                  {product.tag && (
                    <span className="wishlist-tag">{product.tag}</span>
                  )}
                  {discountPercent > 0 && (
                    <span className="wishlist-discount">-{discountPercent}%</span>
                  )}
                  <button
                    type="button"
                    className="wishlist-remove-btn"
                    onClick={() => onToggleWishlist(product)}
                    title="Remove from wishlist"
                    aria-label={`Remove ${product.name} from wishlist`}
                  >
                    <XIcon size={18} />
                  </button>
                </div>

                <div className="wishlist-card-content">
                  <span className="wishlist-category">{product.category}</span>
                  <h3
                    className="wishlist-item-title"
                    onClick={() => onSelectProduct(product.id)}
                  >
                    {product.name}
                  </h3>

                  <div className="wishlist-rating-row">
                    <StarIcon size={14} filled />
                    <span className="rating-score">{product.rating}</span>
                    <span className="reviews-score">({product.reviewsCount})</span>
                  </div>

                  <div className="wishlist-price-row">
                    <span className="wishlist-price-curr">${product.price.toFixed(2)}</span>
                    {product.originalPrice && (
                      <span className="wishlist-price-old">${product.originalPrice.toFixed(2)}</span>
                    )}
                  </div>

                  <div className="wishlist-card-actions">
                    <button
                      type="button"
                      className="wishlist-add-cart-btn"
                      onClick={() => onAddToCart(product)}
                    >
                      <ShoppingCartIcon size={16} />
                      <span>Add to Cart</span>
                    </button>
                    <button
                      type="button"
                      className="wishlist-view-btn"
                      onClick={() => onSelectProduct(product.id)}
                    >
                      View Details
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
