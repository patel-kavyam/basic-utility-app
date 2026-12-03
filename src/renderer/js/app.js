import { TOOL_REGISTRY } from '../../tools/registry.js';
import { initTheme, applyTheme } from './theme.js';
import { createSidebar } from './sidebar.js';
import { mountSettingsView } from './settings-view.js';

const workspaceEl = document.getElementById('workspace');
const breadcrumbEl = document.getElementById('titlebar-active-view');
const titlebarSettingsBtn = document.getElementById('titlebar-settings-btn');
const navEl = document.getElementById('sidebar-nav');
const searchInput = document.getElementById('sidebar-search');
const sidebarSettingsBtn = document.getElementById('nav-settings-btn');

let settings = {};
let activeCleanup = null;
let sidebar = null;

function unmountActiveView() {
  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }
  workspaceEl.textContent = '';
}

function handleSettingsUpdated(nextSettings) {
  settings = nextSettings;
  applyTheme(settings.theme);
  sidebar?.updateState({
    pinnedTools: settings.pinnedTools,
    categoryOrder: settings.categoryOrder
  });
}

async function openTool(toolId, { initialFiles = [] } = {}) {
  const tool = TOOL_REGISTRY.find((item) => item.id === toolId) || TOOL_REGISTRY[0];
  if (!tool) {
    unmountActiveView();
    breadcrumbEl.textContent = 'No Tools Registered';
    return;
  }

  unmountActiveView();
  breadcrumbEl.textContent = tool.name;
  sidebar.updateState({ activeViewId: tool.id });

  const cleanup = await tool.mount(workspaceEl, {
    manifest: tool,
    getSettings: () => settings,
    openTool,
    initialFiles
  });
  activeCleanup = typeof cleanup === 'function' ? cleanup : null;
}

async function openSettings() {
  unmountActiveView();
  breadcrumbEl.textContent = 'Settings';
  sidebar.updateState({ activeViewId: '__settings__' });

  const cleanup = await mountSettingsView(workspaceEl, {
    settings,
    onSettingsChange: handleSettingsUpdated
  });
  activeCleanup = typeof cleanup === 'function' ? cleanup : null;
}

async function togglePin(toolId) {
  const currentPinned = new Set(settings.pinnedTools || []);
  if (currentPinned.has(toolId)) {
    currentPinned.delete(toolId);
  } else {
    currentPinned.add(toolId);
  }
  const next = await window.appApi.updateSettings({ pinnedTools: [...currentPinned] });
  handleSettingsUpdated(next);
}

async function reorderCategories(fromCategory, toCategory) {
  const allCategories = [
    ...new Set(
      TOOL_REGISTRY.filter((t) => !t.isCategoryLanding && t.id !== 'home').map(
        (t) => t.category || 'Utilities'
      )
    )
  ];

  const baseOrder = Array.isArray(settings.categoryOrder) && settings.categoryOrder.length > 0
    ? [
        ...settings.categoryOrder.filter((c) => allCategories.includes(c)),
        ...allCategories.filter((c) => !settings.categoryOrder.includes(c))
      ]
    : allCategories;

  const fromIdx = baseOrder.indexOf(fromCategory);
  const toIdx = baseOrder.indexOf(toCategory);
  if (fromIdx === -1 || toIdx === -1) return;

  const nextOrder = [...baseOrder];
  const [moved] = nextOrder.splice(fromIdx, 1);
  nextOrder.splice(toIdx, 0, moved);

  const next = await window.appApi.updateSettings({ categoryOrder: nextOrder });
  handleSettingsUpdated(next);
}

async function routeLaunchFiles(files) {
  if (!Array.isArray(files) || files.length === 0) return false;
  const firstExt = (files[0].ext || '').toLowerCase();
  const matchedTool = TOOL_REGISTRY.find(
    (t) => !t.isCategoryLanding && t.id !== 'home' && Array.isArray(t.acceptedExtensions) && t.acceptedExtensions.includes(firstExt)
  );
  if (matchedTool) {
    await openTool(matchedTool.id, { initialFiles: files });
    return true;
  }
  await openTool('home');
  return true;
}

async function bootstrap() {
  settings = await window.appApi.getSettings();
  initTheme(settings.theme);

  sidebar = createSidebar({
    navElement: navEl,
    searchInput,
    settingsButton: sidebarSettingsBtn,
    tools: TOOL_REGISTRY,
    onSelectTool: openTool,
    onSelectSettings: openSettings,
    onTogglePin: togglePin,
    onReorderCategories: reorderCategories
  });

  sidebar.updateState({
    pinnedTools: settings.pinnedTools,
    categoryOrder: settings.categoryOrder
  });
  titlebarSettingsBtn.addEventListener('click', openSettings);

  window.appApi.onLaunchFiles((files) => {
    routeLaunchFiles(files);
  });

  const launchFiles = await window.appApi.consumeLaunchFiles();
  if (launchFiles && launchFiles.length > 0) {
    await routeLaunchFiles(launchFiles);
    return;
  }

  const defaultToolId = TOOL_REGISTRY.some((t) => t.id === 'home')
    ? 'home'
    : settings.pinnedTools?.find((id) => TOOL_REGISTRY.some((t) => t.id === id)) ||
      TOOL_REGISTRY[0]?.id;

  if (defaultToolId) {
    await openTool(defaultToolId);
  } else {
    await openSettings();
  }
}

bootstrap().catch((err) => {
  console.error('Failed to initialize Utility Studio:', err);
  breadcrumbEl.textContent = 'Startup Error';
});
