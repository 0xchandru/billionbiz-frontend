import React from 'react';
import { RenderedPlatformIcon } from '../ui/IconPickerControl';

const PromoBannerSection: React.FC<{ props: Record<string, any> }> = ({ props }) => {
  const { device } = props;
  const isMobile = device === 'mobile';
  const layout = props.selectedLayout ?? props.layout ?? 'split';

  const eyebrow = props.eyebrow ?? 'Limited Release';
  const heading = props.heading ?? 'Seasonal Edit — Up to 30% Off';
  const description = props.description ?? 'Curated bestsellers crafted in small batches. Free express delivery unlocked on every featured bundle.';
  const couponCode = props.couponCode ?? 'SHOUM30';
  const buttonText = props.buttonText ?? 'Shop the Drop';
  const buttonLink = props.buttonLink ?? '#';
  const buttonIcon = props.buttonIcon;
  const image = props.image ?? 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=900&h=600&fit=crop';

  const bgColor = props.bgColor || 'var(--theme-brand-primary, #0f172a)';
  const textColor = props.textColor || '#ffffff';
  const accentColor = props.accentColor || 'var(--theme-brand-accent, #ffffff)';

  return (
    <section style={{ width: '100%', padding: isMobile ? '24px 16px' : '40px 48px', backgroundColor: 'var(--theme-background, #ffffff)', ...props._marginStyle }}>
      <div
        style={{
          maxWidth: props._layoutWidth ?? '1280px',
          margin: '0 auto',
          borderRadius: 'var(--theme-radius-lg, 20px)',
          overflow: 'hidden',
          background: bgColor,
          color: textColor,
          display: 'grid',
          gridTemplateColumns: layout === 'centered' || isMobile ? '1fr' : '1.15fr 0.85fr',
          alignItems: 'stretch',
          boxShadow: '0 20px 40px -15px rgba(0,0,0,0.18)',
          ...props._paddingStyle,
        }}
      >
        <div
          style={{
            padding: isMobile ? '32px 24px' : layout === 'centered' ? '56px 48px' : '52px 48px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: layout === 'centered' ? 'center' : 'flex-start',
            textAlign: layout === 'centered' ? 'center' : 'left',
            gap: '16px',
          }}
        >
          {eyebrow && (
            <span
              style={{
                display: 'inline-block',
                padding: '5px 12px',
                borderRadius: '999px',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.8px',
                textTransform: 'uppercase',
                backgroundColor: 'rgba(255,255,255,0.16)',
                color: accentColor,
              }}
            >
              {eyebrow}
            </span>
          )}
          <h2
            style={{
              margin: 0,
              fontSize: isMobile ? '28px' : '38px',
              fontWeight: 800,
              lineHeight: 1.15,
              color: textColor,
              fontFamily: 'var(--theme-font-heading), sans-serif',
            }}
          >
            {heading}
          </h2>
          <p
            style={{
              margin: 0,
              fontSize: isMobile ? '14px' : '16px',
              lineHeight: 1.6,
              color: textColor,
              opacity: 0.9,
              maxWidth: '520px',
            }}
          >
            {description}
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginTop: '8px', justifyContent: layout === 'centered' ? 'center' : 'flex-start' }}>
            <a
              href={buttonLink}
              onClick={(e) => e.preventDefault()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: `${buttonIcon?.gap ?? 8}px`,
                padding: '12px 24px',
                borderRadius: 'var(--theme-btn-primary-radius, 8px)',
                backgroundColor: '#ffffff',
                color: '#0f172a',
                fontWeight: 700,
                fontSize: '14px',
                textDecoration: 'none',
                flexDirection: buttonIcon?.position === 'right' ? 'row-reverse' : 'row',
              }}
            >
              {(buttonIcon?.iconType || buttonIcon?.customIconUrl || buttonIcon?.name || buttonIcon?.customUrl) ? (
                <RenderedPlatformIcon
                  iconType={buttonIcon?.iconType || buttonIcon?.name}
                  customIconUrl={buttonIcon?.customIconUrl || buttonIcon?.customUrl}
                  size={buttonIcon?.iconSize || buttonIcon?.size || 16}
                />
              ) : null}
              <span>{buttonText}</span>
            </a>

            {couponCode && (
              <span
                style={{
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px dashed rgba(255,255,255,0.45)',
                  fontSize: '12.5px',
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  letterSpacing: '0.5px',
                }}
              >
                CODE: {couponCode}
              </span>
            )}
          </div>
        </div>

        {layout !== 'centered' && (
          <div style={{ minHeight: isMobile ? '220px' : '320px', position: 'relative' }}>
            <img
              src={image}
              alt={heading}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          </div>
        )}
      </div>
    </section>
  );
};

export default PromoBannerSection;
