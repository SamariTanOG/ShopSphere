import React from 'react';
import { TruckIcon, ShieldCheckIcon, RefreshCwIcon, HeadphonesIcon } from '../common/Icons';

export const FeaturesSection: React.FC = () => {
  const features = [
    {
      icon: <TruckIcon size={26} />,
      title: 'Free Express Shipping',
      description: 'On all orders above $50. Tracked courier straight to your doorstep within 48 hours.',
    },
    {
      icon: <ShieldCheckIcon size={26} />,
      title: 'Authenticity Guarantee',
      description: '100% verified original merchandise directly from certified luxury & tech manufacturers.',
    },
    {
      icon: <RefreshCwIcon size={26} />,
      title: '30-Day Hassle-Free Returns',
      description: 'Not totally in love? Enjoy easy contactless pickup and instant refunds, no questions asked.',
    },
    {
      icon: <HeadphonesIcon size={26} />,
      title: '24/7 Concierge Support',
      description: 'Dedicated client happiness team ready to assist via live chat, call, or email round the clock.',
    },
  ];

  return (
    <section className="features-section">
      <div className="container">
        <div className="features-grid">
          {features.map((feature, idx) => (
            <div key={idx} className="feature-item-card">
              <div className="feature-icon-wrapper">{feature.icon}</div>
              <div className="feature-text">
                <h4 className="feature-title">{feature.title}</h4>
                <p className="feature-desc">{feature.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
