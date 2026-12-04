import React from 'react';
import type { Order, OrderStatus, Product, User } from '../types';
import {
  TruckIcon,
  ShieldCheckIcon,
  CheckIcon,
  ArrowRightIcon,
  ShoppingBagIcon,
  LockIcon
} from '../components/common/Icons';

interface OrderDetailPageProps {
  order: Order | undefined;
  currentUser: User | null;
  onBackToOrders: () => void;
  onReorder: (products: Product[]) => void;
  onNavigateToAuth: () => void;
  onBackToShop: () => void;
  onShowToast: (msg: string) => void;
}

export const OrderDetailPage: React.FC<OrderDetailPageProps> = ({
  order,
  currentUser,
  onBackToOrders,
  onReorder,
  onNavigateToAuth,
  onBackToShop,
  onShowToast,
}) => {
  // Route Protection Gate: User must be signed in
  if (!currentUser) {
    return (
      <div className="protected-gate-container container">
        <div className="protected-gate-card fade-in">
          <div className="protected-icon-badge">
            <LockIcon size={32} />
          </div>
          <h2 className="protected-title">Account Authentication Required</h2>
          <p className="protected-desc">
            Please sign in to view specific order details, receipts, and live courier tracking.
          </p>
          <div className="protected-actions">
            <button type="button" className="btn-primary" onClick={onNavigateToAuth}>
              <span>Sign In / Create Account</span>
              <ArrowRightIcon size={16} />
            </button>
            <button type="button" className="btn-secondary" onClick={onBackToShop}>
              Back to Catalog
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="orders-empty-card container">
        <div className="orders-empty-icon">🔍</div>
        <h3>Order Not Found</h3>
        <p>We couldn't locate the requested order details in your account.</p>
        <button type="button" className="btn-primary" onClick={onBackToOrders}>
          &larr; Back to Order History
        </button>
      </div>
    );
  }

  const getStepState = (stepIndex: number, currentStatus: OrderStatus) => {
    // Steps: 0: Placed, 1: Processing, 2: Shipped, 3: Delivered
    const statusMap: Record<OrderStatus, number> = {
      processing: 1,
      shipped: 2,
      delivered: 3,
      cancelled: -1,
    };
    const currentProgress = statusMap[currentStatus];
    if (stepIndex < currentProgress) return 'completed';
    if (stepIndex === currentProgress) return 'active';
    return 'pending';
  };

  const handleDownloadInvoice = () => {
    onShowToast(`📄 Official tax invoice for order #${order.id} downloaded successfully!`);
  };

  return (
    <div className="order-detail-page container">
      {/* Top Breadcrumb & Actions */}
      <div className="order-detail-topbar">
        <div>
          <button type="button" className="auth-back-btn" onClick={onBackToOrders}>
            &larr; Back to Order History
          </button>
          <h1 className="order-detail-title">
            Order Details <span className="order-detail-id">#{order.id}</span>
          </h1>
          <p className="order-detail-placed">
            Placed on {order.date} • Delivered to <strong>{order.shippingAddress.fullName}</strong>
          </p>
        </div>

        <div className="order-detail-top-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={handleDownloadInvoice}
          >
            Download Invoice
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => onReorder(order.items.map((i) => i.product))}
          >
            <ShoppingBagIcon size={16} />
            <span>Reorder Items</span>
          </button>
        </div>
      </div>

      {/* Shipment Tracker Stepper */}
      <div className="tracking-timeline-card">
        <div className="timeline-header">
          <div>
            <span className="timeline-pre">LIVE DISPATCH TRACKING</span>
            <h3 className="timeline-heading">
              {order.status === 'delivered'
                ? `Package Successfully Delivered on ${order.estimatedDelivery}`
                : `In Transit — Scheduled for ${order.estimatedDelivery}`}
            </h3>
          </div>
          {order.trackingNumber && (
            <div className="timeline-carrier-badge">
              <span>{order.carrier || 'Express Air Courier'}</span>
              <strong>{order.trackingNumber}</strong>
            </div>
          )}
        </div>

        <div className="delivery-progress-stepper">
          {[
            { label: 'Order Placed', time: order.date },
            { label: 'Processing & Packaged', time: 'Completed' },
            { label: 'Shipped with Courier', time: order.carrier || 'In Transit' },
            { label: 'Delivered', time: order.estimatedDelivery },
          ].map((step, idx) => {
            const state = getStepState(idx, order.status);
            return (
              <div key={idx} className={`delivery-step-item ${state}`}>
                <div className="delivery-step-dot">
                  {state === 'completed' ? <CheckIcon size={14} /> : idx + 1}
                </div>
                <div className="delivery-step-text">
                  <span className="step-text-title">{step.label}</span>
                  <span className="step-text-time">{step.time}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two Column Layout: Items + Destination Details */}
      <div className="order-detail-content-grid">
        {/* Left: Purchased Products */}
        <div className="order-items-column">
          <h2 className="detail-section-heading">
            Ordered Items ({order.items.reduce((acc, i) => acc + i.quantity, 0)})
          </h2>

          <div className="detail-items-card">
            {order.items.map(({ product, quantity, selectedColor }) => (
              <div key={product.id} className="detail-product-row">
                <img
                  src={product.image}
                  alt={product.name}
                  className="detail-product-img"
                />
                <div className="detail-product-body">
                  <span className="detail-prod-category">{product.category}</span>
                  <h4 className="detail-prod-name">{product.name}</h4>
                  <div className="detail-prod-options">
                    <span>Qty: <strong>{quantity}</strong></span>
                    {selectedColor && <span>Color: <strong>{selectedColor}</strong></span>}
                    <span>Unit: <strong>${product.price.toFixed(2)}</strong></span>
                  </div>
                </div>
                <div className="detail-prod-pricing">
                  <span className="detail-prod-total">
                    ${(product.price * quantity).toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Shipping Address & Financial Breakdown */}
        <aside className="order-summary-sidebar">
          {/* Shipping destination */}
          <div className="summary-info-block">
            <div className="block-title-row">
              <TruckIcon size={18} className="block-icon" />
              <h4>Shipping Destination</h4>
            </div>
            <p className="block-bold">{order.shippingAddress.fullName}</p>
            <p className="block-text">{order.shippingAddress.street} {order.shippingAddress.apartment}</p>
            <p className="block-text">{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zipCode}</p>
            <p className="block-text">{order.shippingAddress.country}</p>
            <p className="block-contact">Phone: {order.shippingAddress.phone}</p>
          </div>

          {/* Payment Method */}
          <div className="summary-info-block">
            <div className="block-title-row">
              <ShieldCheckIcon size={18} className="block-icon" />
              <h4>Payment Information</h4>
            </div>
            <p className="block-bold">
              {order.paymentMethod === 'credit_card'
                ? `Credit Card (ending in •••• ${order.cardLast4 || '8829'})`
                : order.paymentMethod.toUpperCase()}
            </p>
            {order.paymentTransactionId && (
              <p className="block-contact">Txn ID: {order.paymentTransactionId}</p>
            )}
            <span className="paid-status-chip">✓ Paid in Full</span>
          </div>

          {/* Cost Summary */}
          <div className="summary-info-block pricing-block">
            <h4>Payment Breakdown</h4>
            <div className="price-breakdown-list">
              <div className="breakdown-row">
                <span>Subtotal</span>
                <span>${order.subtotal.toFixed(2)}</span>
              </div>
              {order.discount > 0 && (
                <div className="breakdown-row discount">
                  <span>Promotion Savings</span>
                  <span>-${order.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="breakdown-row">
                <span>Shipping ({order.shippingMethod.toUpperCase()})</span>
                <span>{order.shippingCost === 0 ? 'FREE' : `$${order.shippingCost.toFixed(2)}`}</span>
              </div>
              <div className="breakdown-row grand-total">
                <span>Total Paid</span>
                <span className="total-accent">${order.total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
