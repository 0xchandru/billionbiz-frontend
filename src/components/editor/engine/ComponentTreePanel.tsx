// ============================================================
// HEADER LEFT RAIL — BLOCK TREE PANEL (FOOTER EDITOR PARITY)
// Clean borderless expandable tree UI matching Footer Left Rail:
// - At rest: Chevron / Folder / Block Icon + Label only
// - Hover reveals Grip handle & contextual actions (NO dual arrow icon)
// - Drag-and-drop reordering within zones, across zones, and into slots
// - Inline "+ Add block" inside Left, Center, Right zones and Groups
// - Clean anchored inline "+ Add section" popover below items
// ============================================================

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Folder,
  Layers,
  Megaphone,
  Sparkles,
  Image,
  Menu,
  Search,
  ShoppingBag,
  User,
  Heart,
  MousePointerClick,
  Type,
  Globe,
  Share2,
  SeparatorVertical,
  MoveHorizontal,
  PanelLeftOpen,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  Lock,
  MoreVertical,
  Plus,
  Code,
} from 'lucide-react';
import { useEditorContextStore } from '../../../store/editorContextStore';
import { useLandingEditorStore } from '../../../store/landingEditorStore';
import type { HeaderElement, HeaderRow, HeaderRowType } from './types';
import {
  HEADER_BLOCK_CATALOG,
  HEADER_SECTION_CATALOG,
  migrateHeaderRowBlocks,
} from './headerBlocks';
import {
  FloatingAddPicker,
  type FloatingAddPickerItem,
} from '../ui/FloatingAddPicker';
import {
  EDITOR_CHROME_COLORS,
  RailBlockRow,
  RailDashedAddButton,
} from '../ui/EditorRailPrimitives';
import { scrollPreviewToHeaderSection } from '../utils/previewScroll';

const getElementIcon = (type: string) => {
  switch (type) {
    case 'group':
      return Folder;
    case 'logo':
      return Image;
    case 'navigation':
    case 'navigation-menu':
    case 'primary-nav':
    case 'menubar-nav':
      return Menu;
    case 'search':
    case 'menubar-search':
      return Search;
    case 'icon-cart':
    case 'cart':
      return ShoppingBag;
    case 'icon-account':
    case 'account':
    case 'menubar-account':
      return User;
    case 'icon-wishlist':
    case 'wishlist':
    case 'menubar-wishlist':
      return Heart;
    case 'icon-custom':
    case 'menubar-promo':
      return Sparkles;
    case 'cta':
    case 'menubar-cta':
      return MousePointerClick;
    case 'menu':
      return PanelLeftOpen;
    case 'text':
    case 'promo-text':
      return Type;
    case 'localization':
      return Globe;
    case 'social-links':
      return Share2;
    case 'divider':
      return SeparatorVertical;
    case 'spacer':
      return MoveHorizontal;
    case 'custom-html':
      return Code;
    default:
      return Layers;
  }
};

const getRowIcon = (type: HeaderRowType) => {
  if (type === 'announcement') return Megaphone;
  if (type === 'primary-nav') return Folder;
  if (type === 'custom-section' || type === 'custom-row') return Code;
  return Layers;
};

interface DropSlotLineProps {
  visible: boolean;
  isDragOver: boolean;
  indentPx?: number;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onInsertClick?: () => void;
}

const HeaderDropLine: React.FC<DropSlotLineProps> = ({
  visible,
  isDragOver,
  indentPx = 22,
  onDragOver,
  onDragLeave,
  onDrop,
  onInsertClick,
}) => {
  const [hovered, setHovered] = useState(false);
  const active = isDragOver || hovered;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onClick={(e) => {
        if (onInsertClick) {
          e.stopPropagation();
          onInsertClick();
        }
      }}
      style={{
        height: active ? '14px' : visible ? '10px' : '6px',
        margin: '-2px 0',
        paddingLeft: `${indentPx}px`,
        paddingRight: '8px',
        display: 'flex',
        alignItems: 'center',
        cursor: isDragOver ? 'copy' : onInsertClick ? 'pointer' : 'default',
        position: 'relative',
        transition: 'all 0.1s ease',
      }}
    >
      <div
        style={{
          width: '100%',
          height: active ? '2px' : '0px',
          backgroundColor: active ? '#2563eb' : 'transparent',
          borderRadius: '2px',
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {isDragOver && (
          <span
            style={{
              position: 'absolute',
              backgroundColor: '#2563eb',
              color: '#ffffff',
              fontSize: '9.5px',
              fontWeight: 700,
              padding: '1px 7px',
              borderRadius: '999px',
              pointerEvents: 'none',
            }}
          >
            Drop here
          </span>
        )}
        {!isDragOver && hovered && onInsertClick && (
          <span
            style={{
              position: 'absolute',
              backgroundColor: '#2563eb',
              color: '#ffffff',
              fontSize: '9.5px',
              fontWeight: 700,
              padding: '1px 7px',
              borderRadius: '999px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              pointerEvents: 'none',
            }}
          >
            <Plus size={9} /> Add
          </span>
        )}
      </div>
    </div>
  );
};

export const ComponentTreePanel: React.FC<{ editorType?: 'header' | 'footer' }> = () => {
  const {
    headerRows,
    selectedTarget,
    selectTarget,
    toggleHeaderRowVisibility,
    duplicateHeaderRow,
    deleteHeaderRow,
    addHeaderRow,
    addHeaderElement,
    updateHeaderElement,
    toggleHeaderElementVisibility,
    duplicateHeaderElement,
    deleteHeaderElement,
    moveHeaderElementZone,
  } = useEditorContextStore();

  const { device, isRightSidebarOpen, setRightSidebarOpen } = useLandingEditorStore();
  const activeDevice = (device === 'tablet' || device === 'mobile' ? device : 'desktop') as 'desktop' | 'tablet' | 'mobile';

  const normalizedRows = useMemo(
    () =>
      (headerRows || [])
        .filter(
          (r) =>
            r.type === 'announcement' ||
            r.type === 'primary-nav' ||
            r.type === 'custom-section' ||
            r.type === 'custom-row' ||
            r.type === 'header-row' ||
            r.isVisible !== false,
        )
        .map(migrateHeaderRowBlocks),
    [headerRows],
  );

  const [expandedRowIds, setExpandedRowIds] = useState<Record<string, boolean>>({});
  const [expandedZoneIds, setExpandedZoneIds] = useState<Record<string, boolean>>({});
  const [expandedGroupIds, setExpandedGroupIds] = useState<Record<string, boolean>>({});
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);
  const [openRowMenuId, setOpenRowMenuId] = useState<string | null>(null);
  const [floatingPicker, setFloatingPicker] = useState<{
    isOpen: boolean;
    mode: 'section' | 'block';
    scope: 'section' | 'zone' | 'group' | 'row' | 'menubar';
    rowId?: string;
    rowType?: HeaderRowType;
    zone?: 'left' | 'center' | 'right';
    parentGroupId?: string;
    targetLabel: string;
    anchorRect: DOMRect | null;
  }>({
    isOpen: false,
    mode: 'section',
    scope: 'section',
    targetLabel: 'Header',
    anchorRect: null,
  });
  const [dragState, setDragState] = useState<{ rowId: string; elementId: string } | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<string | null>(null);
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Auto-expand ancestor row, zone, and nested groups whenever a header block is selected (e.g. from preview click)
  useEffect(() => {
    if (
      (selectedTarget.type !== 'row' && selectedTarget.type !== 'element') ||
      selectedTarget.editorType !== 'header'
    ) {
      return;
    }
    const targetRowId = selectedTarget.rowId;
    if (!targetRowId) return;

    const row = normalizedRows.find((r) => r.id === targetRowId);
    if (!row) return;

    setExpandedRowIds((prev) => (prev[row.id] ? prev : { ...prev, [row.id]: true }));

    if (selectedTarget.type === 'row') {
      requestAnimationFrame(() => {
        rowRefs.current[row.id]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
      return;
    }

    if (selectedTarget.type === 'element') {
      const targetElId = selectedTarget.elementId;
      const targetElType = selectedTarget.elementType;

      // Menubar or any of its virtual drawer child blocks
      if (
        targetElType === 'menubar' ||
        targetElType?.startsWith('menubar-') ||
        targetElId === 'el-menubar' ||
        targetElId?.startsWith('el-menubar-')
      ) {
        setExpandedZoneIds((prev) => (prev.menubar ? prev : { ...prev, menubar: true }));
        return;
      }

      // Helper to recursively collect ancestor group IDs containing targetElId
      const findGroupAncestors = (elements: HeaderElement[], targetId: string, path: string[] = []): string[] | null => {
        for (const item of elements) {
          if (item.id === targetId) {
            return item.type === 'group' ? [...path, item.id] : path;
          }
          if (item.children?.length) {
            const nested = findGroupAncestors(item.children, targetId, [...path, item.id]);
            if (nested) return nested;
          }
        }
        return null;
      };

      const zones: Array<'left' | 'center' | 'right'> = ['left', 'center', 'right'];
      const arr = row.layout?.responsiveArrangement?.[activeDevice];
      for (const z of zones) {
        const zoneEls = arr
          ? (arr[z] || [])
              .map((key) =>
                row.elements.find((e) => e.id === key) ||
                row.elements.find((e) => e.type === key || (key === 'navigation' && e.type === 'navigation')),
              )
              .filter(Boolean) as HeaderElement[]
          : row.elements.filter((e) => (e.zone || 'right') === z);

        const groupPath = findGroupAncestors(zoneEls, targetElId);
        if (groupPath) {
          setExpandedZoneIds((prev) => (prev[z] ? prev : { ...prev, [z]: true }));
          if (groupPath.length > 0) {
            setExpandedGroupIds((prev) => {
              const next = { ...prev };
              let changed = false;
              for (const gid of groupPath) {
                if (!next[gid]) {
                  next[gid] = true;
                  changed = true;
                }
              }
              return changed ? next : prev;
            });
          }
          break;
        }
      }

      // Also handle top-level (non-primary) elements that might live directly inside a row
      const directGroupPath = findGroupAncestors(row.elements || [], targetElId);
      if (directGroupPath && directGroupPath.length > 0) {
        setExpandedGroupIds((prev) => {
          const next = { ...prev };
          let changed = false;
          for (const gid of directGroupPath) {
            if (!next[gid]) {
              next[gid] = true;
              changed = true;
            }
          }
          return changed ? next : prev;
        });
      }
    }
  }, [selectedTarget, normalizedRows, activeDevice]);

  const toggleRowExpand = (rowId: string) => {
    setExpandedRowIds((prev) => ({ ...prev, [rowId]: !(prev[rowId] ?? false) }));
  };

  const toggleZoneExpand = (zoneKey: string) => {
    setExpandedZoneIds((prev) => ({ ...prev, [zoneKey]: !(prev[zoneKey] ?? false) }));
  };

  const toggleGroupExpand = (groupId: string) => {
    setExpandedGroupIds((prev) => ({ ...prev, [groupId]: !(prev[groupId] ?? false) }));
  };

  const openRowSettings = (rowId: string) => {
    selectTarget({ type: 'row', editorType: 'header', rowId });
    setExpandedRowIds((prev) => (prev[rowId] ? prev : { ...prev, [rowId]: true }));
    setRightSidebarOpen(true);
  };

  const openElementSettings = (rowId: string, el: HeaderElement) => {
    selectTarget({
      type: 'element',
      editorType: 'header',
      rowId,
      elementId: el.id,
      elementType: el.type,
    });
    if (el.type === 'group') {
      setExpandedGroupIds((prev) => (prev[el.id] ? prev : { ...prev, [el.id]: true }));
    } else if (el.type === 'menubar') {
      setExpandedZoneIds((prev) => (prev.menubar ? prev : { ...prev, menubar: true }));
    }
    setRightSidebarOpen(true);
  };

  const getSlotElements = (row: HeaderRow, slot: 'left' | 'center' | 'right') => {
    const arr = row.layout?.responsiveArrangement?.[activeDevice];
    const flat = row.elements || [];
    if (!arr) {
      return flat.filter((el) => (el.zone || 'right') === slot);
    }
    const keys = arr[slot] || [];
    const matched: HeaderElement[] = [];
    for (const key of keys) {
      const found =
        flat.find((e) => e.id === key) ||
        flat.find((e) => e.type === key || (key === 'navigation' && e.type === 'navigation'));
      if (found && !matched.some((m) => m.id === found.id)) {
        matched.push(found);
      }
    }
    return matched;
  };

  const renderElementNode = (row: HeaderRow, el: HeaderElement, depth = 1): React.ReactNode => {
    const isSelected =
      isRightSidebarOpen &&
      selectedTarget.type === 'element' &&
      selectedTarget.rowId === row.id &&
      selectedTarget.elementId === el.id;
    const isGroup = el.type === 'group';
    const isExpanded = expandedGroupIds[el.id] ?? false;
    const IconComp = getElementIcon(el.type);
    const isHidden = el.isVisible === false;
    const isLockedEl = Boolean(el.isLocked);

    const badgeText =
      el.type === 'navigation' &&
      (row.layout?.navPlacement === 'below' || el.props?.placement === 'below') &&
      activeDevice !== 'mobile'
        ? 'Below'
        : undefined;

    return (
      <div key={el.id}>
        <RailBlockRow
          label={el.name}
          icon={<IconComp size={15} />}
          badge={badgeText}
          isSelected={isSelected}
          isHidden={isHidden}
          isLocked={isLockedEl}
          isGroup={isGroup}
          isExpanded={isExpanded}
          depth={depth}
          draggable={depth <= 2 && !isLockedEl}
          onDragStart={(e) => {
            if (depth > 2 || isLockedEl) return;
            e.stopPropagation();
            e.dataTransfer.setData('text/plain', el.id);
            e.dataTransfer.effectAllowed = 'move';
            setDragState({ rowId: row.id, elementId: el.id });
          }}
          onDragEnd={() => {
            setDragState(null);
            setDragOverSlot(null);
          }}
          onClick={() => {
            openElementSettings(row.id, el);
            scrollPreviewToHeaderSection(row.id);
          }}
          onToggleExpand={() => toggleGroupExpand(el.id)}
          onToggleVisibility={() => toggleHeaderElementVisibility(row.id, el.id)}
          onDuplicate={() => duplicateHeaderElement(row.id, el.id)}
          onDelete={!isLockedEl ? () => deleteHeaderElement(row.id, el.id) : undefined}
        />

        {/* Nested Children inside Group Container (matching Footer Image 2 tree) */}
        {isGroup && isExpanded && (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {(el.children || []).map((child) => renderElementNode(row, child, depth + 1))}
            <RailDashedAddButton
              compact
              variant="inline"
              indentPx={12 + (depth + 1) * 14}
              label="Add block"
              onClick={(e) => {
                e.stopPropagation();
                setFloatingPicker({
                  isOpen: true,
                  mode: 'block',
                  scope: 'group',
                  rowId: row.id,
                  rowType: row.type,
                  parentGroupId: el.id,
                  targetLabel: el.name,
                  anchorRect: (e.currentTarget as HTMLElement).getBoundingClientRect(),
                });
              }}
            />
          </div>
        )}
      </div>
    );
  };

  const renderPrimaryZones = (row: HeaderRow) => {
    const zones: Array<{ key: 'left' | 'center' | 'right'; label: string }> = [
      { key: 'left', label: 'Left' },
      { key: 'center', label: 'Center' },
      { key: 'right', label: 'Right' },
    ];
    const menubarEl = (row.elements || []).find((e) => e.type === 'menubar');
    const zoneLists = zones.map((z) => {
      const list = getSlotElements(row, z.key).filter((e) => e.type !== 'menubar');
      return { ...z, items: list };
    });

    const menubarSelected =
      Boolean(
        menubarEl &&
          isRightSidebarOpen &&
          selectedTarget.type === 'element' &&
          selectedTarget.rowId === row.id &&
          selectedTarget.elementId === menubarEl.id,
      );
    const menubarOpen = expandedZoneIds.menubar ?? false;
    const mp = menubarEl?.props || {};
    const removedDrawerItems: string[] = Array.isArray(mp.removedDrawerItems) ? mp.removedDrawerItems : [];
    // Dedicated independent Menubar items (completely decoupled from Header Navbar blocks!)
    const allMenubarChildItems: Array<HeaderElement & { toggleKey: string }> = menubarEl
      ? [
          {
            id: 'el-menubar-search',
            type: 'menubar-search',
            name: 'Search Bar',
            isVisible: mp.showSearchInDrawer !== false,
            isLocked: false,
            props: mp,
            toggleKey: 'showSearchInDrawer',
          },
          {
            id: 'el-menubar-nav',
            type: 'menubar-nav',
            name: 'Navigation',
            isVisible: mp.showNavInDrawer !== false,
            isLocked: false,
            props: mp,
            toggleKey: 'showNavInDrawer',
          },
          {
            id: 'el-menubar-promo',
            type: 'menubar-promo',
            name: 'Promo Banner',
            isVisible: Boolean(mp.showPromoInDrawer),
            isLocked: false,
            props: mp,
            toggleKey: 'showPromoInDrawer',
          },
          {
            id: 'el-menubar-account',
            type: 'menubar-account',
            name: 'Account',
            isVisible: mp.showAccountInDrawer !== false,
            isLocked: false,
            props: mp,
            toggleKey: 'showAccountInDrawer',
          },
          {
            id: 'el-menubar-wishlist',
            type: 'menubar-wishlist',
            name: 'Wishlist',
            isVisible: mp.showWishlistInDrawer !== false,
            isLocked: false,
            props: mp,
            toggleKey: 'showWishlistInDrawer',
          },
          {
            id: 'el-menubar-cta',
            type: 'menubar-cta',
            name: 'Button',
            isVisible: mp.showCtaInDrawer !== false,
            isLocked: false,
            props: mp,
            toggleKey: 'showCtaInDrawer',
          },
        ]
      : [];
    const menubarChildItems = allMenubarChildItems.filter((item) => !removedDrawerItems.includes(item.id));
    const deletedMenubarChildItems = allMenubarChildItems.filter((item) => removedDrawerItems.includes(item.id));

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
        {zoneLists.map((z) => {
          const zoneOpen = expandedZoneIds[z.key] ?? false;
          const zoneDropKey = `${row.id}:${z.key}:header`;

          return (
            <div key={z.key} style={{ display: 'flex', flexDirection: 'column' }}>
              {/* Zone Folder Row matching Footer Group item */}
              <div
                onClick={() => toggleZoneExpand(z.key)}
                onDragOver={(e) => {
                  if (!dragState || dragState.rowId !== row.id) return;
                  e.preventDefault();
                  e.stopPropagation();
                  setDragOverSlot(zoneDropKey);
                }}
                onDragLeave={() => setDragOverSlot(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (dragState && dragState.rowId === row.id) {
                    moveHeaderElementZone(row.id, dragState.elementId, z.key, z.items.length, activeDevice);
                  }
                  setDragState(null);
                  setDragOverSlot(null);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '6px 10px 6px 22px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  backgroundColor: dragOverSlot === zoneDropKey ? '#eff6ff' : 'transparent',
                  outline: dragOverSlot === zoneDropKey ? '1.5px dashed #2563eb' : 'none',
                }}
              >
                {zoneOpen ? (
                  <ChevronDown size={14} color="#64748b" />
                ) : (
                  <ChevronRight size={14} color="#64748b" />
                )}
                <Folder size={15} color="#64748b" />
                <span style={{ fontSize: '13px', fontWeight: 500, color: '#0f172a', flex: 1 }}>
                  {z.label}
                </span>
              </div>

              {zoneOpen && (
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <HeaderDropLine
                    visible={Boolean(dragState)}
                    isDragOver={dragOverSlot === `${row.id}:${z.key}:0`}
                    indentPx={38}
                    onDragOver={(e) => {
                      if (!dragState || dragState.rowId !== row.id) return;
                      e.preventDefault();
                      e.stopPropagation();
                      setDragOverSlot(`${row.id}:${z.key}:0`);
                    }}
                    onDragLeave={() => setDragOverSlot(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (dragState && dragState.rowId === row.id) {
                        moveHeaderElementZone(row.id, dragState.elementId, z.key, 0, activeDevice);
                      }
                      setDragState(null);
                      setDragOverSlot(null);
                    }}
                  />

                  {z.items.map((el, idx) => (
                    <React.Fragment key={el.id}>
                      {renderElementNode(row, el, 2)}
                      <HeaderDropLine
                        visible={Boolean(dragState)}
                        isDragOver={dragOverSlot === `${row.id}:${z.key}:${idx + 1}`}
                        indentPx={38}
                        onDragOver={(e) => {
                          if (!dragState || dragState.rowId !== row.id) return;
                          e.preventDefault();
                          e.stopPropagation();
                          setDragOverSlot(`${row.id}:${z.key}:${idx + 1}`);
                        }}
                        onDragLeave={() => setDragOverSlot(null)}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (dragState && dragState.rowId === row.id) {
                            moveHeaderElementZone(row.id, dragState.elementId, z.key, idx + 1, activeDevice);
                          }
                          setDragState(null);
                          setDragOverSlot(null);
                        }}
                      />
                    </React.Fragment>
                  ))}

                  {/* Clean inline "+ Add block" matching Footer Reference */}
                  <RailDashedAddButton
                    compact
                    variant="inline"
                    indentPx={38}
                    label="Add block"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFloatingPicker({
                        isOpen: true,
                        mode: 'block',
                        scope: 'zone',
                        rowId: row.id,
                        rowType: row.type,
                        zone: z.key,
                        targetLabel: z.label,
                        anchorRect: (e.currentTarget as HTMLElement).getBoundingClientRect(),
                      });
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}

        {/* Dedicated Expandable Menubar Drawer Tree Node */}
        {menubarEl && (
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: '2px' }}>
            <RailBlockRow
              label={menubarEl.name || 'Menubar'}
              icon={<PanelLeftOpen size={15} />}
              isSelected={menubarSelected}
              isHidden={menubarEl.isVisible === false}
              isGroup
              isExpanded={menubarOpen}
              depth={1}
              isLocked={false}
              onClick={() => openElementSettings(row.id, menubarEl)}
              onToggleExpand={() => toggleZoneExpand('menubar')}
              onToggleVisibility={() => toggleHeaderElementVisibility(row.id, menubarEl.id)}
              onDuplicate={() => duplicateHeaderElement(row.id, menubarEl.id)}
              onDelete={() => deleteHeaderElement(row.id, menubarEl.id)}
            />
            {menubarOpen && (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {menubarChildItems.map((child) => {
                  const IconComp = getElementIcon(child.type);
                  const isChildSelected =
                    isRightSidebarOpen &&
                    selectedTarget.type === 'element' &&
                    selectedTarget.rowId === row.id &&
                    selectedTarget.elementId === child.id;
                  return (
                    <RailBlockRow
                      key={`menubar-child-${child.id}`}
                      label={child.name}
                      icon={<IconComp size={15} />}
                      isSelected={isChildSelected}
                      isHidden={child.isVisible === false}
                      depth={2}
                      onClick={() => openElementSettings(row.id, child)}
                      onToggleVisibility={() => {
                        if (menubarEl) {
                          updateHeaderElement(row.id, menubarEl.id, {
                            props: { ...mp, [child.toggleKey]: !child.isVisible },
                          });
                        }
                      }}
                      onDelete={() => {
                        if (menubarEl) {
                          const nextRemoved = removedDrawerItems.includes(child.id)
                            ? removedDrawerItems
                            : [...removedDrawerItems, child.id];
                          updateHeaderElement(row.id, menubarEl.id, {
                            props: {
                              ...mp,
                              [child.toggleKey]: false,
                              removedDrawerItems: nextRemoved,
                            },
                          });
                          if (isChildSelected) {
                            selectTarget({
                              type: 'element',
                              editorType: 'header',
                              rowId: row.id,
                              elementId: menubarEl.id,
                              elementType: 'menubar',
                            });
                          }
                        }
                      }}
                    />
                  );
                })}
                {deletedMenubarChildItems.length > 0 && (
                  <RailDashedAddButton
                    compact
                    variant="inline"
                    indentPx={38}
                    label="Add block"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFloatingPicker({
                        isOpen: true,
                        mode: 'block',
                        scope: 'menubar',
                        rowId: row.id,
                        rowType: row.type,
                        targetLabel: 'Menubar',
                        anchorRect: (e.currentTarget as HTMLElement).getBoundingClientRect(),
                      });
                    }}
                  />
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const hasPrimaryNavbar = normalizedRows.some((r) => r.type === 'primary-nav');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: '#ffffff', position: 'relative' }}>
      {/* Clean Scrollable Tree Matching Footer Image 2 */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 6px 24px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
        {normalizedRows.map((row) => {
          const isExpanded = expandedRowIds[row.id] ?? false;
          const isRowSelected =
            isRightSidebarOpen &&
            selectedTarget.type === 'row' &&
            selectedTarget.editorType === 'header' &&
            selectedTarget.rowId === row.id;
          const isRowHovered = hoveredRowId === row.id;
          const isRowMenuOpen = openRowMenuId === row.id;
          const RowIcon = getRowIcon(row.type);
          const isRowLocked = row.type === 'primary-nav' || Boolean(row.isLocked);

          return (
            <div key={row.id} style={{ display: 'flex', flexDirection: 'column' }}>
              {/* Root Section Item Matching Footer Root Node */}
              <div
                ref={(el) => {
                  rowRefs.current[row.id] = el;
                }}
                onMouseEnter={() => setHoveredRowId(row.id)}
                onMouseLeave={() => setHoveredRowId(null)}
                onClick={() => {
                  openRowSettings(row.id);
                  scrollPreviewToHeaderSection(row.id);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  backgroundColor: isRowSelected
                    ? EDITOR_CHROME_COLORS.accentTint
                    : isRowHovered
                    ? EDITOR_CHROME_COLORS.surfaceSubtle
                    : 'transparent',
                  borderLeft: isRowSelected
                    ? `3px solid ${EDITOR_CHROME_COLORS.accent}`
                    : '3px solid transparent',
                  color: isRowSelected ? EDITOR_CHROME_COLORS.accentDark : EDITOR_CHROME_COLORS.textPrimary,
                  cursor: 'pointer',
                  transition: 'all 0.12s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0, flex: 1 }}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleRowExpand(row.id);
                    }}
                    style={{
                      border: 'none',
                      background: 'none',
                      padding: 0,
                      color: EDITOR_CHROME_COLORS.textMuted,
                      display: 'flex',
                      cursor: 'pointer',
                    }}
                  >
                    {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                  </button>
                  <RowIcon
                    size={16}
                    style={{
                      flexShrink: 0,
                      color: isRowSelected || isRowHovered ? EDITOR_CHROME_COLORS.accent : EDITOR_CHROME_COLORS.textMuted,
                    }}
                  />
                  <span
                    style={{
                      fontSize: '13.5px',
                      fontWeight: 600,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      opacity: row.isVisible === false ? 0.5 : 1,
                    }}
                  >
                    {row.name}
                  </span>
                </div>

                {/* Locked row (Header Navbar): show ONLY Lock icon on hover */}
                {isRowLocked ? (
                  isRowHovered ? (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      title="Header Navbar is locked"
                      style={{ display: 'flex', alignItems: 'center', color: '#94a3b8', padding: '2px', flexShrink: 0 }}
                    >
                      <Lock size={13} />
                    </div>
                  ) : null
                ) : (
                  /* Unlocked rows: show ONLY Eye, Delete, and Three-dot More menu on hover */
                  <div
                    style={{
                      display: isRowHovered || isRowMenuOpen || row.isVisible === false ? 'flex' : 'none',
                      alignItems: 'center',
                      gap: '2px',
                      flexShrink: 0,
                      position: 'relative',
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      title={row.isVisible === false ? 'Show section' : 'Hide section'}
                      onClick={() => toggleHeaderRowVisibility(row.id)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: row.isVisible === false ? '#94a3b8' : EDITOR_CHROME_COLORS.textMuted,
                        padding: '4px',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        display: 'flex',
                      }}
                    >
                      {row.isVisible === false ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                    {(isRowHovered || isRowMenuOpen) && (
                      <button
                        type="button"
                        title="Delete section"
                        onClick={() => deleteHeaderRow(row.id)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: EDITOR_CHROME_COLORS.danger,
                          padding: '4px',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          display: 'flex',
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                    {(isRowHovered || isRowMenuOpen) && (
                      <div style={{ position: 'relative' }}>
                        <button
                          type="button"
                          title="More actions"
                          onClick={() => setOpenRowMenuId(isRowMenuOpen ? null : row.id)}
                          style={{
                            border: 'none',
                            background: isRowMenuOpen ? '#e2e8f0' : 'transparent',
                            color: EDITOR_CHROME_COLORS.textMuted,
                            padding: '4px',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            display: 'flex',
                          }}
                        >
                          <MoreVertical size={14} />
                        </button>
                        {isRowMenuOpen && (
                          <div
                            onMouseLeave={() => setOpenRowMenuId(null)}
                            style={{
                              position: 'absolute',
                              top: '100%',
                              right: 0,
                              marginTop: '4px',
                              backgroundColor: '#ffffff',
                              border: '1px solid #e2e8f0',
                              borderRadius: '8px',
                              boxShadow: '0 6px 18px rgba(15, 23, 42, 0.14)',
                              zIndex: 80,
                              width: '150px',
                              padding: '4px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '2px',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setOpenRowMenuId(null);
                                duplicateHeaderRow(row.id);
                              }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                width: '100%',
                                padding: '6px 8px',
                                border: 'none',
                                borderRadius: '5px',
                                background: 'transparent',
                                color: '#334155',
                                fontSize: '12.5px',
                                fontWeight: 500,
                                cursor: 'pointer',
                                textAlign: 'left',
                              }}
                            >
                              <Copy size={13} /> <span>Duplicate</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Section Body */}
              {isExpanded && (
                <div style={{ marginTop: '2px' }}>
                  {row.type === 'primary-nav' ? (
                    renderPrimaryZones(row)
                  ) : row.type === 'announcement' ? (
                    <RailBlockRow
                      label="Announcement Content"
                      icon={<Megaphone size={15} />}
                      depth={1}
                      isSelected={isRowSelected}
                      onClick={() => {
                  openRowSettings(row.id);
                  scrollPreviewToHeaderSection(row.id);
                }}
                    />
                  ) : row.type === 'custom-section' ? (
                    <RailBlockRow
                      label="Custom HTML & CSS"
                      icon={<Code size={15} />}
                      depth={1}
                      isSelected={isRowSelected}
                      onClick={() => {
                  openRowSettings(row.id);
                  scrollPreviewToHeaderSection(row.id);
                }}
                    />
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      {(row.elements || []).map((el) => renderElementNode(row, el, 1))}
                      <RailDashedAddButton
                        compact
                        variant="inline"
                        indentPx={24}
                        label="Add block"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFloatingPicker({
                            isOpen: true,
                            mode: 'block',
                            scope: 'row',
                            rowId: row.id,
                            rowType: row.type,
                            zone: 'left',
                            targetLabel: row.name,
                            anchorRect: (e.currentTarget as HTMLElement).getBoundingClientRect(),
                          });
                        }}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Clean Single Inline Add Section Trigger -> Shopify-Style Floating Picker */}
        <div style={{ marginTop: '4px', paddingLeft: '4px' }}>
          <RailDashedAddButton
            variant="inline"
            indentPx={10}
            label="Add section"
            onClick={(e) => {
              e.stopPropagation();
              setFloatingPicker({
                isOpen: true,
                mode: 'section',
                scope: 'section',
                targetLabel: 'Header',
                anchorRect: (e.currentTarget as HTMLElement).getBoundingClientRect(),
              });
            }}
          />
        </div>
      </div>

      {/* Reusable Shopify-Style Floating Add Section / Add Block Widget */}
      <FloatingAddPicker
        isOpen={floatingPicker.isOpen}
        mode={floatingPicker.mode}
        title={floatingPicker.mode === 'section' ? 'Add Header Section' : 'Add Block'}
        contextLabel={floatingPicker.targetLabel}
        anchorRect={floatingPicker.anchorRect}
        onClose={() => setFloatingPicker((prev) => ({ ...prev, isOpen: false }))}
        items={(() => {
          if (floatingPicker.mode === 'section') {
            return HEADER_SECTION_CATALOG.map((sec) => {
              const disabled = Boolean(sec.singleton && hasPrimaryNavbar);
              const Icon = getRowIcon(sec.type);
              return {
                id: sec.type,
                label: sec.name,
                description: sec.description,
                disabled,
                badge: disabled ? 'Added' : 'Add',
                icon: <Icon size={16} />,
              } satisfies FloatingAddPickerItem;
            });
          }

          if (floatingPicker.scope === 'menubar') {
            const primaryRow = normalizedRows.find((r) => r.id === floatingPicker.rowId);
            const mbEl = primaryRow?.elements.find((el) => el.type === 'menubar');
            const mp = mbEl?.props || {};
            const removed: string[] = Array.isArray(mp.removedDrawerItems) ? mp.removedDrawerItems : [];
            const catalog = [
              { id: 'el-menubar-search', type: 'menubar-search', label: 'Search Bar', description: 'Live search input inside the drawer.' },
              { id: 'el-menubar-nav', type: 'menubar-nav', label: 'Navigation', description: 'Synced or custom menu links inside the drawer.' },
              { id: 'el-menubar-promo', type: 'menubar-promo', label: 'Promo Banner', description: 'Highlight strip for offers or announcements.' },
              { id: 'el-menubar-account', type: 'menubar-account', label: 'Account', description: 'Quick link to customer account.' },
              { id: 'el-menubar-wishlist', type: 'menubar-wishlist', label: 'Wishlist', description: 'Quick link to saved wishlist.' },
              { id: 'el-menubar-cta', type: 'menubar-cta', label: 'Button', description: 'Primary call-to-action button at bottom.' },
            ];
            return catalog
              .filter((c) => removed.includes(c.id))
              .map((c) => {
                const Icon = getElementIcon(c.type);
                return {
                  id: c.id,
                  label: c.label,
                  description: c.description,
                  icon: <Icon size={16} />,
                } satisfies FloatingAddPickerItem;
              });
          }

          const ANNOUNCEMENT_ALLOWED = new Set([
            'text',
            'cta',
            'icon-custom',
            'social-links',
            'localization',
            'divider',
            'spacer',
            'group',
          ]);

          return HEADER_BLOCK_CATALOG.filter((b) => {
            if (floatingPicker.scope === 'group' && b.type === 'group') return false;
            if (
              floatingPicker.scope === 'row' &&
              floatingPicker.rowType === 'announcement' &&
              !ANNOUNCEMENT_ALLOWED.has(b.type)
            ) {
              return false;
            }
            return true;
          }).map((b) => {
            const Icon = getElementIcon(b.type);
            return {
              id: b.type,
              label: b.label,
              description: b.description,
              category: b.category,
              icon: <Icon size={16} />,
            } satisfies FloatingAddPickerItem;
          });
        })()}
        onSelect={(item) => {
          if (floatingPicker.mode === 'section') {
            const sec = HEADER_SECTION_CATALOG.find((s) => s.type === item.id);
            if (!sec) return;
            addHeaderRow(sec.type, sec.name);
            setRightSidebarOpen(true);
            return;
          }

          if (floatingPicker.scope === 'menubar' && floatingPicker.rowId) {
            const primaryRow = normalizedRows.find((r) => r.id === floatingPicker.rowId);
            const mbEl = primaryRow?.elements.find((el) => el.type === 'menubar');
            if (!mbEl) return;
            const mp = mbEl.props || {};
            const removed: string[] = Array.isArray(mp.removedDrawerItems) ? mp.removedDrawerItems : [];
            const toggleMap: Record<string, string> = {
              'el-menubar-search': 'showSearchInDrawer',
              'el-menubar-nav': 'showNavInDrawer',
              'el-menubar-promo': 'showPromoInDrawer',
              'el-menubar-account': 'showAccountInDrawer',
              'el-menubar-wishlist': 'showWishlistInDrawer',
              'el-menubar-cta': 'showCtaInDrawer',
            };
            const typeMap: Record<string, string> = {
              'el-menubar-search': 'menubar-search',
              'el-menubar-nav': 'menubar-nav',
              'el-menubar-promo': 'menubar-promo',
              'el-menubar-account': 'menubar-account',
              'el-menubar-wishlist': 'menubar-wishlist',
              'el-menubar-cta': 'menubar-cta',
            };
            const toggleKey = toggleMap[item.id];
            updateHeaderElement(floatingPicker.rowId, mbEl.id, {
              props: {
                ...mp,
                ...(toggleKey ? { [toggleKey]: true } : {}),
                removedDrawerItems: removed.filter((id) => id !== item.id),
              },
            });
            selectTarget({
              type: 'element',
              editorType: 'header',
              rowId: floatingPicker.rowId,
              elementId: item.id,
              elementType: typeMap[item.id] as any,
            });
            setRightSidebarOpen(true);
            return;
          }

          if (!floatingPicker.rowId) return;
          const block = HEADER_BLOCK_CATALOG.find((b) => b.type === item.id);
          if (!block) return;
          addHeaderElement(
            floatingPicker.rowId,
            block.type,
            block.label,
            JSON.parse(JSON.stringify(block.defaultProps)),
            floatingPicker.zone || block.defaultZone,
            floatingPicker.parentGroupId,
          );
          setRightSidebarOpen(true);
        }}
      />
    </div>
  );
};

export default ComponentTreePanel;
