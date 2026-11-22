import { getBrowserClient } from '../lib/supabase';
import {
  analyzeHtml,
  minifyCss,
  minifyHtml,
  minifyJavaScript,
  type ScanIssue,
  type WebsiteScanResult,
} from '../lib/website-scanner';

type Project = { id: string; name: string; domain: string; protocol: 'http' | 'https'; source: 'manual' };
type SavedPreset = {
  id: string;
  name: string;
  view: string;
  project: string;
  domain: string;
  protocol: 'http' | 'https';
  scope: string;
  range: string;
  granularity: string;
};
type LinkRecord = { text: string; url: string };
type HeadingRecord = { level: string; text: string };
type InspectionResult = {
  url: string;
  status: number;
  title: string;
  description: string;
  canonical: string;
  headings: HeadingRecord[];
  internalLinks: LinkRecord[];
  outgoingLinks: LinkRecord[];
  metrics: WebsiteScanResult;
};
type ScanHistoryStatus = 'started' | 'success' | 'error';
type ScanHistoryRow = {
  id: string;
  target_url: string;
  created_at: string;
  status: ScanHistoryStatus;
};
type Filter = { key: string; value: string };
type ViewMeta = { view: string; title: string; group: string };
type TableRow = { cells: string[]; action?: { label: string; run: () => void } };

type Preferences = {
  defaultProtocol: 'http' | 'https';
  scanDepth: string;
  keywords: string[];
};

const projectStorageKey = 'rdelab.seo-explorer.projects';
const preferenceStorageKey = 'rdelab.seo-explorer.preferences';
const presetStorageKey = 'rdelab.seo-explorer.presets';
const maximumHtmlBytes = 2 * 1024 * 1024;
const allowedRanges = new Set(['7d', '30d', '90d', '12m']);
const allowedScopes = new Set(['subdomains', 'domain', 'exact']);
const allowedGranularities = new Set(['daily', 'weekly', 'monthly']);
const allowedFilterKeys = new Set(['device', 'country', 'channel']);
const viewLinks = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-view-link]'));
const viewMeta = new Map<string, ViewMeta>();

for (const link of viewLinks) {
  const view = link.dataset.view;
  if (!view) continue;
  const [prefix] = view.split('.');
  viewMeta.set(view, {
    view,
    title: link.dataset.title ?? link.textContent?.trim() ?? view,
    group: link.dataset.group ?? prefix,
  });
}

const domainForm = document.querySelector<HTMLFormElement>('#domain-form');
const domainInput = document.querySelector<HTMLInputElement>('#target-domain');
const protocolSelect = document.querySelector<HTMLSelectElement>('#protocol-select');
const scopeSelect = document.querySelector<HTMLSelectElement>('#scope-select');
const projectSelect = document.querySelector<HTMLSelectElement>('#project-select');
const scanButton = document.querySelector<HTMLButtonElement>('#scan-trigger');
const scanStatus = document.querySelector<HTMLElement>('#scan-status');
const viewOutput = document.querySelector<HTMLElement>('#view-output');
const viewTitle = document.querySelector<HTMLElement>('#view-title');
const viewDescription = document.querySelector<HTMLElement>('#view-description');
const viewBreadcrumb = document.querySelector<HTMLElement>('#view-breadcrumb');
const codeTools = document.querySelector<HTMLElement>('#code-tools');
const secondarySidebar = document.querySelector<HTMLElement>('#secondary-sidebar');
const mobileSidebarToggle = document.querySelector<HTMLButtonElement>('#mobile-sidebar-toggle');
const scanHistoryNav = document.querySelector<HTMLButtonElement>('#scan-history-nav');
const scanAuthDialog = document.querySelector<HTMLDialogElement>('#scan-auth-dialog');
const guestActions = document.querySelector<HTMLElement>('#explorer-guest-actions');
const accountActions = document.querySelector<HTMLElement>('#explorer-account-actions');
const accountAvatar = document.querySelector<HTMLElement>('#explorer-account-avatar');
const accountName = document.querySelector<HTMLElement>('#explorer-account-name');
const signOutButton = document.querySelector<HTMLButtonElement>('#explorer-sign-out');

let activeView = 'site.overview';
let activeRange = '30d';
let activeGranularity = 'daily';
let activeSourceTab = 'Channels';
let activeKpi = 'Total views';
let activeFilters: Filter[] = [];
let latestScan: InspectionResult | null = null;
let scanInProgress = false;
let scanError: string | null = null;
let scanErrorType: 'cors' | null = null;
let browserSupabase: ReturnType<typeof getBrowserClient> | null = null;
let scanUserId: string | null = null;
let scanAuthReady = false;
let scanAuthError: string | null = null;
let scanAuthPromise: Promise<void> | null = null;
let scanHistoryRequest = 0;
let projects = loadProjects();
let activeProjectId = '';
let preferences = loadPreferences();
let savedPresets = loadPresets();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text = '',
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function makeButton(label: string, className: string, onClick: () => void) {
  const button = createElement('button', className, label);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
}

class ScanLimitError extends Error {}
class ScanTrackingError extends Error {}

function showScanSignupDialog() {
  if (!scanAuthDialog || scanAuthDialog.open) return;
  scanAuthDialog.showModal();
}

function updateExplorerAccount(user: { email?: string; user_metadata?: Record<string, unknown> } | null) {
  const isSignedIn = user !== null;
  if (guestActions) guestActions.hidden = isSignedIn;
  if (accountActions) accountActions.hidden = !isSignedIn;
  if (!user) return;

  const fullName = user.user_metadata?.full_name;
  const displayName = typeof fullName === 'string' && fullName.trim()
    ? fullName.trim()
    : user.email?.split('@')[0] || 'Account';
  if (accountName) accountName.textContent = displayName;
  if (accountAvatar) accountAvatar.textContent = displayName.charAt(0).toUpperCase();
}

function isGuestAuthError(error: unknown) {
  if (!isRecord(error)) return false;
  return error.name === 'AuthSessionMissingError'
    || error.status === 401
    || (typeof error.message === 'string' && /auth session missing/i.test(error.message));
}

function updateScanAuthUi() {
  if (scanHistoryNav) scanHistoryNav.hidden = !scanAuthReady || !scanUserId;

  if (!scanAuthReady || !activeView.startsWith('history.')) return;
  if (!scanUserId) {
    selectView('site.overview', false);
    syncUrl(true);
    if (!scanAuthError) showScanSignupDialog();
    else setScanStatus(scanAuthError, true);
    return;
  }

  renderView();
}

function initializeScanAuth() {
  scanAuthPromise = (async () => {
    try {
      browserSupabase = getBrowserClient();
      browserSupabase.auth.onAuthStateChange((_event, session) => {
        scanUserId = session?.user.id ?? null;
        scanAuthError = null;
        scanAuthReady = true;
        updateExplorerAccount(session?.user ?? null);
        updateScanAuthUi();
      });
      const { data, error } = await browserSupabase.auth.getUser();
      if (error && !isGuestAuthError(error)) {
        throw error;
      }
      scanUserId = data.user?.id ?? null;
      updateExplorerAccount(data.user);
    } catch (error) {
      if (isGuestAuthError(error)) {
        scanUserId = null;
        scanAuthError = null;
        updateExplorerAccount(null);
      } else {
        console.error('SEO Site Explorer sign-in could not be verified.', error);
        scanAuthError = 'Sign-in could not be verified. Refresh the page and try again.';
      }
    } finally {
      scanAuthReady = true;
      updateScanAuthUi();
    }
  })();
}

async function reserveScanCredit(targetUrl: string) {
  if (!browserSupabase || !scanUserId) {
    throw new ScanTrackingError('Sign in to scan websites and save your history.');
  }

  const { data, error } = await browserSupabase.rpc('reserve_seo_scan', {
    p_target_url: targetUrl,
  });
  if (error) {
    if (error.message.includes('daily_scan_limit_reached')) {
      throw new ScanLimitError('You have used all 10 scans for today. Your allowance resets at midnight UTC.');
    }
    if (error.code === '28000') {
      scanUserId = null;
      updateScanAuthUi();
      throw new ScanTrackingError('Your sign-in has expired. Sign in again to continue scanning.');
    }
    console.error('SEO scan usage could not be reserved.', error);
    throw new ScanTrackingError('Scan usage could not be verified. Please try again later.');
  }

  const reservation = data?.[0];
  if (!reservation?.scan_id || typeof reservation.scans_remaining !== 'number') {
    throw new ScanTrackingError('Scan usage could not be verified. Please try again later.');
  }
  return {
    id: reservation.scan_id,
    remaining: reservation.scans_remaining,
  };
}

async function finishScanHistory(scanId: string, status: 'success' | 'error') {
  if (!browserSupabase) throw new Error('Scan history is not available.');
  const { data, error } = await browserSupabase.rpc('complete_seo_scan', {
    p_scan_id: scanId,
    p_status: status,
  });
  if (error) {
    console.error('SEO scan history status could not be saved.', error);
    throw new Error('Scan history could not be updated.');
  }
  if (data !== true) throw new Error('Scan history could not be updated.');
}

async function loadScanHistory() {
  if (!viewOutput) return;
  const requestId = ++scanHistoryRequest;
  const panel = createPanel('Recent scans', 'Your last 50 live inspections, visible only to your account.');
  const skeleton = createElement('div', 'mt-4 grid gap-2 motion-safe:animate-pulse');
  skeleton.setAttribute('aria-hidden', 'true');
  for (let index = 0; index < 4; index += 1) {
    skeleton.append(createElement('div', 'h-12 rounded-lg bg-slate-100'));
  }
  panel.append(skeleton);
  viewOutput.append(panel);

  if (!browserSupabase || !scanUserId) return;
  const showLoadError = (error: unknown) => {
    console.error('SEO scan history could not be loaded.', error);
    if (requestId !== scanHistoryRequest || activeView !== 'history.scan-history' || !viewOutput) return;
    viewOutput.replaceChildren();
    const errorPanel = createPanel('Recent scans');
    errorPanel.append(renderNoData('Scan history could not be loaded. Check your connection and try again.'));
    errorPanel.append(makeButton('Retry', 'mt-3 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50', () => {
      renderView();
    }));
    viewOutput.append(errorPanel);
  };

  let data: ScanHistoryRow[] | null;
  try {
    const result = await browserSupabase
      .from('scan_history')
      .select('id, target_url, created_at, status')
      .eq('user_id', scanUserId)
      .order('created_at', { ascending: false })
      .limit(50);
    if (result.error) {
      showLoadError(result.error);
      return;
    }
    data = result.data;
  } catch (error) {
    showLoadError(error);
    return;
  }

  if (requestId !== scanHistoryRequest || activeView !== 'history.scan-history' || !viewOutput) return;
  viewOutput.replaceChildren();
  const historyPanel = createPanel('Recent scans', 'Your last 50 live inspections, visible only to your account.');
  const rows: TableRow[] = (data ?? []).map((scan) => ({
    cells: [
      scan.target_url,
      new Date(scan.created_at).toLocaleString(),
      scan.status,
    ],
    action: {
      label: 'Inspect',
      run: () => {
        if (domainInput) domainInput.value = scan.target_url;
        try {
          const target = normalizeDomain(scan.target_url, preferences.defaultProtocol);
          if (protocolSelect) protocolSelect.value = target.protocol === 'http:' ? 'http' : 'https';
        } catch {
          setScanStatus('This saved target URL is invalid. Edit it before scanning again.', true);
          return;
        }
        clearInspectionState();
        selectView('site.page-inspect');
      },
    },
  }));
  historyPanel.append(createTable(['Target URL', 'Scanned', 'Status', 'Action'], rows, 'No scans have been saved yet.'));
  viewOutput.append(historyPanel);
}

function loadProjects(): Project[] {
  try {
    const raw = localStorage.getItem(projectStorageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const savedProjects: Project[] = [];
    for (const item of parsed) {
      if (
        !isRecord(item)
        || typeof item.id !== 'string'
        || typeof item.name !== 'string'
        || typeof item.domain !== 'string'
        || (item.protocol !== 'http' && item.protocol !== 'https')
        || item.source !== 'manual'
      ) continue;
      savedProjects.push({
        id: item.id,
        name: item.name,
        domain: item.domain,
        protocol: item.protocol,
        source: 'manual',
      });
    }
    return savedProjects;
  } catch (error) {
    console.error('Saved SEO projects could not be loaded.', error);
  }
  return [];
}

function persistProjects() {
  try {
    localStorage.setItem(projectStorageKey, JSON.stringify(projects));
  } catch (error) {
    console.error('SEO projects could not be saved in this browser.', error);
  }
}

function loadPreferences(): Preferences {
  const defaults: Preferences = { defaultProtocol: 'https', scanDepth: '1', keywords: [] };
  try {
    const raw = localStorage.getItem(preferenceStorageKey);
    if (!raw) return defaults;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return defaults;
    return {
      defaultProtocol: parsed.defaultProtocol === 'http' ? 'http' : 'https',
      scanDepth: typeof parsed.scanDepth === 'string' && ['1', '3', '5'].includes(parsed.scanDepth) ? parsed.scanDepth : '1',
      keywords: Array.isArray(parsed.keywords)
        ? parsed.keywords.filter((keyword): keyword is string => typeof keyword === 'string').slice(0, 100)
        : [],
    };
  } catch (error) {
    console.error('SEO explorer preferences could not be loaded.', error);
    return defaults;
  }
}

function persistPreferences() {
  try {
    localStorage.setItem(preferenceStorageKey, JSON.stringify(preferences));
  } catch (error) {
    console.error('SEO explorer preferences could not be saved in this browser.', error);
  }
}

function loadPresets(): SavedPreset[] {
  try {
    const raw = localStorage.getItem(presetStorageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((preset): preset is SavedPreset =>
      isRecord(preset)
      && typeof preset.id === 'string'
      && typeof preset.name === 'string'
      && typeof preset.view === 'string'
      && typeof preset.project === 'string'
      && typeof preset.domain === 'string'
      && (preset.protocol === 'http' || preset.protocol === 'https')
      && typeof preset.scope === 'string'
      && typeof preset.range === 'string'
      && typeof preset.granularity === 'string');
  } catch (error) {
    console.error('Saved SEO presets could not be loaded.', error);
    return [];
  }
}

function persistPresets() {
  try {
    localStorage.setItem(presetStorageKey, JSON.stringify(savedPresets));
  } catch (error) {
    console.error('SEO presets could not be saved in this browser.', error);
  }
}

function updateProjectOptions() {
  if (!projectSelect) return;
  projectSelect.replaceChildren();
  const placeholder = createElement('option', '', 'No project selected');
  placeholder.value = '';
  projectSelect.append(placeholder);
  for (const project of projects) {
    const option = createElement('option');
    option.value = project.id;
    option.textContent = `${project.name} · ${project.domain}`;
    projectSelect.append(option);
  }
  projectSelect.value = projects.some((project) => project.id === activeProjectId)
    ? activeProjectId
    : '';
  activeProjectId = projectSelect.value;
}

function updatePresetOptions() {
  const presetSelect = document.querySelector<HTMLSelectElement>('#preset-select');
  if (!presetSelect) return;
  presetSelect.replaceChildren();
  const placeholder = createElement('option', '', 'Presets');
  placeholder.value = '';
  presetSelect.append(placeholder);
  for (const preset of savedPresets) {
    const option = createElement('option');
    option.value = preset.id;
    option.textContent = preset.name;
    presetSelect.append(option);
  }
}

function queryStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const requestedView = params.get('view');
  if (requestedView && viewMeta.has(requestedView)) activeView = requestedView;
  const requestedProject = params.get('project');
  activeProjectId = requestedProject && projects.some((project) => project.id === requestedProject)
    ? requestedProject
    : '';

  if (domainInput && params.has('target')) domainInput.value = params.get('target') ?? '';
  if (protocolSelect) {
    const protocol = params.get('protocol');
    protocolSelect.value = protocol === 'http' ? 'http' : preferences.defaultProtocol;
  }
  if (scopeSelect) {
    const scope = params.get('scope') ?? 'subdomains';
    scopeSelect.value = allowedScopes.has(scope) ? scope : 'subdomains';
  }
  const range = params.get('range') ?? '30d';
  activeRange = allowedRanges.has(range) ? range : '30d';
  const granularity = params.get('granularity') ?? 'daily';
  activeGranularity = allowedGranularities.has(granularity) ? granularity : 'daily';

  const compareToggle = document.querySelector<HTMLInputElement>('#compare-toggle');
  if (compareToggle) compareToggle.checked = params.get('compare') === '1';
  const rangeSelect = document.querySelector<HTMLSelectElement>('#date-range');
  if (rangeSelect) rangeSelect.value = activeRange;
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-granularity]')) {
    const selected = button.dataset.granularity === activeGranularity;
    button.classList.toggle('bg-indigo-600', selected);
    button.classList.toggle('text-white', selected);
    button.classList.toggle('text-slate-500', !selected);
  }

  const rawFilters = params.get('filters');
  if (rawFilters) {
    try {
      const parsed: unknown = JSON.parse(rawFilters);
      if (Array.isArray(parsed)) {
        activeFilters = parsed.filter((filter): filter is Filter =>
          isRecord(filter)
          && typeof filter.key === 'string'
          && allowedFilterKeys.has(filter.key)
          && typeof filter.value === 'string');
      }
    } catch (error) {
      console.error('URL filters could not be parsed.', error);
      activeFilters = [];
    }
  }
}

function syncUrl(replace = false) {
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('view', activeView);
  if (domainInput?.value.trim()) url.searchParams.set('target', domainInput.value.trim());
  if (protocolSelect?.value) url.searchParams.set('protocol', protocolSelect.value);
  if (scopeSelect?.value) url.searchParams.set('scope', scopeSelect.value);
  if (projectSelect?.value) url.searchParams.set('project', projectSelect.value);
  url.searchParams.set('range', activeRange);
  url.searchParams.set('granularity', activeGranularity);
  const compareToggle = document.querySelector<HTMLInputElement>('#compare-toggle');
  if (compareToggle?.checked) url.searchParams.set('compare', '1');
  if (activeFilters.length) url.searchParams.set('filters', JSON.stringify(activeFilters));
  window.history[replace ? 'replaceState' : 'pushState']({}, '', url);
}

function setScanStatus(message: string, isError = false, isLoading = false) {
  if (!scanStatus) return;
  scanStatus.textContent = message;
  scanStatus.classList.remove('hidden', 'text-indigo-600', 'text-red-600', 'text-emerald-700', 'text-slate-500');
  scanStatus.classList.add(isError ? 'text-red-600' : isLoading ? 'text-indigo-600' : 'text-slate-500');
}

function createTable(headers: string[], rows: TableRow[], emptyMessage: string) {
  const container = createElement('div', 'overflow-hidden rounded-xl border border-slate-200');
  const filterRow = createElement('div', 'flex items-center justify-between gap-3 border-b border-slate-100 bg-white px-3 py-2.5');
  const search = createElement('input', 'w-full max-w-xs rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500');
  search.type = 'search';
  search.placeholder = 'Filter rows…';
  search.setAttribute('aria-label', 'Filter table rows');
  const count = createElement('span', 'shrink-0 text-[10px] font-semibold text-slate-400', `${rows.length} rows`);
  count.setAttribute('aria-live', 'polite');
  filterRow.append(search, count);

  const scroll = createElement('div', 'overflow-x-auto');
  const table = createElement('table', 'w-full min-w-[560px] border-collapse text-left text-xs');
  const head = createElement('thead', 'bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500');
  const headRow = createElement('tr');
  for (const header of headers) headRow.append(createElement('th', 'px-4 py-3 font-extrabold', header));
  head.append(headRow);
  const body = createElement('tbody', 'divide-y divide-slate-100 bg-white');

  if (!rows.length) {
    const row = createElement('tr');
    const cell = createElement('td', 'px-4 py-8 text-center text-xs leading-5 text-slate-400', emptyMessage);
    cell.colSpan = headers.length;
    row.append(cell);
    body.append(row);
  } else {
    for (const rowData of rows) {
      const row = createElement('tr', 'hover:bg-slate-50');
      row.dataset.searchText = rowData.cells.join(' ').toLowerCase();
      for (const value of rowData.cells) {
        row.append(createElement('td', 'max-w-[360px] px-4 py-3 align-top text-slate-600', value || '—'));
      }
      if (rowData.action) {
        const actionCell = createElement('td', 'px-4 py-3 text-right');
        actionCell.append(makeButton(rowData.action.label, 'rounded-lg border border-indigo-100 px-3 py-1.5 text-[10px] font-bold text-indigo-700 hover:bg-indigo-50', rowData.action.run));
        row.append(actionCell);
      }
      body.append(row);
    }
  }

  search.addEventListener('input', () => {
    const query = search.value.trim().toLowerCase();
    const dataRows = Array.from(body.querySelectorAll<HTMLTableRowElement>('tr[data-search-text]'));
    let visibleRows = 0;
    for (const row of dataRows) {
      const visible = row.dataset.searchText?.includes(query) ?? false;
      row.classList.toggle('hidden', !visible);
      if (visible) visibleRows += 1;
    }
    count.textContent = `${visibleRows} ${visibleRows === 1 ? 'row' : 'rows'}`;
    if (!dataRows.length) count.textContent = '0 rows';
  });

  table.append(head, body);
  scroll.append(table);
  container.append(filterRow, scroll);
  return container;
}

function createPanel(title: string, description = '') {
  const panel = createElement('section', 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5');
  const heading = createElement('h2', 'text-sm font-extrabold text-slate-800', title);
  panel.append(heading);
  if (description) panel.append(createElement('p', 'mt-1 text-xs leading-5 text-slate-500', description));
  return panel;
}

function renderNoData(message: string, actionLabel?: string, action?: () => void) {
  const empty = createElement('div', 'mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center');
  const icon = createElement('span', 'mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-lg font-bold text-indigo-600', '—');
  icon.setAttribute('aria-hidden', 'true');
  empty.append(icon);
  empty.append(createElement('p', 'mt-3 text-sm font-bold text-slate-700', 'No data yet'));
  empty.append(createElement('p', 'mx-auto mt-1 max-w-lg text-xs leading-5 text-slate-500', message));
  if (actionLabel && action) {
    empty.append(makeButton(actionLabel, 'mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700', action));
  }
  return empty;
}

function clearInspectionState() {
  latestScan = null;
  scanError = null;
  scanErrorType = null;
  if (scanStatus) {
    scanStatus.textContent = '';
    scanStatus.classList.add('hidden');
    scanStatus.classList.remove('text-indigo-600', 'text-red-600', 'text-emerald-700', 'text-slate-500');
  }
  if (!scanInProgress && (
    activeView === 'audit.overview'
    || activeView.startsWith('site.')
    || activeView === 'pages.crawled-pages'
    || activeView.startsWith('internal.')
    || activeView.startsWith('outgoing.')
  )) {
    renderView();
  }
}

function selectView(view: string, push = true, title?: string, group?: string) {
  if (!viewMeta.has(view)) return;
  activeView = view;
  const metadata = viewMeta.get(view);
  if (metadata && title) metadata.title = title;
  if (metadata && group) metadata.group = group;
  syncActiveNavigation();
  renderView();
  if (push) syncUrl();
}

function syncActiveNavigation() {
  for (const button of viewLinks) {
    const selected = button.dataset.view === activeView;
    button.classList.toggle('bg-indigo-600', selected && button.classList.contains('quick-tab'));
    button.classList.toggle('text-white', selected && button.classList.contains('quick-tab'));
    button.classList.toggle('bg-indigo-50', selected && !button.classList.contains('quick-tab'));
    button.classList.toggle('text-indigo-700', selected);
    button.classList.toggle('font-extrabold', selected);
    if (selected) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
}

function currentMeta(): ViewMeta {
  return viewMeta.get(activeView) ?? { view: activeView, title: 'Overview', group: 'Workspace' };
}

function renderView() {
  if (!viewOutput) return;
  const meta = currentMeta();
  const isDefault = activeView === 'site.overview';
  if (viewTitle) viewTitle.textContent = isDefault ? 'Website SEO Checker & Site Explorer' : meta.title;
  const projectName = projects.find((project) => project.id === activeProjectId)?.name ?? 'No project selected';
  if (viewBreadcrumb) viewBreadcrumb.textContent = `${meta.group} · ${projectName}`;
  if (viewDescription) {
    viewDescription.textContent = isDefault
      ? 'Inspect a live page for technical SEO signals or explore analytics and search data sources.'
      : getViewDescription(meta);
  }
  viewOutput.replaceChildren();
  const viewPrefix = activeView.split('.')[0];

  if (viewPrefix === 'history') {
    codeTools?.classList.add('hidden');
    if (!scanAuthReady) {
      const panel = createPanel('Scan History', 'Verifying your account before loading private scan history.');
      const skeleton = createElement('div', 'mt-4 h-20 rounded-xl bg-slate-100 motion-safe:animate-pulse');
      skeleton.setAttribute('aria-hidden', 'true');
      panel.append(skeleton);
      viewOutput.append(panel);
    } else if (!scanUserId) {
      viewOutput.append(renderNoData('Sign in to view your private scan history.', 'Sign up free', showScanSignupDialog));
    } else {
      void loadScanHistory();
    }
    return;
  }

  if (viewPrefix === 'settings') {
    codeTools?.classList.add('hidden');
    renderSettings();
    return;
  }

  const isInspectionView = activeView === 'audit.overview'
    || activeView === 'site.overview'
    || activeView === 'site.page-inspect'
    || activeView === 'site.site-structure'
    || activeView === 'pages.crawled-pages'
    || activeView.startsWith('internal.')
    || activeView.startsWith('outgoing.');

  if (isInspectionView) {
    renderInspectionView(meta);
    codeTools?.classList.toggle('hidden', activeView !== 'audit.overview');
    return;
  }

  codeTools?.classList.add('hidden');
  if (viewPrefix === 'traffic') renderAnalyticsView(meta);
  else renderDataView(meta);
}

function getViewDescription(meta: ViewMeta) {
  if (meta.view === 'history.scan-history') return 'Review your private live inspection history. Only your signed-in account can view these records.';
  if (meta.view === 'audit.overview') return 'Run a browser-based technical site audit and review actionable page-level findings.';
  if (meta.view === 'site.page-inspect') return 'Inspect the entered URL’s HTTP response, title, meta description, headings, canonical, links, and assets.';
  if (meta.view === 'site.site-structure') return 'Review the heading outline and link structure from the most recent page inspection.';
  if (meta.view.startsWith('internal.')) return 'Inspect internal links captured from the most recently scanned HTML page.';
  if (meta.view.startsWith('outgoing.')) return 'Inspect external links captured from the most recently scanned HTML page.';
  if (meta.view === 'pages.crawled-pages') return 'Review pages explicitly inspected in this browser session; this workspace does not crawl a site automatically.';
  if (meta.group === 'Traffic analytics') return 'Explore traffic analytics views. Connect a source to sync real visits, referrals, and landing-page data.';
  return `Explore ${meta.title.toLowerCase()} for this project. External index data is not connected, so unavailable metrics are shown as no data.`;
}

function renderInspectionView(meta: ViewMeta) {
  if (!viewOutput) return;
  const target = domainInput?.value.trim() || 'Enter a domain above';
  const intro = createPanel(
    meta.view === 'audit.overview' ? 'Technical Site Audit' : meta.title,
    'Inspect the live page directly from your browser. Requests omit credentials; some websites block cross-origin inspection.',
  );
  const controls = createElement('div', 'mt-4 flex flex-wrap items-center gap-2');
  controls.append(createElement('span', 'rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600', `Target: ${target}`));
  controls.append(makeButton('Scan entered URL', 'rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700', () => {
    domainForm?.requestSubmit();
  }));
  controls.append(createElement('span', 'text-[10px] text-slate-400', 'One live page per scan · max 2 MB'));
  intro.append(controls);
  viewOutput.append(intro);

  if (scanInProgress) {
    const loading = createPanel('Scanning live page', 'Requesting the target from this browser. Large responses are limited to 2 MB.');
    loading.setAttribute('aria-busy', 'true');
    const skeleton = createElement('div', 'mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3 motion-safe:animate-pulse');
    skeleton.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < 6; index += 1) {
      skeleton.append(createElement('div', 'h-20 rounded-xl border border-slate-100 bg-slate-100'));
    }
    loading.append(skeleton);
    viewOutput.append(loading);
    return;
  }

  if (scanError) {
    const errorPanel = scanErrorType === 'cors'
      ? createElement('section', 'rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-orange-50 p-5 shadow-sm sm:p-6')
      : createPanel('Scan could not be completed');
    if (scanErrorType === 'cors') {
      const headingRow = createElement('div', 'flex items-start gap-3');
      const warningIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      warningIcon.setAttribute('viewBox', '0 0 24 24');
      warningIcon.setAttribute('fill', 'none');
      warningIcon.setAttribute('stroke', 'currentColor');
      warningIcon.setAttribute('stroke-width', '1.8');
      warningIcon.setAttribute('stroke-linecap', 'round');
      warningIcon.setAttribute('stroke-linejoin', 'round');
      warningIcon.setAttribute('aria-hidden', 'true');
      warningIcon.classList.add('h-6', 'w-6', 'shrink-0', 'text-amber-600');
      const warningPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      warningPath.setAttribute('d', 'M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z');
      warningIcon.append(warningPath);
      headingRow.append(warningIcon, createElement('h2', 'text-base font-extrabold text-amber-950', scanError));
      errorPanel.append(headingRow);
      errorPanel.append(createElement(
        'p',
        'mt-2 pl-9 text-sm leading-6 text-amber-900/80',
        'This website restricts external scanning. You can still scan your own verified domains (like rdelab.in).',
      ));
    } else {
      errorPanel.append(createElement('p', 'mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700', scanError));
    }
    errorPanel.append(makeButton('Retry scan', 'mt-3 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700', () => {
      domainForm?.requestSubmit();
    }));
    viewOutput.append(errorPanel);
    return;
  }

  if (!latestScan) {
    viewOutput.append(renderNoData(
      'No page has been inspected in this session. Enter a public HTTP or HTTPS URL above and select Scan website to retrieve its live response.',
    ));
    return;
  }

  renderScanSummary(latestScan);
  if (meta.view === 'site.page-inspect') renderPageDetails(latestScan);
  else if (meta.view === 'site.site-structure') renderHeadingOutline(latestScan);
  else if (meta.view === 'pages.crawled-pages') renderScannedPageTable(latestScan);
  else if (meta.view.startsWith('internal.')) renderLinkTable(latestScan.internalLinks, 'Internal links from the inspected page');
  else if (meta.view.startsWith('outgoing.')) renderLinkTable(latestScan.outgoingLinks, 'External links from the inspected page');
  else if (meta.view === 'pages.best-by-links') {
    viewOutput.append(renderNoData('A page-wide backlink index is not connected. This scan only reads the HTML for the exact URL you entered.'));
  } else {
    renderIssueTable(latestScan.metrics.issues);
  }

  if (latestScan.metrics.issues.length > 0) {
    const helpPanel = createPanel('Need help fixing these issues?', 'Rdelab can help you improve the technical foundations of your website.');
    const contactLink = createElement('a', 'mt-3 inline-flex rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700', 'Contact Rdelab IT Agency');
    contactLink.href = '/contact';
    helpPanel.append(contactLink);
    viewOutput.append(helpPanel);
  }
}

function inspectHtml(html: string, sourceUrl: string, status: number): InspectionResult {
  const documentSnapshot = new DOMParser().parseFromString(html, 'text/html');
  const baseUrl = sourceUrl;
  const links = Array.from(documentSnapshot.querySelectorAll<HTMLAnchorElement>('a[href]'))
    .map((anchor) => {
      try {
        const url = new URL(anchor.getAttribute('href') ?? '', baseUrl);
        if (!['http:', 'https:'].includes(url.protocol)) return null;
        return { text: anchor.textContent?.trim().replace(/\s+/g, ' ') || url.hostname, url: url.href };
      } catch {
        return null;
      }
    })
    .filter((link): link is LinkRecord => link !== null);
  const targetUrl = new URL(baseUrl);
  const scope = scopeSelect?.value ?? 'subdomains';
  const isInternal = (urlString: string) => {
    const url = new URL(urlString);
    if (scope === 'exact') return url.href === targetUrl.href;
    if (scope === 'domain') return url.hostname === targetUrl.hostname;
    return url.hostname === targetUrl.hostname || url.hostname.endsWith(`.${targetUrl.hostname}`);
  };
  const headingElements = Array.from(documentSnapshot.querySelectorAll('h1,h2,h3,h4,h5,h6')).slice(0, 150);
  const headings = headingElements.map((heading) => ({
    level: heading.tagName.toLowerCase(),
    text: heading.textContent?.trim().replace(/\s+/g, ' ') ?? '',
  }));
  const description = documentSnapshot.querySelector<HTMLMetaElement>('meta[name="description" i]')?.content.trim() ?? '';
  let canonical = documentSnapshot.querySelector<HTMLLinkElement>('link[rel="canonical" i]')?.href ?? '';
  if (canonical && baseUrl) {
    try {
      canonical = new URL(canonical, baseUrl).href;
    } catch {
      canonical = 'Invalid canonical URL';
    }
  }
  return {
    url: baseUrl,
    status,
    title: documentSnapshot.querySelector('title')?.textContent?.trim().replace(/\s+/g, ' ') ?? '',
    description,
    canonical,
    headings,
    internalLinks: links.filter((link) => isInternal(link.url)),
    outgoingLinks: links.filter((link) => !isInternal(link.url)),
    metrics: analyzeHtml(html, baseUrl || undefined),
  };
}

function renderScanSummary(result: InspectionResult) {
  if (!viewOutput) return;
  const panel = createPanel('Page health snapshot', 'Live HTTP and HTML details from the latest browser inspection.');
  const metrics = [
    { label: 'HTTP status', value: `HTTP ${result.status}` },
    { label: 'HTTPS', value: new URL(result.url).protocol === 'https:' ? 'Secure' : 'Not secure' },
    { label: 'Title', value: result.title || 'Missing' },
    { label: 'Meta description', value: result.description ? `${result.description.length} characters` : 'Missing' },
    { label: 'H1 / H2', value: `${result.headings.filter((heading) => heading.level === 'h1').length} / ${result.headings.filter((heading) => heading.level === 'h2').length}` },
    { label: 'Internal / external links', value: `${result.internalLinks.length} / ${result.outgoingLinks.length}` },
    { label: 'HTML issues', value: String(result.metrics.issues.length) },
  ];
  const grid = createElement('div', 'mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3');
  for (const metric of metrics) {
    const item = createElement('div', 'min-w-0 rounded-xl border border-slate-100 bg-slate-50 p-3');
    item.append(createElement('p', 'text-[9px] font-extrabold uppercase tracking-wider text-slate-400', metric.label));
    item.append(createElement('p', 'mt-1 break-words text-sm font-bold text-slate-800', metric.value));
    grid.append(item);
  }
  panel.append(grid);
  panel.append(createElement('p', 'mt-3 break-all text-[10px] text-slate-400', result.url));
  viewOutput.append(panel);
}

function renderIssueTable(issues: ScanIssue[]) {
  if (!viewOutput) return;
  const panel = createPanel('Audit findings', 'Filter the page-level recommendations from the current inspection.');
  const rows = issues.map((issue) => ({
    cells: [issue.severity === 'issue' ? 'Issue' : 'Warning', issue.title, issue.detail],
  }));
  panel.append(createTable(['Severity', 'Finding', 'Recommendation'], rows, 'No common markup warnings were detected in this inspected page.'));
  viewOutput.append(panel);
}

function renderPageDetails(result: InspectionResult) {
  if (!viewOutput) return;
  const panel = createPanel('Technical SEO details');
  panel.append(createTable(
    ['Signal', 'Value'],
    [
      { cells: ['Page title', result.title || 'Missing'] },
      { cells: ['Meta description', result.description || 'Missing'] },
      { cells: ['Canonical URL', result.canonical || 'Not specified'] },
      { cells: ['HTTPS', new URL(result.url).protocol === 'https:' ? 'Yes' : 'No'] },
      { cells: ['H1 headings', String(result.headings.filter((heading) => heading.level === 'h1').length)] },
      { cells: ['H2 headings', String(result.headings.filter((heading) => heading.level === 'h2').length)] },
      { cells: ['Internal links', String(result.internalLinks.length)] },
      { cells: ['External links', String(result.outgoingLinks.length)] },
      { cells: ['HTTP response', `HTTP ${result.status}`] },
    ],
    'No technical details are available.',
  ));
  viewOutput.append(panel);
  renderIssueTable(result.metrics.issues);
}

function renderHeadingOutline(result: InspectionResult) {
  if (!viewOutput) return;
  const panel = createPanel('Heading outline', 'Headings extracted from the scanned HTML. This does not crawl linked pages.');
  const rows = result.headings.map((heading, index) => ({ cells: [String(index + 1), heading.level.toUpperCase(), heading.text] }));
  panel.append(createTable(['#', 'Level', 'Heading text'], rows, 'No H1–H6 headings were found in this page.'));
  viewOutput.append(panel);
  renderIssueTable(result.metrics.issues);
}

function renderScannedPageTable(result: InspectionResult) {
  if (!viewOutput) return;
  const panel = createPanel('Inspected pages', 'This browser workspace reports pages you scan directly; it does not crawl the site.');
  const rows = [{
    cells: [result.url, result.title || 'No title', `HTTP ${result.status}`],
    action: {
      label: 'Inspect',
      run: () => selectView('site.page-inspect'),
    },
  }];
  panel.append(createTable(['Page URL', 'Title', 'Response', 'Action'], rows, 'Scan a page to add it to this session.'));
  viewOutput.append(panel);
}

function renderLinkTable(links: LinkRecord[], title: string) {
  if (!viewOutput) return;
  const panel = createPanel(title, 'Only links present in the most recently inspected HTML page are shown.');
  panel.append(createTable(
    ['Anchor text', 'Destination'],
    links.map((link) => ({ cells: [link.text, link.url] })),
    'No matching links were found in the inspected page.',
  ));
  viewOutput.append(panel);
  if (latestScan) renderIssueTable(latestScan.metrics.issues);
}

function renderAnalyticsView(meta: ViewMeta) {
  if (!viewOutput) return;
  const metricNames = ['Total views', 'Unique visitors', 'Total visits'];
  const panel = createPanel(
    meta.view === 'traffic.overview' ? 'Web Analytics Dashboard' : meta.title,
    'No analytics property is connected. Values and trend lines remain blank until a real data source is synced.',
  );
  const metrics = createElement('div', 'mt-4 grid gap-3 sm:grid-cols-3');
  for (const name of metricNames) {
    const selected = activeKpi === name;
    const metric = makeButton(name, `rounded-xl border p-4 text-left transition ${selected ? 'border-indigo-200 bg-indigo-50' : 'border-slate-200 bg-white hover:border-indigo-200'}`, () => {
      activeKpi = name;
      renderView();
    });
    metric.setAttribute('aria-pressed', String(selected));
    metric.append(createElement('span', 'mt-2 block text-2xl font-extrabold text-slate-400', '—'));
    metric.append(createElement('span', 'mt-1 block text-[10px] text-slate-500', 'Connect source to sync'));
    metrics.append(metric);
  }
  panel.append(metrics);
  const chartGrid = createElement('div', 'mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]');
  const chart = createPanel('Traffic trend', `Selected metric: ${activeKpi} · ${activeGranularity}`);
  const legend = createElement('div', 'mt-3 flex flex-wrap gap-2');
  for (const metric of metricNames) {
    const selected = activeKpi === metric;
    const metricButton = makeButton(metric, `rounded-full border px-3 py-1.5 text-[10px] font-bold ${selected ? 'border-indigo-200 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-500'}`, () => {
      activeKpi = metric;
      renderView();
    });
    metricButton.setAttribute('aria-pressed', String(selected));
    legend.append(metricButton);
  }
  chart.append(legend);
  const graph = createElement('div', 'relative mt-3 h-44 overflow-hidden rounded-xl border border-slate-100 bg-white');
  graph.setAttribute('role', 'img');
  graph.setAttribute('aria-label', `${activeKpi} trend chart. No analytics data source is connected.`);
  const plot = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  plot.setAttribute('viewBox', '0 0 640 180');
  plot.setAttribute('preserveAspectRatio', 'none');
  plot.setAttribute('class', 'h-full w-full');
  plot.setAttribute('aria-hidden', 'true');
  for (const y of [20, 55, 90, 125, 160]) {
    const gridline = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    gridline.setAttribute('x1', '32');
    gridline.setAttribute('x2', '628');
    gridline.setAttribute('y1', String(y));
    gridline.setAttribute('y2', String(y));
    gridline.setAttribute('stroke', '#e2e8f0');
    gridline.setAttribute('stroke-dasharray', '3 5');
    plot.append(gridline);
  }
  graph.append(plot);
  graph.append(createElement('p', 'absolute inset-0 flex items-center justify-center px-4 text-center text-xs font-medium text-slate-400', 'No analytics data yet. Connect a source to populate this trend.'));
  chart.append(graph);
  const sourceCard = createPanel('Traffic sources', 'Source percentages will appear after analytics is connected.');
  const tabs = createElement('div', 'mt-3 flex gap-1 rounded-lg bg-slate-100 p-1');
  for (const tab of ['Channels', 'Sources', 'Campaigns']) {
    const tabButton = makeButton(tab, `rounded-md px-3 py-1.5 text-[10px] font-bold ${activeSourceTab === tab ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'}`, () => {
      activeSourceTab = tab;
      renderView();
    });
    tabButton.setAttribute('aria-pressed', String(activeSourceTab === tab));
    tabs.append(tabButton);
  }
  sourceCard.append(tabs);
  sourceCard.append(renderNoData(`${activeSourceTab} breakdowns and percentage bars are not available until a traffic source is connected.`));
  chartGrid.append(chart, sourceCard);
  panel.append(chartGrid);
  viewOutput.append(panel);

  const pages = createPanel('Top pages', 'An Inspect action is available when page data is synced.');
  const rows: TableRow[] = [];
  pages.append(createTable(
    ['Page', 'Views', 'Visitors', 'Action'],
    rows,
    'No top-page records yet. Connect a source to sync analytics.',
  ));
  pages.append(makeButton('Inspect a URL', 'mt-3 rounded-lg border border-indigo-100 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50', () => selectView('site.page-inspect')));
  viewOutput.append(pages);
}

function getEmptyMessage(meta: ViewMeta) {
  if (meta.view.startsWith('gsc.')) return 'Connect Google Search Console to sync this report. No search performance data is currently available.';
  if (meta.view.startsWith('bot.')) return 'No verified bot visit source is connected. Bot activity is not inferred or estimated.';
  if (meta.view.startsWith('rank.') || meta.view.startsWith('organic.')) return 'No keyword or ranking source is connected. Rankings and search volumes are not fabricated.';
  if (meta.view.startsWith('backlinks.') || meta.view.startsWith('competitive.') || meta.view.startsWith('brand.')) return 'An external search or backlink index is not connected. Connect a source to sync verified records.';
  if (meta.view.startsWith('paid.') || meta.view.startsWith('legacy.')) return 'No paid-search data source is connected. Connect an account to sync campaigns and keywords.';
  if (meta.view.startsWith('content.')) return 'No content index is connected. Add a source to explore indexed content.';
  if (meta.view === 'site.calendar') return 'No content calendar is connected to this project yet.';
  if (meta.view === 'site.opportunities') return 'No opportunity data is available yet. Connect an analytics or search source to discover verified opportunities.';
  if (meta.view.startsWith('traffic.')) return 'No traffic analytics source is connected. Connect a source to sync real visits and percentages.';
  return 'No data yet. Connect a supported source to populate this report.';
}

function getColumns(meta: ViewMeta) {
  if (meta.view.startsWith('backlinks.')) return ['Referring page', 'Target URL', 'Anchor', 'Link type', 'First seen'];
  if (meta.view.startsWith('organic.')) return ['Keyword', 'Country', 'Position', 'Search volume', 'Landing page'];
  if (meta.view.startsWith('paid.') || meta.view.startsWith('legacy.')) return ['Keyword / ad', 'Campaign', 'Market', 'Landing page', 'Status'];
  if (meta.view.startsWith('competitive.')) return ['Competitor', 'Shared topics', 'Keyword gap', 'Link gap'];
  if (meta.view.startsWith('rank.')) return ['Keyword', 'Target URL', 'Position', 'Change', 'Last checked'];
  if (meta.view.startsWith('gsc.')) return ['Query / page', 'Clicks', 'Impressions', 'CTR', 'Average position'];
  if (meta.view.startsWith('brand.')) return ['Mention', 'Source', 'Sentiment', 'First seen', 'URL'];
  if (meta.view.startsWith('bot.')) return ['Bot', 'Page', 'Requests', 'Last seen', 'Verified source'];
  if (meta.view.startsWith('traffic.')) return ['Source / page', 'Visits', 'Share', 'Change'];
  if (meta.view.startsWith('content.')) return ['Content URL', 'Title', 'Author', 'Published', 'Source'];
  if (meta.view.startsWith('outgoing.')) return ['Anchor text', 'Destination', 'Link type'];
  if (meta.view.startsWith('internal.')) return ['Page', 'Internal links', 'Anchor text'];
  if (meta.view.startsWith('pages.')) return ['Page URL', 'Title', 'HTTP status', 'Last inspected'];
  return ['Name', 'Status', 'Details'];
}

function renderDataView(meta: ViewMeta) {
  if (!viewOutput) return;
  const filterSummary = activeFilters.length
    ? `Active filters: ${activeFilters.map((filter) => `${filter.key}=${filter.value}`).join(', ')}.`
    : 'No filters applied.';
  const panel = createPanel(meta.title, `${getEmptyMessage(meta)} ${filterSummary}`);
  const rows: TableRow[] = [];
  panel.append(createTable(getColumns(meta), rows, getEmptyMessage(meta)));
  panel.append(makeButton('Project settings', 'mt-3 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:border-indigo-300 hover:text-indigo-700', () => selectView('settings.overview')));
  viewOutput.append(panel);
}

function renderSettings() {
  if (!viewOutput) return;
  const preferencesPanel = createPanel('Scanner preferences', 'Preferences are stored in this browser. Live URL inspection reads one explicitly requested page at a time.');
  const controls = createElement('div', 'mt-4 grid gap-4 sm:grid-cols-2');
  const protocolLabel = createElement('label', 'block text-xs font-bold text-slate-700', 'Default protocol');
  const defaultProtocol = createElement('select', 'mt-2 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs');
  defaultProtocol.innerHTML = '<option value="https">HTTPS</option><option value="http">HTTP</option>';
  defaultProtocol.value = preferences.defaultProtocol;
  protocolLabel.append(defaultProtocol);
  const depthLabel = createElement('label', 'block text-xs font-bold text-slate-700', 'Preferred scan depth');
  const depthSelect = createElement('select', 'mt-2 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs');
  depthSelect.innerHTML = '<option value="1">1 page</option><option value="3">3 pages</option><option value="5">5 pages</option>';
  depthSelect.value = preferences.scanDepth;
  depthLabel.append(depthSelect);
  controls.append(protocolLabel, depthLabel);
  controls.append(createElement('p', 'text-[10px] leading-5 text-slate-400 sm:col-span-2', 'Scan depth is saved as a project preference. The current privacy-first browser scanner inspects one page per request and does not crawl linked URLs.'));
  defaultProtocol.addEventListener('change', () => {
    preferences.defaultProtocol = defaultProtocol.value === 'http' ? 'http' : 'https';
    if (protocolSelect) protocolSelect.value = preferences.defaultProtocol;
    persistPreferences();
    syncUrl();
  });
  depthSelect.addEventListener('change', () => {
    preferences.scanDepth = ['1', '3', '5'].includes(depthSelect.value) ? depthSelect.value : '1';
    persistPreferences();
  });
  preferencesPanel.append(controls);
  viewOutput.append(preferencesPanel);

  const keywordPanel = createPanel('Tracked keywords', 'Saved locally for planning. No keyword volume or ranking is shown until a source is connected.');
  const keywordForm = createElement('form', 'mt-4 flex flex-col gap-2 sm:flex-row');
  const keywordInput = createElement('input', 'min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-indigo-500');
  keywordInput.placeholder = 'Add a keyword to track';
  keywordInput.maxLength = 120;
  keywordInput.setAttribute('aria-label', 'Keyword to track');
  const addKeyword = createElement('button', 'rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700', 'Add keyword');
  addKeyword.type = 'submit';
  keywordForm.append(keywordInput, addKeyword);
  keywordPanel.append(keywordForm);
  const keywordList = createElement('div', 'mt-3 flex flex-wrap gap-2');
  if (!preferences.keywords.length) {
    keywordList.append(createElement('p', 'text-xs text-slate-400', 'No tracked keywords yet.'));
  } else {
    for (const keyword of preferences.keywords) {
      const chip = createElement('span', 'inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600');
      chip.append(document.createTextNode(keyword));
      chip.append(makeButton('×', 'font-bold text-slate-400 hover:text-red-600', () => {
        preferences.keywords = preferences.keywords.filter((item) => item !== keyword);
        persistPreferences();
        renderView();
      }));
      keywordList.append(chip);
    }
  }
  keywordForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const keyword = keywordInput.value.trim();
    if (!keyword) return;
    if (!preferences.keywords.some((item) => item.toLowerCase() === keyword.toLowerCase())) {
      preferences.keywords = [...preferences.keywords, keyword].slice(0, 100);
      persistPreferences();
    }
    renderView();
  });
  keywordPanel.append(keywordList);
  viewOutput.append(keywordPanel);

  const projectPanel = createPanel('Projects in this browser', 'Only projects you add here appear in the project switcher.');
  if (!projects.length) {
    projectPanel.append(renderNoData(
      'No projects yet. Add a project to save one of your domains in this browser.',
      'Add a project',
      () => document.querySelector<HTMLDialogElement>('#project-dialog')?.showModal(),
    ));
  } else {
    const projectList = createElement('div', 'mt-4 grid gap-2 sm:grid-cols-2');
    for (const project of projects) {
      const row = createElement('div', 'flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3');
      const text = createElement('div', 'min-w-0');
      text.append(createElement('p', 'truncate text-xs font-bold text-slate-700', project.name));
      text.append(createElement('p', 'mt-1 truncate text-[10px] text-slate-400', project.domain));
      row.append(text);
      row.append(makeButton('Remove', 'shrink-0 text-[10px] font-bold text-red-600 hover:underline', () => {
        projects = projects.filter((item) => item.id !== project.id);
        if (activeProjectId === project.id) {
          activeProjectId = '';
          if (domainInput) domainInput.value = '';
          if (protocolSelect) protocolSelect.value = preferences.defaultProtocol;
        }
        clearInspectionState();
        persistProjects();
        updateProjectOptions();
        syncUrl();
        renderView();
      }));
      projectList.append(row);
    }
    projectPanel.append(projectList);
  }
  viewOutput.append(projectPanel);
}

function formatBytes(bytes: number) {
  return `${bytes.toLocaleString()} bytes · ${(bytes / 1024).toFixed(2)} KB`;
}

function showFilterChips() {
  const container = document.querySelector<HTMLElement>('#filter-chips');
  if (!container) return;
  container.replaceChildren();
  for (const [index, filter] of activeFilters.entries()) {
    const chip = createElement('span', 'inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-700');
    chip.append(document.createTextNode(`${filter.key}: ${filter.value}`));
    chip.append(makeButton('×', 'font-extrabold text-indigo-400 hover:text-indigo-800', () => {
      activeFilters.splice(index, 1);
      showFilterChips();
      syncUrl();
      renderView();
    }));
    container.append(chip);
  }
}

function loadFilterValues() {
  const key = document.querySelector<HTMLSelectElement>('#filter-key')?.value ?? 'device';
  const valueSelect = document.querySelector<HTMLSelectElement>('#filter-value');
  if (!valueSelect) return;
  const values: Record<string, string[]> = {
    device: ['mobile', 'desktop', 'tablet'],
    country: ['India', 'United States', 'United Kingdom'],
    channel: ['organic', 'direct', 'referral', 'paid'],
  };
  valueSelect.replaceChildren();
  for (const value of values[key] ?? []) {
    const option = createElement('option');
    option.value = value.toLowerCase();
    option.textContent = value;
    valueSelect.append(option);
  }
}

function normalizeDomain(value: string, fallbackProtocol: 'http' | 'https') {
  const input = value.trim();
  if (!input) throw new Error('Enter a domain or URL first.');
  const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(input) ? input : `${fallbackProtocol}://${input}`);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Enter a public HTTP or HTTPS URL without embedded credentials.');
  }
  return url;
}

async function readHtmlResponse(response: Response) {
  const declaredLength = Number(response.headers.get('content-length'));
  if (Number.isFinite(declaredLength) && declaredLength > maximumHtmlBytes) {
    throw new Error('The page is larger than the 2 MB inspection limit.');
  }
  const reader = response.body?.getReader();
  if (!reader) {
    const html = await response.text();
    if (new TextEncoder().encode(html).byteLength > maximumHtmlBytes) throw new Error('The page is larger than the 2 MB inspection limit.');
    return html;
  }
  const decoder = new TextDecoder();
  const chunks: string[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maximumHtmlBytes) {
      await reader.cancel();
      throw new Error('The page is larger than the 2 MB inspection limit.');
    }
    chunks.push(decoder.decode(value, { stream: true }));
  }
  chunks.push(decoder.decode());
  return chunks.join('');
}

async function scanTarget() {
  if (!domainInput || !protocolSelect || !scanButton || scanInProgress) return;
  if (scanAuthPromise) await scanAuthPromise;
  if (scanAuthError) {
    setScanStatus(scanAuthError, true);
    return;
  }
  if (!scanUserId) {
    setScanStatus('Sign up or log in to scan websites and save your history.', true);
    showScanSignupDialog();
    return;
  }

  let target: URL;
  try {
    target = normalizeDomain(domainInput.value, protocolSelect.value === 'http' ? 'http' : 'https');
    protocolSelect.value = target.protocol === 'http:' ? 'http' : 'https';
  } catch (error) {
    scanError = error instanceof Error ? error.message : 'Enter a valid HTTP or HTTPS URL.';
    latestScan = null;
    selectView('site.page-inspect', false);
    setScanStatus(scanError, true);
    return;
  }

  scanInProgress = true;
  scanError = null;
  scanErrorType = null;
  latestScan = null;
  scanButton.disabled = true;
  scanButton.setAttribute('aria-busy', 'true');
  domainInput.disabled = true;
  protocolSelect.disabled = true;
  if (scopeSelect) scopeSelect.disabled = true;
  if (projectSelect) projectSelect.disabled = true;
  selectView('site.page-inspect', false);
  setScanStatus('Checking your daily scan allowance…', false, true);
  syncUrl();
  let scanHistoryId: string | null = null;
  try {
    const reservation = await reserveScanCredit(target.href);
    scanHistoryId = reservation.id;
    setScanStatus(`Scan reserved · ${reservation.remaining} remaining today. Fetching live page…`, false, true);

    const response = await fetch(target.href, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      redirect: 'follow',
      headers: { Accept: 'text/html' },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const contentType = response.headers.get('content-type') ?? '';
    if (contentType && !contentType.toLowerCase().includes('text/html')) {
      throw new Error('The target did not return an HTML page.');
    }
    const html = await readHtmlResponse(response);
    if (!html.trim()) throw new Error('The target returned an empty response.');
    const sourceUrl = response.url || target.href;
    latestScan = inspectHtml(html, sourceUrl, response.status);
    syncUrl(true);
    try {
      await finishScanHistory(reservation.id, 'success');
      setScanStatus(`Page inspection complete · ${reservation.remaining} scans remaining today.`);
    } catch (error) {
      console.error('The scan completed but its history status was not updated.', error);
      setScanStatus('Scan complete, but its history status could not be updated.', true);
    }
  } catch (error) {
    console.error('Browser-based site inspection could not complete.', error);
    if (scanHistoryId) {
      try {
        await finishScanHistory(scanHistoryId, 'error');
      } catch (historyError) {
        console.error('The failed scan could not be marked in history.', historyError);
      }
    }
    if (error instanceof ScanLimitError || error instanceof ScanTrackingError) {
      scanError = error.message;
      if (!scanUserId && error instanceof ScanTrackingError) showScanSignupDialog();
    } else if (error instanceof TypeError && error.message.toLowerCase().includes('failed to fetch')) {
      scanError = "Scan Blocked by Target Site's Security.";
      scanErrorType = 'cors';
    } else if (error instanceof Error && /larger than the 2 MB inspection limit/.test(error.message)) {
      scanError = 'This page exceeds the 2 MB scan limit.';
    } else if (error instanceof Error && /did not return an HTML page|returned an empty response/.test(error.message)) {
      scanError = error.message;
    } else {
      scanError = 'Could not scan this domain. The site may have anti-scraping protection.';
    }
    setScanStatus(scanError, true);
  } finally {
    scanInProgress = false;
    scanButton.disabled = false;
    scanButton.removeAttribute('aria-busy');
    domainInput.disabled = false;
    protocolSelect.disabled = false;
    if (scopeSelect) scopeSelect.disabled = false;
    if (projectSelect) projectSelect.disabled = false;
    renderView();
  }
}

function saveCurrentPreset() {
  const project = projects.find((item) => item.id === activeProjectId);
  const name = `${project?.name ?? 'Project'} · ${currentMeta().title} · ${activeRange}`;
  const preset: SavedPreset = {
    id: crypto.randomUUID(),
    name,
    view: activeView,
    project: activeProjectId,
    domain: domainInput?.value.trim() ?? '',
    protocol: protocolSelect?.value === 'http' ? 'http' : 'https',
    scope: scopeSelect?.value ?? 'subdomains',
    range: activeRange,
    granularity: activeGranularity,
  };
  savedPresets = [preset, ...savedPresets].slice(0, 20);
  persistPresets();
  updatePresetOptions();
  const presetSelect = document.querySelector<HTMLSelectElement>('#preset-select');
  if (presetSelect) presetSelect.value = preset.id;
  setScanStatus(`Saved preset: ${name}`);
}

function applyPreset(presetId: string) {
  const preset = savedPresets.find((item) => item.id === presetId);
  if (!preset || !viewMeta.has(preset.view)) return;
  activeProjectId = preset.project;
  updateProjectOptions();
  if (domainInput) domainInput.value = preset.domain;
  if (protocolSelect) protocolSelect.value = preset.protocol;
  if (scopeSelect) scopeSelect.value = allowedScopes.has(preset.scope) ? preset.scope : 'subdomains';
  activeRange = allowedRanges.has(preset.range) ? preset.range : '30d';
  const rangeSelect = document.querySelector<HTMLSelectElement>('#date-range');
  if (rangeSelect) rangeSelect.value = activeRange;
  activeGranularity = allowedGranularities.has(preset.granularity) ? preset.granularity : 'daily';
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-granularity]')) {
    const selected = button.dataset.granularity === activeGranularity;
    button.classList.toggle('bg-indigo-600', selected);
    button.classList.toggle('text-white', selected);
    button.classList.toggle('text-slate-500', !selected);
  }
  selectView(preset.view, false);
  syncUrl();
}

function exportCurrentView() {
  const rows = latestScan
    ? [
      ['type', 'title', 'detail'],
      ...latestScan.metrics.issues.map((issue) => [issue.severity, issue.title, issue.detail]),
      ...latestScan.headings.map((heading) => ['heading', heading.level, heading.text]),
      ...latestScan.internalLinks.map((link) => ['internal-link', link.text, link.url]),
      ...latestScan.outgoingLinks.map((link) => ['outgoing-link', link.text, link.url]),
    ]
    : [
      ['view', 'project', 'domain', 'status'],
      [activeView, projects.find((item) => item.id === activeProjectId)?.name ?? '', domainInput?.value.trim() ?? '', 'No synchronized data'],
    ];
  const csv = rows.map((row) => row.map((field) => `"${field.replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const downloadUrl = URL.createObjectURL(blob);
  const link = createElement('a');
  link.href = downloadUrl;
  link.download = `rdelab-${activeView.replace(/\./g, '-')}-export.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
}

function updateMinifier() {
  const input = document.querySelector<HTMLTextAreaElement>('#minifier-input');
  const output = document.querySelector<HTMLTextAreaElement>('#minifier-output');
  const mode = document.querySelector<HTMLButtonElement>('[data-minify-mode][aria-pressed="true"]')?.dataset.minifyMode ?? 'css';
  if (!input || !output) return;
  const source = input.value;
  const shortened = mode === 'js' ? minifyJavaScript(source) : mode === 'html' ? minifyHtml(source) : minifyCss(source);
  output.value = shortened;
  const sourceSize = new TextEncoder().encode(source).byteLength;
  const outputSize = new TextEncoder().encode(shortened).byteLength;
  const originalSize = document.querySelector<HTMLElement>('#original-size');
  const shortenedSize = document.querySelector<HTMLElement>('#shortened-size');
  const savedSize = document.querySelector<HTMLElement>('#saved-size');
  if (originalSize) originalSize.textContent = formatBytes(sourceSize);
  if (shortenedSize) shortenedSize.textContent = formatBytes(outputSize);
  const savings = sourceSize ? Math.round((1 - outputSize / sourceSize) * 100) : 0;
  if (savedSize) savedSize.textContent = savings >= 0 ? `${savings}% saved` : `${Math.abs(savings)}% larger after shortening`;
}

function setMinifierMode(mode: string) {
  if (mode !== 'css' && mode !== 'js' && mode !== 'html') return;
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-minify-mode]')) {
    const selected = button.dataset.minifyMode === mode;
    button.setAttribute('aria-pressed', String(selected));
    button.classList.toggle('bg-indigo-600', selected);
    button.classList.toggle('text-white', selected);
    button.classList.toggle('text-slate-500', !selected);
  }
  const input = document.querySelector<HTMLTextAreaElement>('#minifier-input');
  if (input) input.placeholder = `Paste ${mode === 'js' ? 'JavaScript' : mode.toUpperCase()} to get started…`;
  updateMinifier();
}

function addProject(name: string, domain: string, protocol: 'http' | 'https') {
  const id = `manual-${crypto.randomUUID()}`;
  projects.push({ id, name, domain, protocol, source: 'manual' });
  activeProjectId = id;
  clearInspectionState();
  persistProjects();
  updateProjectOptions();
  if (domainInput) domainInput.value = domain;
  if (protocolSelect) protocolSelect.value = protocol;
  syncUrl();
  renderView();
}

function initialize() {
  if (!viewOutput || !domainInput || !protocolSelect || !scopeSelect) return;
  queryStateFromUrl();
  updateProjectOptions();
  const selectedProject = projects.find((project) => project.id === activeProjectId);
  if (!new URLSearchParams(window.location.search).has('target') && selectedProject?.domain) {
    domainInput.value = selectedProject.domain;
    protocolSelect.value = selectedProject.protocol;
  } else if (!new URLSearchParams(window.location.search).has('protocol')) {
    protocolSelect.value = preferences.defaultProtocol;
  }
  updatePresetOptions();
  loadFilterValues();
  showFilterChips();
  syncActiveNavigation();
  renderView();
  syncUrl(true);

  viewLinks.forEach((button) => {
    button.addEventListener('click', () => {
      const view = button.dataset.view;
      if (!view) return;
      if (view.startsWith('history.') && !scanUserId) {
        if (scanAuthError) setScanStatus(scanAuthError, true);
        else if (scanAuthReady) showScanSignupDialog();
        return;
      }
      selectView(view, true, button.dataset.title, button.dataset.group);
      if (window.matchMedia('(max-width: 1023px)').matches) {
        secondarySidebar?.classList.add('hidden');
        mobileSidebarToggle?.setAttribute('aria-expanded', 'false');
      }
    });
  });

  domainForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    void scanTarget();
  });
  projectSelect?.addEventListener('change', () => {
    activeProjectId = projectSelect.value;
    const project = projects.find((item) => item.id === activeProjectId);
    if (project) {
      domainInput.value = project.domain;
      protocolSelect.value = project.protocol;
    } else {
      domainInput.value = '';
      protocolSelect.value = preferences.defaultProtocol;
    }
    clearInspectionState();
    syncUrl();
  });
  domainInput.addEventListener('input', clearInspectionState);
  protocolSelect.addEventListener('change', () => {
    clearInspectionState();
    syncUrl();
  });
  scopeSelect.addEventListener('change', () => {
    clearInspectionState();
    syncUrl();
  });
  document.querySelector<HTMLSelectElement>('#date-range')?.addEventListener('change', (event) => {
    const value = (event.currentTarget as HTMLSelectElement).value;
    activeRange = allowedRanges.has(value) ? value : '30d';
    syncUrl();
  });
  document.querySelector<HTMLInputElement>('#compare-toggle')?.addEventListener('change', () => syncUrl());
  document.querySelectorAll<HTMLButtonElement>('[data-granularity]').forEach((button) => {
    button.addEventListener('click', () => {
      const value = button.dataset.granularity ?? 'daily';
      activeGranularity = allowedGranularities.has(value) ? value : 'daily';
      for (const item of document.querySelectorAll<HTMLButtonElement>('[data-granularity]')) {
        const selected = item === button;
        item.classList.toggle('bg-indigo-600', selected);
        item.classList.toggle('text-white', selected);
        item.classList.toggle('text-slate-500', !selected);
      }
      syncUrl();
      if (activeView.startsWith('traffic.')) renderView();
    });
  });

  const filterPicker = document.querySelector<HTMLElement>('#filter-picker');
  document.querySelector<HTMLButtonElement>('#add-filter')?.addEventListener('click', () => {
    filterPicker?.classList.toggle('hidden');
    filterPicker?.classList.toggle('flex');
  });
  document.querySelector<HTMLSelectElement>('#filter-key')?.addEventListener('change', loadFilterValues);
  document.querySelector<HTMLButtonElement>('#apply-filter')?.addEventListener('click', () => {
    const key = document.querySelector<HTMLSelectElement>('#filter-key')?.value ?? '';
    const value = document.querySelector<HTMLSelectElement>('#filter-value')?.value ?? '';
    if (!allowedFilterKeys.has(key) || !value) return;
    if (!activeFilters.some((filter) => filter.key === key && filter.value === value)) activeFilters.push({ key, value });
    showFilterChips();
    syncUrl();
    renderView();
  });
  document.querySelector<HTMLButtonElement>('#save-preset')?.addEventListener('click', saveCurrentPreset);
  document.querySelector<HTMLSelectElement>('#preset-select')?.addEventListener('change', (event) => {
    const presetId = (event.currentTarget as HTMLSelectElement).value;
    if (presetId) applyPreset(presetId);
  });
  document.querySelector<HTMLButtonElement>('#export-view')?.addEventListener('click', exportCurrentView);
  mobileSidebarToggle?.addEventListener('click', () => {
    const isOpen = mobileSidebarToggle.getAttribute('aria-expanded') === 'true';
    secondarySidebar?.classList.toggle('hidden', isOpen);
    mobileSidebarToggle.setAttribute('aria-expanded', String(!isOpen));
  });
  document.querySelector<HTMLButtonElement>('#add-project')?.addEventListener('click', () => {
    document.querySelector<HTMLDialogElement>('#project-dialog')?.showModal();
  });
  signOutButton?.addEventListener('click', async () => {
    if (!browserSupabase || !scanUserId) return;
    signOutButton.disabled = true;
    signOutButton.setAttribute('aria-busy', 'true');
    try {
      const { error } = await browserSupabase.auth.signOut();
      if (error) {
        console.error('SEO Site Explorer sign-out failed.', error);
        setScanStatus('Could not sign out. Please try again.', true);
        return;
      }
      setScanStatus('You have been signed out.', false);
    } catch (error) {
      console.error('SEO Site Explorer sign-out failed.', error);
      setScanStatus('Could not sign out. Please try again.', true);
    } finally {
      signOutButton.disabled = false;
      signOutButton.removeAttribute('aria-busy');
    }
  });
  document.querySelector<HTMLButtonElement>('#close-project-dialog')?.addEventListener('click', () => {
    document.querySelector<HTMLDialogElement>('#project-dialog')?.close();
  });
  document.querySelector<HTMLButtonElement>('#cancel-project')?.addEventListener('click', () => {
    document.querySelector<HTMLDialogElement>('#project-dialog')?.close();
  });
  document.querySelector<HTMLFormElement>('#project-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const nameInput = document.querySelector<HTMLInputElement>('#project-name');
    const domainValue = document.querySelector<HTMLInputElement>('#project-domain')?.value ?? '';
    const error = document.querySelector<HTMLElement>('#project-form-error');
    if (!nameInput || !error) return;
    try {
      const url = normalizeDomain(domainValue, preferences.defaultProtocol);
      error.classList.add('hidden');
      addProject(nameInput.value.trim(), url.host, url.protocol === 'http:' ? 'http' : 'https');
      document.querySelector<HTMLDialogElement>('#project-dialog')?.close();
      nameInput.value = '';
    } catch (validationError) {
      error.textContent = validationError instanceof Error ? validationError.message : 'Enter a valid website domain.';
      error.classList.remove('hidden');
    }
  });
  document.querySelectorAll<HTMLButtonElement>('[data-minify-mode]').forEach((button) => {
    button.addEventListener('click', () => setMinifierMode(button.dataset.minifyMode ?? 'css'));
  });
  document.querySelector<HTMLTextAreaElement>('#minifier-input')?.addEventListener('input', updateMinifier);
  document.querySelector<HTMLButtonElement>('#copy-code')?.addEventListener('click', async () => {
    const output = document.querySelector<HTMLTextAreaElement>('#minifier-output');
    const status = document.querySelector<HTMLElement>('#minifier-status');
    if (!output || !status) return;
    if (!output.value) {
      status.textContent = 'Add source code before copying the minified output.';
      return;
    }
    try {
      await navigator.clipboard.writeText(output.value);
      status.textContent = 'Minified code copied to the clipboard.';
    } catch (error) {
      console.error('Could not copy minified code.', error);
      status.textContent = 'Clipboard access was denied. Select and copy the output manually.';
    }
  });
  document.querySelector<HTMLButtonElement>('#download-code')?.addEventListener('click', () => {
    const output = document.querySelector<HTMLTextAreaElement>('#minifier-output');
    const status = document.querySelector<HTMLElement>('#minifier-status');
    const mode = document.querySelector<HTMLButtonElement>('[data-minify-mode][aria-pressed="true"]')?.dataset.minifyMode ?? 'css';
    if (!output || !status) return;
    if (!output.value) {
      status.textContent = 'Add source code before downloading a file.';
      return;
    }
    const blob = new Blob([output.value], { type: mode === 'css' ? 'text/css' : mode === 'js' ? 'text/javascript' : 'text/html' });
    const downloadUrl = URL.createObjectURL(blob);
    const link = createElement('a');
    link.href = downloadUrl;
    link.download = `rdelab-shortened.min.${mode}`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    status.textContent = `Downloaded rdelab-shortened.min.${mode}.`;
  });

  window.addEventListener('popstate', () => {
    activeFilters = [];
    queryStateFromUrl();
    if (projectSelect) projectSelect.value = activeProjectId;
    const project = projects.find((item) => item.id === activeProjectId);
    if (projectSelect && domainInput && !new URLSearchParams(window.location.search).has('target')) domainInput.value = project?.domain ?? '';
    showFilterChips();
    syncActiveNavigation();
    renderView();
  });

  updateMinifier();
}

initialize();
initializeScanAuth();
