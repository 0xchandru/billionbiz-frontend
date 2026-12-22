// ============================================================
// HEADER UNIFIED INSPECTOR (RIGHT RAIL)
// Built on shared EditorRailPrimitives matching Footer & PDP Chrome:
// - Original editor blue/slate palette (#2563eb, #eff6ff, #f8fafc)
// - Device-aware Header Navbar settings (desktop vs mobile options)
// - Contextual Icon Pickers + SVG Upload + Custom Link URLs
// - 2-Tab Navigation Inspector (Styles & Links) + Slide-Over Link Overlay
// - Combined Mobile Menu Icon + Menubar Drawer Inspector
// ============================================================

import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronRight,
  Plus,
  Trash2,
  Monitor,
  Tablet,
  Smartphone,
  ExternalLink,
  FolderOpen,
  LayoutGrid,
  Link as LinkIcon,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  GripVertical,
} from 'lucide-react';
import { useEditorContextStore } from '../../../store/editorContextStore';
import { useLandingEditorStore } from '../../../store/landingEditorStore';
import { useSiteStore } from '../../../store/siteStore';
import { ColorPickerPopover } from '../ui/ColorPickerPopover';
import { IconPickerControl } from '../ui/IconPickerControl';
import { findHeaderElementById, migrateHeaderRowBlocks } from './headerBlocks';
import type { HeaderElement, HeaderRow } from './types';
import {
  EDITOR_CHROME_COLORS,
  RailOverlayPanel,
} from '../ui/EditorRailPrimitives';
import styles from '../../../pages/editor/EditorLayout.module.css';

// ── PDP-Matched Continuous Right Rail Primitives ──
const railInputStyle: React.CSSProperties = {
  width: '100%',
  minHeight: '38px',
  padding: '8px 12px',
  fontSize: '13.5px',
  color: '#0f172a',
  background: '#ffffff',
  border: '1px solid #cbd5e1',
  borderRadius: '6px',
  boxSizing: 'border-box',
  outline: 'none',
};

const RailCollapsibleSection: React.FC<{
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}> = ({ title, children }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
    {title && (
      <div
        style={{
          fontSize: '11px',
          fontWeight: 700,
          color: '#64748b',
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          marginBottom: '-4px',
        }}
      >
        {title}
      </div>
    )}
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {children}
    </div>
  </div>
);

const RailFieldLabel: React.FC<{ label: string; valueLabel?: string }> = ({ label, valueLabel }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
    <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b', lineHeight: 1.3 }}>{label}</span>
    {valueLabel && (
      <span style={{ fontSize: '12px', fontWeight: 600, color: '#2563eb', fontVariantNumeric: 'tabular-nums' }}>
        {valueLabel}
      </span>
    )}
  </div>
);

const RailSegmented: React.FC<{
  options: Array<{ label: string; value: string }>;
  value: string;
  onChange: (val: string) => void;
}> = ({ options, value, onChange }) => (
  <div
    style={{
      display: 'flex',
      gap: '4px',
      background: '#f1f5f9',
      padding: '3px',
      borderRadius: '6px',
    }}
  >
    {options.map((opt) => {
      const isActive = value === opt.value;
      return (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          style={{
            flex: 1,
            padding: '6px 8px',
            fontSize: '12px',
            fontWeight: isActive ? 600 : 500,
            borderRadius: '4px',
            border: 'none',
            background: isActive ? '#ffffff' : 'transparent',
            color: isActive ? '#2563eb' : '#64748b',
            boxShadow: isActive ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            cursor: 'pointer',
            transition: 'all 0.12s ease',
            textAlign: 'center',
          }}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);

const RailToggleRow: React.FC<{
  label: string;
  description?: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}> = ({ label, description, checked, onChange }) => (
  <label
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '6px 0',
      gap: '10px',
      cursor: 'pointer',
    }}
  >
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b', lineHeight: 1.3 }}>{label}</div>
      {description && <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>{description}</div>}
    </div>
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      style={{ cursor: 'pointer', accentColor: '#2563eb', width: '18px', height: '18px', flexShrink: 0 }}
    />
  </label>
);

interface HeaderUnifiedInspectorProps {
  onClose: () => void;
}

const INTERNAL_PAGE_OPTIONS = [
  { label: 'Home Page (/)', value: '/' },
  { label: 'All Products (/shop)', value: '/shop' },
  { label: 'Collections (/collections)', value: '/collections' },
  { label: 'Cart (/cart)', value: '/cart' },
  { label: 'Account (/account)', value: '/account' },
  { label: 'Wishlist (/wishlist)', value: '/wishlist' },
  { label: 'About Us (/about)', value: '/about' },
  { label: 'Contact (/contact)', value: '/contact' },
  { label: 'Search (/search)', value: '/search' },
];

type NavLinkKind = 'internal' | 'external' | 'dropdown' | 'mega-menu';

export const HeaderUnifiedInspector: React.FC<HeaderUnifiedInspectorProps> = ({ onClose }) => {
  const {
    headerRows,
    headerSettings,
    selectedTarget,
    selectTarget,
    updateHeaderRow,
    updateHeaderElement,
    deleteHeaderElement,
    deleteHeaderRow,
    updateHeaderSettings,
  } = useEditorContextStore();

  const { device, setDevice, selectedSectionId } = useLandingEditorStore();
  const activeDevice = (device === 'tablet' || device === 'mobile' ? device : 'desktop') as 'desktop' | 'tablet' | 'mobile';
  const theme = useSiteStore((s) => s.theme);
  const palette = theme?.palette;

  // Navigation 2-Tab State ('links' | 'styles') + Link Slide-Over Overlay state
  const [navTab, setNavTab] = useState<'links' | 'styles'>('links');
  const [isAddLinkTypeModalOpen, setIsAddLinkTypeModalOpen] = useState(false);
  const [editingLinkIdx, setEditingLinkIdx] = useState<number | null>(null);
  const [hoveredLinkIdx, setHoveredLinkIdx] = useState<number | null>(null);
  const [draggingLinkIdx, setDraggingLinkIdx] = useState<number | null>(null);
  const [dragOverLinkIdx, setDragOverLinkIdx] = useState<number | null>(null);
  const propScrollRef = useRef<HTMLDivElement>(null);

  const activeTargetRowId = selectedTarget.type === 'row' || selectedTarget.type === 'element' ? selectedTarget.rowId : '';
  const activeTargetElId = selectedTarget.type === 'element' ? selectedTarget.elementId : '';

  useEffect(() => {
    if (propScrollRef.current) {
      propScrollRef.current.scrollTop = 0;
    }
  }, [activeTargetRowId, activeTargetElId, navTab]);

  // Resolve active row ONLY when explicitly selected (never auto-default to Header Navbar)
  const resolvedRow: HeaderRow | undefined = (() => {
    const rows = (headerRows || []).map(migrateHeaderRowBlocks);
    if (selectedTarget.type === 'row' || selectedTarget.type === 'element') {
      const byId = rows.find((r) => r.id === selectedTarget.rowId);
      if (byId) return byId;
    }
    if (selectedSectionId === 'announcement-bar') {
      return rows.find((r) => r.type === 'announcement');
    }
    if (selectedSectionId === 'header-main') {
      return rows.find((r) => r.type === 'primary-nav');
    }
    return undefined;
  })();

  const rawMenubarEl: HeaderElement | undefined = resolvedRow
    ? findHeaderElementById(resolvedRow.elements, 'el-menubar') || resolvedRow.elements.find((e) => e.type === 'menubar')
    : undefined;

  const isMenubarVirtualChild =
    Boolean(
      resolvedRow &&
        selectedTarget.type === 'element' &&
        (selectedTarget.elementId?.startsWith('el-menubar-') ||
          selectedTarget.elementType?.startsWith('menubar-')),
    );

  const menubarVirtualMeta: Record<string, { name: string; toggleKey: string; type: string }> = {
    'el-menubar-search': { name: 'Search Bar', toggleKey: 'showSearchInDrawer', type: 'menubar-search' },
    'el-menubar-nav': { name: 'Navigation', toggleKey: 'showNavInDrawer', type: 'menubar-nav' },
    'el-menubar-promo': { name: 'Promo Banner', toggleKey: 'showPromoInDrawer', type: 'menubar-promo' },
    'el-menubar-account': { name: 'Account', toggleKey: 'showAccountInDrawer', type: 'menubar-account' },
    'el-menubar-wishlist': { name: 'Wishlist', toggleKey: 'showWishlistInDrawer', type: 'menubar-wishlist' },
    'el-menubar-cta': { name: 'Button', toggleKey: 'showCtaInDrawer', type: 'menubar-cta' },
  };

  const selectedElement: HeaderElement | undefined =
    resolvedRow && selectedTarget.type === 'element'
      ? isMenubarVirtualChild && rawMenubarEl
        ? (() => {
            const meta = menubarVirtualMeta[selectedTarget.elementId] || menubarVirtualMeta['el-menubar-search'];
            return {
              id: selectedTarget.elementId,
              type: meta.type as any,
              name: meta.name,
              isVisible: rawMenubarEl.props?.[meta.toggleKey] !== false,
              isLocked: false,
              props: rawMenubarEl.props || {},
            };
          })()
        : findHeaderElementById(resolvedRow.elements, selectedTarget.elementId)
      : undefined;

  if (!resolvedRow) {
    return null;
  }

  const updateRowLayout = (patch: Record<string, any>) => {
    updateHeaderRow(resolvedRow.id, {
      layout: { ...resolvedRow.layout, ...patch },
    });
  };

  const updateRowStyling = (patch: Record<string, any>) => {
    updateHeaderRow(resolvedRow.id, {
      styling: { ...resolvedRow.styling, ...patch },
    });
  };

  const updateElProps = (patch: Record<string, any>, targetEl = selectedElement) => {
    if (!targetEl) return;
    updateHeaderElement(resolvedRow.id, targetEl.id, {
      props: { ...targetEl.props, ...patch },
    });
  };

  const detectLinkKind = (item: any): NavLinkKind => {
    if (item?.linkType) return item.linkType;
    if (item?.hasMegaMenu || item?.megaMenu?.columns?.length) return 'mega-menu';
    if (item?.hasDropdown || item?.children?.length) return 'dropdown';
    const url = String(item?.url || item?.href || '');
    if (url.startsWith('http://') || url.startsWith('https://')) return 'external';
    return 'internal';
  };

  // ── Navigation Slide-Over Link Editor Overlay ──
  const renderNavLinkOverlay = (navEl: HeaderElement) => {
    if (editingLinkIdx === null) return null;
    const links: Array<any> = Array.isArray(navEl.props?.links) ? navEl.props.links : [];
    const linkItem = links[editingLinkIdx];
    if (!linkItem) return null;

    const kind = detectLinkKind(linkItem);
    const updateLink = (patch: Record<string, any>) => {
      const next = [...links];
      next[editingLinkIdx] = { ...next[editingLinkIdx], ...patch };
      updateElProps({ links: next }, navEl);
    };

    const subItems: Array<any> = Array.isArray(linkItem.children) ? linkItem.children : [];
    const megaColumns: Array<any> = Array.isArray(linkItem.megaMenu?.columns)
      ? linkItem.megaMenu.columns
      : [{ title: 'Category 1', items: [{ label: 'Featured Item', url: '/shop' }] }];

    return (
      <RailOverlayPanel
        title={linkItem.label || 'Edit Navigation Link'}
        subtitle={
          kind === 'mega-menu'
            ? 'Mega Menu Builder'
            : kind === 'dropdown'
            ? 'Dropdown Menu Editor'
            : kind === 'external'
            ? 'External URL Link'
            : 'Internal Page Link'
        }
        onClose={() => setEditingLinkIdx(null)}
      >
        <div style={{ padding: '20px 18px 24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <RailCollapsibleSection title="Link Details">
            <div>
              <RailFieldLabel label="Link Type" />
              <RailSegmented
                value={kind}
                onChange={(val) => {
                  const nextKind = val as NavLinkKind;
                  updateLink({
                    linkType: nextKind,
                    hasDropdown: nextKind === 'dropdown',
                    hasMegaMenu: nextKind === 'mega-menu',
                    children: nextKind === 'dropdown' && subItems.length === 0
                      ? [{ id: `sub-${Date.now()}`, label: 'New Sub-Item', url: '/shop' }]
                      : linkItem.children,
                    megaMenu: nextKind === 'mega-menu' && !linkItem.megaMenu?.columns?.length
                      ? { columns: megaColumns }
                      : linkItem.megaMenu,
                  });
                }}
                options={[
                  { label: 'Internal', value: 'internal' },
                  { label: 'External', value: 'external' },
                  { label: 'Dropdown', value: 'dropdown' },
                  { label: 'Mega', value: 'mega-menu' },
                ]}
              />
            </div>

            <div>
              <RailFieldLabel label="Link Label" />
              <input
                type="text"
                style={railInputStyle}
                value={linkItem.label || ''}
                onChange={(e) => updateLink({ label: e.target.value })}
              />
            </div>

            {kind === 'internal' && (
              <div>
                <RailFieldLabel label="Target Store Page" />
                <select
                  style={railInputStyle}
                  value={INTERNAL_PAGE_OPTIONS.some((o) => o.value === (linkItem.url || linkItem.href)) ? (linkItem.url || linkItem.href) : ''}
                  onChange={(e) => e.target.value && updateLink({ url: e.target.value, href: e.target.value })}
                >
                  <option value="">Custom path below...</option>
                  {INTERNAL_PAGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <input
                  type="text"
                  style={{ ...railInputStyle, marginTop: '8px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '12px' }}
                  value={linkItem.url || linkItem.href || '/'}
                  placeholder="/collections/all"
                  onChange={(e) => updateLink({ url: e.target.value, href: e.target.value })}
                />
              </div>
            )}

            {kind === 'external' && (
              <div>
                <RailFieldLabel label="External Destination URL" />
                <input
                  type="url"
                  style={{ ...railInputStyle, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '12px' }}
                  value={linkItem.url || linkItem.href || 'https://'}
                  placeholder="https://example.com"
                  onChange={(e) => updateLink({ url: e.target.value, href: e.target.value })}
                />
              </div>
            )}

            {(kind === 'dropdown' || kind === 'mega-menu') && (
              <div>
                <RailFieldLabel label="Parent Click URL (Optional)" />
                <input
                  type="text"
                  style={{ ...railInputStyle, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '12px' }}
                  value={linkItem.url || linkItem.href || '#'}
                  onChange={(e) => updateLink({ url: e.target.value, href: e.target.value })}
                />
              </div>
            )}

            <div>
              <RailFieldLabel label="Badge Tag (Optional)" />
              <input
                type="text"
                style={railInputStyle}
                value={linkItem.badge || ''}
                placeholder="e.g. NEW or SALE"
                onChange={(e) => updateLink({ badge: e.target.value })}
              />
            </div>

            <RailToggleRow
              label="Open link in new tab"
              checked={Boolean(linkItem.openInNewTab)}
              onChange={(val) => updateLink({ openInNewTab: val })}
            />
          </RailCollapsibleSection>

          {/* Dropdown Sub-Links Editor */}
          {kind === 'dropdown' && (
            <div style={{ paddingTop: '18px', borderTop: '1px solid #f1f5f9' }}>
              <RailCollapsibleSection title={`Dropdown Items (${subItems.length})`}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {subItems.map((sub, sIdx) => (
                    <div
                      key={sub.id || sIdx}
                      style={{
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        padding: '10px',
                        backgroundColor: '#ffffff',
                        boxShadow: '0 1px 2px rgba(15, 23, 42, 0.03)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          type="text"
                          style={{ ...railInputStyle, minHeight: '34px', padding: '6px 10px', fontSize: '12.5px', fontWeight: 500 }}
                          value={sub.label || ''}
                          placeholder="Sub-link label"
                          onChange={(e) => {
                            const nextSubs = [...subItems];
                            nextSubs[sIdx] = { ...nextSubs[sIdx], label: e.target.value };
                            updateLink({ children: nextSubs });
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => updateLink({ children: subItems.filter((_, i) => i !== sIdx) })}
                          title="Delete sub-link"
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '6px',
                            border: 'none',
                            backgroundColor: '#fef2f2',
                            color: '#dc2626',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <input
                        type="text"
                        style={{ ...railInputStyle, minHeight: '34px', padding: '6px 10px', fontSize: '12px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', color: '#475569' }}
                        value={sub.url || sub.href || ''}
                        placeholder="/collections/..."
                        onChange={(e) => {
                          const nextSubs = [...subItems];
                          nextSubs[sIdx] = { ...nextSubs[sIdx], url: e.target.value, href: e.target.value };
                          updateLink({ children: nextSubs });
                        }}
                      />
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateLink({
                      children: [...subItems, { id: `sub-${Date.now()}`, label: 'New Sub-Item', url: '/shop' }],
                    })
                  }
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px dashed #93c5fd',
                    backgroundColor: '#f8fbff',
                    color: '#2563eb',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                  }}
                >
                  <Plus size={14} /> Add Dropdown Link
                </button>
              </RailCollapsibleSection>
            </div>
          )}

          {/* Mega Menu Columns Editor */}
          {kind === 'mega-menu' && (
            <div style={{ paddingTop: '18px', borderTop: '1px solid #f1f5f9' }}>
              <RailCollapsibleSection title={`Mega Menu Columns (${megaColumns.length})`}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {megaColumns.map((col, cIdx) => (
                    <div
                      key={cIdx}
                      style={{
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        padding: '10px',
                        backgroundColor: '#f8fafc',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          type="text"
                          style={{ ...railInputStyle, minHeight: '34px', padding: '6px 10px', fontSize: '12.5px', fontWeight: 600 }}
                          value={col.title || ''}
                          placeholder={`Column ${cIdx + 1} Heading`}
                          onChange={(e) => {
                            const nextCols = [...megaColumns];
                            nextCols[cIdx] = { ...nextCols[cIdx], title: e.target.value };
                            updateLink({ megaMenu: { ...linkItem.megaMenu, columns: nextCols } });
                          }}
                        />
                        {megaColumns.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextCols = megaColumns.filter((_, i) => i !== cIdx);
                              updateLink({ megaMenu: { ...linkItem.megaMenu, columns: nextCols } });
                            }}
                            title="Delete column"
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '6px',
                              border: 'none',
                              backgroundColor: '#fef2f2',
                              color: '#dc2626',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>

                      {(col.items || []).map((cItem: any, iIdx: number) => (
                        <div
                          key={iIdx}
                          style={{
                            border: '1px solid #e2e8f0',
                            borderRadius: '7px',
                            padding: '8px',
                            backgroundColor: '#ffffff',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '6px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <input
                              type="text"
                              style={{ ...railInputStyle, minHeight: '32px', padding: '5px 9px', fontSize: '12px' }}
                              value={cItem.label || ''}
                              placeholder="Link label"
                              onChange={(e) => {
                                const nextCols = [...megaColumns];
                                const colItems = [...(nextCols[cIdx].items || [])];
                                colItems[iIdx] = { ...colItems[iIdx], label: e.target.value };
                                nextCols[cIdx] = { ...nextCols[cIdx], items: colItems };
                                updateLink({ megaMenu: { ...linkItem.megaMenu, columns: nextCols } });
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const nextCols = [...megaColumns];
                                const colItems = (nextCols[cIdx].items || []).filter((_: any, i: number) => i !== iIdx);
                                nextCols[cIdx] = { ...nextCols[cIdx], items: colItems };
                                updateLink({ megaMenu: { ...linkItem.megaMenu, columns: nextCols } });
                              }}
                              title="Delete link"
                              style={{
                                width: '26px',
                                height: '26px',
                                borderRadius: '6px',
                                border: 'none',
                                backgroundColor: '#fef2f2',
                                color: '#dc2626',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                          <input
                            type="text"
                            style={{ ...railInputStyle, minHeight: '32px', padding: '5px 9px', fontSize: '11.5px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', color: '#475569' }}
                            value={cItem.url || cItem.href || ''}
                            placeholder="/shop"
                            onChange={(e) => {
                              const nextCols = [...megaColumns];
                              const colItems = [...(nextCols[cIdx].items || [])];
                              colItems[iIdx] = { ...colItems[iIdx], url: e.target.value };
                              nextCols[cIdx] = { ...nextCols[cIdx], items: colItems };
                              updateLink({ megaMenu: { ...linkItem.megaMenu, columns: nextCols } });
                            }}
                          />
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() => {
                          const nextCols = [...megaColumns];
                          nextCols[cIdx] = {
                            ...nextCols[cIdx],
                            items: [...(nextCols[cIdx].items || []), { label: 'New Item', url: '/shop' }],
                          };
                          updateLink({ megaMenu: { ...linkItem.megaMenu, columns: nextCols } });
                        }}
                        style={{
                          width: '100%',
                          padding: '7px 10px',
                          borderRadius: '7px',
                          border: '1px dashed #bfdbfe',
                          backgroundColor: '#ffffff',
                          color: '#2563eb',
                          fontSize: '12px',
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '5px',
                          cursor: 'pointer',
                        }}
                      >
                        <Plus size={13} /> Add Column Link
                      </button>
                    </div>
                  ))}
                </div>

                {megaColumns.length < 4 && (
                  <button
                    type="button"
                    onClick={() =>
                      updateLink({
                        megaMenu: {
                          ...linkItem.megaMenu,
                          columns: [...megaColumns, { title: `Column ${megaColumns.length + 1}`, items: [{ label: 'New Item', url: '/shop' }] }],
                        },
                      })
                    }
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: '1px dashed #93c5fd',
                      backgroundColor: '#f8fbff',
                      color: '#2563eb',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      cursor: 'pointer',
                    }}
                  >
                    <Plus size={14} /> Add Mega Column
                  </button>
                )}
              </RailCollapsibleSection>
            </div>
          )}

          <div style={{ paddingTop: '14px', borderTop: '1px solid #f1f5f9' }}>
            <button
              type="button"
              onClick={() => {
                updateElProps({ links: links.filter((_, i) => i !== editingLinkIdx) }, navEl);
                setEditingLinkIdx(null);
              }}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '8px',
                border: '1px solid #fecaca',
                backgroundColor: '#fef2f2',
                color: '#dc2626',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <Trash2 size={14} />
              <span>Delete Link</span>
            </button>
          </div>
        </div>
      </RailOverlayPanel>
    );
  };

  // ── Render Menu Icon Trigger Inspector ONLY (Icon, Size, Label, Color — NO Drawer Settings) ──
  const renderMenuTriggerInspector = (menuEl: HeaderElement) => {
    const mp = menuEl.props || {};
    const updateMenuProps = (patch: Record<string, any>) => updateElProps(patch, menuEl);

    return (
      <RailCollapsibleSection title="Menu Icon">
        <div>
          <RailFieldLabel label="Optional Button Label" />
          <input
            type="text"
            style={railInputStyle}
            value={mp.label ?? 'Menu'}
            onChange={(e) => updateMenuProps({ label: e.target.value })}
          />
        </div>
        <IconPickerControl
          label="Hamburger / Menu Icon"
          iconContext="menu"
          showToggle={false}
          showAlignmentControls={false}
          value={{
            showIcon: true,
            iconType: mp.iconType || 'menu',
            customIconUrl: mp.customIconUrl || '',
            iconSize: Number(mp.iconSize) || 20,
          }}
          onChange={(updates) => updateMenuProps(updates)}
        />
        <div>
          <RailFieldLabel label="Icon Size" valueLabel={`${mp.iconSize ?? 20}px`} />
          <input
            type="range"
            min={16}
            max={32}
            value={mp.iconSize ?? 20}
            onChange={(e) => updateMenuProps({ iconSize: Number(e.target.value) })}
            style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
          />
        </div>
        <RailToggleRow
          label="Show Label Next to Icon"
          checked={Boolean(mp.showLabel)}
          onChange={(v) => updateMenuProps({ showLabel: v })}
        />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Icon Color</span>
          <ColorPickerPopover
            value={mp.colorMode === 'custom' && mp.color ? mp.color : 'inherit'}
            allowInherit
            inheritValue={resolvedRow.styling?.textColor || '#0f172a'}
            onChange={(c) =>
              c === 'inherit'
                ? updateMenuProps({ colorMode: 'inherit', color: '' })
                : updateMenuProps({ colorMode: 'custom', color: c })
            }
          />
        </div>
      </RailCollapsibleSection>
    );
  };

  // ── Render Dedicated Menubar Drawer Customization Inspector ──
  const renderMenubarDrawerInspector = (menubarEl: HeaderElement) => {
    const mp = menubarEl.props || {};
    const updateDrawerProps = (patch: Record<string, any>) => updateElProps(patch, menubarEl);
    const activeDrawerMode = mp.drawerMode || headerSettings.mobileMenuType || 'drawer';

    return (
      <>
        <RailCollapsibleSection title="Drawer Layout & Animation">
          <div>
            <RailFieldLabel label="Drawer Style" />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              {[
                { label: 'Classic Drawer', value: 'drawer' },
                { label: 'Floating Card', value: 'floating-card' },
                { label: 'Frosted Glass', value: 'glass' },
                { label: 'Full Screen', value: 'full-screen' },
                { label: 'Bottom Sheet', value: 'bottom-sheet' },
              ].map((opt) => {
                const active = activeDrawerMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      updateDrawerProps({ drawerMode: opt.value });
                      updateHeaderSettings({ mobileMenuType: opt.value as any });
                    }}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '6px',
                      border: active ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                      background: active ? '#eff6ff' : '#ffffff',
                      color: active ? '#1d4ed8' : '#334155',
                      fontSize: '12px',
                      fontWeight: active ? 700 : 500,
                      cursor: 'pointer',
                      textAlign: 'center',
                      gridColumn: opt.value === 'bottom-sheet' ? 'span 2' : undefined,
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
          {(activeDrawerMode === 'drawer' || activeDrawerMode === 'floating-card' || activeDrawerMode === 'glass') && (
            <>
              <div>
                <RailFieldLabel label="Slide From Side" />
                <RailSegmented
                  value={mp.drawerPosition || 'left'}
                  onChange={(v) => updateDrawerProps({ drawerPosition: v })}
                  options={[
                    { label: 'Left Side', value: 'left' },
                    { label: 'Right Side', value: 'right' },
                  ]}
                />
              </div>
              <div>
                <RailFieldLabel label="Drawer Max Width" valueLabel={`${mp.drawerWidth ?? 330}px`} />
                <input
                  type="range"
                  min={240}
                  max={420}
                  step={5}
                  value={mp.drawerWidth ?? 330}
                  onChange={(e) => updateDrawerProps({ drawerWidth: Number(e.target.value) })}
                  style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
                />
              </div>
            </>
          )}
          <div>
            <RailFieldLabel label="Corner Radius" valueLabel={`${mp.drawerBorderRadius ?? (activeDrawerMode === 'bottom-sheet' ? 18 : 0)}px`} />
            <input
              type="range"
              min={0}
              max={24}
              value={mp.drawerBorderRadius ?? (activeDrawerMode === 'bottom-sheet' ? 18 : 0)}
              onChange={(e) => updateDrawerProps({ drawerBorderRadius: Number(e.target.value) })}
              style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
            />
          </div>
          <div>
            <RailFieldLabel label="Backdrop Dimming" valueLabel={`${mp.backdropOpacity ?? 45}%`} />
            <input
              type="range"
              min={0}
              max={80}
              step={5}
              value={mp.backdropOpacity ?? 45}
              onChange={(e) => updateDrawerProps({ backdropOpacity: Number(e.target.value) })}
              style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
            />
          </div>
          <div>
            <RailFieldLabel label="Backdrop Blur" valueLabel={`${mp.backdropBlur ?? 4}px`} />
            <input
              type="range"
              min={0}
              max={16}
              value={mp.backdropBlur ?? 4}
              onChange={(e) => updateDrawerProps({ backdropBlur: Number(e.target.value) })}
              style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
            />
          </div>
        </RailCollapsibleSection>

        <RailCollapsibleSection title="Drawer Header">
          <RailToggleRow
            label="Show Drawer Header Bar"
            checked={mp.showDrawerHeader !== false}
            onChange={(v) => updateDrawerProps({ showDrawerHeader: v })}
          />
          {mp.showDrawerHeader !== false && (
            <div>
              <RailFieldLabel label="Drawer Header Title" />
              <input
                type="text"
                style={railInputStyle}
                value={mp.drawerTitle ?? 'Menu'}
                placeholder="Menu or Store Name"
                onChange={(e) => updateDrawerProps({ drawerTitle: e.target.value })}
              />
            </div>
          )}
        </RailCollapsibleSection>

        <RailCollapsibleSection title="Colors & Surfaces">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Drawer Background</span>
            <ColorPickerPopover
              value={mp.drawerBgColor || '#ffffff'}
              onChange={(c) => updateDrawerProps({ drawerBgColor: c })}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Text & Headings</span>
            <ColorPickerPopover
              value={mp.drawerTextColor || '#0f172a'}
              onChange={(c) => updateDrawerProps({ drawerTextColor: c })}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Dividers & Borders</span>
            <ColorPickerPopover
              value={mp.drawerBorderColor || '#e2e8f0'}
              onChange={(c) => updateDrawerProps({ drawerBorderColor: c })}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Footer Area Background</span>
            <ColorPickerPopover
              value={mp.drawerFooterBg || '#f8fafc'}
              onChange={(c) => updateDrawerProps({ drawerFooterBg: c })}
            />
          </div>
        </RailCollapsibleSection>

        <RailCollapsibleSection title="Footer Extras">
          <RailToggleRow
            label="Show Currency & Language"
            checked={Boolean(mp.showLocalizationInDrawer)}
            onChange={(v) => updateDrawerProps({ showLocalizationInDrawer: v })}
          />
          <RailToggleRow
            label="Show Social Links Row"
            checked={Boolean(mp.showSocialInDrawer)}
            onChange={(v) => updateDrawerProps({ showSocialInDrawer: v })}
          />
        </RailCollapsibleSection>
      </>
    );
  };

  // ── Element Inspector Renderers ──
  const renderElementInspector = (el: HeaderElement) => {
    const p = el.props || {};
    const type = el.type;

    if (type === 'group') {
      return (
        <>
          <RailCollapsibleSection title="Group Layout">
            <div>
              <RailFieldLabel label="Group Name" />
              <input
                type="text"
                style={railInputStyle}
                value={el.name}
                onChange={(e) => updateHeaderElement(resolvedRow.id, el.id, { name: e.target.value })}
              />
            </div>
            <div>
              <RailFieldLabel label="Direction" />
              <RailSegmented
                value={p.direction || 'row'}
                onChange={(v) => updateElProps({ direction: v })}
                options={[
                  { label: 'Horizontal', value: 'row' },
                  { label: 'Vertical', value: 'column' },
                ]}
              />
            </div>
            <div>
              <RailFieldLabel label="Alignment" />
              <RailSegmented
                value={p.alignItems || 'center'}
                onChange={(v) => updateElProps({ alignItems: v })}
                options={[
                  { label: 'Start', value: 'flex-start' },
                  { label: 'Center', value: 'center' },
                  { label: 'End', value: 'flex-end' },
                ]}
              />
            </div>
            <div>
              <RailFieldLabel label="Gap Between Blocks" valueLabel={`${p.gap ?? 12}px`} />
              <input
                type="range"
                min={0}
                max={48}
                value={p.gap ?? 12}
                onChange={(e) => updateElProps({ gap: Number(e.target.value) })}
                style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
              />
            </div>
            <RailToggleRow
              label="Allow Wrapping"
              checked={Boolean(p.wrap)}
              onChange={(val) => updateElProps({ wrap: val })}
            />
          </RailCollapsibleSection>

          <RailCollapsibleSection title="Container Surface" defaultOpen={false}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Background Color</span>
              <ColorPickerPopover
                value={p.bgColor || 'transparent'}
                allowTransparent
                onChange={(c) => updateElProps({ bgColor: c })}
              />
            </div>
            <div>
              <RailFieldLabel label="Horizontal Padding" valueLabel={`${p.paddingX ?? 6}px`} />
              <input
                type="range"
                min={0}
                max={32}
                value={p.paddingX ?? 6}
                onChange={(e) => updateElProps({ paddingX: Number(e.target.value) })}
                style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
              />
            </div>
            <div>
              <RailFieldLabel label="Corner Radius" valueLabel={`${p.borderRadius ?? 8}px`} />
              <input
                type="range"
                min={0}
                max={32}
                value={p.borderRadius ?? 8}
                onChange={(e) => updateElProps({ borderRadius: Number(e.target.value) })}
                style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
              />
            </div>
          </RailCollapsibleSection>
        </>
      );
    }

    if (type === 'logo') {
      return (
        <>
          <RailCollapsibleSection title="Brand & Display">
            <div>
              <RailFieldLabel label="Logo Mode" />
              <RailSegmented
                value={p.logoType || 'both'}
                onChange={(v) => updateElProps({ logoType: v })}
                options={[
                  { label: 'Text', value: 'text' },
                  { label: 'Image', value: 'image' },
                  { label: 'Both', value: 'both' },
                ]}
              />
            </div>
            <div>
              <RailFieldLabel label="Brand Name" />
              <input
                type="text"
                style={railInputStyle}
                value={p.text || ''}
                onChange={(e) => updateElProps({ text: e.target.value })}
              />
            </div>
            <RailToggleRow
              label="Two-Line Stacked Wordmark"
              checked={Boolean(p.isTwoLines)}
              onChange={(v) => updateElProps({ isTwoLines: v })}
            />
            {p.isTwoLines && (
              <div>
                <RailFieldLabel label="Subtitle / Tagline" />
                <input
                  type="text"
                  style={railInputStyle}
                  value={p.lowerText || ''}
                  placeholder="LUXURY STOREFRONT"
                  onChange={(e) => updateElProps({ lowerText: e.target.value })}
                />
              </div>
            )}
            {(p.logoType === 'image' || p.logoType === 'both') && (
              <div>
                <RailFieldLabel label="Logo Image URL" />
                <input
                  type="text"
                  style={railInputStyle}
                  value={p.imageUrl || p.image || ''}
                  placeholder="https://..."
                  onChange={(e) => updateElProps({ imageUrl: e.target.value })}
                />
              </div>
            )}
          </RailCollapsibleSection>

          <RailCollapsibleSection title="Size & Colors">
            <div>
              <RailFieldLabel label="Font Size" valueLabel={`${p.firstLineSize || 20}px`} />
              <input
                type="range"
                min={14}
                max={36}
                value={p.firstLineSize || 20}
                onChange={(e) => updateElProps({ firstLineSize: Number(e.target.value) })}
                style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
              />
            </div>
            <div>
              <RailFieldLabel label={`${activeDevice} Max Width`} valueLabel={`${p[`${activeDevice}Width`] || 140}px`} />
              <input
                type="range"
                min={70}
                max={280}
                value={p[`${activeDevice}Width`] || 140}
                onChange={(e) => updateElProps({ [`${activeDevice}Width`]: Number(e.target.value) })}
                style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Text Color</span>
              <ColorPickerPopover
                value={p.firstLineColor || 'inherit'}
                allowInherit
                inheritValue={resolvedRow.styling?.textColor || palette?.text?.heading || '#0f172a'}
                onChange={(c) => updateElProps({ firstLineColor: c === 'inherit' ? '' : c })}
              />
            </div>
          </RailCollapsibleSection>
        </>
      );
    }

    if (type === 'navigation' || type === 'navigation-menu' || type === 'primary-nav') {
      const links: Array<any> = Array.isArray(p.links) ? p.links : [];
      const currentPlacement = resolvedRow.layout?.navPlacement === 'below' || p.placement === 'below' ? 'below' : 'inline';

      const handleCreateLinkByKind = (kind: NavLinkKind) => {
        const nextIdx = links.length;
        const newEntry =
          kind === 'external'
            ? { id: `nav-${Date.now()}`, linkType: 'external', label: 'External Link', url: 'https://example.com', openInNewTab: true }
            : kind === 'dropdown'
            ? {
                id: `nav-${Date.now()}`,
                linkType: 'dropdown',
                label: 'New Dropdown',
                url: '/collections',
                hasDropdown: true,
                children: [
                  { id: `sub-${Date.now()}-1`, label: 'Featured Collection', url: '/collections/featured' },
                  { id: `sub-${Date.now()}-2`, label: 'New Arrivals', url: '/collections/new' },
                ],
              }
            : kind === 'mega-menu'
            ? {
                id: `nav-${Date.now()}`,
                linkType: 'mega-menu',
                label: 'Mega Menu',
                url: '/shop',
                hasMegaMenu: true,
                megaMenu: {
                  columns: [
                    { title: 'Categories', items: [{ label: 'Best Sellers', url: '/shop?sort=best' }, { label: 'Seasonal Picks', url: '/shop?sort=new' }] },
                    { title: 'Highlights', items: [{ label: 'Gift Guide', url: '/gifts' }, { label: 'Exclusive Offers', url: '/sale' }] },
                  ],
                },
              }
            : { id: `nav-${Date.now()}`, linkType: 'internal', label: 'New Page Link', url: '/shop' };

        updateElProps({ links: [...links, newEntry] });
        setIsAddLinkTypeModalOpen(false);
        setEditingLinkIdx(nextIdx);
      };

      const moveLink = (idx: number, dir: -1 | 1) => {
        const target = idx + dir;
        if (target < 0 || target >= links.length) return;
        const next = [...links];
        const [moved] = next.splice(idx, 1);
        next.splice(target, 0, moved);
        updateElProps({ links: next });
      };

      const reorderLinks = (fromIdx: number, toIdx: number) => {
        if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= links.length || toIdx >= links.length) return;
        const next = [...links];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        updateElProps({ links: next });
      };

      const linkKindMeta = (kind: NavLinkKind, item: any) => {
        if (kind === 'mega-menu') {
          const cols = Array.isArray(item?.megaMenu?.columns) ? item.megaMenu.columns.length : 0;
          return {
            badge: 'Mega',
            meta: cols > 0 ? `${cols} col${cols > 1 ? 's' : ''}` : item.url || '/shop',
            bg: '#eef2ff',
            color: '#4f46e5',
            badgeBg: '#e0e7ff',
            badgeColor: '#3730a3',
            Icon: LayoutGrid,
          };
        }
        if (kind === 'dropdown') {
          const count = Array.isArray(item?.children) ? item.children.length : 0;
          return {
            badge: 'Dropdown',
            meta: count > 0 ? `${count} item${count > 1 ? 's' : ''}` : item.url || '/collections',
            bg: '#fffbeb',
            color: '#d97706',
            badgeBg: '#fef3c7',
            badgeColor: '#92400e',
            Icon: FolderOpen,
          };
        }
        if (kind === 'external') {
          return {
            badge: 'External',
            meta: item.url || item.href || 'https://',
            bg: '#ecfdf5',
            color: '#059669',
            badgeBg: '#d1fae5',
            badgeColor: '#065f46',
            Icon: ExternalLink,
          };
        }
        return {
          badge: 'Page',
          meta: item.url || item.href || '/',
          bg: '#eff6ff',
          color: '#2563eb',
          badgeBg: '#dbeafe',
          badgeColor: '#1d4ed8',
          Icon: LinkIcon,
        };
      };

      return (
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {navTab === 'links' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: '#64748b' }}>
                  Menu Items
                </span>
                <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                  Drag to reorder · Click to edit
                </span>
              </div>

              {links.length === 0 ? (
                <div
                  style={{
                    padding: '20px 14px',
                    borderRadius: '10px',
                    border: '1px dashed #cbd5e1',
                    backgroundColor: '#f8fafc',
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <LinkIcon size={18} color="#94a3b8" />
                  <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155' }}>No links yet</div>
                  <div style={{ fontSize: '11.5px', color: '#64748b' }}>Add pages, dropdowns, or mega menus below.</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  {links.map((item, idx) => {
                    const kind = detectLinkKind(item);
                    const meta = linkKindMeta(kind, item);
                    const TypeIcon = meta.Icon;
                    const isHovered = hoveredLinkIdx === idx;
                    const isDragging = draggingLinkIdx === idx;
                    const isDragOver = dragOverLinkIdx === idx && draggingLinkIdx !== idx;

                    return (
                      <div
                        key={item.id || idx}
                        draggable
                        onDragStart={(e) => {
                          setDraggingLinkIdx(idx);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', String(idx));
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (dragOverLinkIdx !== idx) setDragOverLinkIdx(idx);
                        }}
                        onDragLeave={() => {
                          if (dragOverLinkIdx === idx) setDragOverLinkIdx(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          const fromIdx = draggingLinkIdx ?? Number(e.dataTransfer.getData('text/plain'));
                          if (Number.isFinite(fromIdx)) reorderLinks(fromIdx, idx);
                          setDraggingLinkIdx(null);
                          setDragOverLinkIdx(null);
                        }}
                        onDragEnd={() => {
                          setDraggingLinkIdx(null);
                          setDragOverLinkIdx(null);
                        }}
                        onMouseEnter={() => setHoveredLinkIdx(idx)}
                        onMouseLeave={() => setHoveredLinkIdx(null)}
                        onClick={() => setEditingLinkIdx(idx)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '9px',
                          padding: '9px 10px',
                          borderRadius: '9px',
                          border: isDragOver
                            ? '1.5px solid #2563eb'
                            : isHovered
                            ? '1px solid #93c5fd'
                            : '1px solid #e2e8f0',
                          backgroundColor: isDragging
                            ? '#eff6ff'
                            : isHovered
                            ? '#f8fbff'
                            : '#ffffff',
                          boxShadow: isHovered
                            ? '0 2px 6px rgba(37, 99, 235, 0.08)'
                            : '0 1px 2px rgba(15, 23, 42, 0.03)',
                          opacity: isDragging ? 0.6 : 1,
                          cursor: 'pointer',
                          transition: 'all 0.14s ease',
                        }}
                      >
                        {/* Drag Handle / Type Icon */}
                        <div
                          title="Drag to reorder"
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '7px',
                            backgroundColor: isHovered ? '#f1f5f9' : meta.bg,
                            color: isHovered ? '#64748b' : meta.color,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            cursor: 'grab',
                            transition: 'all 0.14s ease',
                          }}
                        >
                          {isHovered ? <GripVertical size={14} /> : <TypeIcon size={14} />}
                        </div>

                        {/* Label + Type Pill + Path */}
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span
                              style={{
                                fontSize: '12.5px',
                                fontWeight: 600,
                                color: '#0f172a',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {item.label || 'Untitled Link'}
                            </span>
                            {kind !== 'internal' && (
                              <span
                                style={{
                                  fontSize: '9.5px',
                                  fontWeight: 700,
                                  padding: '1px 5px',
                                  borderRadius: '4px',
                                  backgroundColor: meta.badgeBg,
                                  color: meta.badgeColor,
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.03em',
                                  flexShrink: 0,
                                }}
                              >
                                {meta.badge}
                              </span>
                            )}
                          </div>
                          <div
                            style={{
                              fontSize: '11px',
                              color: '#64748b',
                              marginTop: '2px',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              fontFamily: kind === 'internal' || kind === 'external' ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : 'inherit',
                            }}
                          >
                            {meta.meta}
                          </div>
                        </div>

                        {/* Clean Right Action Controls */}
                        <div
                          style={{ display: 'flex', alignItems: 'center', gap: '2px', flexShrink: 0 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isHovered ? (
                            <>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveLink(idx, -1)}
                                title="Move up"
                                style={{
                                  width: '24px',
                                  height: '24px',
                                  borderRadius: '5px',
                                  border: 'none',
                                  background: 'transparent',
                                  color: idx === 0 ? '#cbd5e1' : '#475569',
                                  cursor: idx === 0 ? 'default' : 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <ArrowUp size={13} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === links.length - 1}
                                onClick={() => moveLink(idx, 1)}
                                title="Move down"
                                style={{
                                  width: '24px',
                                  height: '24px',
                                  borderRadius: '5px',
                                  border: 'none',
                                  background: 'transparent',
                                  color: idx === links.length - 1 ? '#cbd5e1' : '#475569',
                                  cursor: idx === links.length - 1 ? 'default' : 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <ArrowDown size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => updateElProps({ links: links.filter((_, i) => i !== idx) })}
                                title="Delete link"
                                style={{
                                  width: '24px',
                                  height: '24px',
                                  borderRadius: '5px',
                                  border: 'none',
                                  background: '#fef2f2',
                                  color: '#dc2626',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <Trash2 size={13} />
                              </button>
                            </>
                          ) : (
                            <ChevronRight size={14} color="#cbd5e1" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Add Link Button + Clean Inline Type Chooser */}
              {!isAddLinkTypeModalOpen ? (
                <button
                  type="button"
                  onClick={() => setIsAddLinkTypeModalOpen(true)}
                  style={{
                    width: '100%',
                    marginTop: '2px',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px dashed #93c5fd',
                    backgroundColor: '#f8fbff',
                    color: '#2563eb',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                    transition: 'all 0.14s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#eff6ff';
                    e.currentTarget.style.borderColor = '#2563eb';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#f8fbff';
                    e.currentTarget.style.borderColor = '#93c5fd';
                  }}
                >
                  <Plus size={14} /> Add Link
                </button>
              ) : (
                <div
                  style={{
                    marginTop: '2px',
                    padding: '12px',
                    borderRadius: '10px',
                    border: '1px solid #bfdbfe',
                    backgroundColor: '#eff6ff',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '7px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#1d4ed8' }}>Choose Link Type</span>
                    <button
                      type="button"
                      onClick={() => setIsAddLinkTypeModalOpen(false)}
                      style={{ border: 'none', background: 'none', fontSize: '11.5px', fontWeight: 600, color: '#64748b', cursor: 'pointer', padding: 0 }}
                    >
                      Cancel
                    </button>
                  </div>
                  {[
                    { kind: 'internal' as NavLinkKind, label: 'Page Link', desc: 'Store page or collection', icon: LinkIcon, bg: '#eff6ff', color: '#2563eb' },
                    { kind: 'external' as NavLinkKind, label: 'External URL', desc: 'Open an outside website', icon: ExternalLink, bg: '#ecfdf5', color: '#059669' },
                    { kind: 'dropdown' as NavLinkKind, label: 'Dropdown Menu', desc: 'Nested list of sub-links', icon: FolderOpen, bg: '#fffbeb', color: '#d97706' },
                    { kind: 'mega-menu' as NavLinkKind, label: 'Mega Menu', desc: 'Multi-column catalog menu', icon: LayoutGrid, bg: '#eef2ff', color: '#4f46e5' },
                  ].map(({ kind, label, desc, icon: Icon, bg, color }) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => handleCreateLinkByKind(kind)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0',
                        backgroundColor: '#ffffff',
                        textAlign: 'left',
                        cursor: 'pointer',
                        transition: 'all 0.12s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#93c5fd';
                        e.currentTarget.style.backgroundColor = '#f8fbff';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#e2e8f0';
                        e.currentTarget.style.backgroundColor = '#ffffff';
                      }}
                    >
                      <div style={{ width: '28px', height: '28px', borderRadius: '7px', backgroundColor: bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Icon size={14} />
                      </div>
                      <div>
                        <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#0f172a' }}>{label}</div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>{desc}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Navigation Styles Tab */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {activeDevice !== 'mobile' && (
                <RailCollapsibleSection title="Placement & Alignment">
                  <div>
                    <RailFieldLabel label="Navbar Row Placement" />
                    <RailSegmented
                      value={currentPlacement}
                      onChange={(val) => {
                        updateElProps({ placement: val });
                        updateRowLayout({ navPlacement: val });
                      }}
                      options={[
                        { label: 'Inside Navbar', value: 'inline' },
                        { label: 'Below Navbar', value: 'below' },
                      ]}
                    />
                  </div>
                  {currentPlacement === 'below' && (
                    <div>
                      <RailFieldLabel label="Below-Row Alignment" />
                      <RailSegmented
                        value={p.alignment || 'center'}
                        onChange={(v) => updateElProps({ alignment: v })}
                        options={[
                          { label: 'Left', value: 'left' },
                          { label: 'Center', value: 'center' },
                          { label: 'Right', value: 'right' },
                        ]}
                      />
                    </div>
                  )}
                </RailCollapsibleSection>
              )}

              <div style={{ paddingTop: '16px', borderTop: '1px solid #f1f5f9' }}>
                <RailCollapsibleSection title="Typography & Sizing">
                <div>
                  <RailFieldLabel label="Font Size" valueLabel={`${p.fontSize ?? resolvedRow.styling?.fontSize ?? 14}px`} />
                  <input
                    type="range"
                    min={11}
                    max={20}
                    value={p.fontSize ?? resolvedRow.styling?.fontSize ?? 14}
                    onChange={(e) => updateElProps({ fontSize: Number(e.target.value) })}
                    style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
                  />
                </div>
                <div>
                  <RailFieldLabel label="Font Weight" />
                  <RailSegmented
                    value={String(p.fontWeight ?? 600)}
                    onChange={(v) => updateElProps({ fontWeight: Number(v) })}
                    options={[
                      { label: 'Regular', value: '400' },
                      { label: 'Medium', value: '500' },
                      { label: 'SemiBold', value: '600' },
                      { label: 'Bold', value: '700' },
                    ]}
                  />
                </div>
                <div>
                  <RailFieldLabel label="Link Gap Spacing" valueLabel={`${p.itemGap ?? resolvedRow.layout?.gap ?? 22}px`} />
                  <input
                    type="range"
                    min={8}
                    max={48}
                    value={p.itemGap ?? resolvedRow.layout?.gap ?? 22}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      updateElProps({ itemGap: val });
                    }}
                    style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
                  />
                </div>
                <div>
                  <RailFieldLabel label="Letter Spacing" valueLabel={`${p.letterSpacing ?? 0}px`} />
                  <input
                    type="range"
                    min={-0.5}
                    max={3}
                    step={0.5}
                    value={p.letterSpacing ?? 0}
                    onChange={(e) => updateElProps({ letterSpacing: Number(e.target.value) })}
                    style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
                  />
                </div>
                <div>
                  <RailFieldLabel label="Text Transform" />
                  <RailSegmented
                    value={p.textTransform || 'none'}
                    onChange={(v) => updateElProps({ textTransform: v })}
                    options={[
                      { label: 'Default', value: 'none' },
                      { label: 'UPPER', value: 'uppercase' },
                      { label: 'Title', value: 'capitalize' },
                    ]}
                  />
                </div>
              </RailCollapsibleSection>
              </div>

              <div style={{ paddingTop: '16px', borderTop: '1px solid #f1f5f9' }}>
                <RailCollapsibleSection title="Colors & Hover">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Link Text Color</span>
                    <ColorPickerPopover
                      value={p.color || 'inherit'}
                      allowInherit
                      inheritValue={resolvedRow.styling?.textColor || '#0f172a'}
                      onChange={(c) => updateElProps({ color: c === 'inherit' ? '' : c })}
                    />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Hover Color</span>
                    <ColorPickerPopover
                      value={p.hoverColor || 'inherit'}
                      allowInherit
                      inheritValue={palette?.brand?.primary || '#2563eb'}
                      onChange={(c) => updateElProps({ hoverColor: c === 'inherit' ? '' : c })}
                    />
                  </div>
                </RailCollapsibleSection>
              </div>
            </div>
          )}

        </div>
      );
    }

    if (type === 'menubar-nav' && rawMenubarEl) {
      const mp = rawMenubarEl.props || {};
      const patch = (p: Record<string, any>) => updateElProps(p, rawMenubarEl);
      const navSource: 'sync' | 'custom' = mp.drawerNavSource === 'custom' ? 'custom' : 'sync';
      const customLinks: Array<any> = Array.isArray(mp.drawerCustomLinks) ? mp.drawerCustomLinks : [];
      const desktopNavEl = findHeaderElementById(resolvedRow.elements, 'el-nav-links') || resolvedRow.elements.find((e) => e.type === 'navigation' || e.type === 'navigation-menu' || e.type === 'primary-nav');

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <RailCollapsibleSection title="Menu Source">
            <RailToggleRow
              label="Show Navigation Links"
              checked={mp.showNavInDrawer !== false}
              onChange={(v) => patch({ showNavInDrawer: v })}
            />
            <div>
              <RailFieldLabel label="Links Source" />
              <RailSegmented
                value={navSource}
                onChange={(v) => {
                  if (v === 'custom' && customLinks.length === 0 && Array.isArray(desktopNavEl?.props?.links)) {
                    patch({
                      drawerNavSource: 'custom',
                      drawerCustomLinks: desktopNavEl.props.links.map((l: any, i: number) => ({
                        id: `dlink-${Date.now()}-${i}`,
                        label: l.label || 'Link',
                        url: l.url || l.href || '/',
                      })),
                    });
                  } else {
                    patch({ drawerNavSource: v });
                  }
                }}
                options={[
                  { label: 'Sync Desktop', value: 'sync' },
                  { label: 'Custom Links', value: 'custom' },
                ]}
              />
            </div>

            {navSource === 'sync' ? (
              <div style={{ padding: '10px 12px', borderRadius: '8px', backgroundColor: '#f8fbff', border: '1px solid #bfdbfe', fontSize: '12px', color: '#1e40af', lineHeight: 1.45 }}>
                Automatically mirrors your desktop header links. Switch to <strong>Custom Links</strong> to edit drawer links independently.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {customLinks.map((cLink, idx) => (
                  <div
                    key={cLink.id || idx}
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      padding: '10px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input
                        type="text"
                        style={{ ...railInputStyle, minHeight: '34px', padding: '6px 10px', fontSize: '12.5px', fontWeight: 500 }}
                        value={cLink.label || ''}
                        placeholder="Menu label"
                        onChange={(e) => {
                          const next = [...customLinks];
                          next[idx] = { ...next[idx], label: e.target.value };
                          patch({ drawerCustomLinks: next });
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => patch({ drawerCustomLinks: customLinks.filter((_, i) => i !== idx) })}
                        title="Delete link"
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '6px',
                          border: 'none',
                          backgroundColor: '#fef2f2',
                          color: '#dc2626',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <input
                      type="text"
                      style={{ ...railInputStyle, minHeight: '34px', padding: '6px 10px', fontSize: '12px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', color: '#475569' }}
                      value={cLink.url || cLink.href || ''}
                      placeholder="/shop"
                      onChange={(e) => {
                        const next = [...customLinks];
                        next[idx] = { ...next[idx], url: e.target.value };
                        patch({ drawerCustomLinks: next });
                      }}
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    patch({
                      drawerCustomLinks: [...customLinks, { id: `dlink-${Date.now()}`, label: 'New Link', url: '/shop' }],
                    })
                  }
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px dashed #93c5fd',
                    backgroundColor: '#f8fbff',
                    color: '#2563eb',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                  }}
                >
                  <Plus size={14} /> Add Drawer Link
                </button>
              </div>
            )}
          </RailCollapsibleSection>

          <div style={{ paddingTop: '18px', borderTop: '1px solid #f1f5f9' }}>
            <RailCollapsibleSection title="Sub-Menus & Dividers">
              <RailToggleRow
                label="Show Sub-Menus"
                description="Include dropdown & mega menu items"
                checked={mp.drawerShowSubmenus !== false}
                onChange={(v) => patch({ drawerShowSubmenus: v })}
              />
              {mp.drawerShowSubmenus !== false && (
                <div>
                  <RailFieldLabel label="Sub-Menu Behavior" />
                  <RailSegmented
                    value={mp.drawerSubmenuMode === 'accordion' ? 'accordion' : 'expanded'}
                    onChange={(v) => patch({ drawerSubmenuMode: v })}
                    options={[
                      { label: 'Always Expanded', value: 'expanded' },
                      { label: 'Tap Accordion', value: 'accordion' },
                    ]}
                  />
                </div>
              )}
              <RailToggleRow
                label="Show Item Dividers"
                checked={Boolean(mp.drawerShowDividers)}
                onChange={(v) => patch({ drawerShowDividers: v })}
              />
            </RailCollapsibleSection>
          </div>

          <div style={{ paddingTop: '18px', borderTop: '1px solid #f1f5f9' }}>
            <RailCollapsibleSection title="Typography & Spacing">
              <div>
                <RailFieldLabel label="Link Font Size" valueLabel={`${mp.drawerLinkSize ?? 15}px`} />
                <input
                  type="range"
                  min={12}
                  max={24}
                  value={mp.drawerLinkSize ?? 15}
                  onChange={(e) => patch({ drawerLinkSize: Number(e.target.value) })}
                  style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
                />
              </div>
              <div>
                <RailFieldLabel label="Link Weight" />
                <RailSegmented
                  value={String(mp.drawerLinkWeight ?? 600)}
                  onChange={(v) => patch({ drawerLinkWeight: Number(v) })}
                  options={[
                    { label: 'Regular', value: '400' },
                    { label: 'Medium', value: '500' },
                    { label: 'SemiBold', value: '600' },
                    { label: 'Bold', value: '700' },
                  ]}
                />
              </div>
              <div>
                <RailFieldLabel label="Link Spacing" valueLabel={`${mp.drawerLinkGap ?? 12}px`} />
                <input
                  type="range"
                  min={4}
                  max={28}
                  value={mp.drawerLinkGap ?? 12}
                  onChange={(e) => patch({ drawerLinkGap: Number(e.target.value) })}
                  style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
                />
              </div>
            </RailCollapsibleSection>
          </div>

          <div style={{ paddingTop: '18px', borderTop: '1px solid #f1f5f9' }}>
            <RailCollapsibleSection title="Colors">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Link Color</span>
                <ColorPickerPopover
                  value={mp.drawerLinkColor || '#0f172a'}
                  allowInherit
                  inheritValue="#0f172a"
                  onChange={(c) => patch({ drawerLinkColor: c === 'inherit' ? '#0f172a' : c })}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Sub-Link Color</span>
                <ColorPickerPopover
                  value={mp.drawerSubLinkColor || '#64748b'}
                  allowInherit
                  inheritValue="#64748b"
                  onChange={(c) => patch({ drawerSubLinkColor: c === 'inherit' ? '#64748b' : c })}
                />
              </div>
              {Boolean(mp.drawerShowDividers) && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Divider Color</span>
                  <ColorPickerPopover
                    value={mp.drawerDividerColor || '#e2e8f0'}
                    allowInherit
                    inheritValue="#e2e8f0"
                    onChange={(c) => patch({ drawerDividerColor: c === 'inherit' ? '#e2e8f0' : c })}
                  />
                </div>
              )}
            </RailCollapsibleSection>
          </div>
        </div>
      );
    }

    if (type === 'menubar-promo' && rawMenubarEl) {
      const mp = rawMenubarEl.props || {};
      const patch = (p: Record<string, any>) => updateElProps(p, rawMenubarEl);
      return (
        <RailCollapsibleSection title="Promo Banner">
          <RailToggleRow
            label="Show Promo Banner"
            checked={Boolean(mp.showPromoInDrawer)}
            onChange={(v) => patch({ showPromoInDrawer: v })}
          />
          <div>
            <RailFieldLabel label="Promo Text" />
            <input
              type="text"
              style={railInputStyle}
              value={mp.promoText || ''}
              placeholder="Free shipping on orders over $50!"
              onChange={(e) => patch({ promoText: e.target.value })}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Background</span>
            <ColorPickerPopover
              value={mp.promoBgColor || '#eff6ff'}
              allowInherit
              inheritValue="#eff6ff"
              onChange={(c) => patch({ promoBgColor: c === 'inherit' ? '#eff6ff' : c })}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Text Color</span>
            <ColorPickerPopover
              value={mp.promoTextColor || '#1d4ed8'}
              allowInherit
              inheritValue="#1d4ed8"
              onChange={(c) => patch({ promoTextColor: c === 'inherit' ? '#1d4ed8' : c })}
            />
          </div>
        </RailCollapsibleSection>
      );
    }

    if (type === 'menubar-account' && rawMenubarEl) {
      const mp = rawMenubarEl.props || {};
      const patch = (p: Record<string, any>) => updateElProps(p, rawMenubarEl);
      return (
        <RailCollapsibleSection title="Account">
          <RailToggleRow
            label="Show Account Link"
            checked={mp.showAccountInDrawer !== false}
            onChange={(v) => patch({ showAccountInDrawer: v })}
          />
          <div>
            <RailFieldLabel label="Label" />
            <input
              type="text"
              style={railInputStyle}
              value={mp.drawerAccountLabel || 'My Account'}
              onChange={(e) => patch({ drawerAccountLabel: e.target.value })}
            />
          </div>
        </RailCollapsibleSection>
      );
    }

    if (type === 'menubar-wishlist' && rawMenubarEl) {
      const mp = rawMenubarEl.props || {};
      const patch = (p: Record<string, any>) => updateElProps(p, rawMenubarEl);
      return (
        <RailCollapsibleSection title="Wishlist">
          <RailToggleRow
            label="Show Wishlist Link"
            checked={mp.showWishlistInDrawer !== false}
            onChange={(v) => patch({ showWishlistInDrawer: v })}
          />
          <div>
            <RailFieldLabel label="Label" />
            <input
              type="text"
              style={railInputStyle}
              value={mp.drawerWishlistLabel || 'Wishlist'}
              onChange={(e) => patch({ drawerWishlistLabel: e.target.value })}
            />
          </div>
        </RailCollapsibleSection>
      );
    }

    if (type === 'menubar-cta' && rawMenubarEl) {
      const mp = rawMenubarEl.props || {};
      const patch = (p: Record<string, any>) => updateElProps(p, rawMenubarEl);
      return (
        <RailCollapsibleSection title="Button">
          <RailToggleRow
            label="Show Action Button"
            checked={mp.showCtaInDrawer !== false}
            onChange={(v) => patch({ showCtaInDrawer: v })}
          />
          <div>
            <RailFieldLabel label="Button Text" />
            <input
              type="text"
              style={railInputStyle}
              value={mp.drawerCtaText ?? 'Shop All'}
              placeholder="Shop All"
              onChange={(e) => patch({ drawerCtaText: e.target.value })}
            />
          </div>
          <div>
            <RailFieldLabel label="Button Link" />
            <input
              type="text"
              style={{ ...railInputStyle, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '12px' }}
              value={mp.drawerCtaLink || mp.drawerCtaUrl || '/shop'}
              placeholder="/shop"
              onChange={(e) => patch({ drawerCtaLink: e.target.value, drawerCtaUrl: e.target.value })}
            />
          </div>
          <div>
            <RailFieldLabel label="Button Corner Radius" valueLabel={`${mp.drawerCtaRadius ?? 8}px`} />
            <input
              type="range"
              min={0}
              max={24}
              value={mp.drawerCtaRadius ?? 8}
              onChange={(e) => patch({ drawerCtaRadius: Number(e.target.value) })}
              style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
            />
          </div>
        </RailCollapsibleSection>
      );
    }

    if (type === 'menubar-search' && rawMenubarEl) {
      const mp = rawMenubarEl.props || {};
      const updateDrawerSearchProps = (patch: Record<string, any>) => updateElProps(patch, rawMenubarEl);
      const drawerSearchStyle = mp.searchStyle || 'outlined';

      return (
        <>
          <RailCollapsibleSection title="Search Bar">
            <RailToggleRow
              label="Show Search Bar"
              checked={mp.showSearchInDrawer !== false}
              onChange={(v) => updateDrawerSearchProps({ showSearchInDrawer: v })}
            />
            <div>
              <RailFieldLabel label="Bar Style Preset" />
              <RailSegmented
                value={drawerSearchStyle}
                onChange={(v) => updateDrawerSearchProps({ searchStyle: v })}
                options={[
                  { label: 'Outlined', value: 'outlined' },
                  { label: 'Filled', value: 'filled' },
                  { label: 'Pill', value: 'pill' },
                  { label: 'Underline', value: 'underline' },
                ]}
              />
            </div>
            <div>
              <RailFieldLabel label="Placeholder Text" />
              <input
                type="text"
                style={railInputStyle}
                value={mp.searchPlaceholder ?? 'Search products...'}
                placeholder="Search products..."
                onChange={(e) => updateDrawerSearchProps({ searchPlaceholder: e.target.value })}
              />
            </div>
            <div>
              <RailFieldLabel label="Bar Height" valueLabel={`${mp.searchHeight ?? 40}px`} />
              <input
                type="range"
                min={34}
                max={52}
                value={mp.searchHeight ?? 40}
                onChange={(e) => updateDrawerSearchProps({ searchHeight: Number(e.target.value) })}
                style={{ width: '100%', accentColor: '#2563eb' }}
              />
            </div>
            {drawerSearchStyle !== 'pill' && drawerSearchStyle !== 'underline' && (
              <div>
                <RailFieldLabel label="Corner Radius" valueLabel={`${mp.searchRadius ?? 8}px`} />
                <input
                  type="range"
                  min={0}
                  max={24}
                  value={mp.searchRadius ?? 8}
                  onChange={(e) => updateDrawerSearchProps({ searchRadius: Number(e.target.value) })}
                  style={{ width: '100%', accentColor: '#2563eb' }}
                />
              </div>
            )}
          </RailCollapsibleSection>

          <RailCollapsibleSection title="Search Icon & Button">
            <IconPickerControl
              label="Menubar Search Icon"
              iconContext="search"
              showToggle={false}
              showAlignmentControls={false}
              value={{
                showIcon: true,
                iconType: mp.searchIconType || 'search',
                customIconUrl: mp.searchCustomIconUrl || '',
                iconSize: 16,
              }}
              onChange={(updates) =>
                updateDrawerSearchProps({
                  ...(updates.iconType !== undefined ? { searchIconType: updates.iconType } : {}),
                  ...(updates.customIconUrl !== undefined ? { searchCustomIconUrl: updates.customIconUrl } : {}),
                })
              }
            />
            <RailToggleRow
              label="Show Submit Button"
              checked={Boolean(mp.searchShowSubmitBtn)}
              onChange={(v) => updateDrawerSearchProps({ searchShowSubmitBtn: v })}
            />
            {Boolean(mp.searchShowSubmitBtn) && (
              <div>
                <RailFieldLabel label="Submit Button Label" />
                <input
                  type="text"
                  style={railInputStyle}
                  value={mp.searchSubmitLabel ?? 'Search'}
                  onChange={(e) => updateDrawerSearchProps({ searchSubmitLabel: e.target.value })}
                />
              </div>
            )}
          </RailCollapsibleSection>

          <RailCollapsibleSection title="Colors">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Bar Background</span>
              <ColorPickerPopover
                value={mp.searchBgColor || 'inherit'}
                allowInherit
                inheritValue="#f8fafc"
                onChange={(c) => updateDrawerSearchProps({ searchBgColor: c === 'inherit' ? '' : c })}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Text Color</span>
              <ColorPickerPopover
                value={mp.searchTextColor || 'inherit'}
                allowInherit
                inheritValue="#64748b"
                onChange={(c) => updateDrawerSearchProps({ searchTextColor: c === 'inherit' ? '' : c })}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Border Color</span>
              <ColorPickerPopover
                value={mp.searchBorderColor || 'inherit'}
                allowInherit
                inheritValue={mp.drawerBorderColor || '#e2e8f0'}
                onChange={(c) => updateDrawerSearchProps({ searchBorderColor: c === 'inherit' ? '' : c })}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Icon Color</span>
              <ColorPickerPopover
                value={mp.searchIconColor || 'inherit'}
                allowInherit
                inheritValue="#64748b"
                onChange={(c) => updateDrawerSearchProps({ searchIconColor: c === 'inherit' ? '' : c })}
              />
            </div>
          </RailCollapsibleSection>
        </>
      );
    }

    if (type === 'search') {
      const searchMode = p.mode === 'large-inline' || p.mode === 'inline' ? 'large-inline' : 'icon';
      const isBarMode = searchMode === 'large-inline';

      return (
        <>
          <RailCollapsibleSection title="Search Mode & Layout">
            <div>
              <RailFieldLabel label="Display Format" />
              <RailSegmented
                value={searchMode}
                onChange={(v) => updateElProps({ mode: v })}
                options={[
                  { label: 'Icon Trigger', value: 'icon' },
                  { label: 'Search Bar', value: 'large-inline' },
                ]}
              />
            </div>

            {!isBarMode ? (
              <>
                <div>
                  <RailFieldLabel label="Trigger Style" />
                  <RailSegmented
                    value={p.triggerStyle || 'icon'}
                    onChange={(v) => updateElProps({ triggerStyle: v })}
                    options={[
                      { label: 'Icon Only', value: 'icon' },
                      { label: 'Bordered', value: 'bordered' },
                      { label: 'Pill Button', value: 'pill' },
                    ]}
                  />
                </div>
                {(p.triggerStyle === 'pill' || Boolean(p.showLabel)) && (
                  <div>
                    <RailFieldLabel label="Trigger Text" />
                    <input
                      type="text"
                      style={railInputStyle}
                      value={p.triggerLabel ?? p.placeholder ?? 'Search'}
                      placeholder="Search"
                      onChange={(e) => updateElProps({ triggerLabel: e.target.value })}
                    />
                  </div>
                )}
                {p.triggerStyle !== 'pill' && (
                  <RailToggleRow
                    label="Show Label Next to Icon"
                    checked={Boolean(p.showLabel)}
                    onChange={(v) => updateElProps({ showLabel: v })}
                  />
                )}
              </>
            ) : (
              <>
                <div>
                  <RailFieldLabel label="Bar Style Preset" />
                  <select
                    style={railInputStyle}
                    value={p.barStyle || 'modern'}
                    onChange={(e) => updateElProps({ barStyle: e.target.value })}
                  >
                    <option value="modern">Modern Outlined</option>
                    <option value="filled">Soft Filled Surface</option>
                    <option value="pill">Rounded Pill</option>
                    <option value="underline">Minimal Underline</option>
                    <option value="glass">Frosted Glass</option>
                  </select>
                </div>
                <div>
                  <RailFieldLabel label="Bar Width" />
                  <RailSegmented
                    value={p.barWidth || 'balanced'}
                    onChange={(v) => updateElProps({ barWidth: v })}
                    options={[
                      { label: 'Compact', value: 'compact' },
                      { label: 'Medium', value: 'balanced' },
                      { label: 'Wide', value: 'wide' },
                      { label: 'Full', value: 'full' },
                    ]}
                  />
                </div>
                <div>
                  <RailFieldLabel label="Bar Height" valueLabel={`${p.barHeight ?? 40}px`} />
                  <input
                    type="range"
                    min={32}
                    max={52}
                    value={p.barHeight ?? 40}
                    onChange={(e) => updateElProps({ barHeight: Number(e.target.value) })}
                    style={{ width: '100%', accentColor: '#2563eb' }}
                  />
                </div>
                {(p.barStyle || 'modern') !== 'pill' && (p.barStyle || 'modern') !== 'underline' && (
                  <div>
                    <RailFieldLabel label="Corner Radius" valueLabel={`${p.radius ?? 8}px`} />
                    <input
                      type="range"
                      min={0}
                      max={24}
                      value={p.radius ?? 8}
                      onChange={(e) => updateElProps({ radius: Number(e.target.value) })}
                      style={{ width: '100%', accentColor: '#2563eb' }}
                    />
                  </div>
                )}
                <div>
                  <RailFieldLabel label="Placeholder Text" />
                  <input
                    type="text"
                    style={railInputStyle}
                    value={p.placeholder ?? 'Search products, collections...'}
                    onChange={(e) => updateElProps({ placeholder: e.target.value })}
                  />
                </div>
              </>
            )}
          </RailCollapsibleSection>

          <RailCollapsibleSection title="Search Icon">
            <IconPickerControl
              label="Icon Library & Upload"
              iconContext="search"
              showToggle={false}
              showAlignmentControls={false}
              value={{
                showIcon: true,
                iconType: p.iconType || 'search',
                customIconUrl: p.customIconUrl || '',
                iconSize: Number(p.iconSize) || (isBarMode ? 17 : 20),
              }}
              onChange={(updates) => updateElProps(updates)}
            />
            <div>
              <RailFieldLabel label="Icon Size" valueLabel={`${p.iconSize ?? (isBarMode ? 17 : 20)}px`} />
              <input
                type="range"
                min={14}
                max={30}
                value={p.iconSize ?? (isBarMode ? 17 : 20)}
                onChange={(e) => updateElProps({ iconSize: Number(e.target.value) })}
                style={{ width: '100%', accentColor: '#2563eb' }}
              />
            </div>
            {isBarMode && (
              <div>
                <RailFieldLabel label="Icon Position" />
                <RailSegmented
                  value={p.iconPosition || 'left'}
                  onChange={(v) => updateElProps({ iconPosition: v })}
                  options={[
                    { label: 'Left Side', value: 'left' },
                    { label: 'Right Side', value: 'right' },
                  ]}
                />
              </div>
            )}
          </RailCollapsibleSection>

          {isBarMode && (
            <RailCollapsibleSection title="Bar Features">
              <RailToggleRow
                label="Show Category Filter"
                checked={p.showCategoryFilter === true}
                onChange={(v) => updateElProps({ showCategoryFilter: v })}
              />
              {p.showCategoryFilter === true && (
                <div>
                  <RailFieldLabel label="Category Label" />
                  <input
                    type="text"
                    style={railInputStyle}
                    value={p.categoryFilterLabel ?? 'All Categories'}
                    onChange={(e) => updateElProps({ categoryFilterLabel: e.target.value })}
                  />
                </div>
              )}
              <RailToggleRow
                label="Show Keyboard Hint (⌘K)"
                checked={Boolean(p.showShortcut)}
                onChange={(v) => updateElProps({ showShortcut: v })}
              />
              <RailToggleRow
                label="Show Submit Button"
                checked={p.showSubmitButton !== false}
                onChange={(v) => updateElProps({ showSubmitButton: v })}
              />
              {p.showSubmitButton !== false && (
                <>
                  <div>
                    <RailFieldLabel label="Submit Style" />
                    <RailSegmented
                      value={p.submitVariant || 'solid'}
                      onChange={(v) => updateElProps({ submitVariant: v })}
                      options={[
                        { label: 'Solid', value: 'solid' },
                        { label: 'Subtle', value: 'subtle' },
                        { label: 'Icon Only', value: 'icon-only' },
                      ]}
                    />
                  </div>
                  {(p.submitVariant || 'solid') !== 'icon-only' && (
                    <div>
                      <RailFieldLabel label="Submit Text" />
                      <input
                        type="text"
                        style={railInputStyle}
                        value={p.submitLabel ?? 'Search'}
                        onChange={(e) => updateElProps({ submitLabel: e.target.value })}
                      />
                    </div>
                  )}
                </>
              )}
            </RailCollapsibleSection>
          )}

          <RailCollapsibleSection title="Colors">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Icon Color</span>
              <ColorPickerPopover
                value={p.iconColor || 'inherit'}
                allowInherit
                inheritValue={isBarMode ? '#64748b' : (resolvedRow.styling?.textColor || '#0f172a')}
                onChange={(c) => updateElProps({ iconColor: c === 'inherit' ? '' : c })}
              />
            </div>
            {(isBarMode || p.triggerStyle === 'pill' || p.triggerStyle === 'bordered') && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Background</span>
                  <ColorPickerPopover
                    value={p.barBgColor || 'inherit'}
                    allowInherit
                    inheritValue="#f8fafc"
                    onChange={(c) => updateElProps({ barBgColor: c === 'inherit' ? '' : c })}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Border Color</span>
                  <ColorPickerPopover
                    value={p.barBorderColor || 'inherit'}
                    allowInherit
                    inheritValue="#cbd5e1"
                    onChange={(c) => updateElProps({ barBorderColor: c === 'inherit' ? '' : c })}
                  />
                </div>
              </>
            )}
            {isBarMode && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Text &amp; Placeholder</span>
                  <ColorPickerPopover
                    value={p.barTextColor || 'inherit'}
                    allowInherit
                    inheritValue="#64748b"
                    onChange={(c) => updateElProps({ barTextColor: c === 'inherit' ? '' : c })}
                  />
                </div>
                {p.showSubmitButton !== false && (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Submit Button Fill</span>
                      <ColorPickerPopover
                        value={p.buttonBgColor || 'inherit'}
                        allowInherit
                        inheritValue={palette?.brand?.primary || '#2563eb'}
                        onChange={(c) => updateElProps({ buttonBgColor: c === 'inherit' ? '' : c })}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Submit Text Color</span>
                      <ColorPickerPopover
                        value={p.buttonTextColor || 'inherit'}
                        allowInherit
                        inheritValue="#ffffff"
                        onChange={(c) => updateElProps({ buttonTextColor: c === 'inherit' ? '' : c })}
                      />
                    </div>
                  </>
                )}
              </>
            )}
          </RailCollapsibleSection>
        </>
      );
    }

    if (
      type === 'icon-cart' ||
      type === 'cart' ||
      type === 'icon-account' ||
      type === 'account' ||
      type === 'icon-wishlist' ||
      type === 'wishlist' ||
      type === 'icon-custom'
    ) {
      const isCart = type === 'icon-cart' || type === 'cart';
      const isAccount = type === 'icon-account' || type === 'account';
      const isWishlist = type === 'icon-wishlist' || type === 'wishlist';
      const iconContext = isCart ? 'cart' : isAccount ? 'account' : isWishlist ? 'wishlist' : 'all';

      return (
        <>
          <RailCollapsibleSection title="Icon & Destination">
            <div>
              <RailFieldLabel label="Block Label" />
              <input
                type="text"
                style={railInputStyle}
                value={p.label ?? el.name}
                onChange={(e) => updateElProps({ label: e.target.value })}
              />
            </div>
            <div>
              <RailFieldLabel label="Link URL" />
              <input
                type="text"
                style={{ ...railInputStyle, fontFamily: 'monospace', fontSize: '12px' }}
                value={p.url || '/'}
                placeholder="/page-url or https://..."
                onChange={(e) => updateElProps({ url: e.target.value })}
              />
            </div>
            <IconPickerControl
              label={
                isCart
                  ? 'Cart Icons & Upload'
                  : isAccount
                  ? 'Account Icons & Upload'
                  : isWishlist
                  ? 'Wishlist Icons & Upload'
                  : 'Custom Icon & Upload'
              }
              iconContext={iconContext}
              showToggle={false}
              showAlignmentControls={false}
              value={{
                showIcon: true,
                iconType: p.iconType || (isCart ? 'shopping-bag' : isWishlist ? 'heart' : isAccount ? 'user' : 'sparkles'),
                customIconUrl: p.customIconUrl || '',
                iconSize: Number(p.iconSize) || 20,
              }}
              onChange={(updates) => updateElProps(updates)}
            />
            <div>
              <RailFieldLabel label="Icon Size" valueLabel={`${p.iconSize ?? 20}px`} />
              <input
                type="range"
                min={14}
                max={32}
                value={p.iconSize ?? 20}
                onChange={(e) => updateElProps({ iconSize: Number(e.target.value) })}
                style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
              />
            </div>
            <RailToggleRow
              label="Show Label Text"
              checked={Boolean(p.showLabel)}
              onChange={(v) => updateElProps({ showLabel: v })}
            />
          </RailCollapsibleSection>

          <RailCollapsibleSection title="Badge & Colors">
            <RailToggleRow
              label="Show Counter Badge"
              checked={Boolean(p.showBadge)}
              onChange={(v) => updateElProps({ showBadge: v })}
            />
            {p.showBadge && (
              <>
                <div>
                  <RailFieldLabel label="Preview Badge Count" />
                  <input
                    type="text"
                    style={railInputStyle}
                    value={p.badgeCount ?? 3}
                    onChange={(e) => updateElProps({ badgeCount: e.target.value })}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Badge Fill</span>
                  <ColorPickerPopover
                    value={p.badgeBgColor || palette?.brand?.primary || '#2563eb'}
                    onChange={(c) => updateElProps({ badgeBgColor: c })}
                  />
                </div>
              </>
            )}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Icon Color</span>
              <ColorPickerPopover
                value={p.colorMode === 'custom' && p.color ? p.color : 'inherit'}
                allowInherit
                inheritValue={resolvedRow.styling?.textColor || '#0f172a'}
                onChange={(c) =>
                  c === 'inherit'
                    ? updateElProps({ colorMode: 'inherit', color: '' })
                    : updateElProps({ colorMode: 'custom', color: c })
                }
              />
            </div>
          </RailCollapsibleSection>
        </>
      );
    }

    if (type === 'cta') {
      return (
        <RailCollapsibleSection title="Action Button">
          <div>
            <RailFieldLabel label="Button Text" />
            <input
              type="text"
              style={railInputStyle}
              value={p.text || 'Shop Now'}
              onChange={(e) => updateElProps({ text: e.target.value })}
            />
          </div>
          <div>
            <RailFieldLabel label="Link URL" />
            <input
              type="text"
              style={railInputStyle}
              value={p.url || '/shop'}
              onChange={(e) => updateElProps({ url: e.target.value })}
            />
          </div>
          <div>
            <RailFieldLabel label="Style Variant" />
            <RailSegmented
              value={p.variant || 'primary'}
              onChange={(v) => updateElProps({ variant: v })}
              options={[
                { label: 'Solid', value: 'primary' },
                { label: 'Outline', value: 'outline' },
              ]}
            />
          </div>
          <div>
            <RailFieldLabel label="Corner Radius" valueLabel={`${p.radius ?? 7}px`} />
            <input
              type="range"
              min={0}
              max={24}
              value={p.radius ?? 7}
              onChange={(e) => updateElProps({ radius: Number(e.target.value) })}
              style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
            />
          </div>
        </RailCollapsibleSection>
      );
    }

    if (type === 'text' || type === 'promo-text') {
      return (
        <RailCollapsibleSection title="Text Content">
          <div>
            <RailFieldLabel label="Message" />
            <input
              type="text"
              style={railInputStyle}
              value={p.text || ''}
              onChange={(e) => updateElProps({ text: e.target.value })}
            />
          </div>
          <div>
            <RailFieldLabel label="Link URL" />
            <input
              type="text"
              style={railInputStyle}
              value={p.url || ''}
              placeholder="/shipping"
              onChange={(e) => updateElProps({ url: e.target.value })}
            />
          </div>
          <IconPickerControl
            label="Inline Icon"
            showAlignmentControls={false}
            value={{
              showIcon: p.showIcon !== false,
              iconType: p.iconType || 'sparkles',
              customIconUrl: p.customIconUrl || '',
            }}
            onChange={(u) => updateElProps(u)}
          />
          <div>
            <RailFieldLabel label="Font Size" valueLabel={`${p.fontSize ?? 13}px`} />
            <input
              type="range"
              min={10}
              max={20}
              value={p.fontSize ?? 13}
              onChange={(e) => updateElProps({ fontSize: Number(e.target.value) })}
              style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
            />
          </div>
        </RailCollapsibleSection>
      );
    }

    if (type === 'localization') {
      return (
        <RailCollapsibleSection title="Language & Currency">
          <div>
            <RailFieldLabel label="Default Language" />
            <input
              type="text"
              style={railInputStyle}
              value={p.defaultLanguage || 'English'}
              onChange={(e) => updateElProps({ defaultLanguage: e.target.value })}
            />
          </div>
          <div>
            <RailFieldLabel label="Default Currency" />
            <input
              type="text"
              style={railInputStyle}
              value={p.defaultCurrency || 'USD ($)'}
              onChange={(e) => updateElProps({ defaultCurrency: e.target.value })}
            />
          </div>
        </RailCollapsibleSection>
      );
    }

    if (type === 'social-links') {
      const allPlatforms = ['instagram', 'tiktok', 'youtube', 'facebook', 'twitter'];
      const activePlatforms: string[] = Array.isArray(p.platforms) ? p.platforms : ['instagram', 'tiktok'];
      return (
        <RailCollapsibleSection title="Social Channels">
          {allPlatforms.map((plat) => (
            <RailToggleRow
              key={plat}
              label={plat.charAt(0).toUpperCase() + plat.slice(1)}
              checked={activePlatforms.includes(plat)}
              onChange={(checked) => {
                const next = checked
                  ? Array.from(new Set([...activePlatforms, plat]))
                  : activePlatforms.filter((x) => x !== plat);
                updateElProps({ platforms: next });
              }}
            />
          ))}
        </RailCollapsibleSection>
      );
    }

    if (type === 'divider' || type === 'spacer') {
      return (
        <RailCollapsibleSection title={type === 'divider' ? 'Divider Style' : 'Spacer Width'}>
          {type === 'divider' ? (
            <div>
              <RailFieldLabel label="Height" valueLabel={`${p.height ?? 18}px`} />
              <input
                type="range"
                min={10}
                max={40}
                value={p.height ?? 18}
                onChange={(e) => updateElProps({ height: Number(e.target.value) })}
                style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
              />
            </div>
          ) : (
            <>
              <div>
                <RailFieldLabel label="Mode" />
                <RailSegmented
                  value={p.mode || 'flex'}
                  onChange={(v) => updateElProps({ mode: v })}
                  options={[
                    { label: 'Flex Push', value: 'flex' },
                    { label: 'Fixed px', value: 'fixed' },
                  ]}
                />
              </div>
              {p.mode === 'fixed' && (
                <div>
                  <RailFieldLabel label="Width" valueLabel={`${p.widthPx ?? 24}px`} />
                  <input
                    type="range"
                    min={8}
                    max={140}
                    value={p.widthPx ?? 24}
                    onChange={(e) => updateElProps({ widthPx: Number(e.target.value) })}
                    style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
                  />
                </div>
              )}
            </>
          )}
        </RailCollapsibleSection>
      );
    }

    if (type === 'custom-html') {
      return (
        <RailCollapsibleSection title="Custom HTML + CSS Code">
          <div>
            <RailFieldLabel label="HTML Markup" />
            <textarea
              rows={7}
              spellCheck={false}
              style={{
                ...railInputStyle,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                fontSize: '11.5px',
                lineHeight: 1.5,
                resize: 'vertical',
              }}
              placeholder="<div class='custom-banner'>Your HTML here...</div>"
              value={p.html ?? ''}
              onChange={(e) => updateElProps({ html: e.target.value })}
            />
          </div>
          <div>
            <RailFieldLabel label="Scoped Custom CSS" />
            <textarea
              rows={7}
              spellCheck={false}
              style={{
                ...railInputStyle,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                fontSize: '11.5px',
                lineHeight: 1.5,
                resize: 'vertical',
              }}
              placeholder=".custom-banner { padding: 8px 16px; text-align: center; }"
              value={p.css ?? ''}
              onChange={(e) => updateElProps({ css: e.target.value })}
            />
          </div>
        </RailCollapsibleSection>
      );
    }

    // Menu icon trigger vs Dedicated Menubar Drawer inspector
    if (el.type === 'menubar') {
      return renderMenubarDrawerInspector(el);
    }
    return renderMenuTriggerInspector(el);
  };

  // ── Section Row Inspectors (Announcement / Primary Nav / Custom Section) ──
  const renderRowInspector = () => {
    if (resolvedRow.type === 'announcement') {
      const el = resolvedRow.elements?.[0];
      const p = el?.props || {};
      const items: Array<any> = Array.isArray(p.announcements) ? p.announcements : [];

      const updateAnnEl = (patch: Record<string, any>) => {
        if (el) {
          updateHeaderElement(resolvedRow.id, el.id, { props: { ...p, ...patch } });
        }
      };

      return (
        <>
          <RailCollapsibleSection title="Display Style">
            <div>
              <RailFieldLabel label="Announcement Mode" />
              <RailSegmented
                value={p.stylePreset || p.variant || 'marquee'}
                onChange={(v) => updateAnnEl({ stylePreset: v, variant: v })}
                options={[
                  { label: 'Single', value: 'single' },
                  { label: 'Marquee', value: 'marquee' },
                  { label: 'Carousel', value: 'carousel' },
                ]}
              />
            </div>
            <RailToggleRow
              label="Show Countdown Timer"
              checked={Boolean(p.showCountdown)}
              onChange={(v) => updateAnnEl({ showCountdown: v })}
            />
            {p.showCountdown && (
              <div>
                <RailFieldLabel label="Target Date (ISO)" />
                <input
                  type="text"
                  style={railInputStyle}
                  value={p.countdownTarget || '2026-12-31T23:59:59'}
                  onChange={(e) => updateAnnEl({ countdownTarget: e.target.value })}
                />
              </div>
            )}
          </RailCollapsibleSection>

          <RailCollapsibleSection title={`Messages (${items.length})`}>
            {items.map((item, idx) => (
              <div
                key={idx}
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '8px',
                  backgroundColor: '#f8fafc',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input
                    type="text"
                    style={{ ...railInputStyle, padding: '5px 8px' }}
                    value={item.text || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], text: e.target.value };
                      updateAnnEl({ announcements: next });
                    }}
                  />
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => updateAnnEl({ announcements: items.filter((_, i) => i !== idx) })}
                      style={{ border: 'none', background: 'none', color: '#ef4444', cursor: 'pointer' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                updateAnnEl({
                  announcements: [...items, { text: 'New store announcement', link: '/shop' }],
                })
              }
              style={{
                padding: '6px 10px',
                borderRadius: '7px',
                border: '1px dashed #cbd5e1',
                backgroundColor: '#f8fafc',
                color: EDITOR_CHROME_COLORS.accent,
                fontSize: '12px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
                cursor: 'pointer',
              }}
            >
              <Plus size={13} /> Add Message
            </button>
            <div>
              <RailFieldLabel label="CTA Button Text" />
              <input
                type="text"
                style={railInputStyle}
                value={p.ctaText || ''}
                onChange={(e) => updateAnnEl({ ctaText: e.target.value })}
              />
            </div>
          </RailCollapsibleSection>

          <RailCollapsibleSection title="Colors & Dimensions">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Background</span>
              <ColorPickerPopover
                value={resolvedRow.styling?.bgColor || '#198754'}
                allowInherit
                inheritValue={palette?.brand?.primary || '#198754'}
                onChange={(c) => updateRowStyling({ bgType: c === 'inherit' ? 'theme' : 'custom', bgColor: c })}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Text Color</span>
              <ColorPickerPopover
                value={resolvedRow.styling?.textColor || '#ffffff'}
                onChange={(c) => updateRowStyling({ textColor: c })}
              />
            </div>
            <div>
              <RailFieldLabel label="Bar Height" valueLabel={`${resolvedRow.layout?.height ?? 38}px`} />
              <input
                type="range"
                min={28}
                max={64}
                value={resolvedRow.layout?.height ?? 38}
                onChange={(e) => updateRowLayout({ height: Number(e.target.value) })}
                style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
              />
            </div>
          </RailCollapsibleSection>
        </>
      );
    }

    // Header Navbar OR Custom Section (Device-Aware)
    const isPrimary = resolvedRow.type === 'primary-nav';
    const currentVariantKey =
      activeDevice === 'mobile'
        ? (resolvedRow.layout?.mobileVariantId || resolvedRow.layout?.variantId || 'centered-logo')
        : activeDevice === 'tablet'
        ? (resolvedRow.layout?.tabletVariantId || resolvedRow.layout?.variantId || 'standard')
        : (resolvedRow.layout?.desktopVariantId || resolvedRow.layout?.variantId || 'standard');

    const currentHeightVal =
      activeDevice === 'mobile'
        ? (resolvedRow.layout?.mobileHeight ?? 56)
        : activeDevice === 'tablet'
        ? (resolvedRow.layout?.tabletHeight ?? 62)
        : (resolvedRow.layout?.desktopHeight ?? resolvedRow.layout?.height ?? 68);

    const currentPadX =
      activeDevice === 'mobile'
        ? (resolvedRow.layout?.mobilePaddingX ?? 12)
        : activeDevice === 'tablet'
        ? (resolvedRow.layout?.tabletPaddingX ?? 20)
        : (resolvedRow.layout?.desktopPaddingX ?? resolvedRow.layout?.paddingX ?? 24);

    const currentIconGap =
      activeDevice === 'mobile'
        ? (resolvedRow.layout?.mobileIconGap ?? 4)
        : (resolvedRow.layout?.iconGap ?? 6);

    const currentContainer =
      activeDevice === 'mobile'
        ? (resolvedRow.layout?.mobileContainer || resolvedRow.layout?.container || 'full')
        : activeDevice === 'tablet'
        ? (resolvedRow.layout?.tabletContainer || resolvedRow.layout?.container || 'constrained')
        : (resolvedRow.layout?.desktopContainer || resolvedRow.layout?.container || 'constrained');

    if (resolvedRow.type === 'custom-section') {
      const codeEl =
        resolvedRow.elements.find((e) => e.type === 'custom-html') ||
        resolvedRow.elements[0];
      const cp = codeEl?.props || {};
      const updateCodeProps = (patch: Record<string, any>) => {
        if (codeEl) {
          updateElProps(patch, codeEl);
        } else {
          updateHeaderRow(resolvedRow.id, {
            elements: [
              {
                id: `${resolvedRow.id}-code`,
                type: 'custom-html',
                name: 'Custom HTML & CSS',
                zone: 'center',
                isVisible: true,
                props: { html: '', css: '', ...patch },
              },
            ],
          });
        }
      };

      return (
        <>
          <RailCollapsibleSection title="Section Identity">
            <div>
              <RailFieldLabel label="Section Name" />
              <input
                type="text"
                style={railInputStyle}
                value={resolvedRow.name}
                onChange={(e) => updateHeaderRow(resolvedRow.id, { name: e.target.value })}
              />
            </div>
          </RailCollapsibleSection>

          <RailCollapsibleSection title="Custom HTML + CSS Code">
            <div>
              <RailFieldLabel label="HTML Markup" />
              <textarea
                rows={7}
                spellCheck={false}
                style={{
                  ...railInputStyle,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  fontSize: '11.5px',
                  lineHeight: 1.5,
                  resize: 'vertical',
                }}
                placeholder="<div class='custom-banner'>Your HTML here...</div>"
                value={cp.html ?? ''}
                onChange={(e) => updateCodeProps({ html: e.target.value })}
              />
            </div>
            <div>
              <RailFieldLabel label="Scoped Custom CSS" />
              <textarea
                rows={7}
                spellCheck={false}
                style={{
                  ...railInputStyle,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  fontSize: '11.5px',
                  lineHeight: 1.5,
                  resize: 'vertical',
                }}
                placeholder=".custom-banner { padding: 8px 16px; text-align: center; }"
                value={cp.css ?? ''}
                onChange={(e) => updateCodeProps({ css: e.target.value })}
              />
            </div>
          </RailCollapsibleSection>

          <RailCollapsibleSection title="Layout & Surface">
            <div>
              <RailFieldLabel label="Container Width" />
              <RailSegmented
                value={resolvedRow.layout?.container || 'constrained'}
                onChange={(v) => updateRowLayout({ container: v })}
                options={[
                  { label: 'Constrained', value: 'constrained' },
                  { label: 'Boxed', value: 'boxed' },
                  { label: 'Full', value: 'full' },
                ]}
              />
            </div>
            <div>
              <RailFieldLabel label="Vertical Padding" valueLabel={`${resolvedRow.layout?.paddingY ?? 8}px`} />
              <input
                type="range"
                min={0}
                max={48}
                value={resolvedRow.layout?.paddingY ?? 8}
                onChange={(e) => updateRowLayout({ paddingY: Number(e.target.value) })}
                style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Background Color</span>
              <ColorPickerPopover
                value={resolvedRow.styling?.bgColor || 'inherit'}
                allowInherit
                inheritValue="#ffffff"
                onChange={(c) =>
                  c === 'inherit'
                    ? updateRowStyling({ bgType: 'theme', bgColor: 'inherit' })
                    : updateRowStyling({ bgType: 'custom', bgColor: c })
                }
              />
            </div>
            <RailToggleRow
              label="Show Bottom Border"
              checked={resolvedRow.styling?.borderBottom !== false}
              onChange={(v) => updateRowStyling({ borderBottom: v })}
            />
            {resolvedRow.styling?.borderBottom !== false && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Border Color</span>
                <ColorPickerPopover
                  value={resolvedRow.styling?.borderColor || '#e2e8f0'}
                  allowInherit
                  inheritValue={palette?.border?.border || '#e2e8f0'}
                  onChange={(c) =>
                    updateRowStyling({
                      borderColor: c === 'inherit' ? (palette?.border?.border || '#e2e8f0') : c,
                    })
                  }
                />
              </div>
            )}
          </RailCollapsibleSection>

          <RailCollapsibleSection title="Device Visibility" defaultOpen={false}>
            <RailToggleRow
              label="Show on Desktop"
              checked={resolvedRow.responsive?.showOnDesktop !== false}
              onChange={(v) =>
                updateHeaderRow(resolvedRow.id, {
                  responsive: { ...resolvedRow.responsive, showOnDesktop: v },
                })
              }
            />
            <RailToggleRow
              label="Show on Tablet"
              checked={resolvedRow.responsive?.showOnTablet !== false}
              onChange={(v) =>
                updateHeaderRow(resolvedRow.id, {
                  responsive: { ...resolvedRow.responsive, showOnTablet: v },
                })
              }
            />
            <RailToggleRow
              label="Show on Mobile"
              checked={resolvedRow.responsive?.showOnMobile !== false}
              onChange={(v) =>
                updateHeaderRow(resolvedRow.id, {
                  responsive: { ...resolvedRow.responsive, showOnMobile: v },
                })
              }
            />
          </RailCollapsibleSection>
        </>
      );
    }

    return (
      <>
        {!isPrimary && (
          <RailCollapsibleSection title="Section Identity">
            <div>
              <RailFieldLabel label="Section Name" />
              <input
                type="text"
                style={railInputStyle}
                value={resolvedRow.name}
                onChange={(e) => updateHeaderRow(resolvedRow.id, { name: e.target.value })}
              />
            </div>
          </RailCollapsibleSection>
        )}

        <RailCollapsibleSection title="Layout & Behavior">
          {isPrimary && (
            <>
              <div>
                <RailFieldLabel label="Header Variant Style" />
                {activeDevice === 'mobile' ? (
                  <RailSegmented
                    value={currentVariantKey}
                    onChange={(v) => updateRowLayout({ mobileVariantId: v })}
                    options={[
                      { label: 'Centered', value: 'centered-logo' },
                      { label: 'Standard', value: 'standard' },
                      { label: 'Compact', value: 'compact' },
                    ]}
                  />
                ) : (
                  <RailSegmented
                    value={currentVariantKey}
                    onChange={(v) => {
                      const nextOverlay =
                        v === 'transparent'
                          ? true
                          : v === 'side-rail'
                          ? false
                          : Boolean(resolvedRow.layout?.overlayHero);
                      if (activeDevice === 'tablet') {
                        updateRowLayout({ tabletVariantId: v, overlayHero: nextOverlay });
                      } else {
                        updateRowLayout({ desktopVariantId: v, variantId: v, overlayHero: nextOverlay });
                      }
                    }}
                    options={[
                      { label: 'Standard', value: 'standard' },
                      { label: 'Floating', value: 'floating' },
                      { label: 'Transparent', value: 'transparent' },
                      { label: 'Rail', value: 'side-rail' },
                    ]}
                  />
                )}
              </div>

              {/* Transparent / Hero Overlay Controls */}
              {activeDevice !== 'mobile' && currentVariantKey !== 'side-rail' && (
                <RailToggleRow
                  label="Overlay Behind Top Hero"
                  checked={currentVariantKey === 'transparent' ? true : Boolean(resolvedRow.layout?.overlayHero)}
                  onChange={(v) => {
                    if (!v && currentVariantKey === 'transparent') {
                      if (activeDevice === 'tablet') {
                        updateRowLayout({ tabletVariantId: 'standard', overlayHero: false });
                      } else {
                        updateRowLayout({ desktopVariantId: 'standard', variantId: 'standard', overlayHero: false });
                      }
                    } else {
                      updateRowLayout({ overlayHero: v });
                    }
                  }}
                />
              )}

              <RailToggleRow
                label="Sticky Header on Scroll"
                checked={headerSettings.stickyHeader !== false}
                onChange={(v) => updateHeaderSettings({ stickyHeader: v, scrollBehavior: v ? 'sticky' : 'static' })}
              />

              {/* Floating Pill Geometry (shown when Variant = Floating OR Float on Scroll is ON) */}
              {activeDevice !== 'mobile' &&
                currentVariantKey !== 'side-rail' &&
                (currentVariantKey === 'floating' || Boolean(resolvedRow.styling?.floatOnScroll)) && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                      padding: '12px',
                      borderRadius: '8px',
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                    }}
                  >
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Floating Spacing
                    </span>
                    <div>
                      <RailFieldLabel
                        label="Top Padding"
                        valueLabel={`${resolvedRow.styling?.floatingTopOffset ?? 16}px`}
                      />
                      <input
                        type="range"
                        min={4}
                        max={48}
                        value={resolvedRow.styling?.floatingTopOffset ?? 16}
                        onChange={(e) => updateRowStyling({ floatingTopOffset: Number(e.target.value) })}
                        style={{ width: '100%', accentColor: '#2563eb' }}
                      />
                    </div>
                    <div>
                      <RailFieldLabel
                        label="Side Inset"
                        valueLabel={`${resolvedRow.styling?.floatingSideInset ?? 20}px`}
                      />
                      <input
                        type="range"
                        min={0}
                        max={64}
                        value={resolvedRow.styling?.floatingSideInset ?? 20}
                        onChange={(e) => updateRowStyling({ floatingSideInset: Number(e.target.value) })}
                        style={{ width: '100%', accentColor: '#2563eb' }}
                      />
                    </div>
                    <div>
                      <RailFieldLabel label="Corner Shape" />
                      <RailSegmented
                        value={String(resolvedRow.styling?.floatingRadius ?? 9999)}
                        onChange={(v) => updateRowStyling({ floatingRadius: Number(v) })}
                        options={[
                          { label: 'Rounded', value: '16' },
                          { label: 'Soft', value: '24' },
                          { label: 'Pill', value: '9999' },
                        ]}
                      />
                    </div>
                  </div>
                )}

              {/* Scroll Behavior Controls: Shrink on Scroll, Float on Scroll, Preview & Appearance */}
              {currentVariantKey !== 'side-rail' &&
                (headerSettings.stickyHeader !== false ||
                  currentVariantKey === 'transparent' ||
                  Boolean(resolvedRow.layout?.overlayHero)) && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', paddingTop: '4px' }}>
                    {headerSettings.stickyHeader !== false && (
                      <>
                        <RailToggleRow
                          label="Shrink on Scroll"
                          description="Compress header height smoothly when scrolling"
                          checked={Boolean(resolvedRow.styling?.shrinkOnScroll ?? headerSettings.shrinkOnScroll)}
                          onChange={(v) => {
                            updateRowStyling({ shrinkOnScroll: v });
                            updateHeaderSettings({ shrinkOnScroll: v });
                          }}
                        />
                        {Boolean(resolvedRow.styling?.shrinkOnScroll ?? headerSettings.shrinkOnScroll) && (
                          <div>
                            <RailFieldLabel
                              label="Scrolled Height"
                              valueLabel={`${resolvedRow.styling?.scrolledHeight ?? headerSettings.scrolledHeight ?? 52}px`}
                            />
                            <input
                              type="range"
                              min={38}
                              max={96}
                              value={resolvedRow.styling?.scrolledHeight ?? headerSettings.scrolledHeight ?? 52}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                updateRowStyling({ scrolledHeight: val });
                                updateHeaderSettings({ scrolledHeight: val });
                              }}
                              style={{ width: '100%', accentColor: '#2563eb' }}
                            />
                          </div>
                        )}
                        {activeDevice !== 'mobile' && currentVariantKey !== 'floating' && (
                          <RailToggleRow
                            label="Float on Scroll"
                            description="Transform into a floating pill header while scrolling"
                            checked={Boolean(resolvedRow.styling?.floatOnScroll)}
                            onChange={(v) => updateRowStyling({ floatOnScroll: v })}
                          />
                        )}
                      </>
                    )}

                    <RailToggleRow
                      label="Preview Scrolled State"
                      description="Preview scrolled height, float, blur, border & shadow"
                      checked={Boolean(resolvedRow.styling?.previewScrolled)}
                      onChange={(v) => updateRowStyling({ previewScrolled: v })}
                    />

                    {(currentVariantKey === 'transparent' || Boolean(resolvedRow.layout?.overlayHero)) && activeDevice !== 'mobile' && (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Overlay Text &amp; Icons</span>
                        <ColorPickerPopover
                          value={resolvedRow.styling?.overlayTextColor || 'inherit'}
                          allowInherit
                          inheritValue={resolvedRow.styling?.textColor || '#0f172a'}
                          onChange={(c) => updateRowStyling({ overlayTextColor: c === 'inherit' ? '' : c })}
                        />
                      </div>
                    )}

                    <div>
                      <RailFieldLabel label="On Scroll Appearance" />
                      <RailSegmented
                        value={resolvedRow.styling?.transparentScrollBehavior || 'blur'}
                        onChange={(v) => updateRowStyling({ transparentScrollBehavior: v })}
                        options={[
                          { label: 'Blur', value: 'blur' },
                          { label: 'Solid', value: 'solid' },
                          { label: 'Transparent', value: 'transparent' },
                        ]}
                      />
                    </div>
                    {(resolvedRow.styling?.transparentScrollBehavior || 'blur') === 'blur' && (
                      <div>
                        <RailFieldLabel label="Blur Strength" valueLabel={`${resolvedRow.styling?.scrolledBlurPx ?? 16}px`} />
                        <input
                          type="range"
                          min={4}
                          max={32}
                          value={resolvedRow.styling?.scrolledBlurPx ?? 16}
                          onChange={(e) => updateRowStyling({ scrolledBlurPx: Number(e.target.value) })}
                          style={{ width: '100%', accentColor: '#2563eb' }}
                        />
                      </div>
                    )}
                    {(resolvedRow.styling?.transparentScrollBehavior || 'blur') !== 'transparent' && (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Scrolled Background</span>
                          <ColorPickerPopover
                            value={resolvedRow.styling?.scrolledBgColor || 'inherit'}
                            allowInherit
                            inheritValue={
                              (resolvedRow.styling?.transparentScrollBehavior || 'blur') === 'solid'
                                ? '#ffffff'
                                : 'rgba(255, 255, 255, 0.82)'
                            }
                            onChange={(c) => updateRowStyling({ scrolledBgColor: c === 'inherit' ? '' : c })}
                          />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Scrolled Text & Icons</span>
                          <ColorPickerPopover
                            value={resolvedRow.styling?.scrolledTextColor || 'inherit'}
                            allowInherit
                            inheritValue={resolvedRow.styling?.textColor || '#0f172a'}
                            onChange={(c) => updateRowStyling({ scrolledTextColor: c === 'inherit' ? '' : c })}
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}

              {/* Navigation Position hidden on Mobile because Navigation lives in Menubar Drawer */}
              {activeDevice !== 'mobile' && (
                <div>
                  <RailFieldLabel label="Navigation Position" />
                  <RailSegmented
                    value={resolvedRow.layout?.navPlacement === 'below' ? 'below' : 'inline'}
                    onChange={(v) => updateRowLayout({ navPlacement: v })}
                    options={[
                      { label: 'Inside Navbar', value: 'inline' },
                      { label: 'Below Navbar', value: 'below' },
                    ]}
                  />
                </div>
              )}
            </>
          )}

          <div>
            <RailFieldLabel label="Container Width" />
            <RailSegmented
              value={currentContainer}
              onChange={(v) =>
                updateRowLayout(
                  activeDevice === 'mobile'
                    ? { mobileContainer: v }
                    : activeDevice === 'tablet'
                    ? { tabletContainer: v }
                    : { desktopContainer: v, container: v },
                )
              }
              options={[
                { label: 'Constrained', value: 'constrained' },
                { label: 'Boxed', value: 'boxed' },
                { label: 'Full', value: 'full' },
              ]}
            />
          </div>

          <div>
            <RailFieldLabel label="Height" valueLabel={`${currentHeightVal}px`} />
            <input
              type="range"
              min={38}
              max={120}
              value={currentHeightVal}
              onChange={(e) => {
                const val = Number(e.target.value);
                updateRowLayout(
                  activeDevice === 'mobile'
                    ? { mobileHeight: val }
                    : activeDevice === 'tablet'
                    ? { tabletHeight: val }
                    : { desktopHeight: val, height: val },
                );
              }}
              style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
            />
          </div>

          <div>
            <RailFieldLabel label="Side Padding" valueLabel={`${currentPadX}px`} />
            <input
              type="range"
              min={0}
              max={56}
              value={currentPadX}
              onChange={(e) => {
                const val = Number(e.target.value);
                updateRowLayout(
                  activeDevice === 'mobile'
                    ? { mobilePaddingX: val }
                    : activeDevice === 'tablet'
                    ? { tabletPaddingX: val }
                    : { desktopPaddingX: val, paddingX: val },
                );
              }}
              style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
            />
          </div>

          <div>
            <RailFieldLabel label="Icon Action Spacing" valueLabel={`${currentIconGap}px`} />
            <input
              type="range"
              min={0}
              max={24}
              value={currentIconGap}
              onChange={(e) => {
                const val = Number(e.target.value);
                updateRowLayout(activeDevice === 'mobile' ? { mobileIconGap: val } : { iconGap: val });
              }}
              style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
            />
          </div>
        </RailCollapsibleSection>

        <RailCollapsibleSection title="Colors & Surface">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Background Color</span>
            <ColorPickerPopover
              value={resolvedRow.styling?.bgColor || '#ffffff'}
              allowInherit
              inheritValue={palette?.background?.surface || '#ffffff'}
              onChange={(c) =>
                updateRowStyling({
                  bgType: c === 'inherit' ? 'theme' : 'custom',
                  bgColor: c === 'inherit' ? (palette?.background?.surface || '#ffffff') : c,
                })
              }
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Text & Icon Color</span>
            <ColorPickerPopover
              value={resolvedRow.styling?.textColor || '#0f172a'}
              allowInherit
              inheritValue={palette?.text?.heading || '#0f172a'}
              onChange={(c) =>
                updateRowStyling({
                  textColor: c === 'inherit' ? (palette?.text?.heading || '#0f172a') : c,
                })
              }
            />
          </div>
          <RailToggleRow
            label="Show Bottom Border"
            checked={resolvedRow.styling?.borderBottom !== false}
            onChange={(v) => updateRowStyling({ borderBottom: v })}
          />
          {resolvedRow.styling?.borderBottom !== false && (
            <>
              <div>
                <RailFieldLabel
                  label="Border Thickness"
                  valueLabel={`${resolvedRow.styling?.borderBottomWidth ?? 1}px`}
                />
                <input
                  type="range"
                  min={1}
                  max={6}
                  step={1}
                  value={resolvedRow.styling?.borderBottomWidth ?? 1}
                  onChange={(e) => updateRowStyling({ borderBottomWidth: Number(e.target.value) })}
                  style={{ width: '100%', accentColor: EDITOR_CHROME_COLORS.accent }}
                />
              </div>
              <div>
                <RailFieldLabel label="Border Style" />
                <RailSegmented
                  value={resolvedRow.styling?.borderBottomStyle || 'solid'}
                  onChange={(v) => updateRowStyling({ borderBottomStyle: v })}
                  options={[
                    { label: 'Solid', value: 'solid' },
                    { label: 'Dashed', value: 'dashed' },
                    { label: 'Dotted', value: 'dotted' },
                  ]}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Border Color</span>
                <ColorPickerPopover
                  value={resolvedRow.styling?.borderColor || '#e2e8f0'}
                  allowInherit
                  inheritValue={palette?.border?.border || '#e2e8f0'}
                  onChange={(c) =>
                    updateRowStyling({
                      borderColor: c === 'inherit' ? (palette?.border?.border || '#e2e8f0') : c,
                    })
                  }
                />
              </div>
            </>
          )}
          <div>
            <RailFieldLabel label="Box Shadow" />
            <RailSegmented
              value={resolvedRow.styling?.shadow || 'none'}
              onChange={(v) => updateRowStyling({ shadow: v })}
              options={[
                { label: 'None', value: 'none' },
                { label: 'Soft', value: 'soft' },
                { label: 'Medium', value: 'medium' },
                { label: 'Strong', value: 'strong' },
              ]}
            />
          </div>
          {(headerSettings.stickyHeader !== false || Boolean(resolvedRow.layout?.overlayHero)) && (
            <>
              <RailToggleRow
                label="Scrolled Bottom Border"
                description="Show border when page is scrolled"
                checked={resolvedRow.styling?.scrolledBorderBottom !== false}
                onChange={(v) => updateRowStyling({ scrolledBorderBottom: v })}
              />
              {resolvedRow.styling?.scrolledBorderBottom !== false && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>Scrolled Border Color</span>
                  <ColorPickerPopover
                    value={resolvedRow.styling?.scrolledBorderColor || 'inherit'}
                    allowInherit
                    inheritValue={resolvedRow.styling?.borderColor || palette?.border?.border || '#e2e8f0'}
                    onChange={(c) => updateRowStyling({ scrolledBorderColor: c === 'inherit' ? '' : c })}
                  />
                </div>
              )}
              <div>
                <RailFieldLabel label="Scrolled Box Shadow" />
                <RailSegmented
                  value={resolvedRow.styling?.scrolledShadow || 'soft'}
                  onChange={(v) => updateRowStyling({ scrolledShadow: v })}
                  options={[
                    { label: 'None', value: 'none' },
                    { label: 'Soft', value: 'soft' },
                    { label: 'Medium', value: 'medium' },
                    { label: 'Strong', value: 'strong' },
                  ]}
                />
              </div>
            </>
          )}
        </RailCollapsibleSection>

        <RailCollapsibleSection title="Device Visibility" defaultOpen={false}>
          <RailToggleRow
            label="Show on Desktop"
            checked={resolvedRow.responsive?.showOnDesktop !== false}
            onChange={(v) =>
              updateHeaderRow(resolvedRow.id, {
                responsive: { ...resolvedRow.responsive, showOnDesktop: v },
              })
            }
          />
          <RailToggleRow
            label="Show on Tablet"
            checked={resolvedRow.responsive?.showOnTablet !== false}
            onChange={(v) =>
              updateHeaderRow(resolvedRow.id, {
                responsive: { ...resolvedRow.responsive, showOnTablet: v },
              })
            }
          />
          <RailToggleRow
            label="Show on Mobile"
            checked={resolvedRow.responsive?.showOnMobile !== false}
            onChange={(v) =>
              updateHeaderRow(resolvedRow.id, {
                responsive: { ...resolvedRow.responsive, showOnMobile: v },
              })
            }
          />
        </RailCollapsibleSection>
      </>
    );
  };

  const canDeleteSelectedEl = Boolean(selectedElement && !selectedElement.isLocked);
  const canDeleteSelectedRow = !resolvedRow.isLocked && resolvedRow.type !== 'primary-nav';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%', overflow: 'hidden', position: 'relative' }}>
      {/* PDP-Matched Minimal Top Header: Collapse Chevron on Left + Selected Item Name Only */}
      <div className={styles.panelHeader}>
        <div className={styles.phLeft}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onClose}
            title="Close Inspector"
          >
            <ChevronRight size={20} className={styles.backIcon} />
          </button>
          {selectedElement && (
            <button
              type="button"
              className={styles.iconBtn}
              onClick={() =>
                selectedElement.type === 'menubar-search' && rawMenubarEl
                  ? selectTarget({
                      type: 'element',
                      editorType: 'header',
                      rowId: resolvedRow.id,
                      elementId: rawMenubarEl.id,
                      elementType: 'menubar',
                    })
                  : selectTarget({ type: 'row', editorType: 'header', rowId: resolvedRow.id })
              }
              title={
                selectedElement.type === 'menubar-search'
                  ? 'Back to Menubar'
                  : `Back to ${resolvedRow.name}`
              }
              style={{ marginRight: '2px' }}
            >
              <ArrowLeft size={15} />
            </button>
          )}
          <h3 className={styles.fw600} style={{ margin: 0, fontSize: '15px', color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {selectedElement ? selectedElement.name : resolvedRow.name}
          </h3>
        </div>
      </div>

      {/* Sticky Top Links / Styles Tabs for Navigation Block */}
      {selectedElement &&
        (selectedElement.type === 'navigation' ||
          selectedElement.type === 'navigation-menu' ||
          selectedElement.type === 'primary-nav') && (
          <div
            style={{
              flexShrink: 0,
              padding: '10px 18px 12px',
              backgroundColor: '#ffffff',
              borderBottom: '1px solid #f1f5f9',
              zIndex: 5,
            }}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                borderRadius: '8px',
                backgroundColor: '#f1f5f9',
                padding: '3px',
                gap: '3px',
              }}
            >
              {[
                {
                  id: 'links',
                  label: 'Links',
                  count: Array.isArray(selectedElement.props?.links)
                    ? selectedElement.props.links.length
                    : 0,
                },
                { id: 'styles', label: 'Styles' },
              ].map((t) => {
                const active = navTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setNavTab(t.id as 'links' | 'styles')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      padding: '7px 10px',
                      borderRadius: '6px',
                      border: 'none',
                      backgroundColor: active ? '#ffffff' : 'transparent',
                      color: active ? '#2563eb' : '#64748b',
                      fontSize: '12.5px',
                      fontWeight: active ? 600 : 500,
                      cursor: 'pointer',
                      boxShadow: active ? '0 1px 3px rgba(15, 23, 42, 0.08)' : 'none',
                      transition: 'all 0.14s ease',
                    }}
                  >
                    <span>{t.label}</span>
                    {typeof t.count === 'number' && (
                      <span
                        style={{
                          fontSize: '10.5px',
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: '999px',
                          backgroundColor: active ? '#eff6ff' : '#e2e8f0',
                          color: active ? '#1d4ed8' : '#475569',
                          lineHeight: 1.3,
                        }}
                      >
                        {t.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

      {/* Continuous Vertical Stream Matching PDP Right Rail */}
      <div ref={propScrollRef} className={styles.propContent} style={{ padding: '20px 18px', overflowY: 'auto', flex: 1, position: 'relative' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Clean PDP-Style Segmented Device Switcher (Row Scope Only) */}
          {!selectedElement && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b', lineHeight: 1.3 }}>Device View</span>
              <div style={{ display: 'flex', gap: '4px', background: '#f1f5f9', padding: '3px', borderRadius: '6px' }}>
                {[
                  { id: 'desktop', icon: Monitor, label: 'Desktop' },
                  { id: 'tablet', icon: Tablet, label: 'Tablet' },
                  { id: 'mobile', icon: Smartphone, label: 'Mobile' },
                ].map(({ id, icon: Icon, label }) => {
                  const active = activeDevice === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setDevice(id as any)}
                      style={{
                        flex: 1,
                        padding: '6px 8px',
                        borderRadius: '4px',
                        border: 'none',
                        backgroundColor: active ? '#ffffff' : 'transparent',
                        color: active ? '#2563eb' : '#64748b',
                        boxShadow: active ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                        fontSize: '12px',
                        fontWeight: active ? 600 : 500,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '5px',
                        cursor: 'pointer',
                        transition: 'all 0.12s ease',
                      }}
                    >
                      <Icon size={13} />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {selectedElement ? renderElementInspector(selectedElement) : renderRowInspector()}

          {/* Custom CSS Editor (Row & Header Navbar scope) */}
          {!selectedElement && (
            <RailCollapsibleSection title="Custom CSS">
              <textarea
                rows={4}
                placeholder={`/* Scope styles to this header */\nheader { letter-spacing: 0.01em; }`}
                value={resolvedRow.styling?.customCss || ''}
                onChange={(e) => updateRowStyling({ customCss: e.target.value })}
                style={{
                  ...railInputStyle,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                  fontSize: '12px',
                  lineHeight: 1.5,
                  minHeight: '92px',
                  resize: 'vertical',
                }}
              />
            </RailCollapsibleSection>
          )}

          {/* Inline bottom Delete ONLY (no sticky bar; never show Delete/Hide for Header Navbar) */}
          {selectedElement && canDeleteSelectedEl && (
            <div style={{ marginTop: '6px', paddingTop: '14px', borderTop: '1px solid #f1f5f9' }}>
              <button
                type="button"
                onClick={() => {
                  if (isMenubarVirtualChild && rawMenubarEl) {
                    const mp = rawMenubarEl.props || {};
                    const removed: string[] = Array.isArray(mp.removedDrawerItems) ? mp.removedDrawerItems : [];
                    const toggleKey = menubarVirtualMeta[selectedElement.id]?.toggleKey;
                    const nextRemoved = removed.includes(selectedElement.id)
                      ? removed
                      : [...removed, selectedElement.id];
                    updateElProps(
                      {
                        ...(toggleKey ? { [toggleKey]: false } : {}),
                        removedDrawerItems: nextRemoved,
                      },
                      rawMenubarEl,
                    );
                    selectTarget({
                      type: 'element',
                      editorType: 'header',
                      rowId: resolvedRow.id,
                      elementId: rawMenubarEl.id,
                      elementType: 'menubar',
                    });
                  } else {
                    deleteHeaderElement(resolvedRow.id, selectedElement.id);
                  }
                }}
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #fecaca',
                  background: '#fef2f2', color: '#dc2626', fontSize: '13px', fontWeight: 600, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                  transition: 'all 0.14s ease',
                }}
              >
                <Trash2 size={14} />
                <span>Delete Block</span>
              </button>
            </div>
          )}
          {!selectedElement && canDeleteSelectedRow && (
            <div style={{ paddingTop: '8px' }}>
              <button
                type="button"
                onClick={() => deleteHeaderRow(resolvedRow.id)}
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: '6px', border: 'none',
                  background: '#fee2e2', color: '#dc2626', fontSize: '13px', fontWeight: 600, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                }}
              >
                <Trash2 size={14} />
                <span>Delete Section</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Full-Height Slide-Over Overlay when editing an individual Navigation Link */}
      {editingLinkIdx !== null &&
        selectedElement &&
        (selectedElement.type === 'navigation' ||
          selectedElement.type === 'navigation-menu' ||
          selectedElement.type === 'primary-nav') &&
        renderNavLinkOverlay(selectedElement)}
    </div>
  );
};

export default HeaderUnifiedInspector;
