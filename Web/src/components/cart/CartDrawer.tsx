import React from 'react';
import type { CartItem } from '../../types';
import { XIcon, ShoppingBagIcon } from '../common/Icons';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
}) => {
  if (!isOpen) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const shipping = subtotal > 50 || subtotal === 0 ? 0 : 9.99;
  const total = subtotal + shipping;

  return (
    <div className="cart-overlay" onClick={onClose}>
      <aside
        className="cart-drawer"
        onClick={(e) => e.stopPropagation()}
        aria-modal="true"
        role="dialog"
      >
        <div className="cart-header">
          <div className="cart-header-title">
            <ShoppingBagIcon size={20} />
            <h3>Your Shopping Cart ({items.reduce((acc, i) => acc + i.quantity, 0)})</h3>
          </div>
          <button
            type="button"
            className="cart-close-btn"
            onClick={onClose}
            aria-label="Close cart"
          >
            <XIcon size={20} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="cart-empty-state">
            <div className="cart-empty-icon">🛍️</div>
            <h4>Your cart is empty</h4>
            <p>Looks like you haven't added anything to your cart yet.</p>
            <button
              type="button"
              className="btn-primary"
              onClick={onClose}
            >
              Start Shopping
            </button>
          </div>
        ) : (
          <>
            <div className="cart-items-scroll">
              {items.map(({ product, quantity }) => (
                <div key={product.id} className="cart-item-row">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="cart-item-img"
                  />
                  <div className="cart-item-details">
                    <h5 className="cart-item-title">{product.name}</h5>
                    <p className="cart-item-category">{product.category}</p>
                    <div className="cart-item-price-row">
                      <span className="cart-item-price">
                        ${(product.price * quantity).toFixed(2)}
                      </span>
                      <span className="cart-item-unit">
                        (${product.price.toFixed(2)} each)
                      </span>
                    </div>

                    <div className="cart-item-actions">
                      <div className="quantity-counter">
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => onUpdateQuantity(product.id, -1)}
                          disabled={quantity <= 1}
                          aria-label="Decrease quantity"
                        >
                          -
                        </button>
                        <span className="qty-value">{quantity}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => onUpdateQuantity(product.id, 1)}
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        className="cart-remove-btn"
                        onClick={() => onRemoveItem(product.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="cart-footer">
              <div className="cart-summary-line">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="cart-summary-line">
                <span>Shipping</span>
                <span>{shipping === 0 ? <strong className="free-shipping">FREE</strong> : `$${shipping.toFixed(2)}`}</span>
              </div>
              {subtotal < 50 && subtotal > 0 && (
                <div className="shipping-progress-banner">
                  Add ${(50 - subtotal).toFixed(2)} more to qualify for <strong>FREE shipping</strong>!
                </div>
              )}
              <div className="cart-total-line">
                <span>Total</span>
                <span className="cart-total-price">${total.toFixed(2)}</span>
              </div>

              <button
                type="button"
                className="cart-checkout-btn"
                onClick={onCheckout}
              >
                Proceed to Checkout
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
};
