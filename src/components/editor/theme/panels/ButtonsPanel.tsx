import React, { useState } from 'react';
import { useSiteStore } from '../../../../store/siteStore';
import type { ButtonHoverEffect, ThemeButtons, ThemeButtonVariantStyle } from '../themePresets';
import { ColorPickerPopover } from '../../ui/ColorPickerPopover';

export const ButtonsPanel: React.FC = () => {
  const { theme, updateTheme } = useSiteStore();
  const buttons = theme.buttons;
  const [activeTab, setActiveTab] = useState<'primary' | 'secondary' | 'ghost'>('primary');
  const [simulateHover, setSimulateHover] = useState(false);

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
    text: theme.palette?.brand?.primary || '#000000',
    border: '1px solid transparent',
    borderRadius: buttons.primary?.borderRadius || '8px',
    fontWeight: 600,
    hoverBg: theme.palette?.background?.surface || '#f4f4f5',
    hoverText: theme.palette?.text?.heading || '#000000',
    hoverBorder: 'transparent',
    hoverEffect: 'scale',
  };
  const ghost: ThemeButtonVariantStyle = { ...ghostDefaults, ...(buttons.ghost || {}) };

  const resolveVariantSizing = (v: ThemeButtonVariantStyle) => ({
    sizePreset: v.sizePreset ?? sharedSizing.sizePreset ?? 'default',
    widthMode: v.widthMode ?? sharedSizing.widthMode ?? 'default',
    maxWidth: v.maxWidth ?? sharedSizing.maxWidth ?? 420,
    customWidth: v.customWidth ?? sharedSizing.customWidth ?? 220,
    paddingX: v.paddingX ?? sharedSizing.paddingX ?? 22,
    paddingY: v.paddingY ?? sharedSizing.paddingY ?? 12,
    fontSize: v.fontSize ?? sharedSizing.fontSize ?? 14,
    letterSpacing: v.letterSpacing ?? sharedSizing.letterSpacing ?? 0.2,
    textTransform: v.textTransform ?? sharedSizing.textTransform ?? 'none',
    shadow: v.shadow ?? sharedSizing.shadow ?? 'none',
    hoverOpacity: v.hoverOpacity ?? buttons.states?.hoverOpacity ?? 0.94,
  });

  const updateVariant = (variant: 'primary' | 'secondary' | 'ghost', updates: Partial<ThemeButtonVariantStyle>) => {
    const base = variant === 'ghost' ? ghost : buttons[variant];
    const nextVariant = { ...base, ...updates };
    const nextButtons: ThemeButtons = {
      ...buttons,
      [variant]: nextVariant,
    };

    // Keep legacy shared sizing aligned when editing Primary so older consumers stay synced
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

  const applyVariantSizePreset = (variant: 'primary' | 'secondary' | 'ghost', preset: 'compact' | 'default' | 'large' | 'custom') => {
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

  const setGlobalShape = (shape: ThemeButtons['shape']) => {
    const radiusMap: Record<ThemeButtons['shape'], string> = {
      square: '0px',
      rounded: '8px',
      pill: '9999px',
    };
    const radius = radiusMap[shape];
    updateTheme({
      buttons: {
        ...buttons,
        shape,
        primary: { ...buttons.primary, borderRadius: radius },
        secondary: { ...buttons.secondary, borderRadius: radius },
        ghost: { ...ghost, borderRadius: radius },
      },
    });
  };

  const setSurfaceStyle = (style: ThemeButtons['style']) => {
    updateTheme({ buttons: { ...buttons, style } });
  };

  const getShadowCss = (shadowMode: 'none' | 'sm' | 'md' | 'lg') =>
    shadowMode === 'sm' ? '0 2px 6px rgba(0,0,0,0.08)'
      : shadowMode === 'md' ? '0 6px 14px rgba(0,0,0,0.12)'
      : shadowMode === 'lg' ? '0 12px 24px rgba(0,0,0,0.18)'
      : 'none';

  const getVariantPreviewStyle = (key: 'primary' | 'secondary' | 'ghost'): React.CSSProperties => {
    const v = key === 'ghost' ? ghost : buttons[key];
    const s = resolveVariantSizing(v);
    const baseShadow = getShadowCss(s.shadow);
    const isOutlinePrimary = key === 'primary' && (buttons.style === 'outline' || buttons.style === 'ghost');
    const isSoftPrimary = key === 'primary' && buttons.style === 'soft';

    const bg = isOutlinePrimary
      ? (simulateHover ? (v.hoverBg || v.bg) : 'transparent')
      : isSoftPrimary
      ? `color-mix(in srgb, ${v.bg} 14%, transparent)`
      : (simulateHover ? (v.hoverBg || v.bg) : v.bg);

    const color = (isOutlinePrimary || isSoftPrimary) && !simulateHover
      ? v.bg
      : (simulateHover ? (v.hoverText || v.text) : v.text);

    const border = key === 'primary' && buttons.style === 'ghost'
      ? '1px solid transparent'
      : simulateHover && v.hoverBorder && v.hoverBorder !== 'transparent'
      ? `1px solid ${v.hoverBorder}`
      : v.border;

    const widthStyle: React.CSSProperties =
      s.widthMode === 'full'
        ? { width: '100%', maxWidth: s.maxWidth ? `${s.maxWidth}px` : undefined }
        : s.widthMode === 'custom'
        ? { width: `${s.customWidth || 200}px` }
        : { width: 'auto' };

    const eff = v.hoverEffect || 'lift';
    const transform = !simulateHover ? 'none' : eff === 'lift' ? 'translateY(-2px)' : eff === 'scale' ? 'scale(1.03)' : eff === 'shadow-pop' ? 'translate(-1px, -2px)' : 'none';
    const boxShadow = !simulateHover
      ? baseShadow
      : eff === 'glow'
      ? `0 0 0 4px color-mix(in srgb, ${v.bg === 'transparent' ? v.text : v.bg} 25%, transparent)`
      : eff === 'shadow-pop'
      ? '4px 4px 0px #0f172a'
      : eff === 'lift'
      ? '0 8px 18px rgba(0, 0, 0, 0.14)'
      : baseShadow;

    return {
      ...widthStyle,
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
      transform,
      cursor: 'pointer',
      transition: 'all 0.18s ease',
    };
  };

  const currentVariant: ThemeButtonVariantStyle = activeTab === 'ghost' ? ghost : buttons[activeTab];
  const currentSizing = resolveVariantSizing(currentVariant);
  const brandPrimary = theme.palette?.brand?.primary || '#000000';
  const brandSecondary = theme.palette?.brand?.secondary || '#262626';
  const textInverse = theme.palette?.text?.inverse || '#ffffff';
  const textHeading = theme.palette?.text?.heading || '#000000';
  const bgSurface = theme.palette?.background?.surface || '#f4f4f5';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* LIVE INTERACTIVE PREVIEW FOR PRIMARY, SECONDARY & GHOST */}
      <div style={{
        padding: '14px',
        borderRadius: '12px',
        backgroundColor: '#f8fafc',
        border: '1px solid #e2e8f0',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Live Button Preview
          </span>
          <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', fontWeight: 600, color: '#475569', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={simulateHover}
              onChange={(e) => setSimulateHover(e.target.checked)}
              style={{ accentColor: '#2563eb' }}
            />
            Simulate Hover
          </label>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', padding: '4px 0' }}>
          <button type="button" style={getVariantPreviewStyle('primary')}>
            Primary Button
          </button>
          <div style={{ display: 'flex', gap: '8px', width: '100%', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" style={getVariantPreviewStyle('secondary')}>
              Secondary
            </button>
            <button type="button" style={getVariantPreviewStyle('ghost')}>
              Ghost Link
            </button>
          </div>
        </div>
      </div>

      {/* ONLY 3 BUTTON TABS: PRIMARY | SECONDARY | GHOST */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '4px',
        padding: '4px',
        backgroundColor: '#f1f5f9',
        borderRadius: '9px',
      }}>
        {([
          { id: 'primary', label: 'Primary' },
          { id: 'secondary', label: 'Secondary' },
          { id: 'ghost', label: 'Ghost' },
        ] as const).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '7px 6px',
                fontSize: '11.5px',
                fontWeight: active ? 700 : 500,
                borderRadius: '6px',
                border: 'none',
                backgroundColor: active ? '#ffffff' : 'transparent',
                color: active ? '#0f172a' : '#64748b',
                boxShadow: active ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* COMPLETE PER-BUTTON CUSTOMIZATION (STYLE, COLORS, SIZE/WIDTH, HOVER) */}
      <div style={{
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '14px',
        backgroundColor: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}>
        {/* Surface & Shape Quick Controls */}
        {activeTab === 'primary' && (
          <div>
            <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '6px' }}>Primary Surface Mode</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '5px' }}>
              {(['filled', 'outline', 'ghost', 'soft'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSurfaceStyle(s)}
                  style={{
                    padding: '6px 4px',
                    borderRadius: '6px',
                    border: buttons.style === s ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                    backgroundColor: buttons.style === s ? '#eff6ff' : '#ffffff',
                    color: buttons.style === s ? '#1d4ed8' : '#0f172a',
                    fontSize: '11px',
                    fontWeight: 600,
                    textTransform: 'capitalize',
                    cursor: 'pointer',
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '6px' }}>Corner Shape</span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '5px' }}>
            {([
              { id: 'square', label: 'Square', radius: '0px' },
              { id: 'rounded', label: 'Rounded', radius: '8px' },
              { id: 'pill', label: 'Pill', radius: '9999px' },
            ] as const).map((sh) => {
              const isSelected = currentVariant.borderRadius === sh.radius;
              return (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() => {
                    updateVariant(activeTab, { borderRadius: sh.radius });
                    if (activeTab === 'primary') setGlobalShape(sh.id);
                  }}
                  style={{
                    padding: '6px 4px',
                    borderRadius: sh.id === 'square' ? '2px' : sh.id === 'rounded' ? '6px' : '20px',
                    border: isSelected ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                    backgroundColor: isSelected ? '#eff6ff' : '#ffffff',
                    color: isSelected ? '#1d4ed8' : '#0f172a',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {sh.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* COLORS SECTION */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderTop: '1px solid #f1f5f9', paddingTop: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Colors &amp; Border
            </span>
            {activeTab === 'primary' && currentVariant.bg !== brandPrimary && (
              <button
                type="button"
                onClick={() => updateVariant('primary', {
                  bg: brandPrimary,
                  border: `1px solid ${brandPrimary}`,
                  hoverBg: brandSecondary,
                })}
                style={{
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#f8fafc',
                  color: '#0f172a',
                  borderRadius: '5px',
                  padding: '2px 7px',
                  fontSize: '10.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Use Brand Primary
              </button>
            )}
          </div>

          <ColorRow
            label="Background"
            value={currentVariant.bg}
            inheritValue={activeTab === 'primary' ? brandPrimary : 'transparent'}
            onChange={(v) => {
              if (activeTab === 'primary') {
                updateVariant('primary', { bg: v, border: `1px solid ${v}` });
              } else {
                updateVariant(activeTab, { bg: v });
              }
            }}
          />
          <ColorRow
            label="Text Color"
            value={currentVariant.text}
            inheritValue={activeTab === 'primary' ? textInverse : brandPrimary}
            onChange={(v) => updateVariant(activeTab, { text: v })}
          />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <span style={{ fontSize: '12px', color: '#334155' }}>Border CSS</span>
            <input
              type="text"
              value={currentVariant.border}
              onChange={(e) => updateVariant(activeTab, { border: e.target.value })}
              style={{ width: '132px', padding: '5px 7px', fontSize: '11.5px', border: '1px solid #cbd5e1', borderRadius: '6px' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: '#334155' }}>Corner Radius</span>
            <input
              type="text"
              value={currentVariant.borderRadius}
              onChange={(e) => updateVariant(activeTab, { borderRadius: e.target.value })}
              style={{ width: '78px', padding: '5px 7px', fontSize: '11.5px', border: '1px solid #cbd5e1', borderRadius: '6px', textAlign: 'center' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: '#334155' }}>Font Weight</span>
            <select
              value={currentVariant.fontWeight ?? 600}
              onChange={(e) => updateVariant(activeTab, { fontWeight: parseInt(e.target.value, 10) })}
              style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
            >
              <option value="400">400 - Regular</option>
              <option value="500">500 - Medium</option>
              <option value="600">600 - Semi Bold</option>
              <option value="700">700 - Bold</option>
            </select>
          </div>
        </div>

        {/* SIZE & WIDTH SECTION (PER BUTTON) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderTop: '1px solid #f1f5f9', paddingTop: '12px' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Size &amp; Width
          </span>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '5px' }}>
            {(['compact', 'default', 'large', 'custom'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => applyVariantSizePreset(activeTab, p)}
                style={{
                  padding: '6px 4px',
                  borderRadius: '6px',
                  border: currentSizing.sizePreset === p ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                  backgroundColor: currentSizing.sizePreset === p ? '#eff6ff' : '#ffffff',
                  color: currentSizing.sizePreset === p ? '#1d4ed8' : '#0f172a',
                  fontSize: '11px',
                  fontWeight: 600,
                  textTransform: 'capitalize',
                  cursor: 'pointer',
                }}
              >
                {p}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px' }}>
            {[
              { id: 'default', label: 'Default' },
              { id: 'full', label: 'Full Width' },
              { id: 'custom', label: 'Custom' },
            ].map((wm) => (
              <button
                key={wm.id}
                type="button"
                onClick={() => updateVariant(activeTab, { widthMode: wm.id as any })}
                style={{
                  padding: '6px 4px',
                  borderRadius: '6px',
                  border: currentSizing.widthMode === wm.id ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                  backgroundColor: currentSizing.widthMode === wm.id ? '#eff6ff' : '#ffffff',
                  color: currentSizing.widthMode === wm.id ? '#1d4ed8' : '#0f172a',
                  fontSize: '11px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {wm.label}
              </button>
            ))}
          </div>

          {currentSizing.widthMode === 'full' && (
            <RangeRow
              label="Full-Width Max Cap (0 = Unlimited)"
              value={currentSizing.maxWidth ?? 0}
              unit={currentSizing.maxWidth ? 'px' : ''}
              min={0}
              max={640}
              step={20}
              onChange={(v) => updateVariant(activeTab, { maxWidth: v })}
            />
          )}

          {currentSizing.widthMode === 'custom' && (
            <RangeRow
              label="Custom Width"
              value={currentSizing.customWidth ?? 220}
              unit="px"
              min={100}
              max={480}
              step={5}
              onChange={(v) => updateVariant(activeTab, { customWidth: v })}
            />
          )}

          <RangeRow label="Horizontal Padding" value={currentSizing.paddingX} unit="px" min={10} max={44} onChange={(v) => updateVariant(activeTab, { paddingX: v, sizePreset: 'custom' })} />
          <RangeRow label="Vertical Padding" value={currentSizing.paddingY} unit="px" min={6} max={24} onChange={(v) => updateVariant(activeTab, { paddingY: v, sizePreset: 'custom' })} />
          <RangeRow label="Font Size" value={currentSizing.fontSize} unit="px" min={11} max={20} onChange={(v) => updateVariant(activeTab, { fontSize: v, sizePreset: 'custom' })} />
          <RangeRow label="Letter Spacing" value={currentSizing.letterSpacing} unit="px" min={-0.5} max={3} step={0.1} onChange={(v) => updateVariant(activeTab, { letterSpacing: v })} />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: '#334155' }}>Text Case</span>
            <select
              value={currentSizing.textTransform}
              onChange={(e) => updateVariant(activeTab, { textTransform: e.target.value as any })}
              style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
            >
              <option value="none">Normal</option>
              <option value="uppercase">UPPERCASE</option>
              <option value="capitalize">Capitalize</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: '#334155' }}>Shadow Depth</span>
            <select
              value={currentSizing.shadow}
              onChange={(e) => updateVariant(activeTab, { shadow: e.target.value as any })}
              style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
            >
              <option value="none">None (Flat)</option>
              <option value="sm">Soft Subtle</option>
              <option value="md">Elevated</option>
              <option value="lg">Bold Depth</option>
            </select>
          </div>
        </div>

        {/* HOVER & INTERACTION SECTION (PER BUTTON) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderTop: '1px solid #f1f5f9', paddingTop: '12px' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Hover &amp; Interaction
          </span>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <span style={{ fontSize: '12px', color: '#334155' }}>Hover Animation</span>
            <select
              value={currentVariant.hoverEffect || 'lift'}
              onChange={(e) => updateVariant(activeTab, { hoverEffect: e.target.value as ButtonHoverEffect })}
              style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
            >
              <option value="lift">Elevation Lift</option>
              <option value="scale">Subtle Scale</option>
              <option value="glow">Focus Aura Glow</option>
              <option value="shadow-pop">Deep Shadow Pop</option>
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
          <RangeRow
            label="Hover Opacity"
            value={currentSizing.hoverOpacity}
            min={0.6}
            max={1.0}
            step={0.02}
            onChange={(v) => updateVariant(activeTab, { hoverOpacity: v })}
          />
        </div>
      </div>
    </div>
  );
};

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
        width: '80px',
        padding: '4px 6px',
        fontSize: '11.5px',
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
      <span style={{ fontSize: '12px', fontWeight: 600, color: '#0f172a' }}>{value}{unit}</span>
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
