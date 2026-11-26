import React, { useState, useEffect } from 'react';
import { SparklesIcon, CheckIcon } from '../common/Icons';

export const DealsBanner: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [timeLeft, setTimeLeft] = useState({ hours: 14, minutes: 42, seconds: 19 });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        } else if (prev.hours > 0) {
          return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        }
        return { hours: 23, minutes: 59, seconds: 59 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleCopyCode = () => {
    navigator.clipboard?.writeText('SPHERE20');
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <section id="deals" className="deals-banner-section">
      <div className="container">
        <div className="deals-banner-inner">
          <div className="deals-content">
            <span className="deals-tag">
              <SparklesIcon size={14} /> Flash Deal of the Day
            </span>
            <h2 className="deals-heading">
              Get Extra 20% Off Storewide
            </h2>
            <p className="deals-sub">
              Limited time season celebration discount. Applies automatically on checkout or use coupon code below.
            </p>

            <div className="deals-timer">
              <div className="timer-box">
                <span className="timer-val">{String(timeLeft.hours).padStart(2, '0')}</span>
                <span className="timer-unit">Hours</span>
              </div>
              <span className="timer-colon">:</span>
              <div className="timer-box">
                <span className="timer-val">{String(timeLeft.minutes).padStart(2, '0')}</span>
                <span className="timer-unit">Mins</span>
              </div>
              <span className="timer-colon">:</span>
              <div className="timer-box">
                <span className="timer-val">{String(timeLeft.seconds).padStart(2, '0')}</span>
                <span className="timer-unit">Secs</span>
              </div>
            </div>
          </div>

          <div className="deals-action-col">
            <div className="coupon-card">
              <span className="coupon-label">COUPON CODE</span>
              <span className="coupon-code-text">SPHERE20</span>
              <button
                type="button"
                className={`coupon-copy-btn ${copied ? 'copied' : ''}`}
                onClick={handleCopyCode}
              >
                {copied ? (
                  <>
                    <CheckIcon size={14} /> Copied!
                  </>
                ) : (
                  'Copy Code'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
