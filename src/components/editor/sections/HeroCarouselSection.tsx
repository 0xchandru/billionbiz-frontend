import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const DEFAULT_SLIDES = [
  {
    heading: 'Summer Collection',
    description: 'Brighten up your space with our new summer arrivals.',
    image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1200&h=600&fit=crop',
    buttonText: 'Shop Summer',
  },
  {
    heading: 'Modern Essentials',
    description: 'Clean lines and minimalist design for everyday living.',
    image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1200&h=600&fit=crop',
    buttonText: 'Shop Modern',
  },
];

const HeroCarouselSection: React.FC<{ props: Record<string, any> }> = ({ props }) => {
  const { device } = props;
  const isMobile = device === 'mobile';
  const layout = props.selectedLayout ?? props.layout ?? 'full';
  const slides = Array.isArray(props.slides) && props.slides.length > 0 ? props.slides : DEFAULT_SLIDES;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const autoPlay = props.autoPlay === true;
  const intervalMs = Math.max(1500, Number(props.interval ?? 5) * (Number(props.interval ?? 5) > 60 ? 1 : 1000));

  useEffect(() => {
    if (!autoPlay || isPaused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [autoPlay, isPaused, intervalMs, slides.length]);

  const safeIndex = activeIndex % slides.length;
  const current = slides[safeIndex];

  const bgColor = props.bgColor || 'var(--theme-background, #ffffff)';
  const headingColor = props.headingColor || '#ffffff';
  const textColor = props.textColor || '#f1f5f9';
  const buttonBg = props.buttonBg || 'var(--theme-btn-primary-bg, #ffffff)';
  const buttonColor = props.buttonColor || 'var(--theme-btn-primary-text, #0f172a)';

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      style={{
        width: '100%',
        backgroundColor: bgColor,
        padding: layout === 'contained' ? (isMobile ? '20px 16px' : '32px 48px') : '0',
        ...props._marginStyle,
      }}
    >
      <div
        style={{
          position: 'relative',
          maxWidth: layout === 'contained' ? (props._layoutWidth ?? '1280px') : '100%',
          margin: '0 auto',
          height: isMobile ? '360px' : '540px',
          borderRadius: layout === 'contained' ? 'var(--theme-radius-lg, 18px)' : '0',
          overflow: 'hidden',
          backgroundColor: '#0f172a',
        }}
      >
        <img
          src={current.image}
          alt={current.heading}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(90deg, rgba(15,23,42,0.78) 0%, rgba(15,23,42,0.35) 55%, rgba(15,23,42,0.12) 100%)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: isMobile ? '28px 24px' : '64px 72px',
          }}
        >
          <div style={{ maxWidth: '580px' }}>
            <h2
              style={{
                margin: '0 0 14px 0',
                fontFamily: 'var(--theme-h1-font, var(--theme-font-heading)), sans-serif',
                fontSize: isMobile ? 'calc(var(--theme-h1-size, 44px) * 0.72)' : 'calc(var(--theme-h1-size, 44px) * 1.15)',
                fontWeight: 'var(--theme-h1-weight, 700)' as any,
                lineHeight: 'var(--theme-h1-lh, 1.15)',
                letterSpacing: 'var(--theme-h1-ls, -1px)',
                textTransform: 'var(--theme-h1-transform, none)' as any,
                color: headingColor,
              }}
            >
              {current.heading}
            </h2>
            {current.description && (
              <p style={{ margin: '0 0 24px 0', color: textColor }}>
                {current.description}
              </p>
            )}
            {current.buttonText && (
              <button
                type="button"
                onClick={(e) => e.stopPropagation()}
                style={{
                  padding: '12px 26px',
                  borderRadius: 'var(--theme-btn-primary-radius, 8px)',
                  backgroundColor: buttonBg,
                  color: buttonColor,
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '14px',
                  cursor: 'pointer',
                }}
              >
                {current.buttonText}
              </button>
            )}
          </div>
        </div>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous slide"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((safeIndex - 1 + slides.length) % slides.length);
              }}
              style={{
                position: 'absolute',
                left: '16px',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                border: 'none',
                backgroundColor: 'rgba(255,255,255,0.88)',
                color: '#0f172a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((safeIndex + 1) % slides.length);
              }}
              style={{
                position: 'absolute',
                right: '16px',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                border: 'none',
                backgroundColor: 'rgba(255,255,255,0.88)',
                color: '#0f172a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <ChevronRight size={18} />
            </button>
            <div
              style={{
                position: 'absolute',
                bottom: '18px',
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                gap: '8px',
              }}
            >
              {slides.map((_: any, idx: number) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex(idx);
                  }}
                  style={{
                    width: idx === safeIndex ? '24px' : '8px',
                    height: '8px',
                    borderRadius: '999px',
                    border: 'none',
                    backgroundColor: idx === safeIndex ? '#ffffff' : 'rgba(255,255,255,0.45)',
                    cursor: 'pointer',
                    transition: 'width 0.2s ease',
                  }}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default HeroCarouselSection;
