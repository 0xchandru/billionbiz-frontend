import React, { useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import type { PageData, SectionData } from '../../store/siteStore';
import { SectionRenderer } from './SectionRenderer';
import { scrollPreviewToHeaderSection } from './utils/previewScroll';
import { useLandingEditorStore } from '../../store/landingEditorStore';
import { useSiteStore } from '../../store/siteStore';
import { getDefaultTheme } from './theme/themePresets';
import { ensureGoogleFontLoaded, syncUploadedFontsToHead } from './theme/fontCatalog';
import { 
  Settings, 
  Plus, 
  Home, 
  Search, 
  ShoppingCart, 
  User as UserIcon, 
  Heart, 
  Menu, 
  Grid, 
  List,
  Check,
  ArrowUp,
} from 'lucide-react';
import styles from '../../pages/editor/EditorLayout.module.css';
import { useEditorContextStore } from '../../store/editorContextStore';
import HeaderNavbarSection from './sections/HeaderNavbarSection';
import { FooterTreeRenderer } from './sections/FooterTreeRenderer';
import { getEditorPath } from './utils/editorNavigation';
import { SystemPageContentSection } from './sections/StorefrontSubPageSections';

const WhatsAppSvg: React.FC<{ size?: number }> = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2ZM12.04 20.15C10.56 20.15 9.11 19.76 7.85 19.01L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 14.99 3.8 13.47 3.8 11.91C3.8 7.37 7.5 3.67 12.05 3.67C14.25 3.67 16.32 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.04 20.15ZM16.56 14.39C16.31 14.26 15.09 13.66 14.86 13.58C14.63 13.5 14.47 13.46 14.31 13.71C14.15 13.95 13.69 14.5 13.55 14.66C13.41 14.82 13.27 14.84 13.02 14.72C12.77 14.59 11.98 14.33 11.04 13.49C10.3 12.84 9.8 12.03 9.66 11.78C9.52 11.54 9.64 11.4 9.77 11.28C9.88 11.17 10.02 10.99 10.14 10.84C10.27 10.7 10.31 10.59 10.39 10.43C10.47 10.27 10.43 10.13 10.37 10.01C10.31 9.89 9.83 8.7 9.62 8.21C9.43 7.73 9.23 7.79 9.07 7.78C8.93 7.78 8.76 7.77 8.6 7.77C8.44 7.77 8.17 7.83 7.95 8.07C7.72 8.32 7.09 8.91 7.09 10.11C7.09 11.32 7.97 12.48 8.09 12.64C8.21 12.8 9.82 15.28 12.28 16.34C12.87 16.59 13.32 16.74 13.68 16.85C14.27 17.04 14.81 17.01 15.24 16.95C15.72 16.88 16.71 16.35 16.92 15.76C17.12 15.17 17.12 14.66 17.06 14.56C17 14.45 16.82 14.39 16.56 14.39Z"
    />
  </svg>
);

interface PageRendererProps {
  page: PageData;
  overrideDevice?: string;
}

export const PageRenderer: React.FC<PageRendererProps> = ({ page, overrideDevice }) => {
  if (!page || !page.sections) {
    return null;
  }

  const navigate = useNavigate();
  const { 
    selectedSectionId, 
    setSelectedSectionId, 
    setAddSectionWidgetOpen, 
    setInsertIndex, 
    activePanel,
    selectedPageId,
    pagesNavLevel,
    navigateToPage,
    setRightSidebarOpen,
    isRightSidebarOpen,
    requestEditorSwitch
  } = useLandingEditorStore();
  const storeDevice = useLandingEditorStore(state => state.device);
  const device = overrideDevice || storeDevice;
  const { theme } = useSiteStore();
  const settings = useSiteStore(state => state.settings) || {};

  const defaultTheme = getDefaultTheme();
  const safeTheme = theme || defaultTheme;
  const p = safeTheme.palette || defaultTheme.palette;
  const t = safeTheme.typography || defaultTheme.typography;
  const b = safeTheme.buttons || defaultTheme.buttons;
  const e = safeTheme.effects || defaultTheme.effects;
  const stylesObj = t.styles || defaultTheme.typography.styles;
  const btnSizing = b.sizing || {
    paddingX: 22,
    paddingY: 12,
    fontSize: 14,
    letterSpacing: 0.2,
    textTransform: 'none',
    borderWidth: 1,
    shadow: 'none',
    iconGap: 8,
  };

  useEffect(() => {
    ensureGoogleFontLoaded(t.brandFont || t.headingFont);
    ensureGoogleFontLoaded(t.headingFont);
    ensureGoogleFontLoaded(t.subheadingFont || t.bodyFont);
    ensureGoogleFontLoaded(t.bodyFont);
    ensureGoogleFontLoaded(t.buttonFont);
    ensureGoogleFontLoaded(t.accentFont);
    syncUploadedFontsToHead(safeTheme.uploadedFonts);
  }, [t.brandFont, t.headingFont, t.subheadingFont, t.bodyFont, t.buttonFont, t.accentFont, safeTheme.uploadedFonts]);

  const resolveStyleFontVar = (familyKey?: string, fallbackVar: string = 'var(--theme-font-heading)') => {
    if (familyKey === 'brand') return 'var(--theme-font-brand)';
    if (familyKey === 'subheading') return 'var(--theme-font-subheading)';
    if (familyKey === 'body') return 'var(--theme-font-body)';
    if (familyKey === 'button') return 'var(--theme-font-button)';
    if (familyKey === 'accent') return 'var(--theme-font-accent)';
    if (familyKey === 'heading') return 'var(--theme-font-heading)';
    return fallbackVar;
  };
  const hScale = Math.max(0.8, Math.min(1.4, (t.headingScale ?? 100) / 100));
  const bScale = Math.max(0.8, Math.min(1.3, (t.bodyScale ?? 100) / 100));
  const scaledH = (size: number) => Math.round(size * hScale * 10) / 10;
  const scaledB = (size: number) => Math.round(size * bScale * 10) / 10;

  const customColorVars = (safeTheme.customColors || [])
    .map((cc) => `--theme-custom-${cc.id}: ${cc.value};`)
    .join('\n      ');

  const btnShadowCss =
    btnSizing.shadow === 'sm' ? '0 2px 6px rgba(0,0,0,0.08)'
      : btnSizing.shadow === 'md' ? '0 6px 14px rgba(0,0,0,0.12)'
      : btnSizing.shadow === 'lg' ? '0 12px 24px rgba(0,0,0,0.18)'
      : 'none';

  const primaryBaseBg =
    !b.primary?.bg || b.primary.bg === 'inherit'
      ? (p.brand?.primary || safeTheme.colors?.primary || defaultTheme.palette.brand.primary)
      : b.primary.bg;
  const primaryBaseText =
    !b.primary?.text || b.primary.text === 'inherit'
      ? (p.text?.inverse || defaultTheme.palette.text.inverse)
      : b.primary.text;

  const primaryComputedBg =
    b.style === 'outline' || b.style === 'ghost' ? 'transparent'
      : b.style === 'soft' ? `color-mix(in srgb, ${primaryBaseBg} 14%, transparent)`
      : primaryBaseBg;

  const primaryComputedText =
    b.style === 'outline' || b.style === 'ghost' || b.style === 'soft'
      ? primaryBaseBg
      : primaryBaseText;

  const primaryComputedBorder =
    b.style === 'ghost' ? '1px solid transparent'
      : (b.primary?.border || `1px solid ${primaryBaseBg}`);

  const themeStyles = useMemo(() => `
    .preview-theme-wrapper {
      /* Palette: Brand */
      --theme-brand-primary: ${p.brand?.primary || safeTheme.colors?.primary || defaultTheme.palette.brand.primary};
      --theme-brand-secondary: ${p.brand?.secondary || safeTheme.colors?.secondary || defaultTheme.palette.brand.secondary};
      --theme-brand-accent: ${p.brand?.accent || safeTheme.colors?.accent || defaultTheme.palette.brand.accent};
      --theme-brand-link: ${p.brand?.link || safeTheme.colors?.primary || defaultTheme.palette.brand.link};

      /* Palette: Background */
      --theme-bg-background: ${p.background?.background || safeTheme.colors?.background || defaultTheme.palette.background.background};
      --theme-bg-surface: ${p.background?.surface || defaultTheme.palette.background.surface};
      --theme-bg-section: ${p.background?.sectionBg || defaultTheme.palette.background.sectionBg};
      --theme-bg-container: ${p.background?.containerBg || defaultTheme.palette.background.containerBg};
      --theme-bg-card: ${p.background?.surface || defaultTheme.palette.background.surface};
      --theme-surface: ${p.background?.surface || defaultTheme.palette.background.surface};

      /* Palette: Footer */
      --theme-footer-bg: ${p.background?.footerBg || '#09090b'};
      --theme-footer-text: ${p.text?.footerText || '#ffffff'};
      --theme-footer-muted: ${p.text?.footerMuted || '#a1a1aa'};
      --theme-footer-border: ${p.border?.footerBorder || 'rgba(255, 255, 255, 0.12)'};

      /* Palette: Text */
      --theme-text-heading: ${p.text?.heading || safeTheme.colors?.text || defaultTheme.palette.text.heading};
      --theme-text-subheading: ${p.text?.subheading || defaultTheme.palette.text.subheading};
      --theme-text-body: ${p.text?.body || safeTheme.colors?.text || defaultTheme.palette.text.body};
      --theme-text-muted: ${p.text?.muted || defaultTheme.palette.text.muted};
      --theme-text-inverse: ${p.text?.inverse || defaultTheme.palette.text.inverse};

      /* Palette: Border */
      --theme-border-border: ${p.border?.border || safeTheme.colors?.border || defaultTheme.palette.border.border};
      --theme-border-default: ${p.border?.border || safeTheme.colors?.border || defaultTheme.palette.border.border};
      --theme-border-divider: ${p.border?.divider || defaultTheme.palette.border.divider};

      /* Palette: States */
      --theme-state-success: ${p.states?.success || defaultTheme.palette.states.success};
      --theme-state-warning: ${p.states?.warning || defaultTheme.palette.states.warning};
      --theme-state-error: ${p.states?.error || defaultTheme.palette.states.error};
      --theme-state-info: ${p.states?.info || defaultTheme.palette.states.info};

      /* Custom Colors */
      ${customColorVars}

      /* Typography Tokens (6 semantic families + proportional scales) */
      --theme-font-brand: ${t.brandFont || t.headingFont || defaultTheme.typography.headingFont};
      --theme-font-heading: ${t.headingFont || defaultTheme.typography.headingFont};
      --theme-font-subheading: ${t.subheadingFont || t.bodyFont || defaultTheme.typography.bodyFont};
      --theme-font-body: ${t.bodyFont || defaultTheme.typography.bodyFont};
      --theme-font-button: ${t.buttonFont || t.bodyFont || defaultTheme.typography.buttonFont};
      --theme-font-accent: ${t.accentFont || t.headingFont || defaultTheme.typography.accentFont};
      --theme-base-size: ${t.baseSize ?? defaultTheme.typography.baseSize}px;
      --theme-heading-scale: ${hScale};
      --theme-body-scale: ${bScale};
      --theme-h1-font: ${resolveStyleFontVar(stylesObj.h1?.fontFamily, 'var(--theme-font-heading)')};
      --theme-h1-size: ${scaledH(stylesObj.h1?.fontSize ?? 44)}px;
      --theme-h1-weight: ${stylesObj.h1?.fontWeight ?? 700};
      --theme-h1-lh: ${stylesObj.h1?.lineHeight ?? 1.15};
      --theme-h1-ls: ${stylesObj.h1?.letterSpacing ?? -1}px;
      --theme-h1-transform: ${stylesObj.h1?.textTransform ?? 'none'};
      --theme-h2-font: ${resolveStyleFontVar(stylesObj.h2?.fontFamily, 'var(--theme-font-heading)')};
      --theme-h2-size: ${scaledH(stylesObj.h2?.fontSize ?? 34)}px;
      --theme-h2-weight: ${stylesObj.h2?.fontWeight ?? 700};
      --theme-h2-lh: ${stylesObj.h2?.lineHeight ?? 1.2};
      --theme-h2-ls: ${stylesObj.h2?.letterSpacing ?? -0.5}px;
      --theme-h2-transform: ${stylesObj.h2?.textTransform ?? 'none'};
      --theme-h3-font: ${resolveStyleFontVar(stylesObj.h3?.fontFamily, 'var(--theme-font-heading)')};
      --theme-h3-size: ${scaledH(stylesObj.h3?.fontSize ?? 26)}px;
      --theme-h3-weight: ${stylesObj.h3?.fontWeight ?? 600};
      --theme-h3-lh: ${stylesObj.h3?.lineHeight ?? 1.25};
      --theme-h3-ls: ${stylesObj.h3?.letterSpacing ?? -0.3}px;
      --theme-h3-transform: ${stylesObj.h3?.textTransform ?? 'none'};
      --theme-h4-font: ${resolveStyleFontVar(stylesObj.h4?.fontFamily, 'var(--theme-font-heading)')};
      --theme-h4-size: ${scaledH(stylesObj.h4?.fontSize ?? 20)}px;
      --theme-h4-weight: ${stylesObj.h4?.fontWeight ?? 600};
      --theme-h4-lh: ${stylesObj.h4?.lineHeight ?? 1.3};
      --theme-h4-ls: ${stylesObj.h4?.letterSpacing ?? 0}px;
      --theme-h4-transform: ${stylesObj.h4?.textTransform ?? 'none'};
      --theme-subheading-font: ${resolveStyleFontVar(stylesObj.subheading?.fontFamily, 'var(--theme-font-subheading)')};
      --theme-subheading-size: ${scaledB(stylesObj.subheading?.fontSize ?? 18)}px;
      --theme-subheading-weight: ${stylesObj.subheading?.fontWeight ?? 400};
      --theme-subheading-lh: ${stylesObj.subheading?.lineHeight ?? 1.55};
      --theme-subheading-ls: ${stylesObj.subheading?.letterSpacing ?? 0}px;
      --theme-subheading-transform: ${stylesObj.subheading?.textTransform ?? 'none'};
      --theme-body-font: ${resolveStyleFontVar(stylesObj.body?.fontFamily, 'var(--theme-font-body)')};
      --theme-body-size: ${scaledB(stylesObj.body?.fontSize ?? t.baseSize ?? 16)}px;
      --theme-body-weight: ${stylesObj.body?.fontWeight ?? 400};
      --theme-body-lh: ${stylesObj.body?.lineHeight ?? 1.6};
      --theme-body-ls: ${stylesObj.body?.letterSpacing ?? 0}px;
      --theme-body-transform: ${stylesObj.body?.textTransform ?? 'none'};
      --theme-eyebrow-font: ${resolveStyleFontVar(stylesObj.eyebrow?.fontFamily, 'var(--theme-font-accent)')};
      --theme-eyebrow-size: ${scaledB(stylesObj.eyebrow?.fontSize ?? 12)}px;
      --theme-eyebrow-weight: ${stylesObj.eyebrow?.fontWeight ?? 700};
      --theme-eyebrow-lh: ${stylesObj.eyebrow?.lineHeight ?? 1.2};
      --theme-eyebrow-ls: ${stylesObj.eyebrow?.letterSpacing ?? 1.2}px;
      --theme-eyebrow-transform: ${stylesObj.eyebrow?.textTransform ?? 'uppercase'};
      --theme-nav-font: ${resolveStyleFontVar(stylesObj.navigation?.fontFamily, 'var(--theme-font-body)')};
      --theme-nav-size: ${scaledB(stylesObj.navigation?.fontSize ?? 14)}px;
      --theme-nav-weight: ${stylesObj.navigation?.fontWeight ?? 500};
      --theme-nav-lh: ${stylesObj.navigation?.lineHeight ?? 1.2};
      --theme-nav-ls: ${stylesObj.navigation?.letterSpacing ?? 0.2}px;
      --theme-nav-transform: ${stylesObj.navigation?.textTransform ?? 'none'};

      /* Button Tokens */
      --theme-btn-primary-bg: ${primaryComputedBg};
      --theme-btn-primary-text: ${primaryComputedText};
      --theme-btn-primary-border: ${primaryComputedBorder};
      --theme-btn-primary-radius: ${b.primary?.borderRadius || defaultTheme.buttons.primary.borderRadius};
      --theme-btn-primary-weight: ${b.primary?.fontWeight ?? defaultTheme.buttons.primary.fontWeight};
      --theme-btn-primary-hover-bg: ${b.primary?.hoverBg || primaryBaseBg};
      --theme-btn-primary-hover-text: ${b.primary?.hoverText || primaryComputedText};
      --theme-btn-hover-bg: var(--theme-btn-primary-hover-bg);
      --theme-btn-hover-text: var(--theme-btn-primary-hover-text);

      --theme-btn-secondary-bg: ${b.secondary?.bg || defaultTheme.buttons.secondary.bg};
      --theme-btn-secondary-text: ${b.secondary?.text || defaultTheme.buttons.secondary.text};
      --theme-btn-secondary-border: ${b.secondary?.border || defaultTheme.buttons.secondary.border};
      --theme-btn-secondary-radius: ${b.secondary?.borderRadius || defaultTheme.buttons.secondary.borderRadius};
      --theme-btn-secondary-hover-bg: ${b.secondary?.hoverBg || p.background?.surface || '#f4f4f5'};
      --theme-btn-secondary-hover-text: ${b.secondary?.hoverText || b.secondary?.text || defaultTheme.buttons.secondary.text};
      --theme-btn-secondary-hover-border: ${b.secondary?.hoverBorder ? `1px solid ${b.secondary.hoverBorder}` : (b.secondary?.border || defaultTheme.buttons.secondary.border)};

      --theme-btn-ghost-bg: ${b.ghost?.bg || 'transparent'};
      --theme-btn-ghost-text: ${b.ghost?.text || p.brand?.primary || '#000000'};
      --theme-btn-ghost-border: ${b.ghost?.border || '1px solid transparent'};
      --theme-btn-ghost-radius: ${b.ghost?.borderRadius || b.primary?.borderRadius || '8px'};
      --theme-btn-ghost-hover-bg: ${b.ghost?.hoverBg || p.background?.surface || '#f4f4f5'};
      --theme-btn-ghost-hover-text: ${b.ghost?.hoverText || p.text?.heading || '#000000'};
      --theme-btn-ghost-hover-border: ${b.ghost?.hoverBorder ? `1px solid ${b.ghost.hoverBorder}` : '1px solid transparent'};

      /* Per-variant sizing helpers */
      ${(() => {
        const pW = b.primary?.widthMode ?? btnSizing.widthMode ?? 'default';
        const pMax = b.primary?.maxWidth ?? btnSizing.maxWidth ?? 0;
        const pCustom = b.primary?.customWidth ?? btnSizing.customWidth ?? 220;
        const sW = b.secondary?.widthMode ?? btnSizing.widthMode ?? 'default';
        const sMax = b.secondary?.maxWidth ?? btnSizing.maxWidth ?? 0;
        const sCustom = b.secondary?.customWidth ?? btnSizing.customWidth ?? 220;
        const gW = b.ghost?.widthMode ?? 'default';
        const gMax = b.ghost?.maxWidth ?? 0;
        const gCustom = b.ghost?.customWidth ?? 200;
        return `
      --theme-btn-width: ${pW === 'full' ? '100%' : pW === 'custom' ? `${pCustom}px` : 'auto'};
      --theme-btn-max-width: ${pW === 'full' && pMax ? `${pMax}px` : 'none'};
      --theme-btn-primary-px: ${b.primary?.paddingX ?? btnSizing.paddingX}px;
      --theme-btn-primary-py: ${b.primary?.paddingY ?? btnSizing.paddingY}px;
      --theme-btn-primary-font-size: ${b.primary?.fontSize ?? stylesObj.button?.fontSize ?? btnSizing.fontSize}px;
      --theme-btn-secondary-width: ${sW === 'full' ? '100%' : sW === 'custom' ? `${sCustom}px` : 'auto'};
      --theme-btn-secondary-max-width: ${sW === 'full' && sMax ? `${sMax}px` : 'none'};
      --theme-btn-secondary-px: ${b.secondary?.paddingX ?? btnSizing.paddingX}px;
      --theme-btn-secondary-py: ${b.secondary?.paddingY ?? btnSizing.paddingY}px;
      --theme-btn-secondary-font-size: ${b.secondary?.fontSize ?? stylesObj.button?.fontSize ?? btnSizing.fontSize}px;
      --theme-btn-ghost-width: ${gW === 'full' ? '100%' : gW === 'custom' ? `${gCustom}px` : 'auto'};
      --theme-btn-ghost-max-width: ${gW === 'full' && gMax ? `${gMax}px` : 'none'};
      --theme-btn-ghost-px: ${b.ghost?.paddingX ?? btnSizing.paddingX}px;
      --theme-btn-ghost-py: ${b.ghost?.paddingY ?? btnSizing.paddingY}px;
      --theme-btn-ghost-font-size: ${b.ghost?.fontSize ?? stylesObj.button?.fontSize ?? btnSizing.fontSize}px;`;
      })()}
      --theme-btn-primary-hover-border: ${b.primary?.hoverBorder ? `1px solid ${b.primary.hoverBorder}` : primaryComputedBorder};

      --theme-btn-padding-x: ${btnSizing.paddingX}px;
      --theme-btn-padding-y: ${btnSizing.paddingY}px;
      --theme-btn-font-size: ${stylesObj.button?.fontSize ?? btnSizing.fontSize}px;
      --theme-btn-letter-spacing: ${stylesObj.button?.letterSpacing ?? btnSizing.letterSpacing}px;
      --theme-btn-text-transform: ${btnSizing.textTransform};
      --theme-btn-shadow: ${btnShadowCss};
      --theme-btn-icon-gap: ${btnSizing.iconGap}px;
      --theme-btn-hover-opacity: ${b.states?.hoverOpacity ?? 0.92};
      --theme-btn-pressed-scale: ${b.states?.pressedScale ?? 0.98};
      --theme-btn-focus-ring: ${b.states?.focusRingColor || p.brand?.accent || '#000000'};

      /* Effects & Compound Layout Tokens */
      --theme-radius: ${e.borderRadius || safeTheme.ui?.borderRadius || defaultTheme.effects.borderRadius};
      --theme-radius-md: ${e.borderRadius || safeTheme.ui?.borderRadius || defaultTheme.effects.borderRadius};
      --theme-radius-lg: calc(${parseInt(String(e.borderRadius || safeTheme.ui?.borderRadius || '8'), 10) || 8}px + 4px);
      --theme-card-radius: ${safeTheme.layout?.cardRadius ?? (parseInt(String(e.borderRadius || '8'), 10) || 8)}px;
      --theme-input-radius: ${safeTheme.layout?.inputRadius ?? 8}px;
      --theme-section-spacing: ${safeTheme.layout?.sectionSpacing ?? 64}px;
      --theme-grid-gap: ${safeTheme.layout?.gridGap ?? 24}px;
      --theme-shadow: ${e.shadow || safeTheme.ui?.shadow || defaultTheme.effects.shadow};
      --theme-transition: ${e.transition || defaultTheme.effects.transition};

      /* Legacy compatibility aliases */
      --theme-primary: var(--theme-brand-primary);
      --theme-secondary: var(--theme-brand-secondary);
      --theme-background: var(--theme-bg-background);
      --theme-text: var(--theme-text-body);
      --theme-accent: var(--theme-brand-accent);
      --theme-border: var(--theme-border-border);
      --theme-max-width: ${safeTheme.layout?.maxWidth ?? defaultTheme.layout.maxWidth}px;

      font-family: var(--theme-font-body);
      font-size: var(--theme-base-size);
      color: var(--theme-text-body);
      background-color: var(--theme-bg-background);
    }
    
    .preview-theme-wrapper h1 {
      font-family: ${resolveStyleFontVar(stylesObj.h1?.fontFamily, 'var(--theme-font-heading)')};
      font-size: ${scaledH(stylesObj.h1?.fontSize ?? 44)}px;
      font-weight: ${stylesObj.h1?.fontWeight ?? 700};
      line-height: ${stylesObj.h1?.lineHeight ?? 1.15};
      letter-spacing: ${stylesObj.h1?.letterSpacing ?? -1}px;
      text-transform: ${stylesObj.h1?.textTransform ?? 'none'};
      color: var(--theme-text-heading);
    }
    .preview-theme-wrapper h2 {
      font-family: ${resolveStyleFontVar(stylesObj.h2?.fontFamily, 'var(--theme-font-heading)')};
      font-size: ${scaledH(stylesObj.h2?.fontSize ?? 34)}px;
      font-weight: ${stylesObj.h2?.fontWeight ?? 700};
      line-height: ${stylesObj.h2?.lineHeight ?? 1.2};
      letter-spacing: ${stylesObj.h2?.letterSpacing ?? -0.5}px;
      text-transform: ${stylesObj.h2?.textTransform ?? 'none'};
      color: var(--theme-text-heading);
    }
    .preview-theme-wrapper h3 {
      font-family: ${resolveStyleFontVar(stylesObj.h3?.fontFamily, 'var(--theme-font-heading)')};
      font-size: ${scaledH(stylesObj.h3?.fontSize ?? 26)}px;
      font-weight: ${stylesObj.h3?.fontWeight ?? 600};
      line-height: ${stylesObj.h3?.lineHeight ?? 1.25};
      letter-spacing: ${stylesObj.h3?.letterSpacing ?? -0.3}px;
      text-transform: ${stylesObj.h3?.textTransform ?? 'none'};
      color: var(--theme-text-heading);
    }
    .preview-theme-wrapper h4 {
      font-family: ${resolveStyleFontVar(stylesObj.h4?.fontFamily, 'var(--theme-font-heading)')};
      font-size: ${scaledH(stylesObj.h4?.fontSize ?? 20)}px;
      font-weight: ${stylesObj.h4?.fontWeight ?? 600};
      line-height: ${stylesObj.h4?.lineHeight ?? 1.3};
      letter-spacing: ${stylesObj.h4?.letterSpacing ?? 0}px;
      text-transform: ${stylesObj.h4?.textTransform ?? 'none'};
      color: var(--theme-text-heading);
    }
    .preview-theme-wrapper h5 {
      font-family: ${resolveStyleFontVar(stylesObj.h5?.fontFamily, 'var(--theme-font-heading)')};
      font-size: ${scaledH(stylesObj.h5?.fontSize ?? 17)}px;
      font-weight: ${stylesObj.h5?.fontWeight ?? 600};
      line-height: ${stylesObj.h5?.lineHeight ?? 1.35};
      letter-spacing: ${stylesObj.h5?.letterSpacing ?? 0}px;
      text-transform: ${stylesObj.h5?.textTransform ?? 'none'};
      color: var(--theme-text-heading);
    }
    .preview-theme-wrapper h6 {
      font-family: ${resolveStyleFontVar(stylesObj.h6?.fontFamily, 'var(--theme-font-heading)')};
      font-size: ${scaledH(stylesObj.h6?.fontSize ?? 14)}px;
      font-weight: ${stylesObj.h6?.fontWeight ?? 600};
      line-height: ${stylesObj.h6?.lineHeight ?? 1.4};
      letter-spacing: ${stylesObj.h6?.letterSpacing ?? 0.4}px;
      text-transform: ${stylesObj.h6?.textTransform ?? 'uppercase'};
      color: var(--theme-text-heading);
    }
    .preview-theme-wrapper .theme-subheading {
      font-family: ${resolveStyleFontVar(stylesObj.subheading?.fontFamily, 'var(--theme-font-subheading)')};
      font-size: ${scaledB(stylesObj.subheading?.fontSize ?? 18)}px;
      font-weight: ${stylesObj.subheading?.fontWeight ?? 400};
      line-height: ${stylesObj.subheading?.lineHeight ?? 1.55};
      letter-spacing: ${stylesObj.subheading?.letterSpacing ?? 0}px;
      text-transform: ${stylesObj.subheading?.textTransform ?? 'none'};
    }
    .preview-theme-wrapper p {
      font-family: ${resolveStyleFontVar(stylesObj.body?.fontFamily, 'var(--theme-font-body)')};
      font-size: ${scaledB(stylesObj.body?.fontSize ?? t.baseSize ?? 16)}px;
      font-weight: ${stylesObj.body?.fontWeight ?? 400};
      line-height: ${stylesObj.body?.lineHeight ?? 1.6};
      letter-spacing: ${stylesObj.body?.letterSpacing ?? 0}px;
      text-transform: ${stylesObj.body?.textTransform ?? 'none'};
      color: var(--theme-text-body);
    }
    .preview-theme-wrapper .theme-eyebrow {
      font-family: ${resolveStyleFontVar(stylesObj.eyebrow?.fontFamily, 'var(--theme-font-accent)')};
      font-size: ${scaledB(stylesObj.eyebrow?.fontSize ?? 12)}px;
      font-weight: ${stylesObj.eyebrow?.fontWeight ?? 700};
      line-height: ${stylesObj.eyebrow?.lineHeight ?? 1.2};
      letter-spacing: ${stylesObj.eyebrow?.letterSpacing ?? 1.2}px;
      text-transform: ${stylesObj.eyebrow?.textTransform ?? 'uppercase'};
    }
    .preview-theme-wrapper .theme-brand-name {
      font-family: var(--theme-font-brand, var(--theme-font-heading));
    }
    .preview-theme-wrapper small {
      font-family: ${resolveStyleFontVar(stylesObj.small?.fontFamily, 'var(--theme-font-body)')};
      font-size: ${scaledB(stylesObj.small?.fontSize ?? 14)}px;
      font-weight: ${stylesObj.small?.fontWeight ?? 400};
      line-height: ${stylesObj.small?.lineHeight ?? 1.5};
      letter-spacing: ${stylesObj.small?.letterSpacing ?? 0}px;
      text-transform: ${stylesObj.small?.textTransform ?? 'none'};
    }
    .preview-theme-wrapper .theme-caption {
      font-family: ${resolveStyleFontVar(stylesObj.caption?.fontFamily, 'var(--theme-font-body)')};
      font-size: ${scaledB(stylesObj.caption?.fontSize ?? 12)}px;
      font-weight: ${stylesObj.caption?.fontWeight ?? 400};
      line-height: ${stylesObj.caption?.lineHeight ?? 1.4};
      letter-spacing: ${stylesObj.caption?.letterSpacing ?? 0.2}px;
      text-transform: ${stylesObj.caption?.textTransform ?? 'none'};
    }
    .preview-theme-wrapper .theme-label {
      font-family: ${resolveStyleFontVar(stylesObj.label?.fontFamily, 'var(--theme-font-body)')};
      font-size: ${scaledB(stylesObj.label?.fontSize ?? 13)}px;
      font-weight: ${stylesObj.label?.fontWeight ?? 600};
      line-height: ${stylesObj.label?.lineHeight ?? 1.2};
      letter-spacing: ${stylesObj.label?.letterSpacing ?? 0.4}px;
      text-transform: ${stylesObj.label?.textTransform ?? 'none'};
    }
    .preview-theme-wrapper .theme-nav-link {
      font-family: ${resolveStyleFontVar(stylesObj.navigation?.fontFamily, 'var(--theme-font-body)')};
      font-size: ${scaledB(stylesObj.navigation?.fontSize ?? 14)}px;
      font-weight: ${stylesObj.navigation?.fontWeight ?? 500};
      line-height: ${stylesObj.navigation?.lineHeight ?? 1.2};
      letter-spacing: ${stylesObj.navigation?.letterSpacing ?? 0.2}px;
      text-transform: ${stylesObj.navigation?.textTransform ?? 'none'};
    }
    .preview-theme-wrapper blockquote,
    .preview-theme-wrapper .theme-quote {
      font-family: ${resolveStyleFontVar(stylesObj.quote?.fontFamily, 'var(--theme-font-heading)')};
      font-size: ${scaledH(stylesObj.quote?.fontSize ?? 18)}px;
      font-weight: ${stylesObj.quote?.fontWeight ?? 500};
      line-height: ${stylesObj.quote?.lineHeight ?? 1.55};
      letter-spacing: ${stylesObj.quote?.letterSpacing ?? 0}px;
      text-transform: ${stylesObj.quote?.textTransform ?? 'none'};
    }
    .preview-theme-wrapper .theme-btn-primary {
      font-family: var(--theme-font-button);
      background: var(--theme-btn-primary-bg);
      color: var(--theme-btn-primary-text);
      border: var(--theme-btn-primary-border);
      border-radius: var(--theme-btn-primary-radius);
      font-weight: var(--theme-btn-primary-weight);
      font-size: var(--theme-btn-primary-font-size, var(--theme-btn-font-size));
      letter-spacing: ${b.primary?.letterSpacing ?? stylesObj.button?.letterSpacing ?? btnSizing.letterSpacing}px;
      text-transform: ${b.primary?.textTransform ?? btnSizing.textTransform};
      padding: var(--theme-btn-primary-py, var(--theme-btn-padding-y)) var(--theme-btn-primary-px, var(--theme-btn-padding-x));
      width: var(--theme-btn-width);
      max-width: var(--theme-btn-max-width);
      box-shadow: var(--theme-btn-shadow);
      gap: var(--theme-btn-icon-gap);
      transition: transform 0.18s ease, box-shadow 0.18s ease, background 0.18s ease, color 0.18s ease, border-color 0.18s ease, opacity 0.18s ease;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .preview-theme-wrapper .theme-btn-primary:hover {
      background: var(--theme-btn-primary-hover-bg) !important;
      color: var(--theme-btn-primary-hover-text) !important;
      border: var(--theme-btn-primary-hover-border) !important;
      opacity: ${b.primary?.hoverOpacity ?? b.states?.hoverOpacity ?? 0.94};
      transform: ${(b.primary?.hoverEffect || (b.states?.hoverLift ? 'lift' : 'none')) === 'lift' ? 'translateY(-2px)' : b.primary?.hoverEffect === 'scale' ? 'scale(1.03)' : b.primary?.hoverEffect === 'shadow-pop' ? 'translate(-1px, -2px)' : 'none'} !important;
      box-shadow: ${b.primary?.hoverEffect === 'glow' ? `0 0 0 4px color-mix(in srgb, ${primaryBaseBg} 28%, transparent)` : b.primary?.hoverEffect === 'shadow-pop' ? '4px 4px 0px var(--theme-text-heading, #0f172a)' : (b.primary?.hoverEffect || (b.states?.hoverLift ? 'lift' : 'none')) === 'lift' ? '0 8px 18px rgba(0, 0, 0, 0.16)' : 'var(--theme-btn-shadow)'} !important;
    }
    .preview-theme-wrapper .theme-btn-primary:active {
      transform: scale(var(--theme-btn-pressed-scale)) !important;
    }
    .preview-theme-wrapper .theme-btn-secondary {
      font-family: var(--theme-font-button);
      background: var(--theme-btn-secondary-bg);
      color: var(--theme-btn-secondary-text);
      border: var(--theme-btn-secondary-border);
      border-radius: var(--theme-btn-secondary-radius);
      font-weight: ${b.secondary?.fontWeight ?? 600};
      font-size: var(--theme-btn-secondary-font-size, var(--theme-btn-font-size));
      letter-spacing: ${b.secondary?.letterSpacing ?? stylesObj.button?.letterSpacing ?? btnSizing.letterSpacing}px;
      text-transform: ${b.secondary?.textTransform ?? btnSizing.textTransform};
      padding: var(--theme-btn-secondary-py, var(--theme-btn-padding-y)) var(--theme-btn-secondary-px, var(--theme-btn-padding-x));
      width: var(--theme-btn-secondary-width, var(--theme-btn-width));
      max-width: var(--theme-btn-secondary-max-width, var(--theme-btn-max-width));
      box-shadow: ${b.secondary?.shadow === 'sm' ? '0 2px 6px rgba(15,23,42,0.08)' : b.secondary?.shadow === 'md' ? '0 6px 14px rgba(15,23,42,0.12)' : b.secondary?.shadow === 'lg' ? '0 12px 24px rgba(15,23,42,0.18)' : 'none'};
      gap: var(--theme-btn-icon-gap);
      transition: transform 0.18s ease, box-shadow 0.18s ease, background 0.18s ease, color 0.18s ease, border-color 0.18s ease, opacity 0.18s ease;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .preview-theme-wrapper .theme-btn-secondary:hover {
      background: var(--theme-btn-secondary-hover-bg) !important;
      color: var(--theme-btn-secondary-hover-text) !important;
      border: var(--theme-btn-secondary-hover-border) !important;
      opacity: ${b.secondary?.hoverOpacity ?? b.states?.hoverOpacity ?? 0.94};
      transform: ${(b.secondary?.hoverEffect || (b.states?.hoverLift ? 'lift' : 'none')) === 'lift' ? 'translateY(-2px)' : b.secondary?.hoverEffect === 'scale' ? 'scale(1.03)' : b.secondary?.hoverEffect === 'shadow-pop' ? 'translate(-1px, -2px)' : 'none'} !important;
      box-shadow: ${b.secondary?.hoverEffect === 'glow' ? `0 0 0 4px color-mix(in srgb, ${b.secondary?.text || primaryBaseBg} 24%, transparent)` : b.secondary?.hoverEffect === 'shadow-pop' ? '4px 4px 0px var(--theme-text-heading, #0f172a)' : (b.secondary?.hoverEffect || (b.states?.hoverLift ? 'lift' : 'none')) === 'lift' ? '0 8px 18px rgba(0, 0, 0, 0.12)' : 'none'} !important;
    }
    .preview-theme-wrapper .theme-btn-ghost {
      font-family: var(--theme-font-button);
      background: var(--theme-btn-ghost-bg);
      color: var(--theme-btn-ghost-text);
      border: var(--theme-btn-ghost-border);
      border-radius: var(--theme-btn-ghost-radius);
      font-weight: ${b.ghost?.fontWeight ?? 600};
      font-size: var(--theme-btn-ghost-font-size, var(--theme-btn-font-size));
      letter-spacing: ${b.ghost?.letterSpacing ?? stylesObj.button?.letterSpacing ?? btnSizing.letterSpacing}px;
      text-transform: ${b.ghost?.textTransform ?? btnSizing.textTransform};
      padding: var(--theme-btn-ghost-py, var(--theme-btn-padding-y)) var(--theme-btn-ghost-px, var(--theme-btn-padding-x));
      width: var(--theme-btn-ghost-width, auto);
      max-width: var(--theme-btn-ghost-max-width, none);
      gap: var(--theme-btn-icon-gap);
      transition: transform 0.18s ease, box-shadow 0.18s ease, background 0.18s ease, color 0.18s ease, opacity 0.18s ease;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .preview-theme-wrapper .theme-btn-ghost:hover {
      background: var(--theme-btn-ghost-hover-bg) !important;
      color: var(--theme-btn-ghost-hover-text) !important;
      border: var(--theme-btn-ghost-hover-border) !important;
      opacity: ${b.ghost?.hoverOpacity ?? b.states?.hoverOpacity ?? 0.94};
      transform: ${(b.ghost?.hoverEffect || 'scale') === 'lift' ? 'translateY(-2px)' : (b.ghost?.hoverEffect || 'scale') === 'scale' ? 'scale(1.03)' : 'none'} !important;
    }
    /* Global Inputs Design Tokens (synced from Buttons & Inputs -> Inputs tab) */
    ${(() => {
      const inp = {
        bg: '#ffffff',
        text: p.text?.body || '#0f172a',
        placeholder: '#94a3b8',
        borderColor: p.border?.border || '#cbd5e1',
        borderWidth: 1,
        borderStyle: 'all' as const,
        borderRadius: safeTheme.layout?.inputRadius ?? 8,
        paddingX: 12,
        paddingY: 10,
        fontSize: 14,
        focusBorderColor: b.states?.focusRingColor || p.brand?.primary || '#2563eb',
        focusRingColor: 'rgba(37, 99, 235, 0.2)',
        focusRingWidth: 3,
        shadow: 'none' as const,
        ...(b.inputs || {}),
      };
      const baseShadow = inp.shadow === 'soft'
        ? '0 1px 3px rgba(15,23,42,0.08)'
        : inp.shadow === 'inset'
          ? 'inset 0 1px 2px rgba(15,23,42,0.08)'
          : 'none';
      const borderRule = inp.borderStyle === 'none'
        ? 'border: none;'
        : inp.borderStyle === 'underline'
          ? `border: none; border-bottom: ${Math.max(1, inp.borderWidth)}px solid ${inp.borderColor}; border-radius: 0px;`
          : `border: ${inp.borderWidth}px solid ${inp.borderColor}; border-radius: ${inp.borderRadius}px;`;
      return `
    .preview-theme-wrapper input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]),
    .preview-theme-wrapper select,
    .preview-theme-wrapper textarea {
      background-color: ${inp.bg};
      color: ${inp.text};
      ${borderRule}
      padding: ${inp.paddingY}px ${inp.paddingX}px;
      font-size: ${inp.fontSize}px;
      font-family: var(--theme-font-body);
      box-shadow: ${baseShadow};
      transition: border-color 0.14s ease, box-shadow 0.14s ease;
    }
    .preview-theme-wrapper input::placeholder,
    .preview-theme-wrapper textarea::placeholder {
      color: ${inp.placeholder};
    }
    .preview-theme-wrapper input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):focus,
    .preview-theme-wrapper select:focus,
    .preview-theme-wrapper textarea:focus {
      outline: none;
      border-color: ${inp.focusBorderColor};
      box-shadow: ${inp.focusRingWidth > 0 ? `0 0 0 ${inp.focusRingWidth}px ${inp.focusRingColor}` : baseShadow};
    }`;
    })()}
    /* Universal interactive button & link hover polish across storefront preview */
    .preview-theme-wrapper button {
      transition: transform 0.16s ease, box-shadow 0.16s ease, opacity 0.16s ease, filter 0.16s ease, background-color 0.16s ease, color 0.16s ease;
    }
    .preview-theme-wrapper button:not(:disabled):not(.theme-btn-primary):not(.theme-btn-secondary):not(.theme-btn-ghost):hover {
      filter: brightness(0.95);
    }
    .preview-theme-wrapper a {
      transition: opacity 0.16s ease, color 0.16s ease;
    }
    .preview-theme-wrapper a:hover {
      opacity: 0.85;
    }
  `, [p, t, b, e, stylesObj, safeTheme, defaultTheme, customColorVars, btnSizing, btnShadowCss, primaryComputedBg, primaryComputedText, primaryComputedBorder]);

  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const isSectionHidden = (section: any) => {
    if (!section || section.isHidden) return true;
    if (section.props?.visibility) {
      if (device === 'desktop' && section.props.visibility.desktop === false) return true;
      if (device === 'tablet' && section.props.visibility.tablet === false) return true;
      if (device === 'mobile' && section.props.visibility.mobile === false) return true;
    }
    return false;
  };

  useEffect(() => {
    if (selectedSectionId && sectionRefs.current[selectedSectionId]) {
      sectionRefs.current[selectedSectionId]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedSectionId, overrideDevice, device]);

  const headerSection = (page.sections || []).find(s => s && s.type === 'Header');
  const hasHeader = !!headerSection;
  const showBottomNav = (settings as any).showBottomNav !== false;
  const bottomNavStyle = (settings as any).bottomNavStyle || 'pill';
  const bottomNavPosition = (settings as any).bottomNavPosition || 'floating';
  const bottomNavActiveColor = (settings as any).bottomNavActiveColor || 'var(--theme-primary, #6366f1)';
  const showBackToTop = (settings as any).showBackToTop !== false;
  const backToTopPosition = (settings as any).backToTopPosition || 'bottom-right';
  const backToTopShape = (settings as any).backToTopShape || 'circle';
  const bottomNavLinks = settings.bottomNavLinks || [
    { id: 'home', icon: 'Home', text: 'Home', link: '/' },
    { id: 'shop', icon: 'Grid', text: 'Shop', link: '/collections/all' },
    { id: 'cart', icon: 'ShoppingCart', text: 'Cart', link: '/cart' },
    { id: 'profile', icon: 'User', text: 'Profile', link: '/profile' }
  ];

  const IconMap: Record<string, React.FC<any>> = {
    Home, Search, ShoppingCart, User: UserIcon, Settings, Heart, Menu, Grid, List, Check
  };

  const selectedTarget = useEditorContextStore((s) => s.selectedTarget);
  const headerRows = useEditorContextStore((s) => s.headerRows);
  const presetPreview = useEditorContextStore((s) => s.presetPreview);
  const isPresetPreviewActive = Boolean(presetPreview?.isActive && presetPreview.editorType === 'header');
  const currentHeaderRows = isPresetPreviewActive && presetPreview?.previewRows
    ? (presetPreview.previewRows as any[])
    : (headerRows && headerRows.length > 0) ? headerRows : [];
  const editorHeaderRows = currentHeaderRows;
  const isSideRailActive =
    device !== 'mobile' &&
    editorHeaderRows.some((r) => {
      if (r.isVisible === false || r.type !== 'primary-nav') return false;
      const v =
        device === 'tablet'
          ? (r.layout?.tabletVariantId || r.layout?.variantId)
          : (r.layout?.desktopVariantId || r.layout?.variantId);
      return v === 'side-rail';
    });



  const headerTypes = ['AnnouncementBar', 'UtilityBar', 'Header', 'CategoryBar', 'CustomHeaderRow'];
  const footerTypes = [
    'FooterTrust',
    'FooterNewsletter',
    'FooterMain',
    'FooterSocial',
    'FooterBottom',
    'Footer',
    'FooterMenu',
    'FooterText',
    'FooterApp',
    'FooterContact',
    'FooterPayment',
    'FooterSeo',
    'FooterCategoryLinks',
  ];

  const validSections = (page.sections || []).filter(Boolean);
  const rawHeaderSections = validSections.filter(s => headerTypes.includes(s.type));
  // Map header row types to section types
  const headerSectionTypeByRow: Record<string, string> = {
    announcement: 'AnnouncementBar',
    utility: 'UtilityBar',
    'primary-nav': 'Header',
    'secondary-nav': 'CategoryBar',
    'custom-section': 'CustomHeaderRow',
    'custom-row': 'CustomHeaderRow',
    'header-row': 'CustomHeaderRow',
  };

  // Derive header sections from currentHeaderRows across all editors and previews
  const headerSections: SectionData[] = currentHeaderRows
    .filter((row) => Boolean(headerSectionTypeByRow[row.type]) && row.isVisible !== false)
    .map((row) => {
      const sectionType = headerSectionTypeByRow[row.type];
      const sourceSection = sectionType === 'CustomHeaderRow'
        ? undefined
        : rawHeaderSections.find((section) => section.type === sectionType);
      return {
        id: sourceSection?.id || row.id,
        type: sectionType,
        name: sourceSection?.name || row.name,
        props: { ...(sourceSection?.props || row.props || {}), rowId: row.id },
        isHidden: row.isVisible === false,
      } as SectionData;
    });

  if (!headerSections.some((s) => s.type === 'Header')) {
    headerSections.push({
      id: 'header-main',
      type: 'Header',
      name: 'Header Navbar',
      props: {},
      isHidden: false,
    });
  }

  const footerSections: SectionData[] = [
    {
      id: 'footer-main',
      type: 'FooterMain',
      name: 'Footer',
      props: {},
      isHidden: false,
    },
  ];

  const bodySections = validSections.filter(
    (s) =>
      !headerTypes.includes(s.type) &&
      !footerTypes.includes(s.type) &&
      (!s.id?.startsWith('footer-') || s.type === 'Newsletter')
  );

  const primaryHeaderRow = editorHeaderRows.find((r) => r.type === 'primary-nav');
  const activeHeaderVariant =
    device === 'mobile'
      ? (primaryHeaderRow?.layout?.mobileVariantId || primaryHeaderRow?.layout?.variantId)
      : device === 'tablet'
      ? (primaryHeaderRow?.layout?.tabletVariantId || primaryHeaderRow?.layout?.variantId)
      : (primaryHeaderRow?.layout?.desktopVariantId || primaryHeaderRow?.layout?.variantId);
  const firstHeroExtend = Boolean(
    validSections.find((s) => !headerTypes.includes(s.type) && !footerTypes.includes(s.type))?.props?.extendBehindHeader
  );
  const isStickyHeaderEnabled = useEditorContextStore((s) => s.headerSettings?.stickyHeader !== false);
  const floatingTopOffsetPx = Math.max(0, Math.min(48, Number(primaryHeaderRow?.styling?.floatingTopOffset ?? 16)));
  const isTransparentOverlayHeader =
    !isSideRailActive &&
    (activeHeaderVariant === 'transparent' || Boolean(primaryHeaderRow?.layout?.overlayHero) || firstHeroExtend);
  const transparentHeaderHeight =
    (device === 'mobile'
      ? (primaryHeaderRow?.layout?.mobileHeight ?? 56)
      : device === 'tablet'
      ? (primaryHeaderRow?.layout?.tabletHeight ?? 62)
      : (primaryHeaderRow?.layout?.desktopHeight ?? primaryHeaderRow?.layout?.height ?? 68)) +
    (activeHeaderVariant === 'floating' ? floatingTopOffsetPx + Math.round(floatingTopOffsetPx * 0.5) : 0);

  const orderedSections = [...headerSections, ...bodySections, ...footerSections];

  // For default/sub-pages, render header & footer components from global header and global footer
  const effectiveHeaderSections = [...headerSections];
  const effectiveFooterSections = [...footerSections];

  const isHomepage = page.id === 'landing-page';
  const isHomepageEditing = selectedPageId === 'landing-page';
  const isPages = activePanel === 'pages';
  // Only the Homepage in pages tab has individual draggable/addable/removable sections
  const isEditable = isPages && pagesNavLevel === 'page-detail' && isHomepageEditing;

  const selectHeaderSection = (section: any) => {
    const targetRow = currentHeaderRows.find(r =>
      (section.type === 'AnnouncementBar' && (r.type === 'announcement' || r.id.includes('announcement'))) ||
      (section.type === 'UtilityBar' && (r.type === 'utility' || r.id.includes('utility'))) ||
      (section.type === 'CategoryBar' && (r.type === 'secondary-nav' || r.id.includes('secondary') || r.id.includes('category'))) ||
      (section.type === 'CustomHeaderRow' && (r.id === section.id || r.id === section.props?.rowId)) ||
      (section.type === 'Header' && (r.type === 'primary-nav' || r.id.includes('primary') || r.id === 'row-primary-nav'))
    );
    const rowId = targetRow ? targetRow.id : (
      section.props?.rowId ||
      (section.type === 'AnnouncementBar' ? 'row-announcement' :
      section.type === 'UtilityBar' ? 'row-utility' :
      section.type === 'CategoryBar' ? 'row-secondary-nav' : 'row-primary-nav')
    );

    setSelectedSectionId(section.id);
    useEditorContextStore.getState().selectTarget({
      type: 'row',
      editorType: 'header',
      rowId,
    });
    setRightSidebarOpen(true);
    scrollPreviewToHeaderSection(rowId);
  };

  const handleHeaderSectionClick = (section: any) => {
    if (!isPages) return;
    const executeSwitch = () => {
      if (selectedPageId !== 'header-global') {
        navigateToPage('header-global', section.id);
        navigate(getEditorPath('header-global', section.id));
        useEditorContextStore.getState().setEditorType('header');
      }
      selectHeaderSection(section);
      if (section?.id && sectionRefs.current[section.id]) {
        sectionRefs.current[section.id]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    };

    if (selectedPageId !== 'header-global' && pagesNavLevel === 'page-detail') {
      requestEditorSwitch({
        targetPageId: 'header-global',
        targetSectionId: section?.id || 'header-main',
        targetName: 'Header Editor',
        onConfirm: executeSwitch,
      });
      return;
    }
    executeSwitch();
  };

  const handleFooterSectionClick = (section: any) => {
    if (!isPages) return;
    const executeSwitch = () => {
      if (selectedPageId !== 'footer-global') {
        navigateToPage('footer-global', section?.id || 'footer-main');
        navigate(getEditorPath('footer-global', section?.id || 'footer-main'));
        useEditorContextStore.getState().setEditorType('footer');
      }
      setSelectedSectionId(section?.id || 'footer-main');
      useEditorContextStore.getState().selectFooterNode(null);
      useEditorContextStore.getState().selectTarget({
        type: 'row',
        editorType: 'footer',
        rowId: section?.id || 'footer-main',
      });
      setRightSidebarOpen(true);
    };

    if (selectedPageId !== 'footer-global' && pagesNavLevel === 'page-detail') {
      requestEditorSwitch({
        targetPageId: 'footer-global',
        targetSectionId: section?.id || 'footer-main',
        targetName: 'Footer Editor',
        onConfirm: executeSwitch,
      });
      return;
    }
    executeSwitch();
  };

  const handleBodySectionClick = (section: any) => {
    if (!isPages) return;

    const targetPageId = isHomepage ? 'landing-page' : page.id;
    const executeSelect = () => {
      if (selectedPageId !== targetPageId || pagesNavLevel !== 'page-detail') {
        navigateToPage(targetPageId, section.id);
        navigate(getEditorPath(targetPageId, section.id));
        useEditorContextStore.getState().setEditorType('page');
      } else {
        navigate(getEditorPath(targetPageId, section.id), { replace: true });
      }
      setSelectedSectionId(section.id);
      useEditorContextStore.getState().selectTarget({ type: 'none' });
      setRightSidebarOpen(true);

      if (section?.id && sectionRefs.current[section.id]) {
        sectionRefs.current[section.id]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    };

    if (selectedPageId !== targetPageId && pagesNavLevel === 'page-detail') {
      requestEditorSwitch({
        targetPageId,
        targetSectionId: section?.id,
        targetName: targetPageId === 'landing-page' ? 'Landing Page Editor' : page.name,
        onConfirm: executeSelect,
      });
      return;
    }
    executeSelect();
  };

  return (
    <div 
      className={`${styles.previewPage} preview-theme-wrapper`}
      style={{ 
        display: isSideRailActive ? 'flex' : 'block',
        minHeight: '100vh',
        paddingBottom: (device === 'mobile' && hasHeader && showBottomNav && bottomNavLinks.length > 0) ? '80px' : '0',
        fontSize: device === 'mobile' && settings.mobileFontScale ? `${(settings.mobileFontScale / 100) * (t.baseSize ?? 16)}px` : undefined,
      }}
    >
      <style>{themeStyles}</style>
      {safeTheme.customCss ? (
        <style id="custom-theme-css" dangerouslySetInnerHTML={{ __html: safeTheme.customCss }} />
      ) : null}

      {/* Docked Full-Height Side Rail Header on Left */}
      {isSideRailActive && (
        <aside
          id="editor-section-side-rail"
          data-section-id="header-main"
          data-section-type="Header"
          className={isPages ? styles.previewSectionWrapper : styles.previewSectionStatic}
          style={{
            width: '240px',
            minWidth: '240px',
            maxWidth: '240px',
            flexShrink: 0,
            minHeight: '100vh',
            height: '100vh',
            position: 'sticky',
            top: 0,
            alignSelf: 'flex-start',
            zIndex: 40,
            backgroundColor: 'transparent',
            cursor: isPages ? 'pointer' : 'default',
            display: 'flex',
            flexDirection: 'column',
            overflowY: 'auto',
          }}
          onClick={isPages ? () => {
            const headerSec = orderedSections.find(s => s.type === 'Header') || { id: 'header-main', type: 'Header', name: 'Header' };
            handleHeaderSectionClick(headerSec);
          } : undefined}
        >
          <HeaderNavbarSection
            device={device as 'desktop' | 'tablet' | 'mobile'}
            isEditorInteractive={isPages}
            useEditorModel={true}
            isSideRail={true}
          />
        </aside>
      )}

      {/* Main Page Content Area */}
      <div style={{ flex: 1, minWidth: 0, minHeight: '100%' }}>
        {isHomepage ? (
          orderedSections.map((section, index) => {
            if (isSectionHidden(section)) return null;
            if (isSideRailActive && section.type === 'Header') return null;

            const isHeader = headerTypes.includes(section.type);

            const storeIndex = page.sections.findIndex(s => s && s.id === section.id);
            const isFooter = footerTypes.includes(section.type) || (section.id?.startsWith('footer-') && section.type !== 'Newsletter');
            const isBody = !isHeader && !isFooter;

            let isCurrentlyActive = false;
            if (isPages && isRightSidebarOpen) {
              if (selectedPageId === 'header-global') {
                if (isHeader) {
                  const targetRowId = selectedTarget && 'rowId' in selectedTarget ? (selectedTarget as any).rowId : null;
                  if (targetRowId) {
                    if (section.type === 'AnnouncementBar' && (targetRowId === 'row-announcement' || targetRowId === 'announcement-bar' || targetRowId.includes('announcement'))) {
                      isCurrentlyActive = true;
                    } else if (section.type === 'UtilityBar' && (targetRowId === 'row-utility' || targetRowId === 'utility-bar' || targetRowId.includes('utility'))) {
                      isCurrentlyActive = true;
                    } else if (section.type === 'CategoryBar' && (targetRowId === 'row-secondary-nav' || targetRowId === 'category-bar' || targetRowId.includes('secondary') || targetRowId.includes('category'))) {
                      isCurrentlyActive = true;
                    } else if (section.type === 'CustomHeaderRow' && (targetRowId === section.id || targetRowId === section.props?.rowId)) {
                      isCurrentlyActive = true;
                    } else if (section.type === 'Header' && (targetRowId === 'row-primary-nav' || targetRowId === 'header-main' || targetRowId.includes('primary'))) {
                      isCurrentlyActive = true;
                    }
                  } else {
                    isCurrentlyActive = selectedSectionId === section.id;
                  }
                }
              } else if (selectedPageId === 'footer-global') {
                if (isFooter) {
                  isCurrentlyActive = selectedSectionId === section.id || (Boolean(selectedTarget && 'rowId' in selectedTarget && (selectedTarget as any).rowId === section.id));
                }
              } else {
                isCurrentlyActive = selectedSectionId === section.id && !isHeader && !isFooter;
              }
            }

            const isHeaderEditor = isPages && selectedPageId === 'header-global';
            const isSectionInteractive = isPages;

            const handleClick = isSectionInteractive ? () => {
              if (isHeader) {
                handleHeaderSectionClick(section);
              } else if (isFooter) {
                handleFooterSectionClick(section);
              } else {
                handleBodySectionClick(section);
              }
            } : undefined;

            return (
              <div 
                key={section.id || `${section.type}-${index}`} 
                ref={(el) => { 
                  if (section?.id) {
                    sectionRefs.current[section.id] = el; 
                  }
                }}
                id={section.id ? `editor-section-${section.id}` : undefined}
                data-section-id={section.id}
                data-section-type={section.type}
                className={`${isSectionInteractive ? styles.previewSectionWrapper : styles.previewSectionStatic} ${isCurrentlyActive ? styles.activeSectionBorder : ''} ${section.type === 'Header' && isStickyHeaderEnabled ? styles.previewSectionStickyHeader : ''}`}
                onClick={handleClick}
                style={{
                  cursor: isSectionInteractive ? 'pointer' : 'default',
                  ...(section.type === 'Header' && isTransparentOverlayHeader
                    ? {
                        position: isStickyHeaderEnabled ? 'sticky' : 'relative',
                        top: 0,
                        zIndex: 1400,
                        marginBottom: `-${transparentHeaderHeight}px`,
                      }
                    : {}),
                }}
              >
              {isEditable && storeIndex !== -1 && isBody && (
                <button 
                  type="button"
                  className={`${styles.hoverAddBtn} ${styles.hoverAddBtnTop}`}
                  onClick={(e) => { 
                    e.stopPropagation(); 
                    setInsertIndex(storeIndex); 
                    setAddSectionWidgetOpen(true); 
                  }}
                  title="Add section above"
                  aria-label="Add section above"
                >
                  <Plus size={14} />
                </button>
              )}
              
              <SectionRenderer
                section={
                  isTransparentOverlayHeader && isBody && storeIndex === validSections.findIndex((s) => !headerTypes.includes(s.type) && !footerTypes.includes(s.type))
                    ? {
                        ...section,
                        props: {
                          ...section.props,
                          _transparentHeaderOverlap: true,
                          _transparentHeaderHeight: transparentHeaderHeight,
                        },
                      }
                    : section
                }
                overrideDevice={overrideDevice}
                isEditorInteractive={isPages}
                useEditorModel={isHeader || isHeaderEditor}
              />
              
              {isEditable && storeIndex !== -1 && isBody && (
                <button 
                  type="button"
                  className={`${styles.hoverAddBtn} ${styles.hoverAddBtnBottom}`}
                  onClick={(e) => { 
                    e.stopPropagation(); 
                    setInsertIndex(storeIndex + 1); 
                    setAddSectionWidgetOpen(true); 
                  }}
                  title="Add section below"
                  aria-label="Add section below"
                >
                  <Plus size={14} />
                </button>
              )}
            </div>
          );
        })
      ) : (
        /* For Default Pages (Shop, Cart, Product Details, Legal, FAQ, etc.): Single Full Page Preview Wrapper! */
        <>
          {/* Header Sections for Subpages */}
          {effectiveHeaderSections.map((section, index) => {
            if (isSectionHidden(section)) return null;
            if (isSideRailActive && section.type === 'Header') return null;
            const isHeaderInteractive = isPages;
            return (
              <div 
                key={section.id || `header-${index}`}
                id={section.id ? `editor-section-${section.id}` : undefined}
                data-section-id={section.id}
                data-section-type={section.type}
                className={`${isHeaderInteractive ? styles.previewSectionClickable : styles.previewSectionStatic} ${section.type === 'Header' && isStickyHeaderEnabled ? styles.previewSectionStickyHeader : ''}`}
                onClick={isHeaderInteractive ? () => handleHeaderSectionClick(section) : undefined}
                style={{
                  cursor: isHeaderInteractive ? 'pointer' : 'default',
                  ...(section.type === 'Header' && isTransparentOverlayHeader
                    ? {
                        position: isStickyHeaderEnabled ? 'sticky' : 'relative',
                        top: 0,
                        zIndex: 1400,
                        marginBottom: `-${transparentHeaderHeight}px`,
                      }
                    : {}),
                }}
              >
                <SectionRenderer
                  section={section}
                  overrideDevice={overrideDevice}
                  isEditorInteractive={isPages}
                  useEditorModel={true}
                />
              </div>
            );
          })}

          {/* Full Page Body Wrapper */}
          {page.id === 'product-details-page' ? (
            <div style={{ width: '100%', minHeight: '400px' }}>
              {(() => {
                const pdpSection = bodySections.find(s => s.type === 'ProductDetails') || {
                  id: 'product-details-live',
                  type: 'ProductDetails',
                  name: 'Product Details',
                  props: {},
                  isHidden: false,
                };
                return (
                  <SectionRenderer
                    key={pdpSection.id}
                    section={pdpSection}
                    overrideDevice={overrideDevice}
                  />
                );
              })()}
            </div>
          ) : (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              width: '100%',
              backgroundColor: page.pageProps?.backgroundColor && page.pageProps.backgroundColor !== 'inherit' ? page.pageProps.backgroundColor : undefined,
              paddingTop: page.pageProps?._padding?.[device]?.top ? `${page.pageProps._padding[device].top}px` : undefined,
              paddingBottom: page.pageProps?._padding?.[device]?.bottom ? `${page.pageProps._padding[device].bottom}px` : undefined,
            }}>
              {bodySections.length === 0 ? (
                <SystemPageContentSection props={{ device, pageType: page.type, pageProps: page.pageProps, name: page.name }} />
              ) : (
                bodySections.map((section, index) => {
                  if (isSectionHidden(section)) return null;
                  const isSelected = selectedSectionId === section.id && selectedPageId === page.id;
                  const storeIndex = page.sections.findIndex(s => s && s.id === section.id);
                  return (
                    <div
                      key={section.id || `body-${section.type}-${index}`}
                      ref={(el) => {
                        if (section.id) sectionRefs.current[section.id] = el;
                      }}
                      data-section-id={section.id}
                      data-section-type={section.type}
                      className={isPages ? (isSelected ? `${styles.previewSectionWrapper} ${styles.activeSectionBorder}` : styles.previewSectionWrapper) : styles.previewSectionStatic}
                      onClick={isPages ? () => handleBodySectionClick(section) : undefined}
                      style={{ cursor: isPages ? 'pointer' : 'default', position: 'relative' }}
                    >
                      {isPages && storeIndex !== -1 && (
                        <button
                          type="button"
                          className={`${styles.hoverAddBtn} ${styles.hoverAddBtnTop}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setInsertIndex(storeIndex);
                            setAddSectionWidgetOpen(true);
                          }}
                          title="Add section above"
                          aria-label="Add section above"
                        >
                          <Plus size={14} />
                        </button>
                      )}
                      <SectionRenderer section={section} overrideDevice={overrideDevice} pageProps={page.pageProps} />
                      {isPages && storeIndex !== -1 && (
                        <button
                          type="button"
                          className={`${styles.hoverAddBtn} ${styles.hoverAddBtnBottom}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setInsertIndex(storeIndex + 1);
                            setAddSectionWidgetOpen(true);
                          }}
                          title="Add section below"
                          aria-label="Add section below"
                        >
                          <Plus size={14} />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Footer Sections */}
          {isPages && selectedPageId === 'footer-global' ? (
            <FooterTreeRenderer
              isEditorInteractive={isPages}
              device={(overrideDevice || device) as any}
            />
          ) : (
            effectiveFooterSections.map((section, index) => {
              if (isSectionHidden(section)) return null;
              const isFooterInteractive = isPages;
              return (
                <div 
                  key={section.id || `footer-${index}`}
                  className={isFooterInteractive ? styles.previewSectionClickable : styles.previewSectionStatic}
                  onClick={isFooterInteractive ? () => handleFooterSectionClick(section) : undefined}
                  style={{ cursor: isFooterInteractive ? 'pointer' : 'default' }}
                >
                  <SectionRenderer
                    section={section}
                    overrideDevice={overrideDevice}
                    isEditorInteractive={isPages}
                    useEditorModel={true}
                  />
                </div>
              );
            })
          )}
        </>
      )}
      </div>
      
      {device === 'mobile' && showBottomNav && bottomNavLinks && bottomNavLinks.length > 0 && (
        <div style={{
          position: 'fixed',
          bottom: bottomNavPosition === 'floating' ? '12px' : 0,
          left: bottomNavPosition === 'floating' ? '16px' : 0,
          right: bottomNavPosition === 'floating' ? '16px' : 0,
          backgroundColor: bottomNavStyle === 'blur' ? 'rgba(255, 255, 255, 0.88)' : (bottomNavStyle === 'minimal' ? 'transparent' : 'var(--theme-background, #ffffff)'),
          backdropFilter: bottomNavStyle === 'blur' ? 'blur(16px)' : undefined,
          WebkitBackdropFilter: bottomNavStyle === 'blur' ? 'blur(16px)' : undefined,
          border: bottomNavPosition === 'floating' ? '1px solid #e2e8f0' : undefined,
          borderTop: bottomNavPosition === 'docked' ? '1px solid #e2e8f0' : undefined,
          borderRadius: bottomNavPosition === 'floating' ? (bottomNavStyle === 'pill' ? '999px' : '16px') : '0',
          display: 'flex',
          justifyContent: 'space-around',
          alignItems: 'center',
          padding: bottomNavPosition === 'floating' ? '10px 16px' : '12px 16px',
          paddingBottom: bottomNavPosition === 'docked' ? 'calc(12px + env(safe-area-inset-bottom))' : '10px',
          zIndex: 500,
          boxShadow: bottomNavPosition === 'floating' ? '0 10px 30px rgba(0,0,0,0.12)' : '0 -4px 20px rgba(0,0,0,0.05)',
        }}>
          {bottomNavLinks.map((item: any, idx: number) => {
            const Icon = (item?.icon && IconMap[item.icon]) ? IconMap[item.icon] : Home;
            const isActive = idx === 0;
            return (
              <a 
                key={item.id || item.text || Math.random()} 
                href={item.link || '#'} 
                onClick={(e) => e.preventDefault()}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px',
                  textDecoration: 'none',
                  color: isActive ? bottomNavActiveColor : 'var(--theme-text)',
                  opacity: isActive ? 1 : 0.7,
                  flex: 1,
                  position: 'relative',
                }}
              >
                <div style={{ position: 'relative' }}>
                  <Icon size={20} />
                  {item.badge && (
                    <span style={{
                      position: 'absolute',
                      top: '-4px',
                      right: '-8px',
                      fontSize: '9px',
                      fontWeight: 700,
                      backgroundColor: '#ef4444',
                      color: '#ffffff',
                      borderRadius: '999px',
                      padding: '1px 5px',
                      lineHeight: '12px',
                    }}>
                      {item.badge}
                    </span>
                  )}
                </div>
                <span style={{ fontSize: '10px', fontWeight: isActive ? 700 : 500 }}>{item.text}</span>
              </a>
            );
          })}
        </div>
      )}

      {/* Live Back to Top Button */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => {
            window.scrollTo({ top: 0, behavior: (settings as any).smoothScroll !== false ? 'smooth' : 'auto' });
            // Also scroll any scrollable editor container
            document.querySelector('.previewPage')?.parentElement?.scrollTo({ top: 0, behavior: (settings as any).smoothScroll !== false ? 'smooth' : 'auto' });
          }}
          style={{
            position: 'fixed',
            [backToTopPosition.includes('left') ? 'left' : 'right']: '24px',
            bottom: (device === 'mobile' && showBottomNav && bottomNavLinks.length > 0) ? '88px' : '24px',
            width: backToTopShape === 'pill' ? 'auto' : '42px',
            height: '42px',
            padding: backToTopShape === 'pill' ? '0 14px' : '0',
            borderRadius: backToTopShape === 'circle' ? '50%' : (backToTopShape === 'pill' ? '999px' : '8px'),
            backgroundColor: 'var(--theme-btn-primary-bg, var(--theme-brand-primary, #000000))',
            color: 'var(--theme-btn-primary-text, #ffffff)',
            border: 'none',
            boxShadow: '0 4px 14px rgba(0,0,0,0.18)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            cursor: 'pointer',
            zIndex: 490,
            transition: 'transform 0.2s ease, opacity 0.2s ease',
          }}
          title="Scroll to top"
        >
          <ArrowUp size={18} />
          {backToTopShape === 'pill' && <span style={{ fontSize: '12px', fontWeight: 600 }}>Top</span>}
        </button>
      )}

      {/* Live Floating WhatsApp Button with Exact Official Icon and Variants */}
      {(() => {
        const whatsappPhone = settings.whatsappWidgetPhone || settings.whatsappNumber;
        const showWhatsApp = settings.whatsappWidgetEnabled !== false && Boolean(whatsappPhone);
        if (!showWhatsApp) return null;

        const whatsappPosition = settings.whatsappWidgetPosition || 'right';
        const whatsappVertical = settings.whatsappVerticalPosition || 'bottom';
        const whatsappOffset = settings.whatsappPixelOffset || 24;
        const whatsappVariant = settings.whatsappWidgetVariant || 'round';

        return (
          <div
            style={{
              position: 'fixed',
              [whatsappPosition === 'left' ? 'left' : 'right']: `${whatsappOffset}px`,
              [whatsappVertical === 'middle' ? 'top' : 'bottom']: whatsappVertical === 'middle'
                ? '50%'
                : (device === 'mobile' && showBottomNav && bottomNavLinks.length > 0)
                  ? `${whatsappOffset + 64}px`
                  : `${whatsappOffset}px`,
              transform: whatsappVertical === 'middle' ? 'translateY(-50%)' : 'none',
              zIndex: 495,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
            title={`Chat on WhatsApp with ${settings.storeName || 'Shoum'}`}
          >
            {whatsappVariant === 'pill' ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: '#25D366',
                  color: '#ffffff',
                  padding: '10px 18px',
                  borderRadius: '999px',
                  boxShadow: '0 4px 16px rgba(37, 211, 102, 0.45)',
                  fontWeight: 600,
                  fontSize: '13px',
                  userSelect: 'none',
                }}
              >
                <WhatsAppSvg size={20} />
                <span>{settings.whatsappPillText || 'Chat on WhatsApp'}</span>
              </div>
            ) : whatsappVariant === 'glow' ? (
              <div style={{ position: 'relative' }}>
                <div style={{
                  position: 'absolute',
                  inset: '-6px',
                  borderRadius: '50%',
                  background: 'rgba(37, 211, 102, 0.35)',
                  animation: 'waRadarPulse 2s infinite',
                  pointerEvents: 'none',
                }} />
                <div
                  style={{
                    width: '54px',
                    height: '54px',
                    borderRadius: '50%',
                    background: '#25D366',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 6px 20px rgba(37, 211, 102, 0.5)',
                    position: 'relative',
                    zIndex: 1,
                  }}
                >
                  <WhatsAppSvg size={28} />
                </div>
              </div>
            ) : whatsappVariant === 'badge' ? (
              <div style={{ position: 'relative' }}>
                <div
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '14px',
                    background: '#25D366',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 16px rgba(37, 211, 102, 0.4)',
                  }}
                >
                  <WhatsAppSvg size={26} />
                </div>
                <span
                  style={{
                    position: 'absolute',
                    top: '-2px',
                    right: '-2px',
                    width: '12px',
                    height: '12px',
                    borderRadius: '50%',
                    backgroundColor: '#10b981',
                    border: '2px solid #ffffff',
                  }}
                />
              </div>
            ) : (
              <div
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '50%',
                  background: '#25D366',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 6px 20px rgba(37, 211, 102, 0.45)',
                  transition: 'transform 0.15s ease',
                }}
              >
                <WhatsAppSvg size={28} />
              </div>
            )}

            <style>{`
              @keyframes waRadarPulse {
                0% { transform: scale(0.95); opacity: 0.8; }
                70% { transform: scale(1.35); opacity: 0; }
                100% { transform: scale(1.35); opacity: 0; }
              }
            `}</style>
          </div>
        );
      })()}




      <style>{`
        @keyframes modalSlideIn {
          from { opacity: 0; transform: scale(0.95) translateY(4px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        ${settings.scrollbarPreset && settings.scrollbarPreset !== 'default' ? `
        [data-preview-scroll-container="true"]::-webkit-scrollbar {
          width: ${settings.scrollbarPreset === 'hidden' ? 0 : (settings.scrollbarWidth ?? 6)}px;
          height: ${settings.scrollbarPreset === 'hidden' ? 0 : (settings.scrollbarWidth ?? 6)}px;
        }
        [data-preview-scroll-container="true"]::-webkit-scrollbar-track {
          background: ${settings.scrollbarTrackColor || 'rgba(0,0,0,0.04)'};
        }
        [data-preview-scroll-container="true"]::-webkit-scrollbar-thumb {
          background: ${settings.scrollbarThumbColor || p.brand?.primary || '#2563eb'};
          border-radius: ${settings.scrollbarRadius ?? 999}px;
        }
        ` : ''}
      `}</style>

      {/* Live Reading Progress Bar */}
      {settings.showReadingProgressBar && (
        <div
          aria-hidden="true"
          style={{
            position: 'sticky',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            backgroundColor: 'rgba(15, 23, 42, 0.08)',
            zIndex: 9990,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              width: '38%',
              height: '100%',
              backgroundColor: p.brand?.primary || '#2563eb',
              borderRadius: '0 2px 2px 0',
              transition: 'width 0.2s ease',
            }}
          />
        </div>
      )}

      {/* Live PWA Install Banner Preview */}
      {settings.appInstallBanner && device === 'mobile' && (
        <div
          style={{
            position: 'sticky',
            bottom: showBottomNav ? '72px' : '12px',
            margin: '0 12px 12px',
            padding: '10px 12px',
            borderRadius: settings.pwaBannerStyle === 'minimal' ? '8px' : '14px',
            backgroundColor: settings.pwaBgColor || '#0f172a',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            boxShadow: '0 10px 24px rgba(15, 23, 42, 0.25)',
            zIndex: 9900,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '9px',
                backgroundColor: settings.pwaThemeColor || p.brand?.primary || '#2563eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '14px',
                flexShrink: 0,
                overflow: 'hidden',
              }}
            >
              {settings.pwaIconUrl ? (
                <img src={settings.pwaIconUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                String(settings.pwaShortName || settings.pwaAppName || settings.storeName || 'S').charAt(0).toUpperCase()
              )}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '12.5px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {settings.pwaAppName || settings.storeName || 'Install App'}
              </div>
              <div style={{ fontSize: '10.5px', opacity: 0.78 }}>
                Add to home screen
              </div>
            </div>
          </div>
          <span
            style={{
              padding: '6px 12px',
              borderRadius: '7px',
              backgroundColor: settings.pwaThemeColor || p.brand?.primary || '#2563eb',
              color: '#ffffff',
              fontSize: '11.5px',
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {settings.pwaBannerCta || 'Install'}
          </span>
        </div>
      )}
    </div>
  );
};
