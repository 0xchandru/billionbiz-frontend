// ============================================================
// BUTTONS & INPUTS DESIGN PANEL
// Pinned edge-to-edge underline tabs: Primary | Secondary | Ghost | Inputs
// Visual border width/style/color sliders (no raw CSS string inputs),
// live hover & focus simulation, and full form input styling.
// ============================================================

import React, { useState } from 'react';
import { useSiteStore } from '../../../../store/siteStore';
import type {
  ButtonHoverEffect,
  ThemeButtons,
  ThemeButtonVariantStyle,
  ThemeInputsStyle,
} from '../themePresets';
import { ColorPickerPopover } from '../../ui/ColorPickerPopover';

export type ButtonsTabId = 'primary' | 'secondary' | 'ghost' | 'inputs';

export const DEFAULT_INPUT_STYLE: ThemeInputsStyle = {
  bg: '#ffffff',
  text: '#0f172a',
  placeholder: '#94a3b8',
  borderColor: '#cbd5e1',
  borderWidth: 1,
  borderStyle: 'all',
  borderRadius: 8,
  paddingX: 12,
  paddingY: 10,
  fontSize: 14,
  focusBorderColor: '#2563eb',
  focusRingColor: 'rgba(37, 99, 235, 0.2)',
  focusRingWidth: 3,
  shadow: 'none',
};

export interface ButtonsTabsBarProps {
  activeTab: ButtonsTabId;
  onChange: (tab: ButtonsTabId) => void;
}

/** Shared edge-to-edge underline tab bar mounted above the right-rail scroll area */
export const ButtonsTabsBar: React.FC<ButtonsTabsBarProps> = ({ activeTab, onChange }) => {
  const tabs: Array<{ id: ButtonsTabId; label: string }> = [
    { id: 'primary', label: 'Primary' },
    { id: 'secondary', label: 'Secondary' },
    { id: 'ghost', label: 'Ghost' },
    { id: 'inputs', label: 'Inputs' },
  ];

  return (
    <div
      role="tablist"
      aria-label="Buttons and inputs tabs"
      style={{
        display: 'flex',
        alignItems: 'stretch',
        justifyContent: 'space-between',
        width: '100%',
        padding: '0 8px',
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        flexShrink: 0,
        boxSizing: 'border-box',
        zIndex: 10,
      }}
    >
      {tabs.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            style={{
              flex: 1,
              padding: '12px 6px 11px',
              fontSize: '12.5px',
              fontWeight: active ? 700 : 500,
              border: 'none',
              borderBottom: active ? '2px solid #2563eb' : '2px solid transparent',
              marginBottom: '-1px',
              backgroundColor: 'transparent',
              color: active ? '#0f172a' : '#64748b',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'color 0.14s ease, border-color 0.14s ease',
            }}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
};

function parseBorderCss(borderStr?: string): { width: number; style: 'solid' | 'dashed' | 'dotted' | 'none'; color: string } {
  if (!borderStr || borderStr === 'none') return { width: 0, style: 'none', color: 'transparent' };
  const m = borderStr.trim().match(/^(\d+(?:\.\d+)?)px\s+(solid|dashed|dotted)\s+(.+)$/i);
  if (!m) return { width: 1, style: 'solid', color: '#0f172a' };
  return {
    width: Math.max(0, Math.min(6, Math.round(Number(m[1])))),
    style: m[2].toLowerCase() as 'solid' | 'dashed' | 'dotted',
    color: m[3].trim(),
  };
}

function parseRadiusPx(radiusStr?: string): number {
  if (!radiusStr) return 8;
  const n = parseInt(radiusStr, 10);
  return Number.isFinite(n) ? Math.max(0, n) : 8;
}

export interface ButtonsPanelProps {
  activeTab?: ButtonsTabId;
  onTabChange?: (tab: ButtonsTabId) => void;
  hideTabs?: boolean;
}

export const ButtonsPanel: React.FC<ButtonsPanelProps> = ({
  activeTab: controlledTab,
  onTabChange,
  hideTabs = false,
}) => {
  const { theme, updateTheme } = useSiteStore();
  const buttons = theme.buttons;
  const [internalTab, setInternalTab] = useState<ButtonsTabId>('primary');
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (tab: ButtonsTabId) => {
    setInternalTab(tab);
    onTabChange?.(tab);
  };
  const [simulateHover, setSimulateHover] = useState(false);
  const [simulateFocus, setSimulateFocus] = useState(false);

  const brandPrimary = theme.palette?.brand?.primary || '#000000';
  const brandSecondary = theme.palette?.brand?.secondary || '#262626';
  const textInverse = theme.palette?.text?.inverse || '#ffffff';
  const textHeading = theme.palette?.text?.heading || '#000000';
  const bgSurface = theme.palette?.background?.surface || '#f4f4f5';

  const sharedSizing = {
    sizePreset: 'default' as const,
    widthMode: 'default' as const,
    maxWidth: 420,
    customWidth: 220,
    paddingX: 22,
    paddingY: 12,
    fontSize: 14,
    letterSpacing: 0.2,
    textTransform: 'none' as const,
    borderWidth: 1,
    shadow: 'none' as const,
    iconGap: 8,
    ...(buttons.sizing || {}),
  };

  const ghostDefaults: ThemeButtonVariantStyle = {
    bg: 'transparent',
    text: brandPrimary,
    border: '1px solid transparent',
    borderRadius: buttons.primary?.borderRadius || '8px',
    fontWeight: 600,
    hoverBg: bgSurface,
    hoverText: textHeading,
    hoverBorder: 'transparent',
    hoverEffect: 'scale',
  };
  const ghost: ThemeButtonVariantStyle = { ...ghostDefaults, ...(buttons.ghost || {}) };
  const inputStyle: ThemeInputsStyle = { ...DEFAULT_INPUT_STYLE, ...(buttons.inputs || {}) };

  const resolveVariantSizing = (v: ThemeButtonVariantStyle) => ({
    sizePreset: v.sizePreset ?? sharedSizing.sizePreset ?? 'default',
    widthMode: v.widthMode ?? sharedSizing.widthMode ?? 'default',
    maxWidth: v.maxWidth ?? sharedSizing.maxWidth ?? 420,
    customWidth: v.customWidth ?? sharedSizing.customWidth ?? 220,
    paddingX: v.paddingX ?? sharedSizing.paddingX ?? 22,
    paddingY: v.paddingY ?? sharedSizing.paddingY ?? 12,
    fontSize: v.fontSize ?? theme.typography?.styles?.button?.fontSize ?? sharedSizing.fontSize ?? 14,
    letterSpacing: v.letterSpacing ?? theme.typography?.styles?.button?.letterSpacing ?? sharedSizing.letterSpacing ?? 0.2,
    textTransform: v.textTransform ?? sharedSizing.textTransform ?? 'none',
    shadow: v.shadow ?? sharedSizing.shadow ?? 'none',
    hoverOpacity: v.hoverOpacity ?? buttons.states?.hoverOpacity ?? 0.94,
  });

  const updateVariant = (
    variant: 'primary' | 'secondary' | 'ghost',
    updates: Partial<ThemeButtonVariantStyle>,
  ) => {
    const base = variant === 'ghost' ? ghost : buttons[variant];
    const nextVariant = { ...base, ...updates };
    const nextButtons: ThemeButtons = {
      ...buttons,
      [variant]: nextVariant,
    };

    if (variant === 'primary') {
      nextButtons.sizing = {
        ...sharedSizing,
        ...(updates.sizePreset !== undefined ? { sizePreset: updates.sizePreset } : {}),
        ...(updates.widthMode !== undefined ? { widthMode: updates.widthMode } : {}),
        ...(updates.maxWidth !== undefined ? { maxWidth: updates.maxWidth } : {}),
        ...(updates.customWidth !== undefined ? { customWidth: updates.customWidth } : {}),
        ...(updates.paddingX !== undefined ? { paddingX: updates.paddingX } : {}),
        ...(updates.paddingY !== undefined ? { paddingY: updates.paddingY } : {}),
        ...(updates.fontSize !== undefined ? { fontSize: updates.fontSize } : {}),
        ...(updates.letterSpacing !== undefined ? { letterSpacing: updates.letterSpacing } : {}),
        ...(updates.textTransform !== undefined ? { textTransform: updates.textTransform } : {}),
        ...(updates.shadow !== undefined ? { shadow: updates.shadow } : {}),
      };
    }

    updateTheme({ buttons: nextButtons });
  };

  const updateInputs = (updates: Partial<ThemeInputsStyle>) => {
    updateTheme({
      buttons: {
        ...buttons,
        inputs: { ...inputStyle, ...updates },
      },
      ...(updates.borderRadius !== undefined
        ? { layout: { ...theme.layout, inputRadius: updates.borderRadius } }
        : {}),
    });
  };

  const applySizePreset = (
    variant: 'primary' | 'secondary' | 'ghost',
    preset: 'compact' | 'default' | 'large' | 'custom',
  ) => {
    if (preset === 'compact') {
      updateVariant(variant, { sizePreset: 'compact', paddingX: 14, paddingY: 8, fontSize: 13 });
    } else if (preset === 'default') {
      updateVariant(variant, { sizePreset: 'default', paddingX: 22, paddingY: 12, fontSize: 14 });
    } else if (preset === 'large') {
      updateVariant(variant, { sizePreset: 'large', paddingX: 30, paddingY: 15, fontSize: 16 });
    } else {
      updateVariant(variant, { sizePreset: 'custom' });
    }
  };

  const getShadowCss = (mode: 'none' | 'sm' | 'md' | 'lg') =>
    mode === 'sm'
      ? '0 2px 6px rgba(15,23,42,0.08)'
      : mode === 'md'
        ? '0 6px 14px rgba(15,23,42,0.12)'
        : mode === 'lg'
          ? '0 12px 24px rgba(15,23,42,0.18)'
          : 'none';

  const getVariantPreviewStyle = (key: 'primary' | 'secondary' | 'ghost'): React.CSSProperties => {
    const v = key === 'ghost' ? ghost : buttons[key];
    const s = resolveVariantSizing(v);
    const isOutlinePrimary = key === 'primary' && (buttons.style === 'outline' || buttons.style === 'ghost');
    const isSoftPrimary = key === 'primary' && buttons.style === 'soft';

    const bg = isOutlinePrimary
      ? simulateHover ? v.hoverBg || v.bg : 'transparent'
      : isSoftPrimary
        ? `color-mix(in srgb, ${v.bg} 14%, transparent)`
        : simulateHover ? v.hoverBg || v.bg : v.bg;

    const color = (isOutlinePrimary || isSoftPrimary) && !simulateHover
      ? v.bg
      : simulateHover ? v.hoverText || v.text : v.text;

    const border = key === 'primary' && buttons.style === 'ghost'
      ? '1px solid transparent'
      : simulateHover && v.hoverBorder && v.hoverBorder !== 'transparent'
        ? `1px solid ${v.hoverBorder}`
        : v.border;

    const eff = v.hoverEffect || 'lift';
    const baseShadow = getShadowCss(s.shadow);
    const boxShadow = !simulateHover
      ? baseShadow
      : eff === 'glow'
        ? `0 0 0 4px color-mix(in srgb, ${v.bg === 'transparent' ? v.text : v.bg} 25%, transparent)`
        : eff === 'shadow-pop'
          ? '4px 4px 0px #0f172a'
          : eff === 'lift'
            ? '0 8px 18px rgba(15,23,42,0.14)'
            : baseShadow;

    return {
      width: s.widthMode === 'full' ? '100%' : s.widthMode === 'custom' ? `${s.customWidth || 200}px` : 'auto',
      maxWidth: s.widthMode === 'full' && s.maxWidth ? `${s.maxWidth}px` : '100%',
      backgroundColor: bg,
      color,
      border,
      borderRadius: v.borderRadius,
      fontWeight: v.fontWeight ?? 600,
      fontSize: `${s.fontSize}px`,
      letterSpacing: `${s.letterSpacing}px`,
      textTransform: s.textTransform,
      padding: `${s.paddingY}px ${s.paddingX}px`,
      fontFamily: theme.typography.buttonFont || theme.typography.bodyFont,
      boxShadow,
      opacity: simulateHover ? s.hoverOpacity : 1,
      transform: !simulateHover ? 'none' : eff === 'lift' ? 'translateY(-2px)' : eff === 'scale' ? 'scale(1.03)' : eff === 'shadow-pop' ? 'translate(-1px,-2px)' : 'none',
      cursor: 'pointer',
      transition: 'all 0.16s ease',
      boxSizing: 'border-box',
    };
  };

  // ── INPUTS TAB ──
  if (activeTab === 'inputs') {
    const isFocused = simulateFocus;
    const inputPreviewStyle: React.CSSProperties = {
      width: '100%',
      boxSizing: 'border-box',
      backgroundColor: inputStyle.bg,
      color: inputStyle.text,
      borderRadius: inputStyle.borderStyle === 'underline' ? 0 : `${inputStyle.borderRadius}px`,
      border:
        inputStyle.borderStyle === 'none'
          ? 'none'
          : inputStyle.borderStyle === 'underline'
            ? 'none'
            : `${inputStyle.borderWidth}px solid ${isFocused ? inputStyle.focusBorderColor : inputStyle.borderColor}`,
      borderBottom:
        inputStyle.borderStyle === 'underline'
          ? `${Math.max(1, inputStyle.borderWidth)}px solid ${isFocused ? inputStyle.focusBorderColor : inputStyle.borderColor}`
          : undefined,
      padding: `${inputStyle.paddingY}px ${inputStyle.paddingX}px`,
      fontSize: `${inputStyle.fontSize}px`,
      fontFamily: theme.typography.bodyFont,
      outline: 'none',
      boxShadow: isFocused && inputStyle.focusRingWidth > 0
        ? `0 0 0 ${inputStyle.focusRingWidth}px ${inputStyle.focusRingColor}`
        : inputStyle.shadow === 'soft'
          ? '0 1px 3px rgba(15,23,42,0.08)'
          : inputStyle.shadow === 'inset'
            ? 'inset 0 1px 2px rgba(15,23,42,0.08)'
            : 'none',
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {!hideTabs && <ButtonsTabsBar activeTab={activeTab} onChange={setActiveTab} />}

        {/* Live Input Preview */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={sectionHeadingStyle}>Live Input Preview</span>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '11px', fontWeight: 600, color: '#475569', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={simulateFocus}
                onChange={(e) => setSimulateFocus(e.target.checked)}
                style={{ accentColor: '#2563eb' }}
              />
              Simulate Focus
            </label>
          </div>
          <input type="text" readOnly value="" placeholder="Email address" style={inputPreviewStyle} />
          <select value="opt1" onChange={() => {}} style={inputPreviewStyle}>
            <option value="opt1">Select size: Medium</option>
          </select>
        </div>

        {/* Colors */}
        <div style={cardStyle}>
          <span style={sectionHeadingStyle}>Colors</span>
          <ColorRow label="Background" value={inputStyle.bg} onChange={(v) => updateInputs({ bg: v })} />
          <ColorRow label="Text Color" value={inputStyle.text} onChange={(v) => updateInputs({ text: v })} />
          <ColorRow label="Placeholder" value={inputStyle.placeholder} onChange={(v) => updateInputs({ placeholder: v })} />
          <ColorRow label="Border Color" value={inputStyle.borderColor} onChange={(v) => updateInputs({ borderColor: v })} />
          <ColorRow label="Focus Border" value={inputStyle.focusBorderColor} onChange={(v) => updateInputs({ focusBorderColor: v })} />
          <ColorRow label="Focus Ring" value={inputStyle.focusRingColor} onChange={(v) => updateInputs({ focusRingColor: v })} />
        </div>

        {/* Border & Shape */}
        <div style={cardStyle}>
          <span style={sectionHeadingStyle}>Border &amp; Shape</span>
          <Segmented
            label="Border Style"
            value={inputStyle.borderStyle}
            options={[
              { label: 'All Sides', value: 'all' },
              { label: 'Underline', value: 'underline' },
              { label: 'None', value: 'none' },
            ]}
            onChange={(v) => updateInputs({ borderStyle: v as ThemeInputsStyle['borderStyle'] })}
          />
          {inputStyle.borderStyle !== 'none' && (
            <RangeRow label="Border Width" value={inputStyle.borderWidth} min={0} max={4} unit="px" onChange={(v) => updateInputs({ borderWidth: v })} />
          )}
          {inputStyle.borderStyle !== 'underline' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px' }}>
                {([
                  { label: 'Square', val: 0 },
                  { label: 'Rounded', val: 8 },
                  { label: 'Pill', val: 999 },
                ] as const).map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => updateInputs({ borderRadius: p.val })}
                    style={chipStyle(inputStyle.borderRadius === p.val)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <RangeRow
                label="Corner Radius"
                value={Math.min(32, inputStyle.borderRadius)}
                min={0}
                max={32}
                unit="px"
                onChange={(v) => updateInputs({ borderRadius: v })}
              />
            </>
          )}
          <RangeRow
            label="Focus Ring Width"
            value={inputStyle.focusRingWidth}
            min={0}
            max={6}
            unit="px"
            onChange={(v) => updateInputs({ focusRingWidth: v })}
          />
          <Segmented
            label="Shadow"
            value={inputStyle.shadow}
            options={[
              { label: 'None', value: 'none' },
              { label: 'Soft', value: 'soft' },
              { label: 'Inset', value: 'inset' },
            ]}
            onChange={(v) => updateInputs({ shadow: v as ThemeInputsStyle['shadow'] })}
          />
        </div>

        {/* Size & Spacing */}
        <div style={cardStyle}>
          <span style={sectionHeadingStyle}>Size &amp; Spacing</span>
          <RangeRow label="Vertical Padding" value={inputStyle.paddingY} min={6} max={20} unit="px" onChange={(v) => updateInputs({ paddingY: v })} />
          <RangeRow label="Horizontal Padding" value={inputStyle.paddingX} min={8} max={28} unit="px" onChange={(v) => updateInputs({ paddingX: v })} />
          <RangeRow label="Font Size" value={inputStyle.fontSize} min={12} max={18} unit="px" onChange={(v) => updateInputs({ fontSize: v })} />
        </div>
      </div>
    );
  }

  // ── BUTTONS TABS: PRIMARY / SECONDARY / GHOST ──
  const currentVariant: ThemeButtonVariantStyle = activeTab === 'ghost' ? ghost : buttons[activeTab];
  const currentSizing = resolveVariantSizing(currentVariant);
  const parsedBorder = parseBorderCss(currentVariant.border);
  const borderWidth = currentVariant.borderWidth ?? parsedBorder.width;
  const borderStyle = currentVariant.borderStyle ?? parsedBorder.style;
  const borderColor = currentVariant.borderColor ?? parsedBorder.color;
  const radiusPx = parseRadiusPx(currentVariant.borderRadius);

  const setBorderParts = (next: { width?: number; style?: 'solid' | 'dashed' | 'dotted' | 'none'; color?: string }) => {
    const w = next.width ?? borderWidth;
    const st = next.style ?? borderStyle;
    const col = next.color ?? borderColor;
    const css = st === 'none' || w === 0 ? '0px solid transparent' : `${w}px ${st} ${col || 'transparent'}`;
    updateVariant(activeTab, { borderWidth: w, borderStyle: st, borderColor: col, border: css });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {!hideTabs && <ButtonsTabsBar activeTab={activeTab} onChange={setActiveTab} />}

      {/* Live Preview */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={sectionHeadingStyle}>Live Button Preview</span>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '11px', fontWeight: 600, color: '#475569', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={simulateHover}
              onChange={(e) => setSimulateHover(e.target.checked)}
              style={{ accentColor: '#2563eb' }}
            />
            Simulate Hover
          </label>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', padding: '6px 0' }}>
          <button type="button" style={getVariantPreviewStyle(activeTab)}>
            {activeTab === 'primary' ? 'Shop Now' : activeTab === 'secondary' ? 'Learn More' : 'View All'}
          </button>
        </div>
      </div>

      {/* Style & Colors */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={sectionHeadingStyle}>Style &amp; Colors</span>
          {activeTab === 'primary' && currentVariant.bg !== brandPrimary && (
            <button
              type="button"
              onClick={() => updateVariant('primary', { bg: brandPrimary, borderColor: brandPrimary, border: `${borderWidth}px ${borderStyle} ${brandPrimary}`, hoverBg: brandSecondary })}
              style={{ border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', borderRadius: '5px', padding: '2px 7px', fontSize: '10.5px', fontWeight: 600, cursor: 'pointer' }}
            >
              Sync Brand
            </button>
          )}
        </div>

        {activeTab === 'primary' && (
          <Segmented
            label="Surface Mode"
            value={buttons.style}
            options={[
              { label: 'Filled', value: 'filled' },
              { label: 'Outline', value: 'outline' },
              { label: 'Soft', value: 'soft' },
              { label: 'Ghost', value: 'ghost' },
            ]}
            onChange={(v) => updateTheme({ buttons: { ...buttons, style: v as ThemeButtons['style'] } })}
          />
        )}

        <ColorRow
          label="Background"
          value={currentVariant.bg}
          inheritValue={activeTab === 'primary' ? brandPrimary : 'transparent'}
          onChange={(v) =>
            activeTab === 'primary'
              ? updateVariant('primary', { bg: v, borderColor: v, border: `${borderWidth}px ${borderStyle} ${v}` })
              : updateVariant(activeTab, { bg: v })
          }
        />
        <ColorRow
          label="Text Color"
          value={currentVariant.text}
          inheritValue={activeTab === 'primary' ? textInverse : brandPrimary}
          onChange={(v) => updateVariant(activeTab, { text: v })}
        />
      </div>

      {/* Border & Corners (Visual controls — no raw CSS string!) */}
      <div style={cardStyle}>
        <span style={sectionHeadingStyle}>Border &amp; Corners</span>
        <Segmented
          label="Border Style"
          value={borderStyle}
          options={[
            { label: 'None', value: 'none' },
            { label: 'Solid', value: 'solid' },
            { label: 'Dashed', value: 'dashed' },
            { label: 'Dotted', value: 'dotted' },
          ]}
          onChange={(v) => setBorderParts({ style: v as 'none' | 'solid' | 'dashed' | 'dotted', width: v === 'none' ? 0 : Math.max(1, borderWidth) })}
        />
        {borderStyle !== 'none' && (
          <>
            <RangeRow label="Border Width" value={borderWidth} min={0} max={5} unit="px" onChange={(v) => setBorderParts({ width: v })} />
            <ColorRow label="Border Color" value={borderColor} onChange={(v) => setBorderParts({ color: v })} />
          </>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px' }}>
          {([
            { id: 'square', label: 'Square', radius: '0px' },
            { id: 'rounded', label: 'Rounded', radius: '8px' },
            { id: 'pill', label: 'Pill', radius: '9999px' },
          ] as const).map((sh) => (
            <button
              key={sh.id}
              type="button"
              onClick={() => updateVariant(activeTab, { borderRadius: sh.radius })}
              style={chipStyle(currentVariant.borderRadius === sh.radius)}
            >
              {sh.label}
            </button>
          ))}
        </div>
        <RangeRow
          label="Corner Radius"
          value={Math.min(40, radiusPx)}
          min={0}
          max={40}
          unit="px"
          onChange={(v) => updateVariant(activeTab, { borderRadius: `${v}px` })}
        />
        <Segmented
          label="Shadow"
          value={currentSizing.shadow}
          options={[
            { label: 'None', value: 'none' },
            { label: 'Soft', value: 'sm' },
            { label: 'Med', value: 'md' },
            { label: 'Strong', value: 'lg' },
          ]}
          onChange={(v) => updateVariant(activeTab, { shadow: v as 'none' | 'sm' | 'md' | 'lg' })}
        />
      </div>

      {/* Size & Typography */}
      <div style={cardStyle}>
        <span style={sectionHeadingStyle}>Size &amp; Spacing</span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '5px' }}>
          {(['compact', 'default', 'large', 'custom'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => applySizePreset(activeTab, p)}
              style={{ ...chipStyle(currentSizing.sizePreset === p), textTransform: 'capitalize' }}
            >
              {p}
            </button>
          ))}
        </div>
        <Segmented
          label="Width"
          value={currentSizing.widthMode}
          options={[
            { label: 'Fit', value: 'default' },
            { label: 'Full', value: 'full' },
            { label: 'Custom', value: 'custom' },
          ]}
          onChange={(v) => updateVariant(activeTab, { widthMode: v as 'default' | 'full' | 'custom' })}
        />
        {currentSizing.widthMode === 'custom' && (
          <RangeRow label="Custom Width" value={currentSizing.customWidth ?? 220} min={100} max={480} step={5} unit="px" onChange={(v) => updateVariant(activeTab, { customWidth: v })} />
        )}
        {currentSizing.widthMode === 'full' && (
          <RangeRow label="Max Width (0 = none)" value={currentSizing.maxWidth ?? 0} min={0} max={640} step={20} unit={currentSizing.maxWidth ? 'px' : ''} onChange={(v) => updateVariant(activeTab, { maxWidth: v })} />
        )}
        <RangeRow label="Horizontal Padding" value={currentSizing.paddingX} min={8} max={44} unit="px" onChange={(v) => updateVariant(activeTab, { paddingX: v, sizePreset: 'custom' })} />
        <RangeRow label="Vertical Padding" value={currentSizing.paddingY} min={6} max={24} unit="px" onChange={(v) => updateVariant(activeTab, { paddingY: v, sizePreset: 'custom' })} />
        <RangeRow label="Font Size" value={currentSizing.fontSize} min={11} max={22} unit="px" onChange={(v) => updateVariant(activeTab, { fontSize: v, sizePreset: 'custom' })} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '12px', color: '#334155' }}>Font Weight</span>
          <select
            value={currentVariant.fontWeight ?? 600}
            onChange={(e) => updateVariant(activeTab, { fontWeight: parseInt(e.target.value, 10) })}
            style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', background: '#fff' }}
          >
            <option value="400">400 - Regular</option>
            <option value="500">500 - Medium</option>
            <option value="600">600 - Semi Bold</option>
            <option value="700">700 - Bold</option>
          </select>
        </div>
        <RangeRow label="Letter Spacing" value={currentSizing.letterSpacing} min={-0.5} max={3} step={0.1} unit="px" onChange={(v) => updateVariant(activeTab, { letterSpacing: v })} />
        <Segmented
          label="Text Case"
          value={currentSizing.textTransform}
          options={[
            { label: 'Normal', value: 'none' },
            { label: 'UPPER', value: 'uppercase' },
            { label: 'Title', value: 'capitalize' },
          ]}
          onChange={(v) => updateVariant(activeTab, { textTransform: v as 'none' | 'uppercase' | 'capitalize' })}
        />
      </div>

      {/* Hover & Interaction */}
      <div style={cardStyle}>
        <span style={sectionHeadingStyle}>Hover &amp; Press States</span>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <span style={{ fontSize: '12px', color: '#334155' }}>Hover Effect</span>
          <select
            value={currentVariant.hoverEffect || 'lift'}
            onChange={(e) => updateVariant(activeTab, { hoverEffect: e.target.value as ButtonHoverEffect })}
            style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', background: '#fff' }}
          >
            <option value="lift">Elevation Lift</option>
            <option value="scale">Subtle Scale</option>
            <option value="glow">Focus Aura Glow</option>
            <option value="shadow-pop">Shadow Pop</option>
            <option value="none">Color Only</option>
          </select>
        </div>
        <ColorRow
          label="Hover Background"
          value={currentVariant.hoverBg || currentVariant.bg}
          inheritValue={activeTab === 'primary' ? brandSecondary : bgSurface}
          onChange={(v) => updateVariant(activeTab, { hoverBg: v })}
        />
        <ColorRow
          label="Hover Text"
          value={currentVariant.hoverText || currentVariant.text}
          inheritValue={activeTab === 'primary' ? textInverse : textHeading}
          onChange={(v) => updateVariant(activeTab, { hoverText: v })}
        />
        <ColorRow
          label="Hover Border"
          value={currentVariant.hoverBorder || 'transparent'}
          inheritValue={activeTab === 'ghost' ? 'transparent' : brandPrimary}
          onChange={(v) => updateVariant(activeTab, { hoverBorder: v })}
        />
        <RangeRow label="Hover Opacity" value={currentSizing.hoverOpacity} min={0.6} max={1.0} step={0.02} onChange={(v) => updateVariant(activeTab, { hoverOpacity: v })} />
        {activeTab === 'primary' && (
          <>
            <RangeRow
              label="Pressed Scale"
              value={buttons.states?.pressedScale ?? 0.98}
              min={0.9}
              max={1.0}
              step={0.01}
              onChange={(v) => updateTheme({ buttons: { ...buttons, states: { ...buttons.states, pressedScale: v } } })}
            />
            <ColorRow
              label="Focus Ring"
              value={buttons.states?.focusRingColor || brandPrimary}
              onChange={(v) => updateTheme({ buttons: { ...buttons, states: { ...buttons.states, focusRingColor: v } } })}
            />
          </>
        )}
      </div>
    </div>
  );
};

// ─── Local UI Primitives ─────────────────────────────────────

const cardStyle: React.CSSProperties = {
  border: '1px solid #e2e8f0',
  borderRadius: '10px',
  padding: '13px',
  backgroundColor: '#ffffff',
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
};

const sectionHeadingStyle: React.CSSProperties = {
  fontSize: '11px',
  fontWeight: 700,
  color: '#64748b',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
};

const chipStyle = (active: boolean): React.CSSProperties => ({
  padding: '6px 4px',
  borderRadius: '6px',
  border: active ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
  backgroundColor: active ? '#eff6ff' : '#ffffff',
  color: active ? '#1d4ed8' : '#334155',
  fontSize: '11.5px',
  fontWeight: active ? 700 : 500,
  cursor: 'pointer',
});

const Segmented: React.FC<{
  label: string;
  value: string;
  options: Array<{ label: string; value: string }>;
  onChange: (val: string) => void;
}> = ({ label, value, options, onChange }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
    <span style={{ fontSize: '12px', color: '#334155', fontWeight: 500 }}>{label}</span>
    <div style={{ display: 'flex', gap: '3px', padding: '3px', borderRadius: '7px', backgroundColor: '#f1f5f9' }}>
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            style={{
              flex: 1,
              border: 'none',
              borderRadius: '5px',
              padding: '5px 4px',
              fontSize: '11.5px',
              fontWeight: active ? 700 : 500,
              backgroundColor: active ? '#ffffff' : 'transparent',
              color: active ? '#2563eb' : '#64748b',
              boxShadow: active ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  </div>
);

const ColorRow: React.FC<{
  label: string;
  value: string;
  inheritValue?: string;
  onChange: (val: string) => void;
}> = ({ label, value, inheritValue, onChange }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <ColorPickerPopover
        value={value}
        onChange={onChange}
        size="sm"
        allowInherit={Boolean(inheritValue)}
        inheritValue={inheritValue || 'inherit'}
      />
      <span style={{ fontSize: '12px', color: '#334155' }}>{label}</span>
    </div>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        width: '86px',
        padding: '4px 6px',
        fontSize: '11px',
        fontFamily: 'monospace',
        border: '1px solid #cbd5e1',
        borderRadius: '6px',
        textAlign: 'center',
      }}
    />
  </div>
);

const RangeRow: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step = 1, unit = '', onChange }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
      <span style={{ fontSize: '12px', color: '#334155' }}>{label}</span>
      <span style={{ fontSize: '12px', fontWeight: 600, color: '#2563eb' }}>{value}{unit}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      style={{ accentColor: '#2563eb' }}
    />
  </div>
);
