import React, { useState } from 'react';
import type { Order, OrderStatus, Product, User } from '../types';
import {
  ShoppingBagIcon,
  TruckIcon,
  CheckIcon,
  ArrowRightIcon,
  LockIcon
} from '../components/common/Icons';

interface OrdersPageProps {
  orders: Order[];
  currentUser: User | null;
  onSelectOrder: (orderId: string) => void;
  onReorder: (products: Product[]) => void;
  onNavigateToAuth: () => void;
  onBackToShop: () => void;
}

export const OrdersPage: React.FC<OrdersPageProps> = ({
  orders,
  currentUser,
  onSelectOrder,
  onReorder,
  onNavigateToAuth,
  onBackToShop,
}) => {
  const [filterStatus, setFilterStatus] = useState<string>('all');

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
            Please sign in to view your order history, delivery tracking, and purchase receipts.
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

  const filteredOrders = orders.filter((order) => {
    if (filterStatus === 'all') return true;
    return order.status === filterStatus;
  });

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'delivered':
        return <span className="status-badge delivered"><CheckIcon size={12} /> Delivered</span>;
      case 'shipped':
        return <span className="status-badge shipped"><TruckIcon size={12} /> Shipped / In Transit</span>;
      case 'processing':
        return <span className="status-badge processing"><span className="status-dot-pulse"></span> Processing</span>;
      case 'cancelled':
        return <span className="status-badge cancelled">Cancelled</span>;
      default:
        return null;
    }
  };

  return (
    <div className="orders-page container">
      {/* Header */}
      <div className="orders-page-header">
        <div>
          <button type="button" className="auth-back-btn" onClick={onBackToShop}>
            &larr; Back to Shop
          </button>
          <h1 className="orders-page-title">My Purchase History</h1>
          <p className="orders-page-subtitle">
            Manage your purchases, real-time tracking, and invoices for <strong>{currentUser.email}</strong>.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="order-filters-nav">
          {['all', 'processing', 'shipped', 'delivered'].map((status) => (
            <button
              key={status}
              type="button"
              className={`order-filter-chip ${filterStatus === status ? 'active' : ''}`}
              onClick={() => setFilterStatus(status)}
            >
              {status === 'all' ? 'All Orders' : status.charAt(0).toUpperCase() + status.slice(1)}
              <span className="chip-count">
                ({status === 'all' ? orders.length : orders.filter((o) => o.status === status).length})
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="orders-empty-card">
          <div className="orders-empty-icon">📦</div>
          <h3>No orders found</h3>
          <p>
            {filterStatus === 'all'
              ? "You haven't placed any orders yet. Discover our curated collection today!"
              : `You don't have any orders with status "${filterStatus}".`}
          </p>
          <button type="button" className="btn-primary" onClick={onBackToShop}>
            <ShoppingBagIcon size={18} />
            <span>Start Shopping</span>
          </button>
        </div>
      ) : (
        <div className="orders-list">
          {filteredOrders.map((order) => (
            <article key={order.id} className="order-history-card">
              {/* Order Card Header */}
              <div className="order-card-header">
                <div className="order-header-meta">
                  <div className="order-meta-unit">
                    <span className="order-label">ORDER PLACED</span>
                    <span className="order-val">{order.date}</span>
                  </div>
                  <div className="order-meta-unit">
                    <span className="order-label">TOTAL AMOUNT</span>
                    <span className="order-val">${order.total.toFixed(2)}</span>
                  </div>
                  <div className="order-meta-unit">
                    <span className="order-label">DISPATCHED TO</span>
                    <span className="order-val">{order.shippingAddress.fullName}</span>
                  </div>
                </div>

                <div className="order-header-right">
                  <span className="order-id-label">ORDER #{order.id}</span>
                  {getStatusBadge(order.status)}
                </div>
              </div>

              {/* Order Tracking / Delivery Banner */}
              <div className="order-delivery-bar">
                <div className="delivery-bar-info">
                  <TruckIcon size={18} className="delivery-icon" />
                  <span>
                    {order.status === 'delivered'
                      ? `Delivered on ${order.estimatedDelivery}`
                      : `Estimated arrival by ${order.estimatedDelivery} via ${order.carrier || 'Express Carrier'}`}
                  </span>
                </div>
                {order.trackingNumber && (
                  <span className="tracking-number-chip">
                    Tracking: <strong>{order.trackingNumber}</strong>
                  </span>
                )}
              </div>

              {/* Ordered Items Preview */}
              <div className="order-card-items">
                {order.items.map(({ product, quantity, selectedColor }) => (
                  <div key={product.id} className="order-item-snapshot">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="order-snapshot-img"
                    />
                    <div className="order-snapshot-details">
                      <h4
                        className="order-item-title-link"
                        onClick={() => onSelectOrder(order.id)}
                      >
                        {product.name}
                      </h4>
                      <p className="order-snapshot-sub">
                        Qty: {quantity} {selectedColor && `• Color: ${selectedColor}`} • ${(product.price * quantity).toFixed(2)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Order Card Actions */}
              <div className="order-card-actions">
                <button
                  type="button"
                  className="btn-primary-sm"
                  onClick={() => onSelectOrder(order.id)}
                >
                  View Order Details & Invoice
                </button>

                <button
                  type="button"
                  className="btn-ghost-sm"
                  onClick={() => onReorder(order.items.map((i) => i.product))}
                >
                  Buy Again
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
