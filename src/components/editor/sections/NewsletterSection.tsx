import React from 'react';

const NewsletterSection: React.FC<{ props: Record<string, any> }> = ({ props }) => {
  const { device } = props;
  const isMobile = device === 'mobile';

  const heading = props.heading ?? 'Stay in the Loop';
  const description = props.description ?? 'Subscribe to our newsletter and get 10% off your first order, plus exclusive access to new arrivals and special deals.';
  const buttonText = props.buttonText ?? 'Subscribe';
  const bgColor = props.bgColor || props.backgroundColor || 'var(--theme-bg-card, var(--theme-bg-surface, #f8fafc))';
  const headingColor = props.headingColor || 'var(--theme-text-heading, #0f172a)';
  const textColor = props.textColor || 'var(--theme-text-body, #334155)';
  const inputBg = props.inputBg;
  const buttonBg = props.buttonBg;
  const buttonColor = props.buttonColor;

  return (
    <section style={{
      width: '100%',
      backgroundColor: bgColor,
      background: bgColor,
      position: 'relative',
      overflow: 'hidden',
      ...props._marginStyle,
    }}>
      <div style={{
        padding: isMobile ? '40px 24px' : '80px 48px',
        textAlign: 'center',
        maxWidth: props._layoutWidth ?? '100%',
        margin: '0 auto',
        ...props._paddingStyle,
      }}>
      <div style={{ maxWidth: '640px', margin: '0 auto' }}>
        <h2 style={{
          color: headingColor,
          marginBottom: '16px',
        }}>
          {heading}
        </h2>
        <p style={{
          color: textColor,
          opacity: 0.85,
          marginBottom: '32px',
        }}>
          {description}
        </p>
        <div style={{
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          gap: '12px',
          maxWidth: '480px',
          margin: '0 auto',
        }}>
          <input
            type="email"
            placeholder="Enter your email address"
            style={{
              flex: 1,
              outline: 'none',
              ...(inputBg ? { backgroundColor: inputBg } : {}),
            }}
          />
          <button
            type="button"
            className="theme-btn-primary"
            style={{
              whiteSpace: 'nowrap',
              ...(buttonBg ? { background: buttonBg } : {}),
              ...(buttonColor ? { color: buttonColor } : {}),
            }}
          >
            {buttonText}
          </button>
        </div>
      </div>
      </div>
    </section>
  );
};

export default NewsletterSection;
