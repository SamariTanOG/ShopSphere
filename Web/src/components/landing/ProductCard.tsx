import React, { useState } from 'react';
import type { Product } from '../../types';
import { HeartIcon, ShoppingCartIcon, StarIcon, CheckIcon } from '../common/Icons';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  isWishlisted: boolean;
  onToggleWishlist: (product: Product) => void;
  onSelectProduct?: (productId: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onAddToCart,
  isWishlisted,
  onToggleWishlist,
  onSelectProduct,
}) => {
  const [addedAnim, setAddedAnim] = useState(false);

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToCart(product);
    setAddedAnim(true);
    setTimeout(() => setAddedAnim(false), 1500);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleWishlist(product);
  };

  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return (
    <article
      className="product-card clickable-card"
      onClick={() => onSelectProduct && onSelectProduct(product.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && onSelectProduct) onSelectProduct(product.id);
      }}
    >
      <div className="product-image-wrap">
        <img
          src={product.image}
          alt={product.name}
          className="product-image"
          loading="lazy"
        />

        {product.tag && (
          <span className="product-tag-badge">{product.tag}</span>
        )}

        {discountPercent > 0 && !product.tag?.includes('%') && (
          <span className="product-discount-pill">-{discountPercent}%</span>
        )}

        <button
          type="button"
          className={`product-wishlist-btn ${isWishlisted ? 'active' : ''}`}
          onClick={handleWishlist}
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          title={isWishlisted ? "Wishlisted" : "Add to wishlist"}
        >
          <HeartIcon size={18} filled={isWishlisted} />
        </button>
      </div>

      <div className="product-card-body">
        <div className="product-category-row">
          <span className="product-category-name">{product.category}</span>
          <div className="product-rating">
            <StarIcon size={14} filled />
            <span className="rating-num">{product.rating}</span>
            <span className="reviews-count">({product.reviewsCount})</span>
          </div>
        </div>

        <h3 className="product-title" title={product.name}>
          {product.name}
        </h3>

        <p className="product-description-snippet">
          {product.description}
        </p>

        <div className="product-card-footer">
          <div className="product-price-box">
            <span className="price-current">${product.price.toFixed(2)}</span>
            {product.originalPrice && (
              <span className="price-original">${product.originalPrice.toFixed(2)}</span>
            )}
          </div>

          <button
            type="button"
            className={`btn-add-to-cart ${addedAnim ? 'added' : ''}`}
            onClick={handleAdd}
            aria-label={`Add ${product.name} to cart`}
          >
            {addedAnim ? (
              <>
                <CheckIcon size={16} /> Added
              </>
            ) : (
              <>
                <ShoppingCartIcon size={16} /> Add
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
