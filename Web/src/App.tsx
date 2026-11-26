import { useState, useEffect } from 'react';
import type { AppPage, AuthMode, CartItem, Order, OrderStatus, Product, User } from './types';
import { PRODUCTS as INITIAL_PRODUCTS } from './data/products';
import { INITIAL_MOCK_ORDERS } from './data/mockOrders';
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

  // Default demo user (Customer)
  const [currentUser, setCurrentUser] = useState<User | null>({
    id: 'user-default-1',
    name: 'Alex Morgan',
    email: 'alex.morgan@shopsphere.io',
    role: 'customer',
  });

  const [cartItems, setCartItems] = useState<CartItem[]>([
    {
      product: INITIAL_PRODUCTS[0],
      quantity: 1,
      selectedColor: 'Midnight Black',
    },
  ]);

  const [wishlistIds, setWishlistIds] = useState<string[]>(['prod-2', 'prod-7']);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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
      // Clean up legacy hash if present (e.g. #/orders -> /orders)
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

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const handleAddToCart = (product: Product, quantity = 1, color?: string) => {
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

  const handleBuyNow = (product: Product, quantity = 1, color?: string) => {
    handleAddToCart(product, quantity, color);
    navigateTo('checkout');
  };

  const handleUpdateQuantity = (productId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const handleRemoveFromCart = (productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
    showToast('Item removed from cart.');
  };

  const handleToggleWishlist = (product: Product) => {
    setWishlistIds((prev) => {
      if (prev.includes(product.id)) {
        showToast(`Removed from wishlist.`);
        return prev.filter((id) => id !== product.id);
      } else {
        showToast(`Added "${product.name.slice(0, 20)}..." to wishlist! ❤️`);
        return [...prev, product.id];
      }
    });
  };

  const handleMoveAllWishlistToCart = () => {
    const itemsToAdd = products.filter((p) => wishlistIds.includes(p.id));
    itemsToAdd.forEach((p) => {
      handleAddToCart(p, 1);
    });
    showToast(`Moved ${itemsToAdd.length} items to your shopping cart! 🛒`);
    setIsCartOpen(true);
  };

  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
    if (user.role === 'admin') {
      navigateTo('admin');
      showToast(`Welcome back, Administrator ${user.name}!`);
    } else {
      navigateTo('landing');
      showToast(`Welcome back, ${user.name}!`);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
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

  const handleUpdateOrderStatus = (orderId: string, newStatus: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
    );
  };

  const handleAddProduct = (newProd: Product) => {
    setProducts((prev) => [newProd, ...prev]);
  };

  const handleUpdateProductStock = (productId: string, stock: number) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId ? { ...p, stockCount: stock, inStock: stock > 0 } : p
      )
    );
  };

  const handleLoginAsAdminDemo = () => {
    const adminUser: User = {
      id: 'admin-1',
      name: 'SuperAdmin',
      email: 'admin@shopsphere.io',
      role: 'admin',
    };
    setCurrentUser(adminUser);
    navigateTo('admin');
    showToast('Signed in with Administrator credentials!');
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
            onReorder={(prods) => {
              prods.forEach((p) => handleAddToCart(p, 1));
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
            onReorder={(prods) => {
              prods.forEach((p) => handleAddToCart(p, 1));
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
