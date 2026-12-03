import { getIconSvg } from './components/icons.js';

/**
 * Manages sidebar tool rendering, search filtering, and pinned favorites.
 */
export function createSidebar({
  navElement,
  searchInput,
  settingsButton,
  tools,
  onSelectTool,
  onSelectSettings,
  onTogglePin,
  onReorderCategories
}) {
  let activeId = '';
  let searchQuery = '';
  let pinnedIds = [];
  let categoryOrder = [];
  let draggedCategory = null;
  const expandedSections = new Set();

  const CHEVRON_SVG =
    '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>';

  function createToolRow(tool) {
    const isPinned = pinnedIds.includes(tool.id);

    const row = document.createElement('div');
    row.className = 'sidebar-item-row';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `sidebar-item${activeId === tool.id ? ' is-active' : ''}`;
    btn.title = tool.description || tool.name;
    btn.innerHTML = getIconSvg(tool.icon);

    const label = document.createElement('span');
    label.className = 'sidebar-item-label';
    label.textContent = tool.name;
    btn.appendChild(label);

    btn.addEventListener('click', () => onSelectTool(tool.id));

    const pinBtn = document.createElement('button');
    pinBtn.type = 'button';
    pinBtn.className = `pin-btn${isPinned ? ' is-pinned' : ''}`;
    pinBtn.title = isPinned ? 'Unpin tool' : 'Pin tool';
    pinBtn.setAttribute('aria-label', `${isPinned ? 'Unpin' : 'Pin'} ${tool.name}`);
    pinBtn.innerHTML = getIconSvg(isPinned ? 'starFilled' : 'star');
    pinBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      onTogglePin(tool.id);
    });

    row.append(btn, pinBtn);
    return row;
  }

  function renderSection(title, sectionTools, categoryLandingTool = null) {
    if (sectionTools.length === 0 && !categoryLandingTool) return null;
    const section = document.createElement('div');
    section.className = 'sidebar-group';

    const isSearching = searchQuery.trim().length > 0;
    const isCollapsed = !isSearching && Boolean(title) && !expandedSections.has(title);

    if (categoryLandingTool || title) {
      const headRow = document.createElement('div');
      headRow.className = 'sidebar-section-head';

      if (title && title !== 'Pinned' && !isSearching) {
        headRow.draggable = true;
        headRow.addEventListener('dragstart', (event) => {
          draggedCategory = title;
          if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', title);
          }
        });
        headRow.addEventListener('dragover', (event) => {
          if (!draggedCategory || draggedCategory === title) return;
          event.preventDefault();
          headRow.classList.add('is-drag-over');
        });
        headRow.addEventListener('dragleave', () => {
          headRow.classList.remove('is-drag-over');
        });
        headRow.addEventListener('drop', (event) => {
          event.preventDefault();
          headRow.classList.remove('is-drag-over');
          if (!draggedCategory || draggedCategory === title) return;
          if (typeof onReorderCategories === 'function') {
            onReorderCategories(draggedCategory, title);
          }
          draggedCategory = null;
        });
        headRow.addEventListener('dragend', () => {
          draggedCategory = null;
          headRow.classList.remove('is-drag-over');
        });
      }

      if (categoryLandingTool) {
        const headerBtn = document.createElement('button');
        headerBtn.type = 'button';
        headerBtn.className = `sidebar-section-btn${activeId === categoryLandingTool.id ? ' is-active' : ''}`;
        headerBtn.title = categoryLandingTool.description || title;
        headerBtn.textContent = title;
        headerBtn.addEventListener('click', () => {
          if (title) expandedSections.add(title);
          onSelectTool(categoryLandingTool.id);
        });
        headRow.appendChild(headerBtn);
      } else {
        const headerBtn = document.createElement('button');
        headerBtn.type = 'button';
        headerBtn.className = 'sidebar-section-title';
        headerBtn.textContent = title;
        headerBtn.addEventListener('click', () => {
          if (expandedSections.has(title)) expandedSections.delete(title);
          else expandedSections.add(title);
          render();
        });
        headRow.appendChild(headerBtn);
      }

      if (title && sectionTools.length > 0) {
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = `collapse-btn${isCollapsed ? ' is-collapsed' : ''}`;
        toggleBtn.title = isCollapsed ? `Expand ${title}` : `Collapse ${title}`;
        toggleBtn.setAttribute('aria-label', isCollapsed ? `Expand ${title}` : `Collapse ${title}`);
        toggleBtn.setAttribute('aria-expanded', String(!isCollapsed));
        toggleBtn.innerHTML = CHEVRON_SVG;
        toggleBtn.addEventListener('click', (event) => {
          event.stopPropagation();
          if (expandedSections.has(title)) expandedSections.delete(title);
          else expandedSections.add(title);
          render();
        });
        headRow.appendChild(toggleBtn);
      }

      section.appendChild(headRow);
    }

    if (!isCollapsed) {
      for (const tool of sectionTools) {
        section.appendChild(createToolRow(tool));
      }
    }
    return section;
  }

  function render() {
    navElement.textContent = '';

    const q = searchQuery.trim().toLowerCase();
    const visibleTools = tools.filter((t) => !t.isCategoryLanding);
    const landingByCategory = new Map(
      tools.filter((t) => t.isCategoryLanding).map((t) => [t.category, t])
    );

    const filtered = q
      ? visibleTools.filter(
          (t) =>
            t.name.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q) ||
            (t.description || '').toLowerCase().includes(q)
        )
      : visibleTools;

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'sidebar-empty';
      empty.textContent = 'No matching tools found.';
      navElement.appendChild(empty);
    } else {
      const homeTool = filtered.find((t) => t.id === 'home');
      if (homeTool) {
        const homeSection = renderSection('', [homeTool]);
        if (homeSection) navElement.appendChild(homeSection);
      }

      const nonHome = filtered.filter((t) => t.id !== 'home');
      const pinnedTools = nonHome.filter((t) => pinnedIds.includes(t.id));
      if (pinnedTools.length > 0 && !q) {
        const pinnedSection = renderSection('Pinned', pinnedTools);
        if (pinnedSection) navElement.appendChild(pinnedSection);
      }

      const categories = new Map();
      for (const tool of nonHome) {
        const cat = tool.category || 'Utilities';
        if (!categories.has(cat)) categories.set(cat, []);
        categories.get(cat).push(tool);
      }

      const orderedCategories = [...categories.keys()].sort((a, b) => {
        const ia = categoryOrder.indexOf(a);
        const ib = categoryOrder.indexOf(b);
        if (ia === -1 && ib === -1) return 0;
        if (ia === -1) return 1;
        if (ib === -1) return -1;
        return ia - ib;
      });

      for (const category of orderedCategories) {
        const catTools = categories.get(category);
        const section = renderSection(category, catTools, landingByCategory.get(category) || null);
        if (section) navElement.appendChild(section);
      }
    }

    settingsButton.classList.toggle('is-active', activeId === '__settings__');
  }

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    render();
  });

  settingsButton.addEventListener('click', () => {
    onSelectSettings();
  });

  return {
    updateState({ activeViewId, pinnedTools, categoryOrder: nextOrder }) {
      if (activeViewId !== undefined) activeId = activeViewId;
      if (Array.isArray(pinnedTools)) pinnedIds = pinnedTools;
      if (Array.isArray(nextOrder)) categoryOrder = nextOrder;
      render();
    }
  };
}
