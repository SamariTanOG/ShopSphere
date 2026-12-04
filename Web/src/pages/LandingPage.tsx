import React, { useState } from 'react';
import type { Product } from '../types';
import { CATEGORIES, PRODUCTS } from '../data/products';
import { HeroSection } from '../components/landing/HeroSection';
import { FeaturesSection } from '../components/landing/FeaturesSection';
import { DealsBanner } from '../components/landing/DealsBanner';
import { ProductCard } from '../components/landing/ProductCard';
import { TestimonialsSection } from '../components/landing/TestimonialsSection';
import { SparklesIcon } from '../components/common/Icons';

interface LandingPageProps {
  products?: Product[];
  onAddToCart: (product: Product) => void;
  onBuyNow?: (product: Product) => void;
  wishlistIds: string[];
  onToggleWishlist: (product: Product) => void;
  onSelectProduct: (productId: string) => void;
  searchQuery: string;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  products = PRODUCTS,
  onAddToCart,
  onBuyNow,
  wishlistIds,
  onToggleWishlist,
  onSelectProduct,
  searchQuery,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');

  // Filter products by category and search
  const filteredProducts = products.filter((product: Product) => {
    const matchesCategory =
      selectedCategory === 'all' || product.category === selectedCategory;
    const matchesSearch =
      searchQuery.trim() === '' ||
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.description.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  // Sort products
  const sortedProducts = [...filteredProducts].sort((a: Product, b: Product) => {
    if (sortBy === 'price-asc') return a.price - b.price;
    if (sortBy === 'price-desc') return b.price - a.price;
    if (sortBy === 'rating') return b.rating - a.rating;
    return 0;
  });

  const scrollToProducts = () => {
    const el = document.getElementById('featured-products');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToDeals = () => {
    const el = document.getElementById('deals');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="landing-page-root">
      {/* 1. Hero Section */}
      <HeroSection
        onExploreClick={scrollToProducts}
        onDealsClick={scrollToDeals}
        onBuyFeatured={() =>
          products[0] && (onBuyNow ? onBuyNow(products[0]) : onSelectProduct(products[0].id))
        }
        onAddFeaturedToCart={() => products[0] && onAddToCart(products[0])}
      />

      {/* 2. Key Value Propositions */}
      <FeaturesSection />

      {/* 3. Product Catalog Showcase */}
      <section id="featured-products" className="catalog-section">
        <div className="container">
          <div className="catalog-header-wrap">
            <div>
              <span className="section-pill">
                <SparklesIcon size={14} /> Curated Picks
              </span>
              <h2 className="section-title">Explore Trending Essentials</h2>
              <p className="section-subtitle">
                Hand-picked high-demand items backed by our 2-year warranty and fast delivery.
              </p>
            </div>

            {/* Sort Dropdown */}
            <div className="catalog-controls">
              <label htmlFor="sort-select" className="sort-label">Sort By:</label>
              <select
                id="sort-select"
                className="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
              >
                <option value="featured">Featured / Best Match</option>
                <option value="rating">Highest Rated</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Category Filter Chips */}
          <div className="category-chips-list">
            {CATEGORIES.map((cat: { id: string; name: string; icon: string }) => (
              <button
                key={cat.id}
                type="button"
                className={`category-chip ${selectedCategory === cat.id ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat.id)}
              >
                <span className="category-chip-icon">{cat.icon}</span>
                <span className="category-chip-name">{cat.name}</span>
                {selectedCategory === cat.id && (
                  <span className="category-chip-count">({filteredProducts.length})</span>
                )}
              </button>
            ))}
          </div>

          {/* Product Grid */}
          {sortedProducts.length === 0 ? (
            <div className="no-products-found">
              <p className="no-products-emoji">🔍</p>
              <h3>No products found</h3>
              <p>We couldn't find anything matching "{searchQuery}". Try a different keyword or reset filters.</p>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setSelectedCategory('all')}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="product-grid">
              {sortedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAddToCart={onAddToCart}
                  isWishlisted={wishlistIds.includes(product.id)}
                  onToggleWishlist={onToggleWishlist}
                  onSelectProduct={onSelectProduct}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. Deals Countdown Banner */}
      <DealsBanner />

      {/* 5. Customer Reviews / Social Proof */}
      <TestimonialsSection />
    </div>
  );
};
