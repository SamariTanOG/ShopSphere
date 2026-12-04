import React from 'react';
import type { Order } from '../types';
import {
  CheckIcon,
  ShoppingBagIcon,
  TruckIcon,
  ShieldCheckIcon,
  ArrowRightIcon
} from '../components/common/Icons';

interface OrderSuccessPageProps {
  order: Order;
  onContinueShopping: () => void;
}

export const OrderSuccessPage: React.FC<OrderSuccessPageProps> = ({
  order,
  onContinueShopping,
}) => {
  return (
    <div className="order-success-page container">
      <div className="success-card fade-in">
        <div className="success-badge-circle">
          <CheckIcon size={40} className="success-check-icon" />
        </div>

        <span className="success-pre-title">Thank You For Your Order!</span>
        <h1 className="success-heading">Payment Confirmed</h1>
        <p className="success-sub">
          We've received your order and our fulfillment team is preparing your package. A confirmation receipt has been sent to <strong>{order.shippingAddress.email}</strong>.
        </p>

        {/* Order Meta Bar */}
        <div className="order-meta-box">
          <div className="meta-col">
            <span className="meta-label">ORDER NUMBER</span>
            <span className="meta-value order-id-code">#{order.id}</span>
          </div>
          <div className="meta-col">
            <span className="meta-label">DATE</span>
            <span className="meta-value">{order.date}</span>
          </div>
          <div className="meta-col">
            <span className="meta-label">ESTIMATED ARRIVAL</span>
            <span className="meta-value highlight-date">{order.estimatedDelivery}</span>
          </div>
          <div className="meta-col">
            <span className="meta-label">TOTAL PAID</span>
            <span className="meta-value total-paid">${order.total.toFixed(2)}</span>
          </div>
        </div>

        {/* Two-Column Details Breakdown */}
        <div className="order-details-grid">
          {/* Left: Purchased Items List */}
          <div className="ordered-items-column">
            <h3 className="section-mini-heading">Package Contents</h3>
            <div className="ordered-items-list">
              {order.items.map(({ product, quantity, selectedColor }) => (
                <div key={product.id} className="ordered-item-row">
                  <img src={product.image} alt={product.name} className="ordered-item-thumb" />
                  <div className="ordered-item-details">
                    <h4 className="ordered-item-name">{product.name}</h4>
                    <p className="ordered-item-meta">
                      Qty: {quantity} {selectedColor && `• Color: ${selectedColor}`}
                    </p>
                  </div>
                  <span className="ordered-item-price">
                    ${(product.price * quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="ordered-totals-summary">
              <div className="summary-line">
                <span>Subtotal</span>
                <span>${order.subtotal.toFixed(2)}</span>
              </div>
              {order.discount > 0 && (
                <div className="summary-line discount">
                  <span>Discount Savings</span>
                  <span>-${order.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="summary-line">
                <span>Shipping ({order.shippingMethod.toUpperCase()})</span>
                <span>{order.shippingCost === 0 ? 'FREE' : `$${order.shippingCost.toFixed(2)}`}</span>
              </div>
              <div className="summary-line grand-total">
                <span>Total Amount</span>
                <span>${order.total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Right: Shipping & Payment Snapshot */}
          <div className="shipping-info-column">
            <div className="info-snapshot-card">
              <div className="snapshot-header">
                <TruckIcon size={20} className="snapshot-icon" />
                <h4>Shipping Address</h4>
              </div>
              <p className="snapshot-strong">{order.shippingAddress.fullName}</p>
              <p>{order.shippingAddress.street} {order.shippingAddress.apartment}</p>
              <p>{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zipCode}</p>
              <p>{order.shippingAddress.country}</p>
              <p className="snapshot-contact">📞 {order.shippingAddress.phone}</p>
            </div>

            <div className="info-snapshot-card">
              <div className="snapshot-header">
                <ShieldCheckIcon size={20} className="snapshot-icon" />
                <h4>Payment Summary</h4>
              </div>
              <p className="snapshot-strong">
                {order.paymentMethod === 'credit_card'
                  ? `Card ending in •••• ${order.cardLast4 || '4242'}`
                  : order.paymentMethod.toUpperCase()}
              </p>
              {order.paymentTransactionId && (
                <p className="snapshot-contact">Txn ID: {order.paymentTransactionId}</p>
              )}
              <p className="status-paid-badge">✓ Paid in Full</p>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="success-footer-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={onContinueShopping}
          >
            <ShoppingBagIcon size={18} />
            <span>Continue Shopping</span>
            <ArrowRightIcon size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};
