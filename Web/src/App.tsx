import { useState, useEffect, useCallback } from 'react';
import type { AppPage, AuthMode, CartItem, Order, OrderStatus, Product, User } from './types';
import { PRODUCTS as INITIAL_PRODUCTS } from './data/products';
import { INITIAL_MOCK_ORDERS } from './data/mockOrders';
import { ApiError, api, getStoredToken, setStoredToken } from './services/api';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { WishlistPage } from './pages/WishlistPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderSuccessPage } from './pages/OrderSuccessPage';
import { OrdersPage } from './pages/OrdersPage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { AdminPage } from './pages/AdminPage';
import { CartDrawer } from './components/cart/CartDrawer';
import { CheckIcon } from './components/common/Icons';
import './App.css';

export function AppContent() {
  const [currentPage, setCurrentPage] = useState<AppPage>('landing');
  const [selectedProductId, setSelectedProductId] = useState<string>('prod-1');
  const [selectedOrderId, setSelectedOrderId] = useState<string>('SPH-892410');
  const [authMode, setAuthMode] = useState<AuthMode>('signin');

  // Application Data States
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [orders, setOrders] = useState<Order[]>(INITIAL_MOCK_ORDERS);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const hydrateUserData = useCallback(async (user: User, guestCart: CartItem[] = []) => {
    try {
      // Push any guest cart items into server cart on sign-in
      if (guestCart.length > 0) {
        for (const item of guestCart) {
          await api.addToCart(item.product, item.quantity, item.selectedColor);
        }
      }

      const [wishlistRes, cartRes, ordersRes] = await Promise.all([
        api.getWishlist().catch(() => null),
        api.getCart().catch(() => null),
        (user.role === 'admin' ? api.getAdminOrders() : api.getOrders()).catch(() => null),
      ]);

      if (wishlistRes) setWishlistIds(wishlistRes.product_ids);
      if (cartRes) setCartItems(cartRes);
      if (ordersRes) {
        setOrders(ordersRes);
        if (ordersRes.length > 0) setSelectedOrderId(ordersRes[0].id);
      }
    } catch {
      // Keep local state if a downstream microservice is offline
    }
  }, []);

  // Load products & restore JWT session on initial mount
  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      try {
        const liveProducts = await api.getProducts();
        if (active && liveProducts.length > 0) {
          setProducts(liveProducts);
        }
      } catch {
        // Fallback to INITIAL_PRODUCTS if API Gateway is offline
      }

      const token = getStoredToken();
      if (token) {
        try {
          const user = await api.getMe();
          if (active) {
            setCurrentUser(user);
            await hydrateUserData(user);
          }
        } catch {
          setStoredToken(null);
        }
      }
    };

    bootstrap();
    return () => {
      active = false;
    };
  }, [hydrateUserData]);

  // Parse and synchronize with standard browser URL pathnames (HTML5 History API)
  useEffect(() => {
    const parseRoute = (pathname: string) => {
      const path = pathname.replace(/\/+$/, '') || '/';

      if (path.startsWith('/product/')) {
        const id = path.replace('/product/', '').split('/')[0];
        if (id) {
          setSelectedProductId(id);
          setCurrentPage('product-detail');
        } else {
          setCurrentPage('landing');
        }
      } else if (path.startsWith('/orders/')) {
        const orderId = path.replace('/orders/', '').split('/')[0];
        if (orderId) {
          setSelectedOrderId(orderId);
          setCurrentPage('order-detail');
        } else {
          setCurrentPage('orders');
        }
      } else if (path === '/orders') {
        setCurrentPage('orders');
      } else if (path === '/admin') {
        setCurrentPage('admin');
      } else if (path === '/wishlist') {
        setCurrentPage('wishlist');
      } else if (path === '/checkout') {
        setCurrentPage('checkout');
      } else if (path === '/auth') {
        setCurrentPage('auth');
      } else if (path === '/order-success') {
        setCurrentPage('order-success');
      } else {
        setCurrentPage('landing');
      }
    };

    const handleLocationChange = () => {
      if (window.location.hash && window.location.hash.startsWith('#/')) {
        const cleanPath = window.location.hash.replace('#', '');
        window.history.replaceState({}, '', cleanPath);
        parseRoute(cleanPath);
        return;
      }
      parseRoute(window.location.pathname);
    };

    handleLocationChange();
    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  const navigateTo = (page: AppPage, paramId?: string) => {
    let targetPath = '/';

    if (page === 'product-detail') {
      const id = paramId || selectedProductId;
      setSelectedProductId(id);
      targetPath = `/product/${id}`;
    } else if (page === 'order-detail') {
      const oId = paramId || selectedOrderId;
      setSelectedOrderId(oId);
      targetPath = `/orders/${oId}`;
    } else if (page === 'landing') {
      targetPath = '/';
    } else {
      targetPath = `/${page}`;
    }

    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = async (product: Product, quantity = 1, color?: string) => {
    if (currentUser && getStoredToken()) {
      try {
        const updatedCart = await api.addToCart(product, quantity, color);
        setCartItems(updatedCart);
        showToast(`Added ${quantity}x "${product.name.slice(0, 22)}..." to cart!`);
        return;
      } catch {
        // Fallback to local state
      }
    }

    setCartItems((prev) => {
      const existing = prev.find(
        (item) => item.product.id === product.id && item.selectedColor === color
      );
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id && item.selectedColor === color
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity, selectedColor: color }];
    });
    showToast(`Added ${quantity}x "${product.name.slice(0, 22)}..." to cart!`);
  };

  const handleBuyNow = async (product: Product, quantity = 1, color?: string) => {
    await handleAddToCart(product, quantity, color);
    navigateTo('checkout');
  };

  const handleUpdateQuantity = async (productId: string, delta: number) => {
    const targetItem = cartItems.find((i) => i.product.id === productId);
    if (!targetItem) return;
    const newQty = targetItem.quantity + delta;

    if (currentUser && getStoredToken()) {
      try {
        const updated = await api.updateCartItem(productId, Math.max(0, newQty), targetItem.selectedColor);
        setCartItems(updated);
        return;
      } catch {
        // Fallback to local update
      }
    }

    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const handleRemoveFromCart = async (productId: string) => {
    if (currentUser && getStoredToken()) {
      try {
        const updated = await api.removeCartItem(productId);
        setCartItems(updated);
        showToast('Item removed from cart.');
        return;
      } catch {
        // Fallback
      }
    }

    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
    showToast('Item removed from cart.');
  };

  const handleToggleWishlist = async (product: Product) => {
    if (!currentUser || !getStoredToken()) {
      showToast('Please sign in to save items to your wishlist.');
      setAuthMode('signin');
      navigateTo('auth');
      return;
    }

    try {
      const res = await api.toggleWishlist(product.id);
      setWishlistIds((prev) =>
        res.wishlisted
          ? prev.includes(product.id)
            ? prev
            : [...prev, product.id]
          : prev.filter((id) => id !== product.id)
      );
      showToast(
        res.wishlisted
          ? `Added "${product.name.slice(0, 20)}..." to wishlist! ❤️`
          : 'Removed from wishlist.'
      );
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to update wishlist.');
    }
  };

  const handleMoveAllWishlistToCart = async () => {
    const itemsToAdd = products.filter((p) => wishlistIds.includes(p.id));
    for (const p of itemsToAdd) {
      await handleAddToCart(p, 1);
    }
    showToast(`Moved ${itemsToAdd.length} items to your shopping cart! 🛒`);
    setIsCartOpen(true);
  };

  const handleAuthSuccess = async (user: User) => {
    const guestCart = [...cartItems];
    setCurrentUser(user);
    await hydrateUserData(user, guestCart);

    if (user.role === 'admin') {
      navigateTo('admin');
      showToast(`Welcome back, Administrator ${user.name}!`);
    } else {
      navigateTo('landing');
      showToast(`Welcome back, ${user.name}!`);
    }
  };

  const handleLogout = () => {
    setStoredToken(null);
    setCurrentUser(null);
    setWishlistIds([]);
    setOrders([]);
    navigateTo('landing');
    showToast('You have been signed out successfully.');
  };

  const handleOrderCompleted = (order: Order) => {
    setLastOrder(order);
    setOrders((prev) => [order, ...prev]);
    setCartItems([]);
    navigateTo('order-success');
    showToast(`🎉 Order #${order.id} placed successfully!`);
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    try {
      const updated = await api.updateOrderStatus(orderId, newStatus);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to update order status.');
    }
  };

  const handleAddProduct = async (payload: {
    name: string;
    category: string;
    price: number;
    stockCount: number;
    image: string;
    description: string;
  }) => {
    try {
      const created = await api.createProduct(payload);
      setProducts((prev) => [created, ...prev]);
      showToast(`Product "${created.name}" created successfully!`);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to create product.');
    }
  };

  const handleUpdateProductStock = async (productId: string, stock: number) => {
    try {
      const updated = await api.updateProductStock(productId, stock);
      setProducts((prev) => prev.map((p) => (p.id === productId ? updated : p)));
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to update stock.');
    }
  };

  const handleLoginAsAdminDemo = async () => {
    try {
      const res = await api.signIn('admin@shopsphere.io', 'AdminSphere2026!');
      setCurrentUser(res.user);
      await hydrateUserData(res.user);
      navigateTo('admin');
      showToast('Signed in with Administrator credentials!');
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'Could not reach API Gateway at http://127.0.0.1:8000.'
      );
    }
  };

  const currentOrder = orders.find((o) => o.id === selectedOrderId) || orders[0];
  const totalCartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const showHeader = currentPage !== 'auth';

  return (
    <div className="app-container">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="app-toast">
          <CheckIcon size={18} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Navbar */}
      {showHeader && (
        <Navbar
          currentPage={currentPage}
          onNavigate={(page) => {
            if (page === 'auth') setAuthMode('signin');
            navigateTo(page);
          }}
          cartCount={totalCartCount}
          wishlistCount={wishlistIds.length}
          onOpenCart={() => setIsCartOpen(true)}
          currentUser={currentUser}
          onLogout={handleLogout}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
      )}

      {/* Page Routing Switcher */}
      <main className="main-content">
        {currentPage === 'landing' && (
          <LandingPage
            products={products}
            onAddToCart={(prod) => handleAddToCart(prod, 1)}
            onBuyNow={(prod) => handleBuyNow(prod, 1)}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onSelectProduct={(id) => navigateTo('product-detail', id)}
            searchQuery={searchQuery}
          />
        )}

        {currentPage === 'wishlist' && (
          <WishlistPage
            products={products}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={(prod) => handleAddToCart(prod, 1)}
            onMoveAllToCart={handleMoveAllWishlistToCart}
            onSelectProduct={(id) => navigateTo('product-detail', id)}
            onBackToShop={() => navigateTo('landing')}
          />
        )}

        {currentPage === 'product-detail' && (
          <ProductDetailPage
            products={products}
            productId={selectedProductId}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            isWishlisted={wishlistIds.includes(selectedProductId)}
            onToggleWishlist={handleToggleWishlist}
            onSelectProduct={(id) => navigateTo('product-detail', id)}
            onBackToShop={() => navigateTo('landing')}
          />
        )}

        {currentPage === 'checkout' && (
          <CheckoutPage
            items={cartItems}
            currentUser={currentUser}
            onOrderComplete={handleOrderCompleted}
            onRemoveItem={handleRemoveFromCart}
            onBackToCart={() => setIsCartOpen(true)}
            onBackToShop={() => navigateTo('landing')}
            onNavigateToAuth={() => {
              setAuthMode('signin');
              navigateTo('auth');
            }}
            onLogout={handleLogout}
          />
        )}

        {currentPage === 'order-success' && lastOrder && (
          <OrderSuccessPage
            order={lastOrder}
            onContinueShopping={() => navigateTo('landing')}
          />
        )}

        {currentPage === 'orders' && (
          <OrdersPage
            orders={orders}
            currentUser={currentUser}
            onSelectOrder={(id) => navigateTo('order-detail', id)}
            onReorder={async (prods) => {
              for (const p of prods) {
                await handleAddToCart(p, 1);
              }
              setIsCartOpen(true);
            }}
            onNavigateToAuth={() => {
              setAuthMode('signin');
              navigateTo('auth');
            }}
            onBackToShop={() => navigateTo('landing')}
          />
        )}

        {currentPage === 'order-detail' && (
          <OrderDetailPage
            order={currentOrder}
            currentUser={currentUser}
            onBackToOrders={() => navigateTo('orders')}
            onReorder={async (prods) => {
              for (const p of prods) {
                await handleAddToCart(p, 1);
              }
              setIsCartOpen(true);
            }}
            onNavigateToAuth={() => {
              setAuthMode('signin');
              navigateTo('auth');
            }}
            onBackToShop={() => navigateTo('landing')}
            onShowToast={showToast}
          />
        )}

        {currentPage === 'admin' && (
          <AdminPage
            currentUser={currentUser}
            products={products}
            orders={orders}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onAddProduct={handleAddProduct}
            onUpdateProductStock={handleUpdateProductStock}
            onLoginAsAdminDemo={handleLoginAsAdminDemo}
            onBackToShop={() => navigateTo('landing')}
            onShowToast={showToast}
          />
        )}

        {currentPage === 'auth' && (
          <AuthPage
            initialMode={authMode}
            onSuccess={handleAuthSuccess}
            onBackToShop={() => navigateTo('landing')}
          />
        )}
      </main>

      {/* Footer on public customer views */}
      {(currentPage === 'landing' ||
        currentPage === 'wishlist' ||
        currentPage === 'product-detail' ||
        currentPage === 'orders' ||
        currentPage === 'order-detail') && <Footer />}

      {/* Shopping Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveFromCart}
        onCheckout={() => {
          setIsCartOpen(false);
          navigateTo('checkout');
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}
