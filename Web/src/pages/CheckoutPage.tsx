import React, { useState } from 'react';
import type { CartItem, Order, PaymentMethod, ShippingAddress, ShippingMethod, User } from '../types';
import { ApiError, api } from '../services/api';

interface CheckoutPageProps {
  items: CartItem[];
  currentUser: User | null;
  onOrderComplete: (order: Order) => void;
  onRemoveItem?: (productId: string) => void;
  onBackToCart: () => void;
  onBackToShop: () => void;
  onNavigateToAuth?: () => void;
  onLogout?: () => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  items,
  currentUser,
  onOrderComplete,
  onRemoveItem,
  onBackToShop,
  onNavigateToAuth,
  onLogout,
}) => {
  // Shipping Address State - defaults to empty strings so placeholders display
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

  // Payment Form State - defaults to empty strings so placeholders display
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('credit_card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState(currentUser?.name || '');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  // Promo Code State
  const [promoCode, setPromoCode] = useState('');
  const [appliedDiscountRate, setAppliedDiscountRate] = useState(0);
  const [promoMessage, setPromoMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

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
  const estimatedTax = taxableAmount * 0.08;
  const total = taxableAmount + shippingCost + estimatedTax;
  const totalItemsCount = items.reduce((acc, item) => acc + item.quantity, 0);

  const handleQuickFill = () => {
    setShippingAddress({
      fullName: 'Robert Fox',
      email: 'robert.fox@gmail.com',
      phone: '+1 (555) 432-8921',
      street: '450 Lexington Avenue',
      apartment: 'Apt 12B',
      city: 'New York',
      state: 'NY',
      zipCode: '10017',
      country: 'United States',
    });
    setCardNumber('4532 8920 1204 8829');
    setCardHolder('Robert Fox');
    setCardExpiry('09/28');
    setCardCvv('492');
    setErrors({});
  };

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.validatePromo(promoCode);
      setAppliedDiscountRate(res.discount_rate);
      setPromoMessage({ text: res.message, type: res.valid ? 'success' : 'error' });
    } catch {
      if (promoCode.trim().toUpperCase() === 'SPHERE20') {
        setAppliedDiscountRate(0.20);
        setPromoMessage({ text: 'Coupon applied! 20% discount', type: 'success' });
      } else if (promoCode.trim().toUpperCase() === 'LAUNCH15') {
        setAppliedDiscountRate(0.15);
        setPromoMessage({ text: 'Coupon applied! 15% discount', type: 'success' });
      } else {
        setPromoMessage({ text: 'Invalid coupon. Try SPHERE20', type: 'error' });
      }
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!shippingAddress.fullName.trim()) errs.fullName = 'Full name is required';
    if (!shippingAddress.email.trim() || !shippingAddress.email.includes('@'))
      errs.email = 'Valid email is required';
    if (!shippingAddress.street.trim()) errs.street = 'Street address is required';
    if (!shippingAddress.city.trim()) errs.city = 'City is required';
    if (!shippingAddress.zipCode.trim()) errs.zipCode = 'ZIP code is required';

    if (paymentMethod === 'credit_card') {
      if (!cardHolder.trim()) errs.cardHolder = 'Cardholder name is required';
      if (!cardNumber.trim() || cardNumber.replace(/\s+/g, '').length < 12)
        errs.cardNumber = 'Valid card number required';
      if (!cardExpiry.trim()) errs.cardExpiry = 'MM/YY required';
      if (!cardCvv.trim()) errs.cardCvv = 'CVC required';
    }

    if (!agreeTerms) {
      errs.terms = 'Please accept terms of service to proceed';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setErrors({ terms: 'Please sign in to place your order securely.' });
      if (onNavigateToAuth) onNavigateToAuth();
      return;
    }
    if (!validate()) return;

    setIsProcessing(true);
    const cardLast4 =
      paymentMethod === 'credit_card'
        ? cardNumber.replace(/\s/g, '').slice(-4) || '8829'
        : undefined;

    try {
      // 1. Initialize & confirm payment via Payment Gateway microservice
      const intent = await api.createPaymentIntent({
        amount: Number(total.toFixed(2)),
        currency: 'USD',
        paymentMethod,
        cardLast4,
      });
      const confirmedPayment = await api.confirmPayment(intent.id, cardLast4);

      // 2. Finalize order with verified paymentTransactionId
      const createdOrder = await api.checkout({
        shippingAddress,
        shippingMethod,
        paymentMethod,
        cardLast4,
        paymentTransactionId: confirmedPayment.id,
        promoCode: appliedDiscountRate > 0 ? promoCode.trim() : undefined,
        items,
      });
      onOrderComplete(createdOrder);
    } catch (err) {
      setErrors({
        terms:
          err instanceof ApiError
            ? err.message
            : 'Payment authorization failed. Is the API Gateway running?',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="checkout-empty-state container">
        <div className="empty-icon-wrap">🛒</div>
        <h2>Your cart is empty</h2>
        <p>Add products to your cart before proceeding to checkout.</p>
        <button type="button" className="btn-primary" onClick={onBackToShop}>
          Return to Shop
        </button>
      </div>
    );
  }

  return (
    <div className="checkout-page loqo-checkout container">
      {/* Top Header Row with Title & Quick Autofill */}
      <div className="loqo-checkout-header">
        <div className="loqo-title-group">
          <button type="button" className="auth-back-btn" onClick={onBackToShop}>
            &larr; Back to Shop
          </button>
          <h1 className="loqo-main-title">Checkout</h1>
        </div>

        <button
          type="button"
          className="demo-autofill-btn"
          onClick={handleQuickFill}
          title="Autofill sample customer & card details"
        >
          ⚡ Autofill Sample Details
        </button>
      </div>

      {/* Main Two-Column Container (Image 3) */}
      <div className="loqo-checkout-grid">
        {/* Left Column: Form Details & Payment */}
        <div className="loqo-form-column">
          {/* Payment Provider Toggle Badges (Image 3) */}
          <div className="loqo-payment-toggles">
            <button
              type="button"
              className={`loqo-toggle-btn ${paymentMethod === 'credit_card' ? 'active' : ''}`}
              onClick={() => setPaymentMethod('credit_card')}
            >
              <span>stripe</span>
            </button>
            <button
              type="button"
              className={`loqo-toggle-btn ${paymentMethod === 'paypal' ? 'active' : ''}`}
              onClick={() => setPaymentMethod('paypal')}
            >
              <span>PayPal</span>
            </button>
            <button
              type="button"
              className={`loqo-toggle-btn ${paymentMethod === 'apple_pay' ? 'active' : ''}`}
              onClick={() => setPaymentMethod('apple_pay')}
            >
              <span>Apple Pay</span>
            </button>
          </div>

          <form onSubmit={handleConfirmPayment} className="loqo-payment-form">
            {/* Email Field with Inline Sign-Out Action (Image 3) */}
            <div className="loqo-form-section">
              <div className="loqo-field-header">
                <label htmlFor="loqo-email">Email</label>
                {currentUser && onLogout && (
                  <button
                    type="button"
                    className="loqo-inline-signout"
                    onClick={onLogout}
                  >
                    Sign out
                  </button>
                )}
              </div>
              <input
                id="loqo-email"
                type="email"
                value={shippingAddress.email}
                onChange={(e) => setShippingAddress({ ...shippingAddress, email: e.target.value })}
                placeholder="usercheckout@gmail.com"
                className="loqo-input"
              />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>

            {/* Shipping Destination */}
            <div className="loqo-form-section">
              <label className="loqo-section-label">Shipping Details</label>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <input
                  type="text"
                  value={shippingAddress.fullName}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, fullName: e.target.value })}
                  placeholder="Full name (e.g. Robert Fox)"
                  className="loqo-input"
                />
                {errors.fullName && <span className="field-error">{errors.fullName}</span>}
              </div>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <input
                  type="text"
                  value={shippingAddress.street}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, street: e.target.value })}
                  placeholder="Street address (e.g. 450 Lexington Ave)"
                  className="loqo-input"
                />
                {errors.street && <span className="field-error">{errors.street}</span>}
              </div>

              <div className="form-row three-cols" style={{ marginBottom: '12px' }}>
                <input
                  type="text"
                  value={shippingAddress.apartment}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, apartment: e.target.value })}
                  placeholder="Apt 12B"
                  className="loqo-input"
                />
                <input
                  type="text"
                  value={shippingAddress.city}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, city: e.target.value })}
                  placeholder="City (e.g. New York)"
                  className="loqo-input"
                />
                <input
                  type="text"
                  value={shippingAddress.zipCode}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, zipCode: e.target.value })}
                  placeholder="ZIP (e.g. 10017)"
                  className="loqo-input"
                />
              </div>

              {/* Delivery Speed Options */}
              <div className="loqo-delivery-speeds">
                <label className={`loqo-speed-radio ${shippingMethod === 'standard' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="speed"
                    checked={shippingMethod === 'standard'}
                    onChange={() => setShippingMethod('standard')}
                  />
                  <span>Standard Delivery (3-5 days) — <strong>FREE</strong></span>
                </label>
                <label className={`loqo-speed-radio ${shippingMethod === 'express' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="speed"
                    checked={shippingMethod === 'express'}
                    onChange={() => setShippingMethod('express')}
                  />
                  <span>Express Courier (1-2 days) — <strong>$9.99</strong></span>
                </label>
              </div>
            </div>

            {/* Card Information Block (Image 3) */}
            {paymentMethod === 'credit_card' && (
              <div className="loqo-form-section">
                <label className="loqo-section-label">Card information</label>

                <div className="form-group" style={{ marginBottom: '12px' }}>
                  <input
                    type="text"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    placeholder="Name on card (e.g. Robert Fox)"
                    className="loqo-input"
                  />
                  {errors.cardHolder && <span className="field-error">{errors.cardHolder}</span>}
                </div>

                <div className="loqo-card-row" style={{ marginBottom: '12px' }}>
                  <div className="input-with-icon">
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="1234 1234 1234 1234"
                      className="loqo-input"
                      maxLength={19}
                    />
                    <span className="loqo-card-badge">VISA / MC</span>
                  </div>
                  {errors.cardNumber && <span className="field-error">{errors.cardNumber}</span>}
                </div>

                <div className="form-row two-cols">
                  <div>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      placeholder="MM / YY"
                      className="loqo-input"
                      maxLength={5}
                    />
                    {errors.cardExpiry && <span className="field-error">{errors.cardExpiry}</span>}
                  </div>
                  <div>
                    <input
                      type="password"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      placeholder="CVC"
                      className="loqo-input"
                      maxLength={4}
                    />
                    {errors.cardCvv && <span className="field-error">{errors.cardCvv}</span>}
                  </div>
                </div>
              </div>
            )}

            {/* Terms Checkbox (Image 3) */}
            <div className="loqo-terms-row">
              <label className="loqo-checkbox-label">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                />
                <span>By Clicking "Confirm Payment" I agree to the company's Terms of Service and Policies.</span>
              </label>
              {errors.terms && <span className="field-error">{errors.terms}</span>}
            </div>

            {/* Bottom Actions: Back + Confirm Payment */}
            <div className="loqo-actions-row">
              <button
                type="button"
                className="loqo-btn-back"
                onClick={onBackToShop}
              >
                Back
              </button>

              <button
                type="submit"
                className="loqo-btn-confirm"
                disabled={isProcessing}
              >
                {isProcessing ? (
                  <span className="spinner-wrap">
                    <span className="spinner"></span>
                    <span>Processing...</span>
                  </span>
                ) : (
                  'Confirm payment'
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Order Summary Elevated Card (Image 3) */}
        <aside className="loqo-summary-column">
          <div className="loqo-summary-card">
            <div className="loqo-summary-header">
              <h2 className="loqo-summary-title">Order Summary</h2>
              <div className="loqo-currency-selector">
                <span>🇺🇸 USD ⌄</span>
              </div>
            </div>

            {/* Items List with image, title, variant and RED REMOVE button */}
            <div className="loqo-summary-items">
              {items.map(({ product, quantity, selectedColor }) => (
                <div key={product.id} className="loqo-item-row">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="loqo-item-thumb"
                  />
                  <div className="loqo-item-meta">
                    <h4 className="loqo-item-name">{product.name}</h4>
                    <span className="loqo-item-variant">
                      Qty: {quantity} {selectedColor && `• Color: ${selectedColor}`}
                    </span>
                    {onRemoveItem && (
                      <button
                        type="button"
                        className="loqo-item-remove-link"
                        onClick={() => onRemoveItem(product.id)}
                      >
                        REMOVE
                      </button>
                    )}
                  </div>
                  <span className="loqo-item-price">
                    ${(product.price * quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            {/* Promo Code Group */}
            <form onSubmit={handleApplyPromo} className="loqo-coupon-group">
              <input
                type="text"
                placeholder="Add Coupon Code (SPHERE20)"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                className="loqo-coupon-input"
              />
              <button type="submit" className="loqo-coupon-btn">
                Apply
              </button>
            </form>
            {promoMessage && (
              <p className={`promo-feedback ${promoMessage.type}`} style={{ marginBottom: '12px' }}>
                {promoMessage.text}
              </p>
            )}

            {/* Cost Breakdown */}
            <div className="loqo-breakdown-list">
              <div className="loqo-calc-line">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="loqo-calc-line discount">
                  <span>Coupon Discount</span>
                  <span>-${discount.toFixed(2)}</span>
                </div>
              )}
              <div className="loqo-calc-line">
                <span>Estimated tax</span>
                <span>${estimatedTax.toFixed(2)}</span>
              </div>
              <div className="loqo-calc-line">
                <span>Shipping</span>
                <span>{shippingCost === 0 ? 'FREE' : `$${shippingCost.toFixed(2)}`}</span>
              </div>
            </div>

            {/* Total Footer (Image 3) */}
            <div className="loqo-total-footer">
              <div className="loqo-total-line">
                <span className="loqo-total-label">Total</span>
                <span className="loqo-total-val">${total.toFixed(2)}</span>
              </div>
              <p className="loqo-total-summary-statement">
                Paying a total of ${total.toFixed(2)} for {totalItemsCount} {totalItemsCount === 1 ? 'product' : 'products'}.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
