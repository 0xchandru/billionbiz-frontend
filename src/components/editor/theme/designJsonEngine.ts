// ============================================================
// DESIGN JSON EXPORT / IMPORT ENGINE
// Versioned, AI-friendly (ChatGPT/Claude ready) schema with
// strict field validation, auto-fencing strip, safe deep-merge,
// and ready-to-paste AI prompt generation.
// ============================================================

import type {
  GlobalThemeData,
  ThemeColorPalette,
  ThemeTypography,
  ThemeButtons,
  ThemeEffects,
  CustomThemeColor,
} from './themePresets';
import { getDefaultTheme, DEFAULT_TYPOGRAPHY_STYLES } from './themePresets';
import { evaluateContrast } from './themeContrast';

export type DesignJsonScope =
  | 'full'
  | 'colors'
  | 'typography'
  | 'buttons'
  | 'layout'
  | 'effects'
  | 'custom-css';

export const DESIGN_SCHEMA_VERSION = '1.0.0';

export interface DesignJsonEnvelope<T = unknown> {
  name: string;
  description: string;
  platform: 'billionbiz';
  schemaVersion: string;
  scope: DesignJsonScope;
  exportedAt: string;
  tokens: T;
}

export interface ValidationReport {
  valid: boolean;
  isIdentical: boolean;
  changedKeys: string[];
  detectedScope: DesignJsonScope | 'unknown';
  rawCodeFencesStripped: boolean;
  errors: string[];
  warnings: string[];
  summary: Array<{ label: string; value: string }>;
  swatchColors: string[];
  payload: Partial<GlobalThemeData> | null;
  experiencePatch?: Record<string, any> | null;
}

function normalizeForCompare(val: unknown): unknown {
  if (typeof val === 'string') {
    const t = val.trim();
    return /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(t) ? t.toLowerCase() : t;
  }
  if (Array.isArray(val)) return val.map(normalizeForCompare);
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(val as Record<string, unknown>).sort()) {
      const v = (val as Record<string, unknown>)[k];
      if (v !== undefined) out[k] = normalizeForCompare(v);
    }
    return out;
  }
  return val;
}

function isDeepEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(normalizeForCompare(a)) === JSON.stringify(normalizeForCompare(b));
}

const SCOPE_LABELS: Record<DesignJsonScope, string> = {
  full: 'Entire Design System',
  colors: 'Colors & Schemes',
  typography: 'Typography',
  buttons: 'Buttons & Inputs',
  layout: 'Layout & Spacing',
  effects: 'Effects & Motion',
  'custom-css': 'Custom CSS',
};

export function getScopeLabel(scope: DesignJsonScope): string {
  return SCOPE_LABELS[scope] || 'Design System';
}

const AI_HINTS: Record<DesignJsonScope, string> = {
  full: 'Modify ONLY the values inside "tokens" (keep keys intact). Colors must be valid hex (#RRGGBB) or rgba(). Numbers must stay realistic (fontSize 10-96, lineHeight 0.9-2.5, maxWidth 960-1600, radius 0-9999). Return ONLY valid JSON.',
  colors: 'Update palette hex colors (#RRGGBB). Ensure strong contrast (WCAG AA >= 4.5:1) between background.background and text.body/text.heading, and between brand.primary and text.inverse. Return ONLY valid JSON.',
  typography: 'Include all 6 font roles (brandFont, headingFont, subheadingFont, bodyFont, buttonFont, accentFont) using Google Font family stacks. Keep baseSize 12-24, headingScale 80-140, bodyScale 80-130, fontWeight 300-900, fontSize 10-96, lineHeight 0.9-2.5, textTransform in ["none","uppercase","capitalize","lowercase"]. Return ONLY valid JSON.',
  buttons: 'Keep style in ["filled","outline","ghost","soft"], shape in ["square","rounded","pill"], hoverEffect in ["none","lift","glow","scale","shadow-pop"], textTransform in ["none","uppercase","capitalize"], shadow in ["none","sm","md","lg"], inputs.borderStyle in ["all","underline","none"], inputs.shadow in ["none","soft","inset"], inputs.borderRadius 0-9999 (e.g. 8 rounded, 999 pill). Return ONLY valid JSON.',
  layout: 'Keep maxWidth 960-1600, sectionSpacing 24-120, gridGap 8-48, cardRadius 0-28, inputRadius 0-9999 (e.g. 8 rounded, 999 pill). Return ONLY valid JSON.',
  effects: 'Keep borderRadius like "0px"|"4px"|"8px"|"12px"|"16px"|"24px"|"9999px", hoverBehavior in ["lift","scale","glow","none"], animationStyle in ["smooth","snappy","fade","none"], animationSpeed in ["fast","normal","slow"]. Return ONLY valid JSON.',
  'custom-css': 'Place valid CSS rules inside "tokens.customCss" as a string. Prefer CSS variables like var(--theme-brand-primary), var(--theme-bg-surface), var(--theme-radius). Return ONLY valid JSON.',
};

// ── Color & Primitive Validators ──
const COLOR_REGEX =
  /^(#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)|hsla?\([^)]+\)|transparent|inherit|currentColor|var\(--[a-zA-Z0-9-_]+\))$/i;

function isValidColor(val: unknown): val is string {
  return typeof val === 'string' && COLOR_REGEX.test(val.trim());
}

function clampNum(
  val: unknown,
  min: number,
  max: number,
  path: string,
  warnings: string[],
  fallback?: number
): number | undefined {
  if (val === undefined || val === null) return fallback;
  const n = typeof val === 'number' ? val : typeof val === 'string' ? Number(val) : NaN;
  if (!Number.isFinite(n)) {
    warnings.push(`${path}: expected number, ignored invalid value`);
    return fallback;
  }
  if (n < min) {
    warnings.push(`${path}: clamped ${n} → ${min}`);
    return min;
  }
  if (n > max) {
    warnings.push(`${path}: clamped ${n} → ${max}`);
    return max;
  }
  return n;
}

function checkEnum<T extends string>(
  val: unknown,
  allowed: readonly T[],
  path: string,
  errors: string[],
  fallback?: T
): T | undefined {
  if (val === undefined || val === null) return fallback;
  if (typeof val === 'string' && (allowed as readonly string[]).includes(val)) {
    return val as T;
  }
  errors.push(`${path}: "${String(val)}" must be one of [${allowed.join(', ')}]`);
  return fallback;
}

const SCOPE_DESCRIPTIONS: Record<DesignJsonScope, string> = {
  full: 'Complete storefront design system tokens.',
  colors: 'Brand, surface, text, border, and semantic color tokens.',
  typography: 'Font families (brand, heading, subheading, body, button, accent), global scales, and full type scale tokens.',
  buttons: 'Button variant styles, sizing, and interaction state tokens.',
  layout: 'Container width, spacing rhythm, grid gap, and radius tokens.',
  effects: 'Corner radii, elevation shadows, motion speed, and UI effect tokens.',
  'custom-css': 'Custom CSS overrides.',
};

function normalizeTypographyForExport(typography: ThemeTypography): ThemeTypography {
  const styles: Record<string, any> = {};
  for (const key of Object.keys(DEFAULT_TYPOGRAPHY_STYLES) as Array<keyof typeof DEFAULT_TYPOGRAPHY_STYLES>) {
    styles[key] = {
      ...DEFAULT_TYPOGRAPHY_STYLES[key],
      ...(typography.styles?.[key] || {}),
    };
  }
  return {
    brandFont: typography.brandFont || typography.headingFont,
    headingFont: typography.headingFont,
    subheadingFont: typography.subheadingFont || typography.bodyFont,
    bodyFont: typography.bodyFont,
    buttonFont: typography.buttonFont || typography.bodyFont,
    accentFont: typography.accentFont || typography.headingFont,
    baseSize: typography.baseSize ?? 16,
    headingScale: typography.headingScale ?? 100,
    bodyScale: typography.bodyScale ?? 100,
    styles: styles as ThemeTypography['styles'],
  };
}

function parseBorderCss(borderStr?: string): {
  borderWidth: number;
  borderStyle: 'solid' | 'dashed' | 'dotted' | 'none';
  borderColor: string;
} {
  if (!borderStr || borderStr.trim() === 'none') {
    return { borderWidth: 0, borderStyle: 'none', borderColor: 'transparent' };
  }
  const m = borderStr.trim().match(/^(\d+(?:\.\d+)?)px\s+(solid|dashed|dotted)\s+(.+)$/i);
  if (!m) {
    return { borderWidth: 1, borderStyle: 'solid', borderColor: '#0f172a' };
  }
  return {
    borderWidth: Math.max(0, Math.min(6, Number(m[1]))),
    borderStyle: m[2].toLowerCase() as 'solid' | 'dashed' | 'dotted',
    borderColor: m[3].trim(),
  };
}

function formatBorderCss(
  width: number,
  style: 'solid' | 'dashed' | 'dotted' | 'none',
  color: string
): string {
  if (style === 'none' || width <= 0) return 'none';
  return `${width}px ${style} ${color || 'transparent'}`;
}

function normalizeButtonsForExport(buttons: ThemeButtons, theme: GlobalThemeData): ThemeButtons {
  const cloned: ThemeButtons = JSON.parse(JSON.stringify(buttons || getDefaultTheme().buttons));
  for (const variant of ['primary', 'secondary', 'ghost'] as const) {
    const v = cloned[variant];
    if (!v) continue;
    const parsed = parseBorderCss(v.border);
    if (v.borderWidth === undefined) v.borderWidth = parsed.borderWidth;
    if (v.borderStyle === undefined) v.borderStyle = parsed.borderStyle;
    if (v.borderColor === undefined) v.borderColor = parsed.borderColor;
  }
  const p = theme.palette;
  cloned.inputs = {
    bg: '#ffffff',
    text: p?.text?.body || '#0f172a',
    placeholder: '#94a3b8',
    borderColor: p?.border?.border || '#cbd5e1',
    borderWidth: 1,
    borderStyle: 'all',
    borderRadius: theme.layout?.inputRadius ?? 8,
    paddingX: 12,
    paddingY: 10,
    fontSize: 14,
    focusBorderColor: cloned.states?.focusRingColor || p?.brand?.primary || '#2563eb',
    focusRingColor: 'rgba(37, 99, 235, 0.2)',
    focusRingWidth: 3,
    shadow: 'none',
    ...(cloned.inputs || {}),
  };
  return cloned;
}

// ── EXPORT BUILDERS ──
export function exportDesignJson(
  scope: DesignJsonScope,
  theme: GlobalThemeData,
  settings?: Record<string, any>
): DesignJsonEnvelope<any> {
  const base = {
    name: theme.presetName || 'Custom',
    description:
      scope === 'full' && theme.description
        ? theme.description
        : SCOPE_DESCRIPTIONS[scope],
    platform: 'billionbiz' as const,
    schemaVersion: DESIGN_SCHEMA_VERSION,
    scope,
    exportedAt: new Date().toISOString(),
  };

  if (scope === 'colors') {
    return {
      ...base,
      tokens: {
        palette: theme.palette,
        customColors: theme.customColors || [],
      },
    };
  }

  if (scope === 'typography') {
    return {
      ...base,
      tokens: {
        typography: normalizeTypographyForExport(theme.typography),
      },
    };
  }

  if (scope === 'buttons') {
    return {
      ...base,
      tokens: {
        buttons: normalizeButtonsForExport(theme.buttons, theme),
      },
    };
  }

  if (scope === 'layout') {
    return {
      ...base,
      tokens: {
        layout: theme.layout,
      },
    };
  }

  if (scope === 'effects') {
    return {
      ...base,
      tokens: {
        effects: theme.effects,
        ui: theme.ui,
        animation: theme.animation,
      },
    };
  }

  if (scope === 'custom-css') {
    return {
      ...base,
      tokens: {
        customCss: theme.customCss || '',
      },
    };
  }

  // Full export includes all design system tokens + experience configuration
  return {
    ...base,
    tokens: {
      palette: theme.palette,
      customColors: theme.customColors || [],
      typography: normalizeTypographyForExport(theme.typography),
      buttons: normalizeButtonsForExport(theme.buttons, theme),
      layout: theme.layout,
      effects: theme.effects,
      ui: theme.ui,
      animation: theme.animation,
      ...(settings
        ? {
            experience: {
              loaderStyle: settings.loaderStyle || 'skeleton',
              loaderSize: settings.loaderSize || 'medium',
              loaderColor: settings.loaderColor || '#2563eb',
              loaderSpeed: settings.loaderSpeed || 'normal',
              showBackToTop: settings.showBackToTop !== false,
              showReadingProgressBar: Boolean(settings.showReadingProgressBar),
              scrollbarPreset: settings.scrollbarPreset || 'default',
            },
          }
        : {}),
    },
  };
}

export function buildAiDesignPrompt(
  scope: DesignJsonScope,
  theme: GlobalThemeData,
  settings?: Record<string, any>
): string {
  const json = JSON.stringify(exportDesignJson(scope, theme, settings), null, 2);
  return [
    `You are a senior e-commerce design systems architect.`,
    `Below is my BillionBiz "${getScopeLabel(scope)}" design tokens JSON.`,
    `Please customize the token values for: [DESCRIBE YOUR BRAND / NICHE / STYLE HERE].`,
    ``,
    `Guidelines:`,
    `1. Keep the JSON structure ("name", "platform", "schemaVersion", "scope", "tokens") intact.`,
    `2. ${AI_HINTS[scope]}`,
    `3. Return ONLY the final valid JSON.`,
    ``,
    '```json',
    json,
    '```',
  ].join('\n');
}

// ── STRICT VALIDATION & NORMALIZATION ENGINE ──
export function validateAndNormalizeDesignJson(
  rawText: string,
  expectedScope: DesignJsonScope,
  currentTheme: GlobalThemeData,
  currentSettings?: Record<string, any>
): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const summary: Array<{ label: string; value: string }> = [];
  const swatchColors: string[] = [];
  let rawCodeFencesStripped = false;

  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      valid: false,
      isIdentical: false,
      changedKeys: [],
      detectedScope: 'unknown',
      rawCodeFencesStripped: false,
      errors: ['Paste JSON text or upload a .json file to validate.'],
      warnings: [],
      summary: [],
      swatchColors: [],
      payload: null,
    };
  }

  // Auto-strip accidental markdown fences from ChatGPT / Claude responses
  let jsonCandidate = trimmed;
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch) {
    jsonCandidate = fenceMatch[1].trim();
    rawCodeFencesStripped = true;
  } else if (trimmed.includes('```json')) {
    const inner = trimmed.match(/```json\s*([\s\S]*?)\s*```/i);
    if (inner) {
      jsonCandidate = inner[1].trim();
      rawCodeFencesStripped = true;
    }
  }

  let parsed: any;
  try {
    parsed = JSON.parse(jsonCandidate);
  } catch (err: any) {
    return {
      valid: false,
      isIdentical: false,
      changedKeys: [],
      detectedScope: 'unknown',
      rawCodeFencesStripped,
      errors: [`Invalid JSON syntax: ${err?.message || 'Could not parse JSON'}`],
      warnings: [],
      summary: [],
      swatchColors: [],
      payload: null,
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      valid: false,
      isIdentical: false,
      changedKeys: [],
      detectedScope: 'unknown',
      rawCodeFencesStripped,
      errors: ['JSON root must be an object ({ ... }).'],
      warnings: [],
      summary: [],
      swatchColors: [],
      payload: null,
    };
  }

  // Unwrap professional "tokens" envelope, legacy "data" envelope, or raw JSON object
  const hasTokensEnvelope = 'tokens' in parsed && parsed.tokens && typeof parsed.tokens === 'object';
  const hasLegacyEnvelope = 'data' in parsed && parsed.data && typeof parsed.data === 'object';
  const hasEnvelope = hasTokensEnvelope || hasLegacyEnvelope;
  const data = hasTokensEnvelope ? parsed.tokens : hasLegacyEnvelope ? parsed.data : parsed;
  let detectedScope: DesignJsonScope | 'unknown' =
    typeof parsed.scope === 'string' && parsed.scope in SCOPE_LABELS
      ? (parsed.scope as DesignJsonScope)
      : 'unknown';

  if (detectedScope === 'unknown') {
    const keys = Object.keys(data);
    const hasMany =
      ['palette', 'typography', 'buttons', 'layout', 'effects'].filter((k) => keys.includes(k)).length >= 2;
    if (hasMany) detectedScope = 'full';
    else if (keys.includes('palette') || keys.includes('brand')) detectedScope = 'colors';
    else if (keys.includes('typography') || keys.includes('headingFont')) detectedScope = 'typography';
    else if (keys.includes('buttons')) detectedScope = 'buttons';
    else if (keys.includes('layout') || keys.includes('maxWidth')) detectedScope = 'layout';
    else if (keys.includes('effects') || keys.includes('borderRadius')) detectedScope = 'effects';
    else if (keys.includes('customCss')) detectedScope = 'custom-css';
  }

  if (!hasEnvelope && expectedScope !== 'full') {
    warnings.push('No BillionBiz envelope found — parsed as raw section data.');
  }
  if (expectedScope !== 'full' && detectedScope === 'full') {
    warnings.push(`Detected a Full Design JSON — only "${getScopeLabel(expectedScope)}" fields will be imported.`);
  } else if (expectedScope !== 'full' && detectedScope !== 'unknown' && detectedScope !== expectedScope) {
    errors.push(
      `Scope mismatch: expected "${getScopeLabel(expectedScope)}" JSON, but found "${getScopeLabel(detectedScope)}".`
    );
  }

  const defaults = getDefaultTheme();
  const payload: Partial<GlobalThemeData> = {};
  let experiencePatch: Record<string, any> | null = null;

  const shouldInclude = (section: Exclude<DesignJsonScope, 'full'>) =>
    expectedScope === 'full' || expectedScope === section;

  // ── Validate Colors & Palette ──
  if (shouldInclude('colors') && (data.palette || data.brand || data.customColors)) {
    const rawPalette = data.palette || (data.brand ? data : null);
    if (rawPalette && typeof rawPalette === 'object') {
      const nextPalette: ThemeColorPalette = JSON.parse(
        JSON.stringify(currentTheme.palette || defaults.palette)
      );
      const groups: Array<keyof ThemeColorPalette> = ['brand', 'background', 'text', 'border', 'states'];
      for (const group of groups) {
        const src = rawPalette[group];
        if (!src || typeof src !== 'object') continue;
        for (const [k, v] of Object.entries(src)) {
          if (v === undefined || v === null) continue;
          if (!isValidColor(v)) {
            errors.push(`palette.${group}.${k}: Invalid color value "${String(v)}"`);
          } else {
            (nextPalette[group] as Record<string, string>)[k] = v.trim();
          }
        }
      }
      payload.palette = nextPalette;
      payload.colors = {
        primary: nextPalette.brand.primary,
        secondary: nextPalette.brand.secondary,
        background: nextPalette.background.background,
        text: nextPalette.text.body,
        accent: nextPalette.brand.accent,
        border: nextPalette.border.border,
      };
      swatchColors.push(
        nextPalette.brand.primary,
        nextPalette.brand.secondary,
        nextPalette.brand.accent,
        nextPalette.background.background,
        nextPalette.background.footerBg
      );
      const bodyContrast = evaluateContrast(nextPalette.text.body, nextPalette.background.background);
      if (bodyContrast.level === 'Low') {
        warnings.push(`Low WCAG contrast (${bodyContrast.ratio}:1) between text.body and background.background.`);
      }
      summary.push({ label: 'Primary Color', value: nextPalette.brand.primary });
      summary.push({ label: 'Body Contrast', value: `${bodyContrast.ratio}:1 (${bodyContrast.level})` });
    }

    if (Array.isArray(data.customColors)) {
      const cleanCustom: CustomThemeColor[] = [];
      data.customColors.forEach((cc: any, idx: number) => {
        if (!cc || typeof cc !== 'object' || !cc.name || !isValidColor(cc.value)) {
          warnings.push(`customColors[${idx}]: skipped invalid custom color entry`);
          return;
        }
        cleanCustom.push({
          id: typeof cc.id === 'string' && cc.id ? cc.id : `cc-${Date.now()}-${idx}`,
          name: String(cc.name).slice(0, 40),
          value: cc.value.trim(),
        });
      });
      payload.customColors = cleanCustom;
      if (cleanCustom.length > 0) {
        summary.push({ label: 'Custom Colors', value: `${cleanCustom.length} token(s)` });
      }
    }
  }

  // ── Validate Typography ──
  if (
    shouldInclude('typography') &&
    (data.typography || data.brandFont || data.headingFont || data.subheadingFont || data.bodyFont)
  ) {
    const rawTypo = data.typography || data;
    if (rawTypo && typeof rawTypo === 'object') {
      const nextTypo: ThemeTypography = normalizeTypographyForExport(
        JSON.parse(JSON.stringify(currentTheme.typography || defaults.typography))
      );
      for (const fk of ['brandFont', 'headingFont', 'subheadingFont', 'bodyFont', 'buttonFont', 'accentFont'] as const) {
        if (typeof rawTypo[fk] === 'string' && rawTypo[fk].trim()) {
          nextTypo[fk] = rawTypo[fk].trim();
        }
      }
      if (rawTypo.baseSize !== undefined) {
        nextTypo.baseSize = clampNum(rawTypo.baseSize, 12, 24, 'typography.baseSize', warnings, nextTypo.baseSize) ?? 16;
      }
      if (rawTypo.headingScale !== undefined) {
        nextTypo.headingScale = clampNum(rawTypo.headingScale, 80, 140, 'typography.headingScale', warnings, nextTypo.headingScale ?? 100) ?? 100;
      }
      if (rawTypo.bodyScale !== undefined) {
        nextTypo.bodyScale = clampNum(rawTypo.bodyScale, 80, 130, 'typography.bodyScale', warnings, nextTypo.bodyScale ?? 100) ?? 100;
      }
      if (rawTypo.styles && typeof rawTypo.styles === 'object') {
        for (const [styleKey, styleVal] of Object.entries(rawTypo.styles)) {
          if (!styleVal || typeof styleVal !== 'object') continue;
          const s = styleVal as any;
          const key = styleKey as keyof ThemeTypography['styles'];
          if (!nextTypo.styles[key]) {
            const base = (DEFAULT_TYPOGRAPHY_STYLES as any)[key];
            if (!base) continue;
            (nextTypo.styles as any)[key] = { ...base };
          }
          const target = nextTypo.styles[key]!;
          if (s.fontSize !== undefined) target.fontSize = clampNum(s.fontSize, 10, 96, `typography.styles.${styleKey}.fontSize`, warnings, target.fontSize) ?? target.fontSize;
          if (s.fontWeight !== undefined) target.fontWeight = clampNum(s.fontWeight, 100, 900, `typography.styles.${styleKey}.fontWeight`, warnings, target.fontWeight) ?? target.fontWeight;
          if (s.lineHeight !== undefined) target.lineHeight = clampNum(s.lineHeight, 0.9, 2.5, `typography.styles.${styleKey}.lineHeight`, warnings, target.lineHeight) ?? target.lineHeight;
          if (s.letterSpacing !== undefined) target.letterSpacing = clampNum(s.letterSpacing, -4, 12, `typography.styles.${styleKey}.letterSpacing`, warnings, target.letterSpacing) ?? target.letterSpacing;
          if (s.textTransform !== undefined) {
            const tt = checkEnum(
              s.textTransform,
              ['none', 'uppercase', 'capitalize', 'lowercase'] as const,
              `typography.styles.${styleKey}.textTransform`,
              errors,
              target.textTransform ?? 'none'
            );
            if (tt) target.textTransform = tt;
          }
          if (s.fontFamily !== undefined) {
            const ff = checkEnum(
              s.fontFamily,
              ['brand', 'heading', 'subheading', 'body', 'accent', 'button'] as const,
              `typography.styles.${styleKey}.fontFamily`,
              errors,
              target.fontFamily ?? 'body'
            );
            if (ff) target.fontFamily = ff;
          }
        }
      }
      payload.typography = nextTypo;
      const cleanName = (stack?: string) => (stack || '').split(',')[0].replace(/['"]/g, '');
      if (nextTypo.brandFont) summary.push({ label: 'Brand Font', value: cleanName(nextTypo.brandFont) });
      summary.push({ label: 'Heading Font', value: cleanName(nextTypo.headingFont) });
      if (nextTypo.subheadingFont) summary.push({ label: 'Subheading Font', value: cleanName(nextTypo.subheadingFont) });
      summary.push({ label: 'Body Font', value: cleanName(nextTypo.bodyFont) });
      summary.push({ label: 'Scale', value: `Heading ${nextTypo.headingScale ?? 100}% · Body ${nextTypo.bodyScale ?? 100}%` });
    }
  }

  // ── Validate Buttons ──
  if (shouldInclude('buttons') && data.buttons && typeof data.buttons === 'object') {
    const rawBtn = data.buttons;
    const nextBtn: ThemeButtons = normalizeButtonsForExport(currentTheme.buttons || defaults.buttons, currentTheme);
    const btnStyle = checkEnum(rawBtn.style, ['filled', 'outline', 'ghost', 'soft'] as const, 'buttons.style', errors, nextBtn.style);
    if (btnStyle) nextBtn.style = btnStyle;
    const btnShape = checkEnum(rawBtn.shape, ['square', 'rounded', 'pill'] as const, 'buttons.shape', errors, nextBtn.shape);
    if (btnShape) nextBtn.shape = btnShape;

    for (const variant of ['primary', 'secondary', 'ghost'] as const) {
      const src = rawBtn[variant];
      if (!src || typeof src !== 'object') continue;
      const tgt: any = nextBtn[variant] || {};
      for (const ck of ['bg', 'text', 'hoverBg', 'hoverText', 'hoverBorder'] as const) {
        if (src[ck] !== undefined && src[ck] !== '') {
          if (!isValidColor(src[ck])) errors.push(`buttons.${variant}.${ck}: Invalid color "${String(src[ck])}"`);
          else tgt[ck] = src[ck].trim();
        }
      }
      const hasBorderString = typeof src.border === 'string';
      const hasStructuredBorder =
        src.borderWidth !== undefined || src.borderStyle !== undefined || (src.borderColor !== undefined && src.borderColor !== '');
      if (hasBorderString) tgt.border = src.border;
      if (typeof src.borderRadius === 'string') tgt.borderRadius = src.borderRadius;
      if (src.borderWidth !== undefined) tgt.borderWidth = clampNum(src.borderWidth, 0, 6, `buttons.${variant}.borderWidth`, warnings, tgt.borderWidth);
      if (src.borderStyle !== undefined) {
        tgt.borderStyle = checkEnum(src.borderStyle, ['solid', 'dashed', 'dotted', 'none'] as const, `buttons.${variant}.borderStyle`, errors, tgt.borderStyle);
      }
      if (src.borderColor !== undefined && src.borderColor !== '') {
        if (!isValidColor(src.borderColor)) errors.push(`buttons.${variant}.borderColor: Invalid color "${String(src.borderColor)}"`);
        else tgt.borderColor = src.borderColor.trim();
      }
      if (hasStructuredBorder && !hasBorderString) {
        tgt.border = formatBorderCss(tgt.borderWidth ?? 1, tgt.borderStyle ?? 'solid', tgt.borderColor ?? 'transparent');
      } else if (hasBorderString && !hasStructuredBorder) {
        const parsed = parseBorderCss(tgt.border);
        tgt.borderWidth = parsed.borderWidth;
        tgt.borderStyle = parsed.borderStyle;
        tgt.borderColor = parsed.borderColor;
      }
      if (src.fontWeight !== undefined) tgt.fontWeight = clampNum(src.fontWeight, 300, 900, `buttons.${variant}.fontWeight`, warnings, tgt.fontWeight);
      if (src.paddingX !== undefined) tgt.paddingX = clampNum(src.paddingX, 4, 60, `buttons.${variant}.paddingX`, warnings, tgt.paddingX);
      if (src.paddingY !== undefined) tgt.paddingY = clampNum(src.paddingY, 4, 36, `buttons.${variant}.paddingY`, warnings, tgt.paddingY);
      if (src.fontSize !== undefined) tgt.fontSize = clampNum(src.fontSize, 10, 28, `buttons.${variant}.fontSize`, warnings, tgt.fontSize);
      if (src.letterSpacing !== undefined) tgt.letterSpacing = clampNum(src.letterSpacing, -2, 8, `buttons.${variant}.letterSpacing`, warnings, tgt.letterSpacing);
      if (src.hoverOpacity !== undefined) tgt.hoverOpacity = clampNum(src.hoverOpacity, 0.1, 1, `buttons.${variant}.hoverOpacity`, warnings, tgt.hoverOpacity);
      if (src.maxWidth !== undefined) tgt.maxWidth = clampNum(src.maxWidth, 80, 1200, `buttons.${variant}.maxWidth`, warnings, tgt.maxWidth);
      if (src.customWidth !== undefined) tgt.customWidth = clampNum(src.customWidth, 60, 800, `buttons.${variant}.customWidth`, warnings, tgt.customWidth);
      if (src.sizePreset !== undefined) {
        tgt.sizePreset = checkEnum(src.sizePreset, ['compact', 'default', 'large', 'custom'] as const, `buttons.${variant}.sizePreset`, errors, tgt.sizePreset);
      }
      if (src.widthMode !== undefined) {
        tgt.widthMode = checkEnum(src.widthMode, ['default', 'full', 'custom'] as const, `buttons.${variant}.widthMode`, errors, tgt.widthMode);
      }
      if (src.shadow !== undefined) {
        tgt.shadow = checkEnum(src.shadow, ['none', 'sm', 'md', 'lg'] as const, `buttons.${variant}.shadow`, errors, tgt.shadow);
      }
      if (src.hoverEffect !== undefined) {
        tgt.hoverEffect = checkEnum(src.hoverEffect, ['none', 'lift', 'glow', 'scale', 'shadow-pop'] as const, `buttons.${variant}.hoverEffect`, errors, tgt.hoverEffect);
      }
      if (src.textTransform !== undefined) {
        tgt.textTransform = checkEnum(src.textTransform, ['none', 'uppercase', 'capitalize'] as const, `buttons.${variant}.textTransform`, errors, tgt.textTransform);
      }
      (nextBtn as any)[variant] = tgt;
    }

    if (rawBtn.inputs && typeof rawBtn.inputs === 'object') {
      const srcIn = rawBtn.inputs;
      const tgtIn: any = { ...(nextBtn.inputs || {}) };
      for (const ck of ['bg', 'text', 'placeholder', 'borderColor', 'focusBorderColor', 'focusRingColor'] as const) {
        if (srcIn[ck] !== undefined && srcIn[ck] !== '') {
          if (!isValidColor(srcIn[ck])) errors.push(`buttons.inputs.${ck}: Invalid color "${String(srcIn[ck])}"`);
          else tgtIn[ck] = srcIn[ck].trim();
        }
      }
      if (srcIn.borderWidth !== undefined) tgtIn.borderWidth = clampNum(srcIn.borderWidth, 0, 4, 'buttons.inputs.borderWidth', warnings, tgtIn.borderWidth);
      if (srcIn.borderRadius !== undefined) tgtIn.borderRadius = clampNum(srcIn.borderRadius, 0, 9999, 'buttons.inputs.borderRadius', warnings, tgtIn.borderRadius);
      if (srcIn.paddingX !== undefined) tgtIn.paddingX = clampNum(srcIn.paddingX, 4, 32, 'buttons.inputs.paddingX', warnings, tgtIn.paddingX);
      if (srcIn.paddingY !== undefined) tgtIn.paddingY = clampNum(srcIn.paddingY, 4, 24, 'buttons.inputs.paddingY', warnings, tgtIn.paddingY);
      if (srcIn.fontSize !== undefined) tgtIn.fontSize = clampNum(srcIn.fontSize, 11, 20, 'buttons.inputs.fontSize', warnings, tgtIn.fontSize);
      if (srcIn.focusRingWidth !== undefined) tgtIn.focusRingWidth = clampNum(srcIn.focusRingWidth, 0, 6, 'buttons.inputs.focusRingWidth', warnings, tgtIn.focusRingWidth);
      if (srcIn.borderStyle !== undefined) {
        tgtIn.borderStyle = checkEnum(srcIn.borderStyle, ['all', 'underline', 'none'] as const, 'buttons.inputs.borderStyle', errors, tgtIn.borderStyle);
      }
      if (srcIn.shadow !== undefined) {
        tgtIn.shadow = checkEnum(srcIn.shadow, ['none', 'soft', 'inset'] as const, 'buttons.inputs.shadow', errors, tgtIn.shadow);
      }
      nextBtn.inputs = tgtIn;
    }

    if (rawBtn.states && typeof rawBtn.states === 'object') {
      const st = rawBtn.states;
      const nextStates = { ...(nextBtn.states || defaults.buttons.states) };
      if (st.hoverOpacity !== undefined) nextStates.hoverOpacity = clampNum(st.hoverOpacity, 0.1, 1, 'buttons.states.hoverOpacity', warnings, nextStates.hoverOpacity) ?? nextStates.hoverOpacity;
      if (st.pressedScale !== undefined) nextStates.pressedScale = clampNum(st.pressedScale, 0.85, 1.05, 'buttons.states.pressedScale', warnings, nextStates.pressedScale) ?? nextStates.pressedScale;
      if (st.disabledOpacity !== undefined) nextStates.disabledOpacity = clampNum(st.disabledOpacity, 0.1, 1, 'buttons.states.disabledOpacity', warnings, nextStates.disabledOpacity) ?? nextStates.disabledOpacity;
      if (st.hoverScale !== undefined) nextStates.hoverScale = clampNum(st.hoverScale, 0.9, 1.2, 'buttons.states.hoverScale', warnings, nextStates.hoverScale);
      if (typeof st.hoverLift === 'boolean') nextStates.hoverLift = st.hoverLift;
      if (st.focusRingColor !== undefined && st.focusRingColor !== '') {
        if (!isValidColor(st.focusRingColor)) errors.push(`buttons.states.focusRingColor: Invalid color "${String(st.focusRingColor)}"`);
        else nextStates.focusRingColor = st.focusRingColor.trim();
      }
      nextBtn.states = nextStates;
    }

    if (rawBtn.sizing && typeof rawBtn.sizing === 'object') {
      const sz = rawBtn.sizing;
      const nextSizing = { ...(nextBtn.sizing || defaults.buttons.sizing!) };
      if (sz.sizePreset !== undefined) nextSizing.sizePreset = checkEnum(sz.sizePreset, ['compact', 'default', 'large', 'custom'] as const, 'buttons.sizing.sizePreset', errors, nextSizing.sizePreset);
      if (sz.widthMode !== undefined) nextSizing.widthMode = checkEnum(sz.widthMode, ['default', 'full', 'custom'] as const, 'buttons.sizing.widthMode', errors, nextSizing.widthMode);
      if (sz.textTransform !== undefined) nextSizing.textTransform = checkEnum(sz.textTransform, ['none', 'uppercase', 'capitalize'] as const, 'buttons.sizing.textTransform', errors, nextSizing.textTransform) ?? nextSizing.textTransform;
      if (sz.shadow !== undefined) nextSizing.shadow = checkEnum(sz.shadow, ['none', 'sm', 'md', 'lg'] as const, 'buttons.sizing.shadow', errors, nextSizing.shadow) ?? nextSizing.shadow;
      if (sz.paddingX !== undefined) nextSizing.paddingX = clampNum(sz.paddingX, 4, 60, 'buttons.sizing.paddingX', warnings, nextSizing.paddingX) ?? nextSizing.paddingX;
      if (sz.paddingY !== undefined) nextSizing.paddingY = clampNum(sz.paddingY, 4, 36, 'buttons.sizing.paddingY', warnings, nextSizing.paddingY) ?? nextSizing.paddingY;
      if (sz.fontSize !== undefined) nextSizing.fontSize = clampNum(sz.fontSize, 10, 28, 'buttons.sizing.fontSize', warnings, nextSizing.fontSize) ?? nextSizing.fontSize;
      if (sz.letterSpacing !== undefined) nextSizing.letterSpacing = clampNum(sz.letterSpacing, -2, 8, 'buttons.sizing.letterSpacing', warnings, nextSizing.letterSpacing) ?? nextSizing.letterSpacing;
      if (sz.borderWidth !== undefined) nextSizing.borderWidth = clampNum(sz.borderWidth, 0, 6, 'buttons.sizing.borderWidth', warnings, nextSizing.borderWidth) ?? nextSizing.borderWidth;
      if (sz.iconGap !== undefined) nextSizing.iconGap = clampNum(sz.iconGap, 0, 24, 'buttons.sizing.iconGap', warnings, nextSizing.iconGap) ?? nextSizing.iconGap;
      if (sz.maxWidth !== undefined) nextSizing.maxWidth = clampNum(sz.maxWidth, 80, 1200, 'buttons.sizing.maxWidth', warnings, nextSizing.maxWidth);
      if (sz.customWidth !== undefined) nextSizing.customWidth = clampNum(sz.customWidth, 60, 800, 'buttons.sizing.customWidth', warnings, nextSizing.customWidth);
      nextBtn.sizing = nextSizing;
    }

    payload.buttons = nextBtn;
    summary.push({ label: 'Button Style', value: `${nextBtn.style} · ${nextBtn.shape}` });
  }

  // ── Validate Layout ──
  if (shouldInclude('layout') && (data.layout || data.maxWidth !== undefined)) {
    const rawLayout = data.layout || data;
    const nextLayout = { ...(currentTheme.layout || defaults.layout) };
    if (rawLayout.maxWidth !== undefined) nextLayout.maxWidth = clampNum(rawLayout.maxWidth, 960, 1600, 'layout.maxWidth', warnings, nextLayout.maxWidth) ?? 1280;
    if (rawLayout.sectionSpacing !== undefined) nextLayout.sectionSpacing = clampNum(rawLayout.sectionSpacing, 24, 120, 'layout.sectionSpacing', warnings, 64);
    if (rawLayout.gridGap !== undefined) nextLayout.gridGap = clampNum(rawLayout.gridGap, 8, 48, 'layout.gridGap', warnings, 24);
    if (rawLayout.cardRadius !== undefined) nextLayout.cardRadius = clampNum(rawLayout.cardRadius, 0, 28, 'layout.cardRadius', warnings, 8);
    if (rawLayout.inputRadius !== undefined) nextLayout.inputRadius = clampNum(rawLayout.inputRadius, 0, 9999, 'layout.inputRadius', warnings, 8);
    payload.layout = nextLayout;
    summary.push({ label: 'Max Width', value: `${nextLayout.maxWidth}px` });
    if (nextLayout.sectionSpacing) summary.push({ label: 'Section Rhythm', value: `${nextLayout.sectionSpacing}px` });
  }

  // ── Validate Effects ──
  if (shouldInclude('effects') && (data.effects || data.borderRadius)) {
    const rawEff = data.effects || data;
    const nextEff: ThemeEffects = { ...(currentTheme.effects || defaults.effects) };
    if (typeof rawEff.borderRadius === 'string') nextEff.borderRadius = rawEff.borderRadius.trim();
    if (typeof rawEff.shadow === 'string') nextEff.shadow = rawEff.shadow.trim();
    if (typeof rawEff.transition === 'string') nextEff.transition = rawEff.transition.trim();
    if (rawEff.hoverBehavior !== undefined) {
      nextEff.hoverBehavior = checkEnum(rawEff.hoverBehavior, ['lift', 'scale', 'glow', 'none'] as const, 'effects.hoverBehavior', errors, nextEff.hoverBehavior) ?? nextEff.hoverBehavior;
    }
    if (rawEff.animationStyle !== undefined) {
      nextEff.animationStyle = checkEnum(rawEff.animationStyle, ['smooth', 'snappy', 'fade', 'none'] as const, 'effects.animationStyle', errors, nextEff.animationStyle) ?? nextEff.animationStyle;
    }
    if (rawEff.animationSpeed !== undefined) {
      nextEff.animationSpeed = checkEnum(rawEff.animationSpeed, ['fast', 'normal', 'slow'] as const, 'effects.animationSpeed', errors, nextEff.animationSpeed) ?? nextEff.animationSpeed;
    }
    payload.effects = nextEff;
    payload.ui = {
      ...(currentTheme.ui || defaults.ui),
      ...(data.ui && typeof data.ui === 'object' ? {
        buttonHover: typeof data.ui.buttonHover === 'string' ? data.ui.buttonHover : (currentTheme.ui?.buttonHover ?? defaults.ui.buttonHover),
        glassmorphism: typeof data.ui.glassmorphism === 'boolean' ? data.ui.glassmorphism : (currentTheme.ui?.glassmorphism ?? defaults.ui.glassmorphism),
      } : {}),
      borderRadius: nextEff.borderRadius,
      shadow: nextEff.shadow,
    };
    if (data.animation && typeof data.animation === 'object' && typeof data.animation.enableScrollReveal === 'boolean') {
      payload.animation = { enableScrollReveal: data.animation.enableScrollReveal };
    }
    summary.push({ label: 'Corner Radius', value: nextEff.borderRadius });
  }

  // ── Validate Custom CSS ──
  if (shouldInclude('custom-css') && typeof data.customCss === 'string') {
    if (data.customCss.length > 50000) {
      errors.push('customCss exceeds the 50,000 character safety limit.');
    } else {
      payload.customCss = data.customCss;
      summary.push({ label: 'Custom CSS', value: `${data.customCss.length} chars` });
    }
  }

  // ── Optional Full Metadata & Experience ──
  if (expectedScope === 'full') {
    if (typeof parsed.name === 'string' && parsed.name.trim()) {
      payload.presetName = parsed.name.trim().slice(0, 60);
    } else if (typeof data.presetName === 'string' && data.presetName.trim()) {
      payload.presetName = data.presetName.trim().slice(0, 60);
    } else if (typeof parsed.presetName === 'string' && parsed.presetName.trim()) {
      payload.presetName = parsed.presetName.trim().slice(0, 60);
    }
    if (typeof parsed.description === 'string' && parsed.description.trim()) {
      payload.description = parsed.description.trim().slice(0, 180);
    } else if (typeof data.description === 'string') {
      payload.description = data.description.trim().slice(0, 180);
    }
    if (data.experience && typeof data.experience === 'object') {
      experiencePatch = { ...data.experience };
      summary.push({ label: 'Experience Config', value: 'Included' });
    }
  }

  if (Object.keys(payload).length === 0 && !experiencePatch && errors.length === 0) {
    errors.push(`No matching fields found for "${getScopeLabel(expectedScope)}".`);
  }

  // ── Detect Identical JSON (No Actual Changes vs Active Design) ──
  const changedKeys: string[] = [];
  if (errors.length === 0) {
    if (payload.palette && !isDeepEqual(payload.palette, currentTheme.palette || defaults.palette)) {
      changedKeys.push('Palette');
    }
    if (payload.customColors && !isDeepEqual(payload.customColors, currentTheme.customColors || [])) {
      changedKeys.push('Custom Colors');
    }
    if (payload.typography && !isDeepEqual(payload.typography, normalizeTypographyForExport(currentTheme.typography || defaults.typography))) {
      changedKeys.push('Typography');
    }
    if (payload.buttons && !isDeepEqual(payload.buttons, normalizeButtonsForExport(currentTheme.buttons || defaults.buttons, currentTheme))) {
      changedKeys.push('Buttons');
    }
    if (payload.layout && !isDeepEqual(payload.layout, currentTheme.layout || defaults.layout)) {
      changedKeys.push('Layout');
    }
    if (payload.effects && !isDeepEqual(payload.effects, currentTheme.effects || defaults.effects)) {
      changedKeys.push('Effects');
    }
    if (payload.ui && !isDeepEqual(payload.ui, currentTheme.ui || defaults.ui)) {
      if (!changedKeys.includes('Effects')) changedKeys.push('Effects');
    }
    if (payload.animation && !isDeepEqual(payload.animation, currentTheme.animation || defaults.animation)) {
      if (!changedKeys.includes('Effects')) changedKeys.push('Effects');
    }
    if (payload.customCss !== undefined && (payload.customCss || '') !== (currentTheme.customCss || '')) {
      changedKeys.push('Custom CSS');
    }
    if (payload.presetName && payload.presetName !== (currentTheme.presetName || 'Custom')) {
      changedKeys.push('Name');
    }
    if (
      payload.description !== undefined &&
      payload.description !== (currentTheme.description || '') &&
      payload.description !== SCOPE_DESCRIPTIONS.full
    ) {
      changedKeys.push('Description');
    }
    if (experiencePatch && currentSettings) {
      const expChanged = Object.keys(experiencePatch).some((k) => {
        const defaultExp: Record<string, any> = {
          loaderStyle: 'skeleton',
          loaderSize: 'medium',
          loaderColor: '#2563eb',
          loaderSpeed: 'normal',
          showBackToTop: true,
          showReadingProgressBar: false,
          scrollbarPreset: 'default',
        };
        const currentVal = currentSettings[k] !== undefined ? currentSettings[k] : defaultExp[k];
        return !isDeepEqual(experiencePatch![k], currentVal);
      });
      if (expChanged) changedKeys.push('Experience');
    } else if (experiencePatch) {
      changedKeys.push('Experience');
    }
  }

  const isIdentical = errors.length === 0 && changedKeys.length === 0;
  if (isIdentical) {
    warnings.push(
      `This JSON matches your currently active ${getScopeLabel(expectedScope)} — no changes detected.`
    );
  } else if (errors.length === 0 && changedKeys.length > 0) {
    summary.push({ label: 'Changes', value: changedKeys.join(', ') });
  }

  return {
    valid: errors.length === 0,
    isIdentical,
    changedKeys,
    detectedScope,
    rawCodeFencesStripped,
    errors,
    warnings,
    summary,
    swatchColors,
    payload: errors.length === 0 ? payload : null,
    experiencePatch,
  };
}
