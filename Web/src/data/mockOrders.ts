import type { Order } from '../types';
import { PRODUCTS } from './products';

export const INITIAL_MOCK_ORDERS: Order[] = [
  {
    id: 'SPH-892410',
    date: 'Nov 24, 2026',
    status: 'delivered',
    trackingNumber: 'TRK-9832104928',
    carrier: 'FedEx Express Air',
    items: [
      {
        product: PRODUCTS[0], // AeroPulse Wireless Headphones
        quantity: 1,
        selectedColor: 'Midnight Black',
      },
      {
        product: PRODUCTS[2], // Lumina Studio Smart Lamp
        quantity: 1,
        selectedColor: 'Space Gray',
      },
    ],
    shippingAddress: {
      fullName: 'Alex Morgan',
      email: 'alex.morgan@shopsphere.io',
      phone: '+1 (555) 234-5678',
      street: '742 Evergreen Terrace',
      apartment: 'Suite 4B',
      city: 'San Francisco',
      state: 'CA',
      zipCode: '94107',
      country: 'United States',
    },
    shippingMethod: 'express',
    paymentMethod: 'credit_card',
    cardLast4: '8829',
    subtotal: 289.49,
    shippingCost: 9.99,
    discount: 57.90, // 20% promo
    total: 259.98,
    estimatedDelivery: 'Nov 26, 2026',
  },
  {
    id: 'SPH-741982',
    date: 'Nov 18, 2026',
    status: 'delivered',
    trackingNumber: 'TRK-1290384721',
    carrier: 'DHL Express Worldwide',
    items: [
      {
        product: PRODUCTS[1], // Chronos Minimalist Watch
        quantity: 1,
        selectedColor: 'Silver & Cognac',
      },
    ],
    shippingAddress: {
      fullName: 'Alex Morgan',
      email: 'alex.morgan@shopsphere.io',
      phone: '+1 (555) 234-5678',
      street: '742 Evergreen Terrace',
      apartment: 'Suite 4B',
      city: 'San Francisco',
      state: 'CA',
      zipCode: '94107',
      country: 'United States',
    },
    shippingMethod: 'standard',
    paymentMethod: 'apple_pay',
    subtotal: 149.00,
    shippingCost: 0,
    discount: 0,
    total: 160.92,
    estimatedDelivery: 'Nov 22, 2026',
  },
  {
    id: 'SPH-938201',
    date: 'Nov 27, 2026',
    status: 'processing',
    trackingNumber: 'TRK-Pending Dispatch',
    carrier: 'UPS Ground Next Day',
    items: [
      {
        product: PRODUCTS[6], // UrbanVoyage Backpack
        quantity: 1,
        selectedColor: 'Obsidian Black',
      },
    ],
    shippingAddress: {
      fullName: 'Alex Morgan',
      email: 'alex.morgan@shopsphere.io',
      phone: '+1 (555) 234-5678',
      street: '742 Evergreen Terrace',
      apartment: 'Suite 4B',
      city: 'San Francisco',
      state: 'CA',
      zipCode: '94107',
      country: 'United States',
    },
    shippingMethod: 'express',
    paymentMethod: 'credit_card',
    cardLast4: '8829',
    subtotal: 98.00,
    shippingCost: 9.99,
    discount: 19.60,
    total: 95.79,
    estimatedDelivery: 'Nov 29, 2026',
  },
];
