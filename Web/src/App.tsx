import { useState, useEffect } from 'react';
import type { AppPage, AuthMode, CartItem, Order, Product, User } from './types';
import { PRODUCTS } from './data/products';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { WishlistPage } from './pages/WishlistPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderSuccessPage } from './pages/OrderSuccessPage';
import { CartDrawer } from './components/cart/CartDrawer';
import { CheckIcon } from './components/common/Icons';
import './App.css';

export function AppContent() {
  const [currentPage, setCurrentPage] = useState<AppPage>('landing');
  const [selectedProductId, setSelectedProductId] = useState<string>('prod-1');
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [lastOrder, setLastOrder] = useState<Order | null>(null);

  const [cartItems, setCartItems] = useState<CartItem[]>([
    {
      product: {
        id: 'prod-1',
        name: 'AeroPulse Wireless Noise-Cancelling Headphones',
        category: 'electronics',
        price: 199.99,
        originalPrice: 279.99,
        rating: 4.9,
        reviewsCount: 1420,
        image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
        tag: 'Bestseller',
        inStock: true,
        stockCount: 14,
        description: 'Immersive spatial audio with active noise-cancellation.',
      },
      quantity: 1,
      selectedColor: 'Midnight Black',
    },
  ]);

  const [wishlistIds, setWishlistIds] = useState<string[]>(['prod-2', 'prod-7']);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync with browser standard URL pathname (HTML5 History API)
  useEffect(() => {
    const parseRoute = (pathname: string) => {
      // Normalize pathname
      const path = pathname.replace(/\/+$/, '') || '/';

      if (path.startsWith('/product/')) {
        const id = path.replace('/product/', '').split('/')[0];
        if (id) {
          setSelectedProductId(id);
          setCurrentPage('product-detail');
        } else {
          setCurrentPage('landing');
        }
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
      // Clean up legacy hash if present (e.g. #/wishlist -> /wishlist)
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

  const navigateTo = (page: AppPage, productId?: string) => {
    let targetPath = '/';
    if (page === 'product-detail' && productId) {
      targetPath = `/product/${productId}`;
      setSelectedProductId(productId);
    } else if (page === 'landing') {
      targetPath = '/';
    } else {
      targetPath = `/${page}`;
    }

    // Only push if path changed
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
    }, 3000);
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
    const itemsToAdd = PRODUCTS.filter((p) => wishlistIds.includes(p.id));
    itemsToAdd.forEach((p) => {
      handleAddToCart(p, 1);
    });
    showToast(`Moved ${itemsToAdd.length} items to your shopping cart! 🛒`);
    setIsCartOpen(true);
  };

  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
    navigateTo('landing');
    showToast(`Welcome, ${user.name}! You are now signed in.`);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    showToast('You have been signed out successfully.');
  };

  const handleOrderCompleted = (order: Order) => {
    setLastOrder(order);
    setCartItems([]);
    navigateTo('order-success');
    showToast(`🎉 Order #${order.id} placed successfully!`);
  };

  const totalCartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  // Determine if header should be displayed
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
            onBackToCart={() => setIsCartOpen(true)}
            onBackToShop={() => navigateTo('landing')}
          />
        )}

        {currentPage === 'order-success' && lastOrder && (
          <OrderSuccessPage
            order={lastOrder}
            onContinueShopping={() => navigateTo('landing')}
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

      {/* Footer (shown on landing, wishlist, and product detail) */}
      {(currentPage === 'landing' || currentPage === 'wishlist' || currentPage === 'product-detail') && (
        <Footer />
      )}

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
