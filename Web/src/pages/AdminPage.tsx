import React, { useState } from 'react';
import type { Order, OrderStatus, Product, User } from '../types';
import {
  LockIcon,
  TruckIcon,
  XIcon,
  SparklesIcon
} from '../components/common/Icons';

interface AdminPageProps {
  currentUser: User | null;
  products: Product[];
  orders: Order[];
  onUpdateOrderStatus: (orderId: string, newStatus: OrderStatus) => void;
  onAddProduct: (product: Product) => void;
  onUpdateProductStock: (productId: string, stock: number) => void;
  onLoginAsAdminDemo: () => void;
  onBackToShop: () => void;
  onShowToast: (msg: string) => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  currentUser,
  products,
  orders,
  onUpdateOrderStatus,
  onAddProduct,
  onUpdateProductStock,
  onLoginAsAdminDemo,
  onBackToShop,
  onShowToast,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'orders'>('overview');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // New product form state
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('electronics');
  const [newPrice, setNewPrice] = useState('');
  const [newStock, setNewStock] = useState('15');
  const [newImage, setNewImage] = useState(
    'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=800&q=80'
  );
  const [newDescription, setNewDescription] = useState('');

  // Route Protection Gate: User must be signed in with 'admin' role
  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="protected-gate-container container">
        <div className="protected-gate-card fade-in">
          <div className="protected-icon-badge admin-badge">
            <LockIcon size={32} />
          </div>
          <h2 className="protected-title">ShopSphere Admin Portal</h2>
          <p className="protected-desc">
            Restricted administrative area. You must be authenticated with an Administrator role to manage store inventory, customer orders, and analytics.
          </p>

          <div className="protected-actions">
            <button
              type="button"
              className="btn-primary"
              onClick={onLoginAsAdminDemo}
            >
              <span>⚡ Authenticate as Admin (Demo)</span>
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={onBackToShop}
            >
              Back to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Calculate metrics
  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
  const pendingOrdersCount = orders.filter((o) => o.status === 'processing').length;

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPrice.trim()) {
      onShowToast('Please fill out product name and price.');
      return;
    }

    const priceNum = parseFloat(newPrice);
    const stockNum = parseInt(newStock, 10) || 10;

    const created: Product = {
      id: `prod-${Date.now()}`,
      name: newName.trim(),
      category: newCategory,
      price: priceNum,
      originalPrice: priceNum * 1.25,
      rating: 5.0,
      reviewsCount: 1,
      image: newImage.trim(),
      inStock: stockNum > 0,
      stockCount: stockNum,
      tag: 'New Arrival',
      description: newDescription.trim() || 'Curated high-performance lifestyle essential.',
    };

    onAddProduct(created);
    onShowToast(`Product "${created.name}" created successfully!`);
    setIsAddModalOpen(false);
    setNewName('');
    setNewPrice('');
    setNewDescription('');
  };

  return (
    <div className="admin-page container">
      {/* Admin Top Header */}
      <div className="admin-header">
        <div>
          <span className="admin-pill">
            <SparklesIcon size={14} /> ShopSphere Central Hub
          </span>
          <h1 className="admin-title">Merchant Management Portal</h1>
          <p className="admin-sub">
            Logged in as <strong>{currentUser.name}</strong> ({currentUser.email}) • Role: <span className="admin-role-tag">SuperAdmin</span>
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={onBackToShop}
          >
            Preview Storefront
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setIsAddModalOpen(true)}
          >
            + Add New Product
          </button>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="admin-tabs-bar">
        <button
          type="button"
          className={`admin-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          📊 Store Overview & Metrics
        </button>
        <button
          type="button"
          className={`admin-tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          📦 Orders Management ({orders.length})
        </button>
        <button
          type="button"
          className={`admin-tab-btn ${activeTab === 'products' ? 'active' : ''}`}
          onClick={() => setActiveTab('products')}
        >
          🏷️ Inventory & Products ({products.length})
        </button>
      </div>

      {/* TAB 1: Overview */}
      {activeTab === 'overview' && (
        <div className="admin-overview-section fade-in">
          {/* 4 Metric Cards */}
          <div className="admin-metrics-grid">
            <div className="metric-card">
              <span className="metric-label">TOTAL STORE REVENUE</span>
              <h3 className="metric-value">${(totalRevenue + 45200).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
              <span className="metric-trend positive">↑ 18.4% vs last month</span>
            </div>

            <div className="metric-card">
              <span className="metric-label">TOTAL ORDERS PLACED</span>
              <h3 className="metric-value">{orders.length + 184}</h3>
              <span className="metric-trend positive">↑ 12.2% healthy conversion</span>
            </div>

            <div className="metric-card">
              <span className="metric-label">PENDING FULFILLMENT</span>
              <h3 className="metric-value">{pendingOrdersCount}</h3>
              <span className="metric-trend highlight">Requires courier dispatch</span>
            </div>

            <div className="metric-card">
              <span className="metric-label">CATALOG PRODUCTS</span>
              <h3 className="metric-value">{products.length}</h3>
              <span className="metric-trend neutral">All active & synchronized</span>
            </div>
          </div>

          {/* Recent Orders Snapshot in Overview */}
          <div className="admin-card-section">
            <div className="section-title-row">
              <h3>Recent Store Activity</h3>
              <button
                type="button"
                className="section-action-btn"
                onClick={() => setActiveTab('orders')}
              >
                View All Orders &rarr;
              </button>
            </div>

            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.slice(0, 5).map((order) => (
                    <tr key={order.id}>
                      <td className="code-font">#{order.id}</td>
                      <td>{order.shippingAddress.fullName}</td>
                      <td>{order.date}</td>
                      <td><strong>${order.total.toFixed(2)}</strong></td>
                      <td>
                        <span className={`status-pill ${order.status}`}>
                          {order.status.toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="table-btn"
                          onClick={() => setActiveTab('orders')}
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Orders Management */}
      {activeTab === 'orders' && (
        <div className="admin-orders-section fade-in">
          <div className="admin-card-section">
            <div className="section-title-row">
              <div>
                <h3>Customer Orders Management</h3>
                <p className="table-sub">
                  Update fulfillment statuses, assign couriers, and inspect customer delivery addresses.
                </p>
              </div>
            </div>

            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer Details</th>
                    <th>Items</th>
                    <th>Carrier / Tracking</th>
                    <th>Total</th>
                    <th>Change Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td className="code-font">
                        <strong>#{order.id}</strong>
                        <span className="table-cell-sub">{order.date}</span>
                      </td>
                      <td>
                        <strong>{order.shippingAddress.fullName}</strong>
                        <span className="table-cell-sub">{order.shippingAddress.city}, {order.shippingAddress.country}</span>
                      </td>
                      <td>
                        <span>{order.items.reduce((a, b) => a + b.quantity, 0)} item(s)</span>
                        <span className="table-cell-sub">{order.items[0]?.product.name.slice(0, 20)}...</span>
                      </td>
                      <td>
                        <div className="table-carrier-wrap">
                          <TruckIcon size={14} />
                          <span>{order.carrier || 'Express Air'}</span>
                        </div>
                        <span className="table-cell-sub">{order.trackingNumber || 'Pending'}</span>
                      </td>
                      <td>
                        <strong>${order.total.toFixed(2)}</strong>
                        <span className="table-cell-sub">{order.paymentMethod.toUpperCase()}</span>
                      </td>
                      <td>
                        <select
                          className="status-selector"
                          value={order.status}
                          onChange={(e) => {
                            onUpdateOrderStatus(order.id, e.target.value as OrderStatus);
                            onShowToast(`Order #${order.id} status updated to ${e.target.value}!`);
                          }}
                        >
                          <option value="processing">Processing</option>
                          <option value="shipped">Shipped / In Transit</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Inventory & Products Management */}
      {activeTab === 'products' && (
        <div className="admin-products-section fade-in">
          <div className="admin-card-section">
            <div className="section-title-row">
              <div>
                <h3>Store Catalog & Stock Levels</h3>
                <p className="table-sub">Adjust live stock counters, check categories, and publish merchandise.</p>
              </div>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setIsAddModalOpen(true)}
              >
                + New Product
              </button>
            </div>

            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock Units</th>
                    <th>Status</th>
                    <th>Update Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td className="product-cell">
                        <img src={product.image} alt={product.name} className="product-table-thumb" />
                        <div>
                          <strong>{product.name}</strong>
                          <span className="table-cell-sub">ID: {product.id}</span>
                        </div>
                      </td>
                      <td><span className="category-pill-sm">{product.category}</span></td>
                      <td><strong>${product.price.toFixed(2)}</strong></td>
                      <td>
                        <span className={`stock-counter-badge ${((product.stockCount || 10) < 5) ? 'low' : ''}`}>
                          {product.stockCount || 10} units
                        </span>
                      </td>
                      <td>
                        {product.inStock ? (
                          <span className="status-pill delivered">In Stock</span>
                        ) : (
                          <span className="status-pill cancelled">Sold Out</span>
                        )}
                      </td>
                      <td>
                        <div className="stock-quick-actions">
                          <button
                            type="button"
                            className="stock-adjust-btn"
                            onClick={() => {
                              const curr = product.stockCount || 10;
                              if (curr > 0) {
                                onUpdateProductStock(product.id, curr - 1);
                              }
                            }}
                          >
                            -
                          </button>
                          <span className="stock-num">{product.stockCount || 10}</span>
                          <button
                            type="button"
                            className="stock-adjust-btn"
                            onClick={() => {
                              const curr = product.stockCount || 10;
                              onUpdateProductStock(product.id, curr + 5);
                              onShowToast(`Added +5 stock to ${product.name.slice(0, 18)}...`);
                            }}
                          >
                            +5
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add Product Modal */}
      {isAddModalOpen && (
        <div className="modal-overlay" onClick={() => setIsAddModalOpen(false)}>
          <div className="modal-card admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-row">
              <h3>Add New Product to Catalog</h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => setIsAddModalOpen(false)}
              >
                <XIcon size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="admin-add-form">
              <div className="form-group">
                <label>Product Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Studio Pro Spatial Earphones"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                />
              </div>

              <div className="form-row two-cols">
                <div className="form-group">
                  <label>Category *</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="checkout-select"
                  >
                    <option value="electronics">Electronics</option>
                    <option value="fashion">Fashion & Apparel</option>
                    <option value="home">Home & Living</option>
                    <option value="accessories">Accessories</option>
                    <option value="wellness">Beauty & Wellness</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Price ($ USD) *</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="149.99"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-row two-cols">
                <div className="form-group">
                  <label>Initial Stock Units *</label>
                  <input
                    type="number"
                    value={newStock}
                    onChange={(e) => setNewStock(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Product Photo URL</label>
                  <input
                    type="url"
                    value={newImage}
                    onChange={(e) => setNewImage(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Short Description</label>
                <textarea
                  rows={3}
                  placeholder="Enter details, engineering highlights, and materials..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsAddModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Publish to Catalog
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
