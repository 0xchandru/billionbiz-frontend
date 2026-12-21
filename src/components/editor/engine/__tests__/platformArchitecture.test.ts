import { describe, it, expect } from 'vitest';
import {
  HEADER_SECTION_CATALOG,
  HEADER_BLOCK_CATALOG,
  createHeaderElement,
  insertHeaderElementDeep,
  updateHeaderElementDeep,
  duplicateHeaderElementDeep,
  deleteHeaderElementDeep,
  findHeaderElementById,
  migrateHeaderRowBlocks,
} from '../headerBlocks';
import { createDefaultHeaderStack } from '../headerPresets';
import { PLATFORM_ICON_LIBRARY } from '../../ui/IconPickerControl';
import { useEditorContextStore } from '../../../../store/editorContextStore';
import {
  STORE_TEMPLATES,
  STORE_TEMPLATE_CATEGORIES,
  resolveStoreTemplate,
  buildThemeForTemplate,
} from '../../templates/storeTemplates';

describe('Header Block Architecture & Section Catalog', () => {
  it('exposes strictly 3 header sections: announcement, primary-nav, and custom-section', () => {
    const types = HEADER_SECTION_CATALOG.map((s) => s.type);
    expect(types).toEqual(['announcement', 'primary-nav', 'custom-section']);
  });

  it('places Group Container at top of Add Block catalog and replaces monolithic actions with individual icon blocks', () => {
    expect(HEADER_BLOCK_CATALOG[0]?.type).toBe('group');
    const blockTypes = HEADER_BLOCK_CATALOG.map((b) => b.type);
    expect(blockTypes).not.toContain('actions');
    expect(blockTypes).not.toContain('action-group');
    expect(blockTypes).toEqual(
      expect.arrayContaining(['icon-cart', 'icon-account', 'icon-wishlist', 'icon-custom', 'navigation', 'search', 'logo']),
    );
  });

  it('default header stack starts with header navbar and individual icon blocks including mobile menu + account on left', () => {
    const stack = createDefaultHeaderStack();
    expect(stack.map((r) => r.type)).toEqual(['primary-nav']);
    const navRow = stack.find((r) => r.type === 'primary-nav')!;
    expect(navRow.elements.some((e) => e.type === 'actions' || e.type === 'action-group')).toBe(false);
    expect(navRow.elements.some((e) => e.type === 'icon-cart')).toBe(true);
    expect(navRow.elements.some((e) => e.type === 'icon-account')).toBe(true);
    expect(navRow.elements.some((e) => e.type === 'icon-wishlist')).toBe(true);
    expect(navRow.layout.responsiveArrangement?.mobile.left).toEqual(['el-menu', 'el-icon-account']);
    expect(navRow.layout.responsiveArrangement?.mobile.center).toEqual(['el-logo']);
    expect(navRow.layout.responsiveArrangement?.mobile.right).toEqual(['el-search', 'el-icon-cart']);
    const menuTrigger = navRow.elements.find((e) => e.id === 'el-menu');
    const menubarDrawer = navRow.elements.find((e) => e.id === 'el-menubar');
    expect(menuTrigger?.type).toBe('menu');
    expect(menuTrigger?.name).toBe('Menu Icon');
    expect(menubarDrawer?.type).toBe('menubar');
    expect(menubarDrawer?.name).toBe('Menubar');
    expect(menubarDrawer?.props?.drawerBgColor).toBeTruthy();
  });

  it('migrates legacy primary-nav rows with a dedicated el-menubar block and initializes custom-section as HTML + CSS code', () => {
    const legacyRow = createDefaultHeaderStack()[0];
    const withoutMenubar = {
      ...legacyRow,
      elements: legacyRow.elements.filter((e) => e.id !== 'el-menubar'),
    };
    const migrated = migrateHeaderRowBlocks(withoutMenubar);
    expect(migrated.elements.some((e) => e.id === 'el-menubar' && e.type === 'menubar')).toBe(true);

    const store = useEditorContextStore.getState();
    const beforeCount = store.headerRows.length;
    store.addHeaderRow('custom-section');
    const afterRows = useEditorContextStore.getState().headerRows;
    expect(afterRows.length).toBe(beforeCount + 1);
    const customRow = afterRows.find((r) => r.type === 'custom-section');
    expect(customRow).toBeDefined();
    expect(customRow!.elements).toHaveLength(1);
    expect(customRow!.elements[0].type).toBe('custom-html');
    expect(typeof customRow!.elements[0].props?.html).toBe('string');
    expect(typeof customRow!.elements[0].props?.css).toBe('string');
  });

  it('scopes contextual icon libraries strictly per header icon block type', () => {
    const accountIcons = PLATFORM_ICON_LIBRARY.filter((i) => i.contexts?.includes('account')).map((i) => i.id);
    const cartIcons = PLATFORM_ICON_LIBRARY.filter((i) => i.contexts?.includes('cart')).map((i) => i.id);
    expect(accountIcons.length).toBeGreaterThanOrEqual(4);
    expect(cartIcons.length).toBeGreaterThanOrEqual(4);
    expect(accountIcons).not.toContain('shopping-cart');
    expect(cartIcons).not.toContain('user');
  });

  it('supports Header undo, redo, and block zone drag reordering from the very first change', () => {
    const store = useEditorContextStore.getState();
    store.resetEditorContextStore();

    const row = useEditorContextStore.getState().headerRows.find((r) => r.type === 'primary-nav')!;
    expect(row.layout.variantId).toBe('standard');
    expect(useEditorContextStore.getState().history.present).toBeTruthy();

    useEditorContextStore.getState().updateHeaderRow(row.id, {
      layout: { ...row.layout, variantId: 'transparent', desktopVariantId: 'transparent' },
    });
    expect(useEditorContextStore.getState().headerRows.find((r) => r.id === row.id)?.layout.variantId).toBe('transparent');
    expect(useEditorContextStore.getState().history.past.length).toBe(1);

    useEditorContextStore.getState().undo();
    expect(useEditorContextStore.getState().headerRows.find((r) => r.id === row.id)?.layout.variantId).toBe('standard');

    useEditorContextStore.getState().redo();
    expect(useEditorContextStore.getState().headerRows.find((r) => r.id === row.id)?.layout.variantId).toBe('transparent');

    // Reorder within desktop right zone
    const rightBefore = useEditorContextStore.getState().headerRows.find((r) => r.id === row.id)!.layout.responsiveArrangement!.desktop.right;
    const lastId = rightBefore[rightBefore.length - 1];
    useEditorContextStore.getState().moveHeaderElementZone(row.id, lastId, 'right', 0, 'desktop');
    const rightAfter = useEditorContextStore.getState().headerRows.find((r) => r.id === row.id)!.layout.responsiveArrangement!.desktop.right;
    expect(rightAfter[0]).toBe(lastId);
  });

  it('migrates legacy bundled actions element into independent icon blocks automatically', () => {
    const legacyRow: any = {
      id: 'row-primary-nav',
      type: 'primary-nav',
      name: 'Header Navbar',
      isVisible: true,
      layout: {
        responsiveArrangement: {
          desktop: { left: ['logo'], center: ['navigation'], right: ['actions'], disabled: [] },
          tablet: { left: ['logo'], center: ['navigation'], right: ['actions'], disabled: [] },
          mobile: { left: ['menu'], center: ['logo'], right: ['actions'], disabled: [] },
        },
      },
      styling: {},
      elements: [
        { id: 'el-logo', type: 'logo', name: 'Logo', props: {} },
        {
          id: 'el-actions',
          type: 'actions',
          name: 'Actions',
          props: { showWishlist: true, showAccount: true, showCart: true, cartItemCount: 4 },
        },
      ],
    };

    const migrated = migrateHeaderRowBlocks(legacyRow);
    expect(migrated.elements.some((e) => e.type === 'actions')).toBe(false);
    expect(migrated.elements.some((e) => e.type === 'icon-wishlist')).toBe(true);
    expect(migrated.elements.some((e) => e.type === 'icon-account')).toBe(true);
    const cartEl = migrated.elements.find((e) => e.type === 'icon-cart');
    expect(cartEl).toBeTruthy();
    expect(cartEl?.props?.badgeCount).toBe(4);
    expect(migrated.layout.responsiveArrangement?.desktop.right).toContain('el-icon-cart');
    expect(migrated.layout.responsiveArrangement?.desktop.right).not.toContain('actions');
  });

  it('supports recursive group insertion, updates, duplication, and deletion', () => {
    const group = createHeaderElement('group', 'Utility Group');
    const icon = createHeaderElement('icon-custom', 'Store Locator');
    let els = insertHeaderElementDeep([group], icon, group.id);
    expect(findHeaderElementById(els, icon.id)?.name).toBe('Store Locator');

    els = updateHeaderElementDeep(els, icon.id, { props: { label: 'Stores' } });
    expect(findHeaderElementById(els, icon.id)?.props?.label).toBe('Stores');

    const dup = duplicateHeaderElementDeep(els, group.id);
    expect(dup.elements.length).toBe(2);
    expect(dup.duplicated?.id).not.toBe(group.id);
    expect(dup.duplicated?.children?.[0]?.id).not.toBe(icon.id);

    els = deleteHeaderElementDeep(dup.elements, icon.id);
    expect(findHeaderElementById(els, icon.id)).toBeUndefined();
  });
});

describe('Storefront Templates Architecture', () => {
  it('provides a default starter template plus category templates across storefront niches', () => {
    expect(STORE_TEMPLATES.length).toBeGreaterThanOrEqual(8);
    expect(STORE_TEMPLATE_CATEGORIES).toContain('Default');
    const defaultTpl = resolveStoreTemplate('starter-default');
    expect(defaultTpl.isDefault).toBe(true);
    expect(defaultTpl.category).toBe('Default');
  });

  it('builds a valid theme palette & typography payload for every storefront template', () => {
    for (const tpl of STORE_TEMPLATES) {
      const built = buildThemeForTemplate(tpl);
      expect(built.palette.brand.primary).toMatch(/^#|rgba?/i);
      expect(built.typography.headingFont).toBeTruthy();
      expect(built.typography.bodyFont).toBeTruthy();
      expect(built.buttons.primary).toBeTruthy();
      expect(built.buttons.secondary).toBeTruthy();
      expect(built.buttons.ghost).toBeTruthy();
    }
  });
});
