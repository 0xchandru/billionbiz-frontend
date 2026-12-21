import React from 'react';
import { RenderedPlatformIcon } from '../ui/IconPickerControl';

const HeroBannerSection: React.FC<{ props: Record<string, any> }> = ({ props }) => {
  const { device } = props;
  const isMobile = device === 'mobile';
  const isTablet = device === 'tablet';

  const layout = props.selectedLayout ?? props.layout ?? 'left';
  const isFullBleed = layout === 'full-bleed';
  const isCenter = layout === 'center';
  const heroBgImage = (props.bgImage as string) || (isFullBleed ? (props.image as string) : '');
  const overlayOpacity = Number(props.bgOverlayOpacity ?? 35) / 100;
  const overlayColor = (props.bgOverlayColor && props.bgOverlayColor !== 'inherit') ? props.bgOverlayColor : '#0f172a';
  const extendBehindHeader = Boolean(props.extendBehindHeader || props._transparentHeaderOverlap);
  const overlayHeaderHeight = Number(props._transparentHeaderHeight || (isMobile ? 64 : 84));
  const basePaddingStyle = (props._paddingStyle || {}) as React.CSSProperties;
  const parsePx = (v: unknown, fallback: number) => {
    if (typeof v === 'number') return v;
    if (typeof v === 'string') {
      const n = parseFloat(v);
      return Number.isFinite(n) ? n : fallback;
    }
    return fallback;
  };
  const resolvedPadTop = parsePx(basePaddingStyle.paddingTop, isCenter ? (isMobile ? 60 : 100) : (isMobile ? 60 : 80));
  const bgColor = props.bgColor || props.backgroundColor || 'var(--theme-bg-section, var(--theme-background))';
  const headingColor =
    props.headingColor && props.headingColor !== 'inherit'
      ? props.headingColor
      : heroBgImage
      ? '#ffffff'
      : 'var(--theme-text-heading)';
  const textColor =
    props.textColor && props.textColor !== 'inherit'
      ? props.textColor
      : heroBgImage
      ? 'rgba(255,255,255,0.9)'
      : 'var(--theme-text-body)';
  const badgeBg = props.badgeBg || 'var(--theme-brand-secondary)';
  const badgeColor = props.badgeColor || 'var(--theme-text-inverse, #ffffff)';
  const primaryBtnIcon = props.primaryBtnIcon;
  const secondaryBtnIcon = props.secondaryBtnIcon;

  const badge = props.badge ?? 'New Arrival';
  const heading = props.heading ?? 'Elevate Your Creative Workflow';
  const description = props.description ?? 'Discover the tools that empower professionals to build stunning digital experiences with ease.';
  const primaryBtn = props.primaryBtn ?? 'Start Building Now';
  const secondaryBtn = props.secondaryBtn ?? 'Explore Templates';
  const image = props.image ?? 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&h=1000&fit=crop';

  const imageBlock = isFullBleed ? null : (
    <div style={{ flex: 1, display: 'flex', justifyContent: isMobile || isTablet ? 'center' : (layout === 'right' ? 'flex-start' : 'flex-end'), width: '100%' }}>
      <div style={{
        width: isMobile ? '100%' : '90%',
        height: isMobile ? '320px' : (isTablet ? '480px' : '640px'),
        backgroundImage: `url(${image})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        borderTopLeftRadius: layout === 'right' ? '0' : '400px',
        borderTopRightRadius: layout === 'right' ? '400px' : '400px',
        borderBottomLeftRadius: layout === 'right' ? '400px' : '0',
        boxShadow: '0 20px 40px -10px rgba(0,0,0,0.15)',
      }} />
    </div>
  );

  const minHeroHeight = Number(props.minHeight) || (isFullBleed ? 620 : 0);

  return (
    <section style={{
      width: '100%',
      backgroundColor: bgColor,
      background: heroBgImage ? undefined : bgColor,
      backgroundImage: heroBgImage ? `url("${heroBgImage}")` : undefined,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      minHeight: minHeroHeight ? `${minHeroHeight}px` : undefined,
      position: 'relative',
      overflow: 'hidden',
      display: 'flex',
      alignItems: 'center',
      ...props._marginStyle,
    }}>
      {heroBgImage && overlayOpacity > 0 && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: overlayColor,
            opacity: overlayOpacity,
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />
      )}
      <div style={{
        position: 'relative',
        zIndex: 1,
        width: '100%',
        display: 'flex',
        flexDirection: isCenter ? 'column' : (isMobile || isTablet ? 'column' : 'row'),
        alignItems: 'center',
        padding: isCenter 
          ? (isMobile ? '60px 24px' : '100px 40px')
          : (isMobile ? '60px 24px' : '80px 48px'),
        gap: isMobile ? '32px' : '48px',
        textAlign: isCenter ? 'center' : (isMobile || isTablet ? 'center' : 'left'),
        maxWidth: isFullBleed ? '1280px' : (props._layoutWidth ?? '100%'),
        margin: '0 auto',
        ...basePaddingStyle,
        paddingTop: extendBehindHeader
          ? `${resolvedPadTop + overlayHeaderHeight}px`
          : basePaddingStyle.paddingTop,
      }}>
      {layout === 'right' && !isMobile && !isTablet && imageBlock}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: isCenter ? 'center' : (isMobile || isTablet ? 'center' : 'flex-start'),
        maxWidth: isCenter ? '720px' : 'none',
        width: '100%',
      }}>
        <span style={{
          backgroundColor: badgeBg,
          color: badgeColor,
          fontSize: '13px',
          fontWeight: 600,
          padding: '8px 16px',
          borderRadius: '999px',
          marginBottom: '24px',
          letterSpacing: '0.5px',
        }}>
          {badge}
        </span>
        <h1 style={{
          fontSize: isMobile ? '40px' : (isCenter ? '64px' : '72px'),
          fontWeight: 800,
          lineHeight: 1.05,
          letterSpacing: '-2px',
          marginBottom: '24px',
          color: headingColor,
          fontFamily: 'var(--theme-font-heading), sans-serif',
        }}>
          {heading}
        </h1>
        <p style={{
          fontSize: isMobile ? '16px' : '20px',
          color: textColor,
          opacity: 0.85,
          lineHeight: 1.6,
          marginBottom: '40px',
          fontWeight: 400,
          maxWidth: '560px',
        }}>
          {description}
        </p>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: isMobile || isTablet || isCenter ? 'center' : 'flex-start' }}>
          <a
            href={props.primaryBtnLink || '#'}
            data-preview-link={props.primaryBtnLink || '#'}
            onClick={(e) => {
              if (!props.primaryBtnLink || props.primaryBtnLink === '#') e.preventDefault();
            }}
            className="theme-btn-primary"
            style={{
              textDecoration: 'none',
              ...(props.primaryBtnBg ? { backgroundColor: props.primaryBtnBg } : {}),
              ...(props.primaryBtnColor ? { color: props.primaryBtnColor } : {}),
              display: 'inline-flex',
              alignItems: 'center',
              flexDirection: primaryBtnIcon?.position === 'right' ? 'row-reverse' : primaryBtnIcon?.position === 'top' ? 'column' : 'row',
              gap: `${primaryBtnIcon?.gap ?? 8}px`,
            }}
          >
            {(primaryBtnIcon?.iconType || primaryBtnIcon?.customIconUrl || primaryBtnIcon?.name || primaryBtnIcon?.customUrl) && (
              <RenderedPlatformIcon
                iconType={primaryBtnIcon?.iconType || primaryBtnIcon?.name}
                customIconUrl={primaryBtnIcon?.customIconUrl || primaryBtnIcon?.customUrl}
                size={primaryBtnIcon?.iconSize || primaryBtnIcon?.size || 16}
              />
            )}
            {primaryBtnIcon?.iconPosition !== 'icon-only' && primaryBtnIcon?.position !== 'icon-only' && <span>{primaryBtn}</span>}
          </a>
          <a
            href={props.secondaryBtnLink || '#'}
            data-preview-link={props.secondaryBtnLink || '#'}
            onClick={(e) => {
              if (!props.secondaryBtnLink || props.secondaryBtnLink === '#') e.preventDefault();
            }}
            className="theme-btn-secondary"
            style={{
              textDecoration: 'none',
              ...(props.secondaryBtnBg ? { backgroundColor: props.secondaryBtnBg } : {}),
              ...(props.secondaryBtnColor ? { color: props.secondaryBtnColor, borderColor: props.secondaryBtnColor } : {}),
              display: 'inline-flex',
              alignItems: 'center',
              flexDirection: (secondaryBtnIcon?.iconPosition || secondaryBtnIcon?.position) === 'right' ? 'row-reverse' : (secondaryBtnIcon?.iconPosition || secondaryBtnIcon?.position) === 'top' ? 'column' : 'row',
              gap: `${secondaryBtnIcon?.iconGap ?? secondaryBtnIcon?.gap ?? 8}px`,
            }}
          >
            {(secondaryBtnIcon?.iconType || secondaryBtnIcon?.customIconUrl || secondaryBtnIcon?.name || secondaryBtnIcon?.customUrl) && (
              <RenderedPlatformIcon
                iconType={secondaryBtnIcon?.iconType || secondaryBtnIcon?.name}
                customIconUrl={secondaryBtnIcon?.customIconUrl || secondaryBtnIcon?.customUrl}
                size={secondaryBtnIcon?.iconSize || secondaryBtnIcon?.size || 16}
              />
            )}
            {secondaryBtnIcon?.iconPosition !== 'icon-only' && secondaryBtnIcon?.position !== 'icon-only' && <span>{secondaryBtn}</span>}
          </a>
        </div>
      </div>

      {!isCenter && !isFullBleed && layout !== 'right' && (
        <div style={{ flex: 1, display: 'flex', justifyContent: isMobile || isTablet ? 'center' : 'flex-end', width: '100%' }}>
          <div style={{
            width: isMobile ? '100%' : '90%',
            height: isMobile ? '320px' : (isTablet ? '480px' : '640px'),
            backgroundImage: `url(${image})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            borderTopLeftRadius: '400px',
            borderTopRightRadius: '400px',
            boxShadow: '0 20px 40px -10px rgba(0,0,0,0.15)',
          }} />
        </div>
      )}
      </div>
    </section>
  );
};

export default HeroBannerSection;
