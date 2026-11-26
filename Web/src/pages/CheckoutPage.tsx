import React, { useState } from 'react';
import type { CartItem, Order, PaymentMethod, ShippingAddress, ShippingMethod, User } from '../types';
import {
  LockIcon,
  CheckIcon,
  TruckIcon,
  ShieldCheckIcon,
  ArrowRightIcon
} from '../components/common/Icons';

interface CheckoutPageProps {
  items: CartItem[];
  currentUser: User | null;
  onOrderComplete: (order: Order) => void;
  onBackToCart: () => void;
  onBackToShop: () => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  items,
  currentUser,
  onOrderComplete,
  onBackToShop,
}) => {
  // Stepper state: 1 = Shipping, 2 = Payment, 3 = Review
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Shipping Form State - starts empty so clean placeholder examples are displayed
  const [shippingAddress, setShippingAddress] = useState<ShippingAddress>({
    fullName: currentUser?.name || '',
    email: currentUser?.email || '',
    phone: '',
    street: '',
    apartment: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'United States',
  });

  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('standard');

  // Payment Form State - starts empty so clean placeholder examples are displayed
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('credit_card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState(currentUser?.name || '');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);

  // Promo Code State
  const [promoCode, setPromoCode] = useState('');
  const [appliedDiscountRate, setAppliedDiscountRate] = useState(0); // 0.20 for 20%
  const [promoMessage, setPromoMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // UI state
  const [isProcessing, setIsProcessing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Calculations
  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const shippingCost =
    shippingMethod === 'standard' ? 0 : shippingMethod === 'express' ? 9.99 : 19.99;

  const discount = subtotal * appliedDiscountRate;
  const taxableAmount = Math.max(0, subtotal - discount);
  const estimatedTax = taxableAmount * 0.08; // 8% estimated tax
  const total = taxableAmount + shippingCost + estimatedTax;

  // Quick fill sample data
  const handleQuickFillAddress = () => {
    setShippingAddress({
      fullName: 'Elena Rostova',
      email: 'elena.rostova@gmail.com',
      phone: '+1 (415) 890-1234',
      street: '100 Montgomery Street',
      apartment: 'Floor 18',
      city: 'San Francisco',
      state: 'CA',
      zipCode: '94104',
      country: 'United States',
    });
    setErrors({});
  };

  const handleQuickFillCard = () => {
    setCardNumber('4000 1234 5678 9010');
    setCardHolder('Elena Rostova');
    setCardExpiry('12/29');
    setCardCvv('789');
  };

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (promoCode.trim().toUpperCase() === 'SPHERE20') {
      setAppliedDiscountRate(0.20);
      setPromoMessage({ text: 'Coupon SPHERE20 applied! 20% savings.', type: 'success' });
    } else if (promoCode.trim().toUpperCase() === 'LAUNCH15') {
      setAppliedDiscountRate(0.15);
      setPromoMessage({ text: 'Coupon LAUNCH15 applied! 15% savings.', type: 'success' });
    } else {
      setPromoMessage({ text: 'Invalid promo code. Try SPHERE20', type: 'error' });
    }
  };

  const validateShipping = () => {
    const newErrors: Record<string, string> = {};
    if (!shippingAddress.fullName.trim()) newErrors.fullName = 'Full name is required';
    if (!shippingAddress.email.trim() || !shippingAddress.email.includes('@'))
      newErrors.email = 'Valid email is required';
    if (!shippingAddress.street.trim()) newErrors.street = 'Street address is required';
    if (!shippingAddress.city.trim()) newErrors.city = 'City is required';
    if (!shippingAddress.zipCode.trim()) newErrors.zipCode = 'ZIP code is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validatePayment = () => {
    if (paymentMethod === 'credit_card') {
      const newErrors: Record<string, string> = {};
      if (!cardNumber.trim() || cardNumber.replace(/\s+/g, '').length < 12)
        newErrors.cardNumber = 'Valid card number is required';
      if (!cardHolder.trim()) newErrors.cardHolder = 'Cardholder name is required';
      if (!cardExpiry.trim()) newErrors.cardExpiry = 'Expiry is required';
      if (!cardCvv.trim()) newErrors.cardCvv = 'CVV is required';

      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
    }
    return true;
  };

  const handleNextStep = () => {
    if (currentStep === 1) {
      if (validateShipping()) setCurrentStep(2);
    } else if (currentStep === 2) {
      if (validatePayment()) setCurrentStep(3);
    }
  };

  const handlePlaceOrder = () => {
    setIsProcessing(true);

    // Calculate delivery date based on speed
    const deliveryDays = shippingMethod === 'overnight' ? 1 : shippingMethod === 'express' ? 2 : 4;
    const deliveryDate = new Date();
    deliveryDate.setDate(deliveryDate.getDate() + deliveryDays);
    const options: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };

    setTimeout(() => {
      setIsProcessing(false);
      const newOrder: Order = {
        id: `SPH-${Math.floor(100000 + Math.random() * 900000)}`,
        date: new Date().toLocaleDateString('en-US', options),
        status: 'processing',
        trackingNumber: `TRK-${Math.floor(1000000000 + Math.random() * 9000000000)}`,
        carrier: shippingMethod === 'standard' ? 'USPS Tracked Priority' : 'FedEx Express Courier',
        items: [...items],
        shippingAddress,
        shippingMethod,
        paymentMethod,
        cardLast4: paymentMethod === 'credit_card' ? cardNumber.slice(-4) : undefined,
        subtotal,
        shippingCost,
        discount,
        total,
        estimatedDelivery: deliveryDate.toLocaleDateString('en-US', options),
      };

      onOrderComplete(newOrder);
    }, 1200);
  };

  if (items.length === 0) {
    return (
      <div className="checkout-empty-state container">
        <div className="empty-icon-wrap">🛒</div>
        <h2>Your cart is empty</h2>
        <p>You need items in your cart to proceed with checkout.</p>
        <button type="button" className="btn-primary" onClick={onBackToShop}>
          Return to Shop
        </button>
      </div>
    );
  }

  return (
    <div className="checkout-page container">
      {/* Top Breadcrumb & Title */}
      <div className="checkout-header-bar">
        <div>
          <button type="button" className="auth-back-btn" onClick={onBackToShop}>
            &larr; Back to Shop
          </button>
          <h1 className="checkout-main-title">Secure Express Checkout</h1>
        </div>
        <div className="checkout-security-pill">
          <LockIcon size={16} />
          <span>256-Bit SSL Encrypted Payment</span>
        </div>
      </div>

      {/* 3-Step Progress Indicator */}
      <div className="checkout-stepper-container">
        <div className={`stepper-step ${currentStep >= 1 ? 'active' : ''} ${currentStep > 1 ? 'completed' : ''}`}>
          <div className="step-circle">{currentStep > 1 ? <CheckIcon size={16} /> : '1'}</div>
          <span className="step-label">Shipping & Delivery</span>
        </div>
        <div className="stepper-connector"></div>
        <div className={`stepper-step ${currentStep >= 2 ? 'active' : ''} ${currentStep > 2 ? 'completed' : ''}`}>
          <div className="step-circle">{currentStep > 2 ? <CheckIcon size={16} /> : '2'}</div>
          <span className="step-label">Payment Method</span>
        </div>
        <div className="stepper-connector"></div>
        <div className={`stepper-step ${currentStep === 3 ? 'active' : ''}`}>
          <div className="step-circle">3</div>
          <span className="step-label">Review & Confirm</span>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="checkout-grid-layout">
        {/* Left Column: Multi-Step Forms */}
        <div className="checkout-forms-column">
          {/* STEP 1: Shipping Address & Delivery */}
          {currentStep === 1 && (
            <div className="checkout-step-card fade-in">
              <div className="step-card-header">
                <div className="step-header-text">
                  <h2 className="step-title">1. Shipping & Delivery Address</h2>
                  <p className="step-sub">Where should we deliver your order?</p>
                </div>
                <button
                  type="button"
                  className="demo-autofill-btn"
                  onClick={handleQuickFillAddress}
                  title="Fill sample shipping data"
                >
                  ⚡ Quick Sample
                </button>
              </div>

              <form className="checkout-form" onSubmit={(e) => { e.preventDefault(); handleNextStep(); }}>
                <div className="form-row two-cols">
                  <div className="form-group">
                    <label htmlFor="fullName">Full Name *</label>
                    <input
                      id="fullName"
                      type="text"
                      value={shippingAddress.fullName}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, fullName: e.target.value })}
                      placeholder="e.g. Jane Doe"
                    />
                    {errors.fullName && <span className="field-error">{errors.fullName}</span>}
                  </div>

                  <div className="form-group">
                    <label htmlFor="email">Email for Order Updates *</label>
                    <input
                      id="email"
                      type="email"
                      value={shippingAddress.email}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, email: e.target.value })}
                      placeholder="jane@example.com"
                    />
                    {errors.email && <span className="field-error">{errors.email}</span>}
                  </div>
                </div>

                <div className="form-row two-cols">
                  <div className="form-group">
                    <label htmlFor="phone">Phone Number (For Courier Updates)</label>
                    <input
                      id="phone"
                      type="tel"
                      value={shippingAddress.phone}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, phone: e.target.value })}
                      placeholder="+1 (555) 000-0000"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="country">Country / Region *</label>
                    <select
                      id="country"
                      value={shippingAddress.country}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, country: e.target.value })}
                      className="checkout-select"
                    >
                      <option value="United States">United States</option>
                      <option value="Canada">Canada</option>
                      <option value="United Kingdom">United Kingdom</option>
                      <option value="Australia">Australia</option>
                      <option value="Germany">Germany</option>
                      <option value="India">India</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="street">Street Address *</label>
                  <input
                    id="street"
                    type="text"
                    value={shippingAddress.street}
                    onChange={(e) => setShippingAddress({ ...shippingAddress, street: e.target.value })}
                    placeholder="House number and street name"
                  />
                  {errors.street && <span className="field-error">{errors.street}</span>}
                </div>

                <div className="form-row four-cols">
                  <div className="form-group">
                    <label htmlFor="apartment">Apt, Suite, Unit</label>
                    <input
                      id="apartment"
                      type="text"
                      value={shippingAddress.apartment}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, apartment: e.target.value })}
                      placeholder="e.g. Apt 4B (opt)"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="city">City *</label>
                    <input
                      id="city"
                      type="text"
                      value={shippingAddress.city}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, city: e.target.value })}
                      placeholder="e.g. San Francisco"
                    />
                    {errors.city && <span className="field-error">{errors.city}</span>}
                  </div>

                  <div className="form-group">
                    <label htmlFor="state">State / Province</label>
                    <input
                      id="state"
                      type="text"
                      value={shippingAddress.state}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, state: e.target.value })}
                      placeholder="e.g. CA"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="zipCode">ZIP / Postal *</label>
                    <input
                      id="zipCode"
                      type="text"
                      value={shippingAddress.zipCode}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, zipCode: e.target.value })}
                      placeholder="e.g. 94107"
                    />
                    {errors.zipCode && <span className="field-error">{errors.zipCode}</span>}
                  </div>
                </div>

                {/* Delivery Speed Choices */}
                <div className="delivery-speed-section">
                  <h3 className="sub-section-title">Delivery Speed</h3>
                  <div className="shipping-options-list">
                    <label className={`shipping-option-card ${shippingMethod === 'standard' ? 'selected' : ''}`}>
                      <input
                        type="radio"
                        name="shippingMethod"
                        checked={shippingMethod === 'standard'}
                        onChange={() => setShippingMethod('standard')}
                      />
                      <div className="option-info">
                        <strong>Standard Shipping (3-5 business days)</strong>
                        <span>Tracked postal delivery</span>
                      </div>
                      <span className="option-price free">FREE</span>
                    </label>

                    <label className={`shipping-option-card ${shippingMethod === 'express' ? 'selected' : ''}`}>
                      <input
                        type="radio"
                        name="shippingMethod"
                        checked={shippingMethod === 'express'}
                        onChange={() => setShippingMethod('express')}
                      />
                      <div className="option-info">
                        <strong>Express Air Courier (1-2 business days)</strong>
                        <span>Priority handling & live courier GPS</span>
                      </div>
                      <span className="option-price">$9.99</span>
                    </label>

                    <label className={`shipping-option-card ${shippingMethod === 'overnight' ? 'selected' : ''}`}>
                      <input
                        type="radio"
                        name="shippingMethod"
                        checked={shippingMethod === 'overnight'}
                        onChange={() => setShippingMethod('overnight')}
                      />
                      <div className="option-info">
                        <strong>VIP Overnight Delivery (Next morning)</strong>
                        <span>Delivered by 10:30 AM tomorrow</span>
                      </div>
                      <span className="option-price">$19.99</span>
                    </label>
                  </div>
                </div>

                <div className="checkout-nav-actions">
                  <button type="submit" className="btn-primary checkout-continue-btn">
                    <span>Continue to Payment</span>
                    <ArrowRightIcon size={18} />
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 2: Payment Method */}
          {currentStep === 2 && (
            <div className="checkout-step-card fade-in">
              <div className="step-card-header">
                <div className="step-header-text">
                  <h2 className="step-title">2. Choose Payment Method</h2>
                  <p className="step-sub">All transactions are encrypted and fraud-protected.</p>
                </div>
                {paymentMethod === 'credit_card' && (
                  <button
                    type="button"
                    className="demo-autofill-btn"
                    onClick={handleQuickFillCard}
                    title="Fill test card numbers"
                  >
                    ⚡ Test Card
                  </button>
                )}
              </div>

              {/* Payment Method Selector Pills */}
              <div className="payment-method-tabs">
                <button
                  type="button"
                  className={`payment-tab-btn ${paymentMethod === 'credit_card' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('credit_card')}
                >
                  <span>💳 Credit / Debit Card</span>
                </button>
                <button
                  type="button"
                  className={`payment-tab-btn ${paymentMethod === 'paypal' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('paypal')}
                >
                  <span>🅿️ PayPal</span>
                </button>
                <button
                  type="button"
                  className={`payment-tab-btn ${paymentMethod === 'apple_pay' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('apple_pay')}
                >
                  <span>🍎 Apple Pay</span>
                </button>
                <button
                  type="button"
                  className={`payment-tab-btn ${paymentMethod === 'upi' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('upi')}
                >
                  <span>📱 Instant UPI</span>
                </button>
              </div>

              {/* Credit Card Input Form */}
              {paymentMethod === 'credit_card' && (
                <div className="card-payment-form">
                  {/* Virtual Card Preview */}
                  <div className="virtual-card-preview">
                    <div className="card-top-row">
                      <span className="card-chip"></span>
                      <span className="card-brand-logo">VISA / MC</span>
                    </div>
                    <div className="card-number-display">{cardNumber || '•••• •••• •••• ••••'}</div>
                    <div className="card-bottom-row">
                      <div>
                        <span className="card-label">CARDHOLDER</span>
                        <span className="card-holder-name">{cardHolder || 'FULL NAME'}</span>
                      </div>
                      <div>
                        <span className="card-label">EXPIRES</span>
                        <span className="card-expiry-date">{cardExpiry || 'MM/YY'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="cardHolder">Name on Card *</label>
                    <input
                      id="cardHolder"
                      type="text"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      placeholder="e.g. Alex Morgan"
                    />
                    {errors.cardHolder && <span className="field-error">{errors.cardHolder}</span>}
                  </div>

                  <div className="form-group">
                    <label htmlFor="cardNumber">Card Number *</label>
                    <div className="input-with-icon">
                      <LockIcon size={16} className="input-icon" />
                      <input
                        id="cardNumber"
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="e.g. 4532 8920 1204 8829"
                        maxLength={19}
                      />
                    </div>
                    {errors.cardNumber && <span className="field-error">{errors.cardNumber}</span>}
                  </div>

                  <div className="form-row two-cols">
                    <div className="form-group">
                      <label htmlFor="cardExpiry">Expiration (MM/YY) *</label>
                      <input
                        id="cardExpiry"
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="MM/YY (e.g. 08/28)"
                        maxLength={5}
                      />
                      {errors.cardExpiry && <span className="field-error">{errors.cardExpiry}</span>}
                    </div>

                    <div className="form-group">
                      <label htmlFor="cardCvv">Security CVV (3 digits) *</label>
                      <input
                        id="cardCvv"
                        type="password"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        placeholder="e.g. 492"
                        maxLength={4}
                      />
                      {errors.cardCvv && <span className="field-error">{errors.cardCvv}</span>}
                    </div>
                  </div>

                  <label className="checkbox-label" style={{ marginTop: '10px' }}>
                    <input
                      type="checkbox"
                      checked={billingSameAsShipping}
                      onChange={(e) => setBillingSameAsShipping(e.target.checked)}
                    />
                    <span>Billing address is same as shipping address</span>
                  </label>
                </div>
              )}

              {paymentMethod === 'paypal' && (
                <div className="alt-payment-box">
                  <p>You will be securely redirected to PayPal to complete your checkout authorized via your PayPal account.</p>
                </div>
              )}

              {paymentMethod === 'apple_pay' && (
                <div className="alt-payment-box">
                  <p>Authorize payment instantaneously using Face ID / Touch ID with Apple Pay.</p>
                </div>
              )}

              {paymentMethod === 'upi' && (
                <div className="alt-payment-box">
                  <div className="form-group" style={{ maxWidth: '360px', margin: '0 auto' }}>
                    <label>Enter Virtual Payment Address (UPI ID)</label>
                    <input type="text" placeholder="username@okhdfcbank" defaultValue="alex@oksbi" />
                  </div>
                </div>
              )}

              <div className="checkout-nav-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setCurrentStep(1)}
                >
                  &larr; Back to Shipping
                </button>

                <button
                  type="button"
                  className="btn-primary checkout-continue-btn"
                  onClick={handleNextStep}
                >
                  <span>Review Order</span>
                  <ArrowRightIcon size={18} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Review & Confirmation */}
          {currentStep === 3 && (
            <div className="checkout-step-card fade-in">
              <div className="step-card-header">
                <div className="step-header-text">
                  <h2 className="step-title">3. Final Order Review</h2>
                  <p className="step-sub">Please verify your delivery details and items before placing order.</p>
                </div>
              </div>

              {/* Destination Summary Box */}
              <div className="review-summary-blocks">
                <div className="review-block">
                  <div className="review-block-header">
                    <h4>Shipping Destination</h4>
                    <button type="button" className="review-edit-link" onClick={() => setCurrentStep(1)}>
                      Edit
                    </button>
                  </div>
                  <p className="review-text-bold">{shippingAddress.fullName}</p>
                  <p className="review-text">{shippingAddress.street} {shippingAddress.apartment}</p>
                  <p className="review-text">{shippingAddress.city}, {shippingAddress.state} {shippingAddress.zipCode}</p>
                  <p className="review-text">{shippingAddress.country} • {shippingAddress.phone}</p>
                </div>

                <div className="review-block">
                  <div className="review-block-header">
                    <h4>Payment & Delivery Speed</h4>
                    <button type="button" className="review-edit-link" onClick={() => setCurrentStep(2)}>
                      Edit
                    </button>
                  </div>
                  <p className="review-text-bold">
                    {paymentMethod === 'credit_card'
                      ? `Credit Card (ending in ${cardNumber.slice(-4)})`
                      : paymentMethod.toUpperCase()}
                  </p>
                  <p className="review-text">
                    {shippingMethod === 'standard' && 'Standard Shipping (3-5 business days - FREE)'}
                    {shippingMethod === 'express' && 'Express Air Courier (1-2 business days - $9.99)'}
                    {shippingMethod === 'overnight' && 'VIP Overnight Delivery (Tomorrow morning - $19.99)'}
                  </p>
                </div>
              </div>

              {/* Items List Snapshot */}
              <div className="review-items-list">
                <h4 className="review-items-title">Items in Order ({items.reduce((a, b) => a + b.quantity, 0)})</h4>
                {items.map(({ product, quantity, selectedColor }) => (
                  <div key={product.id} className="review-item-row">
                    <img src={product.image} alt={product.name} className="review-item-thumb" />
                    <div className="review-item-details">
                      <h5>{product.name}</h5>
                      <span className="review-item-meta">
                        Qty: {quantity} {selectedColor && `• Color: ${selectedColor}`}
                      </span>
                    </div>
                    <span className="review-item-price">${(product.price * quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="checkout-nav-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setCurrentStep(2)}
                  disabled={isProcessing}
                >
                  &larr; Back to Payment
                </button>

                <button
                  type="button"
                  className="btn-primary checkout-pay-btn"
                  onClick={handlePlaceOrder}
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <span className="spinner-wrap">
                      <span className="spinner"></span>
                      <span>Authorizing Payment...</span>
                    </span>
                  ) : (
                    <>
                      <LockIcon size={18} />
                      <span>Pay ${total.toFixed(2)} & Place Order</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Sticky Order Summary & Promo Code */}
        <aside className="checkout-summary-column">
          <div className="summary-sticky-card">
            <h3 className="summary-card-title">Order Summary</h3>

            {/* Promo Code Input */}
            <form onSubmit={handleApplyPromo} className="promo-form">
              <div className="promo-input-group">
                <input
                  type="text"
                  placeholder="Promo Code (SPHERE20)"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  className="promo-input"
                />
                <button type="submit" className="promo-btn">
                  Apply
                </button>
              </div>
              {promoMessage && (
                <p className={`promo-feedback ${promoMessage.type}`}>
                  {promoMessage.text}
                </p>
              )}
            </form>

            {/* Price Calculations Breakdown */}
            <div className="summary-calculations">
              <div className="calc-row">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>

              {discount > 0 && (
                <div className="calc-row discount-row">
                  <span>Promo Discount ({(appliedDiscountRate * 100).toFixed(0)}%)</span>
                  <span>-${discount.toFixed(2)}</span>
                </div>
              )}

              <div className="calc-row">
                <span>Shipping Method</span>
                <span>{shippingCost === 0 ? <strong className="free-shipping">FREE</strong> : `$${shippingCost.toFixed(2)}`}</span>
              </div>

              <div className="calc-row">
                <span>Estimated Sales Tax (8%)</span>
                <span>${estimatedTax.toFixed(2)}</span>
              </div>

              <div className="calc-row total-row">
                <span>Final Total</span>
                <span className="total-amount">${total.toFixed(2)}</span>
              </div>
            </div>

            {/* Security Guarantee Badges */}
            <div className="summary-guarantees">
              <div className="guarantee-item">
                <ShieldCheckIcon size={18} className="guarantee-icon" />
                <span>30-Day Money-Back Guarantee</span>
              </div>
              <div className="guarantee-item">
                <TruckIcon size={18} className="guarantee-icon" />
                <span>Tracked Express Courier Delivery</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
