import React from 'react';
import { TESTIMONIALS } from '../../data/products';
import { StarIcon } from '../common/Icons';

export const TestimonialsSection: React.FC = () => {
  return (
    <section id="testimonials" className="testimonials-section">
      <div className="container">
        <div className="section-header">
          <span className="section-pill">Social Proof</span>
          <h2 className="section-title">Loved by Thousands Worldwide</h2>
          <p className="section-subtitle">
            See genuine feedback from verified customers who transformed their lifestyle with ShopSphere.
          </p>
        </div>

        <div className="testimonials-grid">
          {TESTIMONIALS.map((t) => (
            <div key={t.id} className="testimonial-card">
              <div className="testimonial-rating">
                {[...Array(t.rating)].map((_, i) => (
                  <StarIcon key={i} size={16} filled />
                ))}
              </div>
              <p className="testimonial-quote">"{t.comment}"</p>
              <div className="testimonial-author">
                <img src={t.avatar} alt={t.name} className="author-avatar" />
                <div className="author-details">
                  <h4 className="author-name">{t.name}</h4>
                  <span className="author-role">{t.role} • <em>{t.productPurchased}</em></span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
