import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  ChevronRight,
  Search,
  UploadCloud,
  Trash2,
  Check,
  Type,
  Sparkles,
} from 'lucide-react';
import { useSiteStore } from '../../../../store/siteStore';
import type { TypographyScaleItem, ThemeTypography } from '../themePresets';
import {
  GOOGLE_FONT_CATALOG,
  ensureGoogleFontLoaded,
  extractFontFamilyName,
  formatFontStack,
  detectFontFormat,
  syncUploadedFontsToHead,
  type FontCategory,
  type UploadedFontPack,
} from '../fontCatalog';

const STYLE_LABELS: Record<keyof ThemeTypography['styles'], { label: string; desc: string; sample: string }> = {
  h1: { label: 'Heading 1 (H1)', desc: 'Primary hero headline', sample: 'Crafted for Modern Living' },
  h2: { label: 'Heading 2 (H2)', desc: 'Main section titles', sample: 'Featured Collections' },
  h3: { label: 'Heading 3 (H3)', desc: 'Card & subsection titles', sample: 'Signature Essentials' },
  h4: { label: 'Heading 4 (H4)', desc: 'Minor titles & widgets', sample: 'Details & Specifications' },
  body: { label: 'Body', desc: 'Standard paragraph copy', sample: 'Thoughtfully designed goods built to last every season.' },
  small: { label: 'Small', desc: 'Secondary details & metadata', sample: 'Free express shipping on orders over $75' },
  caption: { label: 'Caption', desc: 'Micro-copy & helper text', sample: 'SKU: BB-4092 • In Stock' },
  label: { label: 'Label', desc: 'Form field headers & badges', sample: 'SELECT SIZE' },
  navigation: { label: 'Navigation', desc: 'Header menu & tab links', sample: 'Shop All   Collections   Journal' },
  button: { label: 'Button', desc: 'Call to action labels', sample: 'ADD TO CART' },
  quote: { label: 'Quote', desc: 'Testimonials & pull quotes', sample: '“The quality exceeded every expectation.”' },
};

interface FontSearchPickerProps {
  label: string;
  value: string;
  uploadedFonts: UploadedFontPack[];
  onChange: (fontStack: string) => void;
}

const FontSearchPicker: React.FC<FontSearchPickerProps> = ({
  label,
  value,
  uploadedFonts,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | 'Uploaded' | FontCategory>('All');
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const [menuPos, setMenuPos] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxListHeight: number;
    placement: 'bottom' | 'top';
  }>({ left: 0, width: 260, maxListHeight: 210, placement: 'bottom' });

  const currentFamily = extractFontFamilyName(value);

  useEffect(() => {
    ensureGoogleFontLoaded(value);
  }, [value]);

  const computeDropdownPosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const width = Math.max(248, Math.min(rect.width, vw - 16));
    const left = Math.max(8, Math.min(rect.left, vw - width - 8));
    const spaceBelow = vh - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUpward = spaceBelow < 290 && spaceAbove > spaceBelow;
    const availableSpace = openUpward ? spaceAbove : spaceBelow;
    const maxListHeight = Math.max(120, Math.min(240, availableSpace - 98));

    setMenuPos(
      openUpward
        ? {
            bottom: vh - rect.top + 6,
            left,
            width,
            maxListHeight,
            placement: 'top',
          }
        : {
            top: rect.bottom + 6,
            left,
            width,
            maxListHeight,
            placement: 'bottom',
          }
    );
  };

  useEffect(() => {
    if (!isOpen) return;
    computeDropdownPosition();
    const handleOutside = (e: MouseEvent) => {
      const t = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(t) &&
        (!portalRef.current || !portalRef.current.contains(t))
      ) {
        setIsOpen(false);
      }
    };
    const handleReposition = () => computeDropdownPosition();
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen]);

  const filteredGoogleFonts = useMemo(() => {
    if (category === 'Uploaded') return [];
    const q = query.trim().toLowerCase();
    return GOOGLE_FONT_CATALOG.filter((font) => {
      if (category !== 'All' && font.category !== category) return false;
      if (!q) return true;
      return (
        font.family.toLowerCase().includes(q) ||
        font.category.toLowerCase().includes(q) ||
        (font.pairingNote || '').toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const filteredUploaded = useMemo(() => {
    if (category !== 'All' && category !== 'Uploaded') return [];
    const q = query.trim().toLowerCase();
    return uploadedFonts.filter((u) => !q || u.family.toLowerCase().includes(q) || u.name.toLowerCase().includes(q));
  }, [uploadedFonts, query, category]);

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: '5px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>{label}</label>
        <span style={{ fontSize: '11px', color: '#64748b', fontFamily: value }}>Aa Bb Cc</span>
      </div>

      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (!isOpen) computeDropdownPosition();
          setIsOpen((prev) => !prev);
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 10px',
          borderRadius: '8px',
          border: isOpen ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
          backgroundColor: '#ffffff',
          cursor: 'pointer',
          textAlign: 'left',
          gap: '8px',
        }}
      >
        <span style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', fontFamily: value, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {currentFamily}
        </span>
        <ChevronDown size={14} color="#64748b" style={{ flexShrink: 0 }} />
      </button>

      {isOpen && createPortal(
        <div
          ref={portalRef}
          style={{
            position: 'fixed',
            ...(menuPos.placement === 'top' ? { bottom: menuPos.bottom } : { top: menuPos.top }),
            left: menuPos.left,
            width: menuPos.width,
            backgroundColor: '#ffffff',
            borderRadius: '10px',
            border: '1px solid #cbd5e1',
            boxShadow: '0 16px 36px rgba(15, 23, 42, 0.2)',
            zIndex: 100020,
            padding: '10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            boxSizing: 'border-box',
          }}
        >
          {/* Search Input */}
          <div style={{ position: 'relative' }}>
            <Search size={13} color="#94a3b8" style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Google Fonts or uploaded..."
              autoFocus
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '6px 8px 6px 28px',
                fontSize: '12px',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                outline: 'none',
              }}
            />
          </div>

          {/* Category Filter Chips */}
          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
            {(['All', 'Sans Serif', 'Serif', 'Display', 'Monospace', 'Handwriting', 'Uploaded'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                style={{
                  padding: '3px 7px',
                  fontSize: '10.5px',
                  fontWeight: 600,
                  borderRadius: '999px',
                  border: category === cat ? '1px solid #2563eb' : '1px solid #e2e8f0',
                  backgroundColor: category === cat ? '#0f172a' : '#f8fafc',
                  color: category === cat ? '#ffffff' : '#475569',
                  cursor: 'pointer',
                }}
              >
                {cat === 'Sans Serif' ? 'Sans' : cat === 'Handwriting' ? 'Script' : cat}
              </button>
            ))}
          </div>

          {/* Font Results List */}
          <div style={{ maxHeight: `${menuPos.maxListHeight}px`, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '3px' }}>
            {filteredUploaded.map((pack) => {
              const stack = formatFontStack(pack.family, 'Sans Serif');
              const isSelected = currentFamily.toLowerCase() === pack.family.toLowerCase();
              return (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => {
                    onChange(stack);
                    setIsOpen(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 8px',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: isSelected ? '#eff6ff' : 'transparent',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#0f172a', fontFamily: stack }}>
                      {pack.family}
                    </span>
                    <span style={{ fontSize: '10px', color: '#2563eb' }}>Uploaded Font Pack</span>
                  </div>
                  {isSelected && <Check size={13} color="#2563eb" />}
                </button>
              );
            })}

            {filteredGoogleFonts.map((font) => {
              const stack = formatFontStack(font.family, font.category);
              const isSelected = currentFamily.toLowerCase() === font.family.toLowerCase();
              return (
                <button
                  key={font.family}
                  type="button"
                  onMouseEnter={() => ensureGoogleFontLoaded(font.family)}
                  onClick={() => {
                    ensureGoogleFontLoaded(font.family);
                    onChange(stack);
                    setIsOpen(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 8px',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: isSelected ? '#eff6ff' : 'transparent',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#0f172a', fontFamily: stack }}>
                      {font.family}
                    </span>
                    <span style={{ fontSize: '10px', color: '#64748b' }}>
                      {font.category}{font.pairingNote ? ` • ${font.pairingNote}` : ''}
                    </span>
                  </div>
                  {isSelected && <Check size={13} color="#2563eb" />}
                </button>
              );
            })}

            {filteredGoogleFonts.length === 0 && filteredUploaded.length === 0 && (
              <span style={{ padding: '12px', textAlign: 'center', fontSize: '12px', color: '#94a3b8' }}>
                No matching fonts found.
              </span>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export const TypographyPanel: React.FC = () => {
  const { theme, updateTheme, addUploadedFont, removeUploadedFont } = useSiteStore();
  const typography = theme.typography;
  const uploadedFonts = theme.uploadedFonts || [];

  const [activeTab, setActiveTab] = useState<'families' | 'scale' | 'packs'>('families');
  const [activeStyleKey, setActiveStyleKey] = useState<string | null>('h1');
  const [customPackName, setCustomPackName] = useState('');
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    syncUploadedFontsToHead(uploadedFonts);
  }, [uploadedFonts]);

  const updateFamily = (key: keyof ThemeTypography, val: string) => {
    ensureGoogleFontLoaded(val);
    updateTheme({
      typography: {
        ...typography,
        [key]: val,
      },
    });
  };

  const updateBaseSize = (size: number) => {
    updateTheme({
      typography: {
        ...typography,
        baseSize: size,
      },
    });
  };

  const updateStyleItem = (
    styleKey: keyof ThemeTypography['styles'],
    prop: keyof TypographyScaleItem,
    val: any
  ) => {
    updateTheme({
      typography: {
        ...typography,
        styles: {
          ...typography.styles,
          [styleKey]: {
            ...typography.styles[styleKey],
            [prop]: val,
          },
        },
      },
    });
  };

  const handleFontUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');

    const validExts = ['.woff2', '.woff', '.ttf', '.otf'];
    const lower = file.name.toLowerCase();
    if (!validExts.some((ext) => lower.endsWith(ext))) {
      setUploadError('Please upload a .woff2, .woff, .ttf, or .otf font file.');
      return;
    }

    if (file.size > 1.5 * 1024 * 1024) {
      setUploadError('Font file should be under 1.5 MB for local storage persistence.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const baseName = file.name.replace(/\.(woff2?|ttf|otf)$/i, '').replace(/[-_]+/g, ' ');
      const family = (customPackName.trim() || baseName || 'Custom Font').trim();
      const pack: UploadedFontPack = {
        id: `font-${Date.now()}`,
        name: file.name,
        family,
        dataUrl,
        format: detectFontFormat(file.name),
        uploadedAt: new Date().toISOString(),
      };
      addUploadedFont(pack);
      setCustomPackName('');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Sub-Tabs */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr 1fr',
        gap: '4px',
        padding: '4px',
        backgroundColor: '#f1f5f9',
        borderRadius: '9px',
      }}>
        {([
          { id: 'families', label: 'Families' },
          { id: 'scale', label: 'Type Scale' },
          { id: 'packs', label: `Font Packs (${uploadedFonts.length})` },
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
                boxShadow: active ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: FONT FAMILIES & LIVE PAIRING */}
      {activeTab === 'families' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Live Specimen Card */}
          <div style={{
            padding: '14px',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            backgroundColor: '#f8fafc',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}>
            <span style={{ fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Live Pairing Preview
            </span>
            <div style={{ fontFamily: typography.headingFont, fontSize: '20px', fontWeight: 700, color: '#0f172a', lineHeight: 1.2 }}>
              Modern Commerce, Elevated.
            </div>
            <div style={{ fontFamily: typography.bodyFont, fontSize: `${typography.baseSize || 16}px`, color: '#475569', lineHeight: 1.45 }}>
              Clean readable product copy across desktop, tablet, and mobile viewports.
            </div>
            <div style={{ marginTop: '4px', display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span style={{
                fontFamily: typography.buttonFont || typography.bodyFont,
                fontSize: '11.5px',
                fontWeight: 600,
                padding: '5px 12px',
                borderRadius: '6px',
                backgroundColor: '#2563eb',
                color: '#ffffff',
              }}>
                Shop Now
              </span>
              <span style={{
                fontFamily: typography.accentFont || typography.headingFont,
                fontSize: '11px',
                fontWeight: 600,
                color: '#64748b',
              }}>
                NEW COLLECTION
              </span>
            </div>
          </div>

          <div style={{
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '14px',
            backgroundColor: '#ffffff',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}>
            <FontSearchPicker
              label="Heading Font"
              value={typography.headingFont}
              uploadedFonts={uploadedFonts}
              onChange={(val) => updateFamily('headingFont', val)}
            />
            <FontSearchPicker
              label="Body Font"
              value={typography.bodyFont}
              uploadedFonts={uploadedFonts}
              onChange={(val) => updateFamily('bodyFont', val)}
            />
            <FontSearchPicker
              label="Button Font"
              value={typography.buttonFont || typography.bodyFont}
              uploadedFonts={uploadedFonts}
              onChange={(val) => updateFamily('buttonFont', val)}
            />
            <FontSearchPicker
              label="Accent / Badge Font"
              value={typography.accentFont || typography.headingFont}
              uploadedFonts={uploadedFonts}
              onChange={(val) => updateFamily('accentFont', val)}
            />

            {/* Global Base Font Size */}
            <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>Base Root Size</label>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a' }}>{typography.baseSize || 16}px</span>
              </div>
              <input
                type="range"
                min={12}
                max={20}
                value={typography.baseSize || 16}
                onChange={(e) => updateBaseSize(parseInt(e.target.value, 10))}
                style={{ accentColor: '#2563eb' }}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TYPE SCALE */}
      {activeTab === 'scale' && (
        <div style={{
          border: '1px solid #e2e8f0',
          borderRadius: '10px',
          overflow: 'hidden',
          backgroundColor: '#ffffff',
        }}>
          {(Object.keys(STYLE_LABELS) as Array<keyof ThemeTypography['styles']>).map((styleKey) => {
            const item = typography.styles?.[styleKey];
            if (!item) return null;

            const isExpanded = activeStyleKey === styleKey;
            const meta = STYLE_LABELS[styleKey];

            return (
              <div key={styleKey} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <div
                  onClick={() => setActiveStyleKey(isExpanded ? null : styleKey)}
                  style={{
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    backgroundColor: isExpanded ? '#f8fafc' : '#ffffff',
                    userSelect: 'none',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#1e293b' }}>{meta.label}</span>
                    <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                      {item.fontSize}px / {item.fontWeight}
                    </span>
                  </div>
                  {isExpanded ? <ChevronDown size={15} color="#64748b" /> : <ChevronRight size={15} color="#64748b" />}
                </div>

                {isExpanded && (
                  <div style={{
                    padding: '12px 14px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '11px',
                    backgroundColor: '#fafbfc',
                  }}>
                    <div style={{
                      padding: '8px 10px',
                      borderRadius: '7px',
                      backgroundColor: '#ffffff',
                      border: '1px solid #e2e8f0',
                      fontFamily:
                        item.fontFamily === 'heading' ? typography.headingFont
                          : item.fontFamily === 'button' ? (typography.buttonFont || typography.bodyFont)
                          : item.fontFamily === 'accent' ? (typography.accentFont || typography.headingFont)
                          : typography.bodyFont,
                      fontSize: `${Math.min(26, item.fontSize)}px`,
                      fontWeight: item.fontWeight,
                      lineHeight: item.lineHeight,
                      letterSpacing: `${item.letterSpacing}px`,
                      color: '#0f172a',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}>
                      {meta.sample}
                    </div>

                    {/* Font Role */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label style={{ fontSize: '12px', color: '#475569' }}>Font Role</label>
                      <select
                        value={item.fontFamily || 'body'}
                        onChange={(e) => updateStyleItem(styleKey, 'fontFamily', e.target.value)}
                        style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', backgroundColor: '#ffffff' }}
                      >
                        <option value="heading">Heading Font</option>
                        <option value="body">Body Font</option>
                        <option value="button">Button Font</option>
                        <option value="accent">Accent Font</option>
                      </select>
                    </div>

                    {/* Font Size */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <label style={{ fontSize: '12px', color: '#475569' }}>Font Size</label>
                        <span style={{ fontSize: '12px', fontWeight: 600 }}>{item.fontSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={72}
                        value={item.fontSize}
                        onChange={(e) => updateStyleItem(styleKey, 'fontSize', parseInt(e.target.value, 10))}
                        style={{ accentColor: '#2563eb' }}
                      />
                    </div>

                    {/* Font Weight */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label style={{ fontSize: '12px', color: '#475569' }}>Font Weight</label>
                      <select
                        value={item.fontWeight}
                        onChange={(e) => updateStyleItem(styleKey, 'fontWeight', parseInt(e.target.value, 10))}
                        style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', backgroundColor: '#ffffff' }}
                      >
                        <option value="300">300 - Light</option>
                        <option value="400">400 - Regular</option>
                        <option value="500">500 - Medium</option>
                        <option value="600">600 - Semi Bold</option>
                        <option value="700">700 - Bold</option>
                        <option value="800">800 - Extra Bold</option>
                      </select>
                    </div>

                    {/* Line Height */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <label style={{ fontSize: '12px', color: '#475569' }}>Line Height</label>
                        <span style={{ fontSize: '12px', fontWeight: 600 }}>{item.lineHeight}</span>
                      </div>
                      <input
                        type="range"
                        min={0.9}
                        max={2.0}
                        step={0.05}
                        value={item.lineHeight}
                        onChange={(e) => updateStyleItem(styleKey, 'lineHeight', parseFloat(e.target.value))}
                        style={{ accentColor: '#2563eb' }}
                      />
                    </div>

                    {/* Letter Spacing */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <label style={{ fontSize: '12px', color: '#475569' }}>Letter Spacing</label>
                        <span style={{ fontSize: '12px', fontWeight: 600 }}>{item.letterSpacing}px</span>
                      </div>
                      <input
                        type="range"
                        min={-2}
                        max={6}
                        step={0.2}
                        value={item.letterSpacing}
                        onChange={(e) => updateStyleItem(styleKey, 'letterSpacing', parseFloat(e.target.value))}
                        style={{ accentColor: '#2563eb' }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: UPLOAD FONT PACKS */}
      {activeTab === 'packs' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{
            padding: '14px',
            borderRadius: '10px',
            border: '1px dashed #cbd5e1',
            backgroundColor: '#f8fafc',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={15} color="#0f172a" />
              <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a' }}>
                Upload Custom Font Pack
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '11.5px', color: '#64748b', lineHeight: 1.45 }}>
              Upload `.woff2`, `.woff`, `.ttf`, or `.otf` font files to use your proprietary brand typeface across the entire website.
            </p>
            <input
              type="text"
              value={customPackName}
              onChange={(e) => setCustomPackName(e.target.value)}
              placeholder="Font family name (optional)"
              style={{
                padding: '7px 10px',
                borderRadius: '7px',
                border: '1px solid #cbd5e1',
                fontSize: '12px',
                backgroundColor: '#ffffff',
              }}
            />
            <input
              ref={fileInputRef}
              type="file"
              accept=".woff2,.woff,.ttf,.otf"
              onChange={handleFontUpload}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px',
                padding: '9px 12px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#2563eb',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <UploadCloud size={15} />
              Choose Font File (.woff2 / .ttf / .otf)
            </button>
            {uploadError && (
              <span style={{ fontSize: '11.5px', color: '#dc2626', fontWeight: 500 }}>{uploadError}</span>
            )}
          </div>

          {uploadedFonts.length === 0 ? (
            <div style={{
              padding: '18px',
              textAlign: 'center',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              color: '#94a3b8',
              fontSize: '12px',
            }}>
              No custom font packs uploaded yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {uploadedFonts.map((pack) => (
                <div
                  key={pack.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '9px',
                    border: '1px solid #e2e8f0',
                    backgroundColor: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
                    <Type size={15} color="#2563eb" style={{ flexShrink: 0 }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a', fontFamily: formatFontStack(pack.family) }}>
                        {pack.family}
                      </div>
                      <div style={{ fontSize: '10.5px', color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {pack.name} • {pack.format.toUpperCase()}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeUploadedFont(pack.id)}
                    title="Delete font pack"
                    style={{ border: 'none', background: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
