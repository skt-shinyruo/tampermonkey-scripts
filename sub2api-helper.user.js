// ==UserScript==
// @name         Sub2API Helper
// @namespace    https://github.com/skt-shinyruo/tampermonkey-scripts
// @version      0.22.69
// @description  为 Sub2API 管理端提供深色、浅色、系统主题模式和侧边栏收起状态记忆；为账号管理页、分组管理页、用户管理页及其它带分页的页面增加按页面独立的每页数量记忆与当前页码记忆；为账号管理页增加使用记录快捷入口和缓存命中率展示；为使用记录页增加日期范围、粒度、每页记忆与自动刷新倒计时，并为仪表盘增加时间范围和粒度记忆。
// @match        *://*/*
// @updateURL    https://raw.githubusercontent.com/skt-shinyruo/tampermonkey-scripts/build/sub2api-helper.user.js
// @downloadURL  https://raw.githubusercontent.com/skt-shinyruo/tampermonkey-scripts/build/sub2api-helper.user.js
// @grant        GM_deleteValue
// @grant        GM_getValue
// @grant        GM_registerMenuCommand
// @grant        GM_setValue
// @run-at       document-start
// ==/UserScript==

(function () {
  'use strict';

  const SCRIPT_VERSION = '0.22.69';
  const STORAGE_NAMESPACE = 'sub2api-helper';
  const STORAGE_MISSING = {};
  const STORAGE_READ_CACHE_MS = 2000;
  const SETTINGS_MENU_LABEL = 'Sub2API Helper 设置';
  const STORAGE_NAMES = {
    ADMIN_ACCOUNTS_PAGE_SIZE: 'admin-accounts-page-size',
    ADMIN_ANNOUNCEMENTS_PAGE_SIZE: 'admin-announcements-page-size',
    ADMIN_AUDIT_LOGS_PAGE_SIZE: 'admin-audit-logs-page-size',
    ADMIN_AFFILIATES_INVITES_PAGE_SIZE: 'admin-affiliates-invites-page-size',
    ADMIN_AFFILIATES_REBATES_PAGE_SIZE: 'admin-affiliates-rebates-page-size',
    ADMIN_AFFILIATES_TRANSFERS_PAGE_SIZE: 'admin-affiliates-transfers-page-size',
    ADMIN_CHANNEL_MONITOR_PAGE_SIZE: 'admin-channel-monitor-page-size',
    ADMIN_CHANNELS_PAGE_SIZE: 'admin-channels-page-size',
    ADMIN_ORDERS_PAGE_SIZE: 'admin-orders-page-size',
    ADMIN_OPS_PAGE_SIZE: 'admin-ops-page-size',
    ADMIN_PROMPT_AUDIT_PAGE_SIZE: 'admin-prompt-audit-page-size',
    ADMIN_PROXIES_PAGE_SIZE: 'admin-proxies-page-size',
    ADMIN_PROMO_CODES_PAGE_SIZE: 'admin-promo-codes-page-size',
    ADMIN_REDEEM_PAGE_SIZE: 'admin-redeem-page-size',
    ADMIN_RISK_CONTROL_PAGE_SIZE: 'admin-risk-control-page-size',
    ADMIN_SUBSCRIPTIONS_PAGE_SIZE: 'admin-subscriptions-page-size',
    ADMIN_ACCOUNTS_FILTER_GROUP: 'admin-accounts-filter-group',
    ADMIN_ACCOUNTS_FILTER_PLATFORM: 'admin-accounts-filter-platform',
    ADMIN_ACCOUNTS_FILTER_PRIVACY: 'admin-accounts-filter-privacy',
    ADMIN_ACCOUNTS_FILTER_STATUS: 'admin-accounts-filter-status',
    ADMIN_ACCOUNTS_FILTER_TYPE: 'admin-accounts-filter-type',
    ADMIN_ACCOUNTS_HIT_RATE_INTERVAL: 'admin-accounts-hit-rate-interval',
    ADMIN_ACCOUNTS_HIT_RATE_TRACKED: 'admin-accounts-hit-rate-tracked',
    ADMIN_ACCOUNTS_HIT_RATE_YESTERDAY: 'admin-accounts-hit-rate-yesterday',
    ADMIN_DASHBOARD_DATE_RANGE: 'admin-dashboard-date-range',
    ADMIN_DASHBOARD_GRANULARITY: 'admin-dashboard-granularity',
    ADMIN_GROUPS_PAGE_SIZE: 'admin-groups-page-size',
    ADMIN_USAGE_DATE_RANGE: 'admin-usage-date-range',
    ADMIN_USAGE_GRANULARITY: 'admin-usage-granularity',
    ADMIN_USAGE_PAGE_SIZE: 'admin-usage-page-size',
    ADMIN_USERS_PAGE_SIZE: 'admin-users-page-size',
    AUTO_REFRESH: 'auto-refresh-ms',
    BATCH_IMAGE_PAGE_SIZE: 'batch-image-page-size',
    DASHBOARD_DATE_RANGE: 'dashboard-date-range',
    DASHBOARD_GRANULARITY: 'dashboard-granularity',
    KEYS_PAGE_SIZE: 'keys-page-size',
    PAGE_SIZE: 'usage-page-size',
    USER_ORDERS_PAGE_SIZE: 'user-orders-page-size',
    USER_REDEEM_PAGE_SIZE: 'user-redeem-page-size',
    SIDEBAR_COLLAPSED: 'sidebar-collapsed',
    SIDEBAR_WIDTH_MODE: 'sidebar-width-mode',
    SIDEBAR_WIDTH_PX: 'sidebar-width-px',
    USAGE_DATE_RANGE: 'usage-date-range',
    USAGE_GRANULARITY: 'usage-granularity',
  };
  const EXCLUDED_ORIGINS_STORAGE_NAME = 'excluded-origins';
  const THEME_MODE_STORAGE_NAME = 'theme-mode';
  const THEME_MODE_VALUES = {
    DARK: 'dark',
    LIGHT: 'light',
    SYSTEM: 'system',
  };
  const THEME_MODE_OPTIONS = [
    {
      description: '跟随系统或浏览器的深浅色偏好。',
      label: '系统',
      value: THEME_MODE_VALUES.SYSTEM,
    },
    {
      description: '始终使用浅色界面。',
      label: '浅色模式',
      value: THEME_MODE_VALUES.LIGHT,
    },
    {
      description: '始终使用深色界面。',
      label: '深色模式',
      value: THEME_MODE_VALUES.DARK,
    },
  ];
  const SIDEBAR_WIDTH_MODE_VALUES = {
    DEFAULT: 'default',
    COMPACT: 'compact',
    CUSTOM: 'custom',
  };
  const SIDEBAR_WIDTH_MODE_OPTIONS = [
    {
      description: '不覆盖 Sub2API 原始侧边栏宽度。',
      label: '原始',
      value: SIDEBAR_WIDTH_MODE_VALUES.DEFAULT,
    },
    {
      description: '使用 160px 的紧凑宽度。',
      label: '紧凑',
      value: SIDEBAR_WIDTH_MODE_VALUES.COMPACT,
    },
    {
      description: '使用自定义像素宽度。',
      label: '自定义',
      value: SIDEBAR_WIDTH_MODE_VALUES.CUSTOM,
    },
  ];
  const SIDEBAR_WIDTH_MIN_PX = 120;
  const SIDEBAR_WIDTH_MAX_PX = 260;
  const SIDEBAR_WIDTH_COMPACT_PX = 160;
  const SIDEBAR_WIDTH_DESKTOP_MIN_VIEWPORT_PX = 900;
  const SETTINGS_GROUPS = {
    ADMIN_ACCOUNTS: 'admin-accounts',
    ADMIN_DASHBOARD: 'admin-dashboard',
    ADMIN_GROUPS: 'admin-groups',
    ADMIN_USAGE: 'admin-usage',
    ADMIN_USERS: 'admin-users',
    DASHBOARD: 'dashboard',
    OTHER_PAGES: 'other-pages',
    USAGE: 'usage',
  };
  const FEATURE_IDS = {
    ADMIN_ACCOUNTS_FILTERS: 'admin-accounts-filters',
    ADMIN_ACCOUNTS_HIT_RATE: 'admin-accounts-hit-rate',
    ADMIN_ACCOUNTS_PAGE_SIZE: 'admin-accounts-page-size',
    ADMIN_ACCOUNTS_USAGE_LINK: 'admin-accounts-usage-link',
    ADMIN_DASHBOARD_DATE_RANGE: 'admin-dashboard-date-range',
    ADMIN_DASHBOARD_GRANULARITY: 'admin-dashboard-granularity',
    ADMIN_GROUPS_PAGE_SIZE: 'admin-groups-page-size',
    ADMIN_USAGE_DATE_RANGE: 'admin-usage-date-range',
    ADMIN_USAGE_GRANULARITY: 'admin-usage-granularity',
    ADMIN_USAGE_PAGE_SIZE: 'admin-usage-page-size',
    ADMIN_USERS_PAGE_SIZE: 'admin-users-page-size',
    DASHBOARD_DATE_RANGE: 'dashboard-date-range',
    DASHBOARD_GRANULARITY: 'dashboard-granularity',
    EXTRA_PAGE_SIZE: 'extra-page-size',
    PAGE_NUMBER_MEMORY: 'page-number-memory',
    SIDEBAR_STATE: 'sidebar-state',
    THEME_SYNC: 'theme-sync',
    USAGE_AUTO_REFRESH: 'usage-auto-refresh',
    USAGE_DATE_RANGE: 'usage-date-range',
    USAGE_GRANULARITY: 'usage-granularity',
    USAGE_PAGE_SIZE: 'usage-page-size',
  };
  const FEATURE_SETTINGS = [
    {
      description: '记住并恢复侧边栏收起或展开状态。',
      id: FEATURE_IDS.SIDEBAR_STATE,
      label: '侧边栏状态记忆',
    },
    {
      description: '记住每个页面主表的当前页码；筛选、排序、日期范围或每页数量变化时回到第 1 页。',
      id: FEATURE_IDS.PAGE_NUMBER_MEMORY,
      label: '当前页码记忆',
    },
    {
      description: '记住 /usage tab 的日期范围，并同步改写使用记录请求。',
      groupId: SETTINGS_GROUPS.USAGE,
      id: FEATURE_IDS.USAGE_DATE_RANGE,
      label: '使用记录 tab (/usage) - 日期范围',
    },
    {
      description: '记住 /usage tab 的粒度选择。',
      groupId: SETTINGS_GROUPS.USAGE,
      id: FEATURE_IDS.USAGE_GRANULARITY,
      label: '使用记录 tab (/usage) - 粒度',
    },
    {
      description: '记住 /usage tab 每页显示数量。',
      groupId: SETTINGS_GROUPS.USAGE,
      id: FEATURE_IDS.USAGE_PAGE_SIZE,
      label: '使用记录 tab (/usage) - 每页数量',
    },
    {
      description: '在 /usage tab 增加自动刷新和倒计时控件。',
      groupId: SETTINGS_GROUPS.USAGE,
      id: FEATURE_IDS.USAGE_AUTO_REFRESH,
      label: '使用记录自动刷新 tab (/usage)',
    },
    {
      description: '记住 /admin/usage tab 的日期范围，并同步改写管理端使用记录请求。',
      groupId: SETTINGS_GROUPS.ADMIN_USAGE,
      id: FEATURE_IDS.ADMIN_USAGE_DATE_RANGE,
      label: '管理端使用记录 tab (/admin/usage) - 日期范围',
    },
    {
      description: '记住 /admin/usage tab 的粒度选择。',
      groupId: SETTINGS_GROUPS.ADMIN_USAGE,
      id: FEATURE_IDS.ADMIN_USAGE_GRANULARITY,
      label: '管理端使用记录 tab (/admin/usage) - 粒度',
    },
    {
      description: '记住 /admin/usage tab 每页显示数量。',
      groupId: SETTINGS_GROUPS.ADMIN_USAGE,
      id: FEATURE_IDS.ADMIN_USAGE_PAGE_SIZE,
      label: '管理端使用记录 tab (/admin/usage) - 每页数量',
    },
    {
      description: '记住 /admin/accounts tab 的平台、类型、状态、Privacy 和分组筛选。',
      groupId: SETTINGS_GROUPS.ADMIN_ACCOUNTS,
      id: FEATURE_IDS.ADMIN_ACCOUNTS_FILTERS,
      label: '账号管理 tab (/admin/accounts) - 筛选条件',
    },
    {
      description: '记住 /admin/accounts tab 每页显示数量。',
      groupId: SETTINGS_GROUPS.ADMIN_ACCOUNTS,
      id: FEATURE_IDS.ADMIN_ACCOUNTS_PAGE_SIZE,
      label: '账号管理 tab (/admin/accounts) - 每页数量',
    },
    {
      description: '在 /admin/accounts tab 的每个账号行展示缓存命中率，并支持按账号定时自动获取。',
      groupId: SETTINGS_GROUPS.ADMIN_ACCOUNTS,
      id: FEATURE_IDS.ADMIN_ACCOUNTS_HIT_RATE,
      label: '账号管理 tab (/admin/accounts) - 缓存命中率',
    },
    {
      description: '在 /admin/accounts tab 的每个账号行增加使用记录快捷入口，并在 /admin/usage 深链中自动回填账户筛选。',
      groupId: SETTINGS_GROUPS.ADMIN_ACCOUNTS,
      id: FEATURE_IDS.ADMIN_ACCOUNTS_USAGE_LINK,
      label: '账号管理 tab (/admin/accounts) - 使用记录快捷入口',
    },
    {
      description: '记住 /admin/groups tab 每页显示数量。',
      groupId: SETTINGS_GROUPS.ADMIN_GROUPS,
      id: FEATURE_IDS.ADMIN_GROUPS_PAGE_SIZE,
      label: '分组管理 tab (/admin/groups) - 每页数量',
    },
    {
      description: '记住 /admin/users tab 每页显示数量。',
      groupId: SETTINGS_GROUPS.ADMIN_USERS,
      id: FEATURE_IDS.ADMIN_USERS_PAGE_SIZE,
      label: '用户管理 tab (/admin/users) - 每页数量',
    },
    {
      description: '记住 /dashboard tab 的日期范围，并同步改写仪表盘趋势请求。',
      groupId: SETTINGS_GROUPS.DASHBOARD,
      id: FEATURE_IDS.DASHBOARD_DATE_RANGE,
      label: '仪表盘 tab (/dashboard) - 日期范围',
    },
    {
      description: '记住 /dashboard tab 的粒度选择。',
      groupId: SETTINGS_GROUPS.DASHBOARD,
      id: FEATURE_IDS.DASHBOARD_GRANULARITY,
      label: '仪表盘 tab (/dashboard) - 粒度',
    },
    {
      description: '记住 /admin/dashboard tab 的日期范围，并同步改写管理端仪表盘请求。',
      groupId: SETTINGS_GROUPS.ADMIN_DASHBOARD,
      id: FEATURE_IDS.ADMIN_DASHBOARD_DATE_RANGE,
      label: '管理端仪表盘 tab (/admin/dashboard) - 日期范围',
    },
    {
      description: '记住 /admin/dashboard tab 的粒度选择。',
      groupId: SETTINGS_GROUPS.ADMIN_DASHBOARD,
      id: FEATURE_IDS.ADMIN_DASHBOARD_GRANULARITY,
      label: '管理端仪表盘 tab (/admin/dashboard) - 粒度',
    },
    {
      description: '记住公告、渠道、代理、兑换、订阅、审计、风控、订单、返利、提示词审计、运维、用户订单、兑换历史和批量生图等页面的每页显示数量；每个页面独立保存。',
      groupId: SETTINGS_GROUPS.OTHER_PAGES,
      id: FEATURE_IDS.EXTRA_PAGE_SIZE,
      label: '其它页面 - 每页数量',
    },
  ];
  const PAGE_THEME_STORAGE_KEY = 'theme';
  const WAIT_INTERVAL_MS = 250;
  const WAIT_TIMEOUT_MS = 15000;
  const RANGE_RESTORE_SETTLE_TIMEOUT_MS = 1000;
  const RANGE_RESTORE_ATTEMPT_LIMIT = 3;
  const AUTO_REFRESH_COUNTDOWN_INTERVAL_MS = 1000;
  const THEME_TOGGLE_WAIT_TIMEOUT_MS = 5000;
  const THEME_SYNC_RETRY_DELAY_MS = 500;
  const PAGE_SIZE_SELECTION_WINDOW_MS = 5000;
  const PAGE_SIZE_SAVE_DELAY_MS = 150;
  const DATE_RANGE_SELECTION_WINDOW_MS = 5000;
  const SIDEBAR_STATE_SAVE_DELAY_MS = 150;
  const SIDEBAR_STATE_SETTLE_TIMEOUT_MS = 1200;
  const SIDEBAR_STATE_SETTLE_INTERVAL_MS = 100;
  const SIDEBAR_STATE_RESTORE_IN_FLIGHT_MS = 1200;
  const FOREGROUND_REFRESH_WAIT_TIMEOUT_MS = 3000;
  const FOREGROUND_WATCH_INTERVAL_MS = 1000;
  const FOREGROUND_WATCH_GAP_MS = 2500;
  const AUTO_REFRESH_DEBUG_EVENT_LIMIT = 8;
  const USAGE_LOG_ROW_CACHE_LIMIT = 600;
  const AUTO_REFRESH_OPTIONS = [
    { value: 'off', label: '关闭', ms: 0 },
    { value: '5000', label: '5s', ms: 5000 },
    { value: '10000', label: '10s', ms: 10000 },
    { value: '30000', label: '30s', ms: 30000 },
    { value: '60000', label: '1分钟', ms: 60000 },
  ];
  const ADMIN_DASHBOARD_DATE_RANGE_API_PATHS = [
    '/api/v1/admin/dashboard/trend',
    '/api/v1/admin/dashboard/models',
    '/api/v1/admin/dashboard/groups',
    '/api/v1/admin/dashboard/snapshot-v2',
    '/api/v1/admin/dashboard/api-keys-trend',
    '/api/v1/admin/dashboard/users-trend',
    '/api/v1/admin/dashboard/users-ranking',
    '/api/v1/admin/dashboard/user-breakdown',
  ];
  const AUTO_REFRESH_STATE = {
    OFF: 'off',
    RUNNING: 'running',
    PAUSED_HIDDEN: 'paused-hidden',
    RESUMING: 'resuming',
  };
  const PAGE_SIZE_OPTIONS = ['10', '20', '50', '100', '200', '500'];
  const PAGE_NUMBER_API_PATHS = {
    [STORAGE_NAMES.ADMIN_ACCOUNTS_PAGE_SIZE]: '/api/v1/admin/accounts',
    [STORAGE_NAMES.ADMIN_ANNOUNCEMENTS_PAGE_SIZE]: '/api/v1/admin/announcements',
    [STORAGE_NAMES.ADMIN_AUDIT_LOGS_PAGE_SIZE]: '/api/v1/admin/audit-logs',
    [STORAGE_NAMES.ADMIN_AFFILIATES_INVITES_PAGE_SIZE]: '/api/v1/admin/affiliates/invites',
    [STORAGE_NAMES.ADMIN_AFFILIATES_REBATES_PAGE_SIZE]: '/api/v1/admin/affiliates/rebates',
    [STORAGE_NAMES.ADMIN_AFFILIATES_TRANSFERS_PAGE_SIZE]: '/api/v1/admin/affiliates/transfers',
    [STORAGE_NAMES.ADMIN_CHANNEL_MONITOR_PAGE_SIZE]: '/api/v1/admin/channel-monitors',
    [STORAGE_NAMES.ADMIN_CHANNELS_PAGE_SIZE]: '/api/v1/admin/channels',
    [STORAGE_NAMES.ADMIN_GROUPS_PAGE_SIZE]: '/api/v1/admin/groups',
    [STORAGE_NAMES.ADMIN_ORDERS_PAGE_SIZE]: '/api/v1/admin/payment/orders',
    [STORAGE_NAMES.ADMIN_OPS_PAGE_SIZE]: '/api/v1/admin/ops/system-logs',
    [STORAGE_NAMES.ADMIN_PROMPT_AUDIT_PAGE_SIZE]: '/api/v1/admin/prompt-audit/events',
    [STORAGE_NAMES.ADMIN_PROXIES_PAGE_SIZE]: '/api/v1/admin/proxies',
    [STORAGE_NAMES.ADMIN_PROMO_CODES_PAGE_SIZE]: '/api/v1/admin/promo-codes',
    [STORAGE_NAMES.ADMIN_REDEEM_PAGE_SIZE]: '/api/v1/admin/redeem-codes',
    [STORAGE_NAMES.ADMIN_RISK_CONTROL_PAGE_SIZE]: '/api/v1/admin/risk-control/logs',
    [STORAGE_NAMES.ADMIN_SUBSCRIPTIONS_PAGE_SIZE]: '/api/v1/admin/subscriptions',
    [STORAGE_NAMES.ADMIN_USAGE_PAGE_SIZE]: '/api/v1/admin/usage',
    [STORAGE_NAMES.ADMIN_USERS_PAGE_SIZE]: '/api/v1/admin/users',
    [STORAGE_NAMES.KEYS_PAGE_SIZE]: '/api/v1/keys',
    [STORAGE_NAMES.PAGE_SIZE]: '/api/v1/usage',
    [STORAGE_NAMES.USER_ORDERS_PAGE_SIZE]: '/api/v1/payment/orders/my',
  };
  const PAGE_NUMBER_API_PATH_SET = new Set(Object.values(PAGE_NUMBER_API_PATHS));
  const PAGE_NUMBER_IGNORED_QUERY_KEYS = new Set([
    'page',
    '_',
    't',
    'timestamp',
    'cache_bust',
    'no_cache',
  ]);
  const PAGE_NUMBER_RESTORE_DELAY_MS = 150;
  const PAGE_NUMBER_RESTORE_TIMEOUT_MS = 3000;
  const ADMIN_ACCOUNTS_FILTERS = [
    {
      defaultLabel: '全部平台',
      id: 'platform',
      storageName: STORAGE_NAMES.ADMIN_ACCOUNTS_FILTER_PLATFORM,
    },
    {
      defaultLabel: '全部类型',
      id: 'type',
      storageName: STORAGE_NAMES.ADMIN_ACCOUNTS_FILTER_TYPE,
    },
    {
      defaultLabel: '全部状态',
      id: 'status',
      storageName: STORAGE_NAMES.ADMIN_ACCOUNTS_FILTER_STATUS,
    },
    {
      defaultLabel: '全部Privacy状态',
      id: 'privacy',
      storageName: STORAGE_NAMES.ADMIN_ACCOUNTS_FILTER_PRIVACY,
    },
    {
      defaultLabel: '全部分组',
      fallbackOnMissing: true,
      id: 'group',
      storageName: STORAGE_NAMES.ADMIN_ACCOUNTS_FILTER_GROUP,
    },
  ];

  let rangeRestoreInFlight = false;
  let rangeRestoreToken = 0;
  let usageRequestRewriteInstalled = false;
  let autoRefreshTimer = null;
  let autoRefreshCountdownTimer = null;
  let autoRefreshButton = null;
  let autoRefreshMenu = null;
  let activeAutoRefreshValue = 'off';
  let nextAutoRefreshAt = null;
  let browserThemeMediaQuery = null;
  let browserThemeWatcherInstalled = false;
  let pageVisibilityWatcherInstalled = false;
  let pageSizeWatcherInstalled = false;
  let clickHooksInstalled = false;
  let autoRefreshMenuCloseHookInstalled = false;
  let settingsLauncherButton = null;
  let settingsPanelRoot = null;
  let settingsPanelThemeObserver = null;
  let settingsPanelThemeMediaHandler = null;
  let urlWatcherInstalled = false;
  let activationWatcherInstalled = false;
  let activationWatcherObserver = null;
  let activationRetryInFlight = false;
  let activationRetryToken = 0;
  let helperActivated = false;
  let themeSyncInFlight = false;
  let pageSizeSelectionActiveUntil = 0;
  let pageSizeSelectionPathname = null;
  let pageSizeSelectionStorageName = null;
  let pageSizeRestoreInFlight = false;
  let pageSizeRestoreToken = 0;
  let sidebarSelectionActiveUntil = 0;
  let sidebarSelectionPreviousState = null;
  let sidebarRestoreInFlightUntil = 0;
  let sidebarWidthStyleElement = null;
  let sidebarWidthResizeWatcherInstalled = false;
  let usageTableEnhancementScheduled = false;
  const usageLogRowsById = new Map();
  const usageLogRowsByRequestId = new Map();
  let lastObservedPageSizeValue = null;
  const labeledSelectButtonCache = new Map();
  let granularitySelectionActiveUntil = 0;
  let lastObservedGranularityValue = null;
  let adminAccountsFilterSelectionActiveUntil = 0;
  let activeAdminAccountsFilterId = null;
  let adminAccountsFilterRestoreInFlight = false;
  let adminAccountsFilterRestoreToken = 0;
  let dateRangeSelectionActiveUntil = 0;
  let autoRefreshState = AUTO_REFRESH_STATE.OFF;
  let lastForegroundRefreshAt = 0;
  let foregroundWatcherInstalled = false;
  let lastKnownForeground = null;
  let lastForegroundWatchAt = 0;
  let autoRefreshPausedByBackground = false;
  let autoRefreshResumeToken = 0;
  let lastAutoRefreshEvent = 'boot';
  let autoRefreshDebugEvents = [];
  // Read cache for hot-path feature flags; any storage write clears it, so
  // same-tab toggles are immediate and cross-tab changes land within the TTL.
  let featureFlagCache = null;

  const storage = {
    get(key, fallback = null) {
      try {
        return GM_getValue(key, fallback);
      } catch (error) {
        const raw = localStorage.getItem(key);
        if (!raw) {
          return fallback;
        }
        try {
          return JSON.parse(raw);
        } catch (parseError) {
          return fallback;
        }
      }
    },
    set(key, value) {
      try {
        GM_setValue(key, value);
      } catch (error) {
        localStorage.setItem(key, JSON.stringify(value));
      }
      featureFlagCache = null;
    },
    delete(key) {
      try {
        GM_deleteValue(key);
      } catch (error) {
        localStorage.removeItem(key);
      }
      featureFlagCache = null;
    },
  };

  function getCurrentOrigin() {
    return location.origin || new URL(location.href).origin;
  }

  function getScopedStorageKey(name) {
    return `${STORAGE_NAMESPACE}:${getCurrentOrigin()}:${name}`;
  }

  function getGlobalSettingsStorageKey(name) {
    return `${STORAGE_NAMESPACE}:global:${name}`;
  }

  function getCurrentPageSettingsStorageKey(name) {
    return `${STORAGE_NAMESPACE}:${getCurrentOrigin()}:${location.pathname}:${name}`;
  }

  function getGlobalFeatureSettingsStorageKey(featureId) {
    return getGlobalSettingsStorageKey(`feature:${featureId}:enabled`);
  }

  function getCurrentPageFeatureSettingsStorageKey(featureId) {
    return getCurrentPageSettingsStorageKey(`feature:${featureId}:enabled`);
  }

  function normalizeOrigin(origin) {
    if (!origin) {
      return '';
    }
    try {
      return new URL(origin).origin;
    } catch {
      return String(origin).trim();
    }
  }

  function getExcludedOrigins() {
    const raw = storage.get(getGlobalSettingsStorageKey(EXCLUDED_ORIGINS_STORAGE_NAME), []);
    if (!Array.isArray(raw)) {
      return [];
    }
    return [...new Set(raw.map(normalizeOrigin).filter(Boolean))];
  }

  function setExcludedOrigins(origins) {
    const normalized = [...new Set((origins || []).map(normalizeOrigin).filter(Boolean))];
    storage.set(getGlobalSettingsStorageKey(EXCLUDED_ORIGINS_STORAGE_NAME), normalized);
  }

  function isOriginExcluded(origin) {
    const target = normalizeOrigin(origin);
    return Boolean(target && getExcludedOrigins().includes(target));
  }

  function isCurrentOriginExcluded() {
    return isOriginExcluded(getCurrentOrigin());
  }

  function setOriginExcluded(origin, excluded) {
    const target = normalizeOrigin(origin);
    if (!target) {
      return;
    }
    const list = getExcludedOrigins();
    const exists = list.includes(target);
    if (excluded && !exists) {
      list.push(target);
      setExcludedOrigins(list);
    } else if (!excluded && exists) {
      setExcludedOrigins(list.filter((item) => item !== target));
    }
  }

  function normalizeEnabledSetting(value, fallback = true) {
    if (value === STORAGE_MISSING) {
      return fallback;
    }
    if (value === false || value === 'false') {
      return false;
    }
    if (value === true || value === 'true') {
      return true;
    }
    return fallback;
  }

  function getEnabledSetting(key, fallback = true) {
    const now = Date.now();
    if (!featureFlagCache || now - featureFlagCache.at >= STORAGE_READ_CACHE_MS) {
      featureFlagCache = { at: now, values: new Map() };
    }

    const cacheKey = `${key}:${fallback}`;
    if (!featureFlagCache.values.has(cacheKey)) {
      featureFlagCache.values.set(
        cacheKey,
        normalizeEnabledSetting(storage.get(key, STORAGE_MISSING), fallback),
      );
    }
    return featureFlagCache.values.get(cacheKey);
  }

  function getGlobalFeatureEnabled(featureId) {
    return getEnabledSetting(getGlobalFeatureSettingsStorageKey(featureId), true);
  }

  function setGlobalFeatureEnabled(featureId, value) {
    storage.set(getGlobalFeatureSettingsStorageKey(featureId), Boolean(value));
  }

  function getCurrentPageFeatureEnabled(featureId) {
    return getEnabledSetting(getCurrentPageFeatureSettingsStorageKey(featureId), true);
  }

  function setCurrentPageFeatureEnabled(featureId, value) {
    storage.set(getCurrentPageFeatureSettingsStorageKey(featureId), Boolean(value));
  }

  function isFeatureEnabled(featureId) {
    return getGlobalFeatureEnabled(featureId) && getCurrentPageFeatureEnabled(featureId);
  }

  function normalizeThemeMode(value) {
    const normalizedValue = String(value || '').trim();
    return THEME_MODE_OPTIONS.some((option) => option.value === normalizedValue)
      ? normalizedValue
      : THEME_MODE_VALUES.SYSTEM;
  }

  function getSavedThemeMode() {
    return normalizeThemeMode(
      storage.get(getGlobalSettingsStorageKey(THEME_MODE_STORAGE_NAME), THEME_MODE_VALUES.SYSTEM),
    );
  }

  function setSavedThemeMode(value) {
    storage.set(getGlobalSettingsStorageKey(THEME_MODE_STORAGE_NAME), normalizeThemeMode(value));
  }

  function getStorageValue(name, fallback = null) {
    return storage.get(getScopedStorageKey(name), fallback);
  }

  function setStorageValue(name, value) {
    storage.set(getScopedStorageKey(name), value);
  }

  function deleteStorageValue(name) {
    storage.delete(getScopedStorageKey(name));
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function waitFor(getter, timeoutMs = WAIT_TIMEOUT_MS) {
    const startAt = Date.now();
    while (Date.now() - startAt < timeoutMs) {
      const value = getter();
      if (value) {
        return value;
      }
      await sleep(WAIT_INTERVAL_MS);
    }
    return null;
  }

  function isAdminUsagePage() {
    return location.pathname.startsWith('/admin/usage');
  }

  function isUserUsagePage() {
    return location.pathname.startsWith('/usage');
  }

  function isUsagePage() {
    return isUserUsagePage() || isAdminUsagePage();
  }

  function isUsageAutoRefreshPage() {
    return location.pathname.startsWith('/usage');
  }

  function isAdminAccountsPage() {
    return location.pathname === '/admin/accounts' || location.pathname.startsWith('/admin/accounts/');
  }

  function isAdminGroupsPage() {
    return location.pathname === '/admin/groups' || location.pathname.startsWith('/admin/groups/');
  }

  function isAdminUsersPage() {
    return location.pathname === '/admin/users' || location.pathname.startsWith('/admin/users/');
  }

  function isAdminDashboardPage() {
    return location.pathname === '/admin/dashboard' || location.pathname.startsWith('/admin/dashboard/');
  }

  function isUserDashboardPage() {
    return location.pathname.startsWith('/dashboard');
  }

  function isDashboardPage() {
    return isUserDashboardPage() || isAdminDashboardPage();
  }

  function isAdminAnnouncementsPage() {
    return location.pathname === '/admin/announcements' || location.pathname.startsWith('/admin/announcements/');
  }

  function isAdminAuditLogsPage() {
    return location.pathname === '/admin/audit-logs' || location.pathname.startsWith('/admin/audit-logs/');
  }

  function isAdminAffiliatesInvitesPage() {
    return location.pathname === '/admin/affiliates/invites' || location.pathname.startsWith('/admin/affiliates/invites/');
  }

  function isAdminAffiliatesRebatesPage() {
    return location.pathname === '/admin/affiliates/rebates' || location.pathname.startsWith('/admin/affiliates/rebates/');
  }

  function isAdminAffiliatesTransfersPage() {
    return location.pathname === '/admin/affiliates/transfers' || location.pathname.startsWith('/admin/affiliates/transfers/');
  }

  function isAdminChannelMonitorPage() {
    return location.pathname === '/admin/channels/monitor' || location.pathname.startsWith('/admin/channels/monitor/');
  }

  function isAdminChannelsPage() {
    return location.pathname === '/admin/channels' || location.pathname === '/admin/channels/pricing';
  }

  function isAdminOrdersPage() {
    return location.pathname === '/admin/orders' || location.pathname === '/admin/orders/';
  }

  function isAdminOpsPage() {
    return location.pathname === '/admin/ops' || location.pathname.startsWith('/admin/ops/');
  }

  function isAdminPromptAuditPage() {
    return location.pathname === '/admin/prompt-audit' || location.pathname.startsWith('/admin/prompt-audit/');
  }

  function isAdminProxiesPage() {
    return location.pathname === '/admin/proxies' || location.pathname.startsWith('/admin/proxies/');
  }

  function isAdminPromoCodesPage() {
    return location.pathname === '/admin/promo-codes' || location.pathname.startsWith('/admin/promo-codes/');
  }

  function isAdminRedeemPage() {
    return location.pathname === '/admin/redeem' || location.pathname.startsWith('/admin/redeem/');
  }

  function isAdminRiskControlPage() {
    return location.pathname === '/admin/risk-control' || location.pathname.startsWith('/admin/risk-control/');
  }

  function isAdminSubscriptionsPage() {
    return location.pathname === '/admin/subscriptions' || location.pathname.startsWith('/admin/subscriptions/');
  }

  function isBatchImagePage() {
    return location.pathname === '/batch-image' || location.pathname.startsWith('/batch-image/');
  }

  function isKeysPage() {
    return location.pathname === '/keys' || location.pathname.startsWith('/keys/');
  }

  function isUserOrdersPage() {
    return location.pathname === '/orders' || location.pathname === '/orders/';
  }

  function isUserRedeemPage() {
    return location.pathname === '/redeem' || location.pathname.startsWith('/redeem/');
  }

  const PAGE_SIZE_PAGE_DEFINITIONS = [
    {
      featureId: FEATURE_IDS.ADMIN_ACCOUNTS_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminAccountsPage,
      storageName: STORAGE_NAMES.ADMIN_ACCOUNTS_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.ADMIN_GROUPS_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminGroupsPage,
      storageName: STORAGE_NAMES.ADMIN_GROUPS_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.ADMIN_USERS_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminUsersPage,
      storageName: STORAGE_NAMES.ADMIN_USERS_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.ADMIN_USAGE_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminUsagePage,
      storageName: STORAGE_NAMES.ADMIN_USAGE_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.USAGE_PAGE_SIZE,
      kind: 'standard',
      matches: isUserUsagePage,
      storageName: STORAGE_NAMES.PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminAnnouncementsPage,
      storageName: STORAGE_NAMES.ADMIN_ANNOUNCEMENTS_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminAuditLogsPage,
      storageName: STORAGE_NAMES.ADMIN_AUDIT_LOGS_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminAffiliatesInvitesPage,
      storageName: STORAGE_NAMES.ADMIN_AFFILIATES_INVITES_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminAffiliatesRebatesPage,
      storageName: STORAGE_NAMES.ADMIN_AFFILIATES_REBATES_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminAffiliatesTransfersPage,
      storageName: STORAGE_NAMES.ADMIN_AFFILIATES_TRANSFERS_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminChannelMonitorPage,
      storageName: STORAGE_NAMES.ADMIN_CHANNEL_MONITOR_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminChannelsPage,
      storageName: STORAGE_NAMES.ADMIN_CHANNELS_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminOrdersPage,
      storageName: STORAGE_NAMES.ADMIN_ORDERS_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminOpsPage,
      storageName: STORAGE_NAMES.ADMIN_OPS_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminPromptAuditPage,
      storageName: STORAGE_NAMES.ADMIN_PROMPT_AUDIT_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminProxiesPage,
      storageName: STORAGE_NAMES.ADMIN_PROXIES_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminPromoCodesPage,
      storageName: STORAGE_NAMES.ADMIN_PROMO_CODES_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminRedeemPage,
      storageName: STORAGE_NAMES.ADMIN_REDEEM_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminRiskControlPage,
      storageName: STORAGE_NAMES.ADMIN_RISK_CONTROL_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'standard',
      matches: isAdminSubscriptionsPage,
      storageName: STORAGE_NAMES.ADMIN_SUBSCRIPTIONS_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'batch-image',
      matches: isBatchImagePage,
      storageName: STORAGE_NAMES.BATCH_IMAGE_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'standard',
      matches: isKeysPage,
      storageName: STORAGE_NAMES.KEYS_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'standard',
      matches: isUserOrdersPage,
      storageName: STORAGE_NAMES.USER_ORDERS_PAGE_SIZE,
    },
    {
      featureId: FEATURE_IDS.EXTRA_PAGE_SIZE,
      kind: 'native',
      matches: isUserRedeemPage,
      storageName: STORAGE_NAMES.USER_REDEEM_PAGE_SIZE,
    },
  ];

  function getActivePageSizeDefinition() {
    return PAGE_SIZE_PAGE_DEFINITIONS.find((definition) => definition.matches()) || null;
  }

  function getActiveDateRangeStorageName() {
    if (isAdminUsagePage()) {
      return STORAGE_NAMES.ADMIN_USAGE_DATE_RANGE;
    }
    if (isUserUsagePage()) {
      return STORAGE_NAMES.USAGE_DATE_RANGE;
    }
    if (isAdminDashboardPage()) {
      return STORAGE_NAMES.ADMIN_DASHBOARD_DATE_RANGE;
    }
    if (isUserDashboardPage()) {
      return STORAGE_NAMES.DASHBOARD_DATE_RANGE;
    }
    return null;
  }

  function getActivePageSizeStorageName() {
    return getActivePageSizeDefinition()?.storageName || null;
  }

  function getPageNumberStorageName(definition) {
    return definition?.storageName ? `${definition.storageName}-page-number` : null;
  }

  function getActivePageNumberDefinition() {
    const definition = getActivePageSizeDefinition();
    if (!definition || definition.kind !== 'standard') {
      return null;
    }
    const apiPath = PAGE_NUMBER_API_PATHS[definition.storageName];
    if (!apiPath) {
      return null;
    }
    return {
      ...definition,
      apiPath,
      pageNumberStorageName: getPageNumberStorageName(definition),
    };
  }

  function isActivePageNumberFeatureEnabled() {
    return Boolean(
      getActivePageNumberDefinition() &&
      isFeatureEnabled(FEATURE_IDS.PAGE_NUMBER_MEMORY),
    );
  }

  function getSavedRangeForCurrentPage() {
    const storageName = getActiveDateRangeStorageName();
    if (!storageName) {
      return null;
    }
    return getStorageValue(storageName, null);
  }

  function formatIsoDateFromParts({ year, month, day }) {
    return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  const isoDateFormatterCache = new Map();

  function getIsoDateFormatter(timeZone) {
    const key = String(timeZone || 'UTC');
    let formatter = isoDateFormatterCache.get(key);
    if (!formatter) {
      formatter = new Intl.DateTimeFormat('en-CA', {
        day: '2-digit',
        month: '2-digit',
        timeZone: key,
        year: 'numeric',
      });
      isoDateFormatterCache.set(key, formatter);
    }
    return formatter;
  }

  function getDatePartsInTimeZone(date, timeZone) {
    const parts = Object.fromEntries(
      getIsoDateFormatter(timeZone)
        .formatToParts(date)
        .filter((part) => part.type !== 'literal')
        .map((part) => [part.type, Number(part.value)]),
    );

    return {
      day: parts.day,
      month: parts.month,
      year: parts.year,
    };
  }

  function getTodayIsoDate(timeZone) {
    return formatIsoDateFromParts(getDatePartsInTimeZone(new Date(), timeZone));
  }

  function shiftIsoDate(dateText, offsetDays) {
    const [year, month, day] = String(dateText || '')
      .split('-')
      .map(Number);
    if (!year || !month || !day) {
      return '';
    }

    const shiftedDate = new Date(Date.UTC(year, month - 1, day));
    shiftedDate.setUTCDate(shiftedDate.getUTCDate() + offsetDays);
    return shiftedDate.toISOString().slice(0, 10);
  }

  function getStartOfMonthIsoDate(dateText) {
    const [year, month] = String(dateText || '')
      .split('-')
      .map(Number);
    if (!year || !month) {
      return '';
    }
    return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-01`;
  }

  function getEndOfPreviousMonthIsoDate(dateText) {
    const firstDayOfMonth = getStartOfMonthIsoDate(dateText);
    if (!firstDayOfMonth) {
      return '';
    }
    return shiftIsoDate(firstDayOfMonth, -1);
  }

  function resolvePresetRange(label, timeZone) {
    const today = getTodayIsoDate(timeZone);
    if (!today) {
      return null;
    }

    switch (String(label || '').trim()) {
      case '今天':
        return { start: today, end: today };
      case '昨天': {
        const yesterday = shiftIsoDate(today, -1);
        return { start: yesterday, end: yesterday };
      }
      case '近24小时':
        return { start: shiftIsoDate(today, -1), end: today };
      case '近 7 天':
        return { start: shiftIsoDate(today, -6), end: today };
      case '近 14 天':
        return { start: shiftIsoDate(today, -13), end: today };
      case '近 30 天':
        return { start: shiftIsoDate(today, -29), end: today };
      case '本月':
        return { start: getStartOfMonthIsoDate(today), end: today };
      case '上月': {
        const previousMonthEnd = getEndOfPreviousMonthIsoDate(today);
        return {
          start: getStartOfMonthIsoDate(previousMonthEnd),
          end: previousMonthEnd,
        };
      }
      default:
        return null;
    }
  }

  function resolveSavedRange(savedRange, timeZone) {
    if (!savedRange) {
      return null;
    }

    if (savedRange.type === 'custom') {
      return savedRange.start && savedRange.end
        ? {
            end: savedRange.end,
            start: savedRange.start,
          }
        : null;
    }

    if (savedRange.type === 'preset') {
      return resolvePresetRange(savedRange.label, timeZone);
    }

    return null;
  }

  function isPageVisible() {
    return document.visibilityState === 'visible';
  }

  function isPageForeground() {
    return isFeatureEnabled(FEATURE_IDS.USAGE_AUTO_REFRESH) && isUsageAutoRefreshPage() && isPageVisible() && document.hasFocus();
  }

  function updateAutoRefreshDebugAttributes() {
    if (!autoRefreshButton) {
      return;
    }

    const nextRefreshSeconds = getRemainingAutoRefreshSeconds();
    const debugTitle = [
      `Sub2API Helper v${SCRIPT_VERSION}`,
      `state: ${autoRefreshState}`,
      `visible: ${document.visibilityState}`,
      `focus: ${document.hasFocus()}`,
      `active: ${activeAutoRefreshValue}`,
      `pausedByBackground: ${autoRefreshPausedByBackground}`,
      `next: ${nextRefreshSeconds === null ? '-' : `${nextRefreshSeconds}s`}`,
      `last: ${lastAutoRefreshEvent}`,
      ...autoRefreshDebugEvents,
    ].join('\n');
    const root = autoRefreshButton.closest('[data-sub2api-auto-refresh-root="true"]');

    autoRefreshButton.dataset.sub2apiAutoRefreshVersion = SCRIPT_VERSION;
    autoRefreshButton.dataset.sub2apiAutoRefreshState = autoRefreshState;
    autoRefreshButton.dataset.sub2apiAutoRefreshLastEvent = lastAutoRefreshEvent;
    autoRefreshButton.title = debugTitle;

    if (root) {
      root.dataset.sub2apiAutoRefreshVersion = SCRIPT_VERSION;
      root.dataset.sub2apiAutoRefreshState = autoRefreshState;
      root.dataset.sub2apiAutoRefreshLastEvent = lastAutoRefreshEvent;
    }
  }

  function recordAutoRefreshEvent(name, detail = '') {
    const eventText = detail ? `${name}: ${detail}` : name;
    const timeText = new Date().toLocaleTimeString();
    lastAutoRefreshEvent = eventText;
    autoRefreshDebugEvents = [`${timeText} ${eventText}`, ...autoRefreshDebugEvents].slice(
      0,
      AUTO_REFRESH_DEBUG_EVENT_LIMIT,
    );
    updateAutoRefreshDebugAttributes();
  }

  function getTrigger() {
    return document.querySelector('.date-picker-trigger');
  }

  function getTriggerValueElement() {
    return getTrigger()?.querySelector('.date-picker-value') || null;
  }

  function getApplyButton() {
    return document.querySelector('.date-picker-apply') || findButtonByText('应用');
  }

  function getDateInputs() {
    return [...document.querySelectorAll('.date-picker-input')];
  }

  function getPresetButtons() {
    return [...document.querySelectorAll('.date-picker-preset')];
  }

  function findButtonByText(text) {
    return [...document.querySelectorAll('button')].find(
      (button) => button.textContent.trim() === text,
    );
  }

  function getRefreshButton() {
    return findButtonByText('刷新');
  }

  function getActionButtonRow() {
    const refreshButton = getRefreshButton();
    return refreshButton?.parentElement || null;
  }

  function getThemeToggleButton() {
    return (
      document.querySelector('button[title="深色模式"], button[title="浅色模式"]') ||
      [...document.querySelectorAll('button')].find((button) => {
        const text = button.textContent.trim();
        return text === '深色模式' || text === '浅色模式';
      })
    );
  }

  function getSidebarToggleButtonFromRoot(root) {
    return [...root.querySelectorAll('button')].find((button) => {
      const text = button.textContent.trim();
      const title = button.getAttribute('title')?.trim();
      return (
        text === '收起' ||
        text === '展开' ||
        title === '收起' ||
        title === '展开'
      );
    }) || null;
  }

  function getSidebarToggleButton() {
    return getSidebarToggleButtonFromRoot(document);
  }

  function getSidebarCollapsedStateFromButton(button) {
    const title = button?.getAttribute('title')?.trim();
    if (title === '展开') {
      return true;
    }
    if (title === '收起') {
      return false;
    }
    if (button?.classList.contains('sidebar-link-collapsed')) {
      return true;
    }
    const text = button?.textContent.trim();
    if (text === '展开') {
      return true;
    }
    if (text === '收起') {
      return false;
    }
    return null;
  }

  function getCurrentSidebarCollapsedState() {
    return getSidebarCollapsedStateFromButton(getSidebarToggleButton());
  }

  function getSidebarScopedToggleButton() {
    const sidebar = getSidebarElement();
    return sidebar ? getSidebarToggleButtonFromRoot(sidebar) : null;
  }

  function getSidebarCollapsedStateForWidth() {
    return getSidebarCollapsedStateFromButton(getSidebarScopedToggleButton());
  }

  function getSavedSidebarCollapsedState() {
    const savedValue = getStorageValue(STORAGE_NAMES.SIDEBAR_COLLAPSED, null);
    return typeof savedValue === 'boolean' ? savedValue : null;
  }

  function setSavedSidebarCollapsedState(value) {
    if (typeof value !== 'boolean') {
      return;
    }
    setStorageValue(STORAGE_NAMES.SIDEBAR_COLLAPSED, value);
  }

  function getSidebarElement() {
    return document.querySelector('aside.sidebar');
  }

  function getSidebarLayoutContentElement(sidebar = getSidebarElement()) {
    if (!sidebar?.parentElement) {
      return null;
    }

    const siblings = [...sidebar.parentElement.children];
    const sidebarIndex = siblings.indexOf(sidebar);
    if (sidebarIndex < 0) {
      return null;
    }

    return siblings.slice(sidebarIndex + 1).find((element) => {
      const classList = element.classList;
      return (
        element.tagName === 'DIV' &&
        (
          element.querySelector('main') ||
          classList.contains('lg:ml-64') ||
          classList.contains('lg:ml-[72px]')
        )
      );
    }) || null;
  }

  function normalizeSidebarWidthMode(value) {
    const normalizedValue = String(value || '').trim();
    return SIDEBAR_WIDTH_MODE_OPTIONS.some((option) => option.value === normalizedValue)
      ? normalizedValue
      : SIDEBAR_WIDTH_MODE_VALUES.COMPACT;
  }

  function normalizeSidebarWidthPx(value) {
    const numberValue = Number(value);
    if (!Number.isFinite(numberValue)) {
      return null;
    }

    const roundedValue = Math.round(numberValue);
    if (roundedValue < SIDEBAR_WIDTH_MIN_PX || roundedValue > SIDEBAR_WIDTH_MAX_PX) {
      return null;
    }

    return roundedValue;
  }

  function getSavedSidebarWidthMode() {
    return normalizeSidebarWidthMode(
      getStorageValue(STORAGE_NAMES.SIDEBAR_WIDTH_MODE, SIDEBAR_WIDTH_MODE_VALUES.COMPACT),
    );
  }

  function setSavedSidebarWidthMode(value) {
    setStorageValue(STORAGE_NAMES.SIDEBAR_WIDTH_MODE, normalizeSidebarWidthMode(value));
  }

  function getSavedSidebarWidthPx() {
    return normalizeSidebarWidthPx(
      getStorageValue(STORAGE_NAMES.SIDEBAR_WIDTH_PX, null),
    );
  }

  function setSavedSidebarWidthPx(value) {
    const normalizedValue = normalizeSidebarWidthPx(value);
    if (normalizedValue === null) {
      return false;
    }

    setStorageValue(STORAGE_NAMES.SIDEBAR_WIDTH_PX, normalizedValue);
    return true;
  }

  function getEffectiveSidebarWidthPx() {
    const mode = getSavedSidebarWidthMode();
    if (mode === SIDEBAR_WIDTH_MODE_VALUES.COMPACT) {
      return SIDEBAR_WIDTH_COMPACT_PX;
    }
    if (mode === SIDEBAR_WIDTH_MODE_VALUES.CUSTOM) {
      return getSavedSidebarWidthPx();
    }
    return null;
  }

  function getSidebarWidthSettingsState() {
    const mode = getSavedSidebarWidthMode();
    const savedWidthPx = getSavedSidebarWidthPx() || SIDEBAR_WIDTH_COMPACT_PX;
    return {
      effectiveWidthPx: getEffectiveSidebarWidthPx(),
      mode,
      savedWidthPx,
    };
  }

  function isDesktopSidebarWidthViewport() {
    const viewportWidth = Number(window.innerWidth || document.documentElement.clientWidth || 0);
    if (!Number.isFinite(viewportWidth) || viewportWidth <= 0) {
      return true;
    }
    return viewportWidth >= SIDEBAR_WIDTH_DESKTOP_MIN_VIEWPORT_PX;
  }

  function removeSidebarWidthOverride(sidebar = getSidebarElement()) {
    if (!sidebar) {
      removeSidebarLayoutWidthOverride();
      return;
    }

    delete sidebar.dataset.sub2apiSidebarWidthApplied;
    sidebar.style.removeProperty('--sub2api-helper-sidebar-width');
    removeSidebarLayoutWidthOverride(getSidebarLayoutContentElement(sidebar));
  }

  function removeSidebarLayoutWidthOverride(content = getSidebarLayoutContentElement()) {
    const targets = new Set([
      ...document.querySelectorAll('[data-sub2api-sidebar-layout-width-applied="true"]'),
    ]);
    if (content) {
      targets.add(content);
    }

    for (const target of targets) {
      delete target.dataset.sub2apiSidebarLayoutWidthApplied;
      target.style.removeProperty('--sub2api-helper-sidebar-width');
    }
  }

  function ensureSidebarWidthStyleElement() {
    if (sidebarWidthStyleElement?.isConnected) {
      return sidebarWidthStyleElement;
    }

    const existingStyle = document.querySelector('[data-sub2api-sidebar-width-style="true"]');
    if (existingStyle) {
      sidebarWidthStyleElement = existingStyle;
      return sidebarWidthStyleElement;
    }

    const style = document.createElement('style');
    style.dataset.sub2apiSidebarWidthStyle = 'true';
    style.textContent = `
@media (min-width: ${SIDEBAR_WIDTH_DESKTOP_MIN_VIEWPORT_PX}px) {
  aside.sidebar[data-sub2api-sidebar-width-applied="true"] {
    width: var(--sub2api-helper-sidebar-width) !important;
    min-width: var(--sub2api-helper-sidebar-width) !important;
    max-width: var(--sub2api-helper-sidebar-width) !important;
    flex-basis: var(--sub2api-helper-sidebar-width) !important;
  }

  [data-sub2api-sidebar-layout-width-applied="true"] {
    margin-left: var(--sub2api-helper-sidebar-width) !important;
  }
}
`;
    document.documentElement.appendChild(style);
    sidebarWidthStyleElement = style;
    return sidebarWidthStyleElement;
  }

  function applySavedSidebarWidth() {
    const sidebar = getSidebarElement();
    if (!sidebar) {
      return false;
    }

    const currentCollapsedState = getSidebarCollapsedStateForWidth();
    const effectiveWidthPx = getEffectiveSidebarWidthPx();
    if (currentCollapsedState !== false || effectiveWidthPx === null || !isDesktopSidebarWidthViewport()) {
      removeSidebarWidthOverride(sidebar);
      return false;
    }

    ensureSidebarWidthStyleElement();
    const widthValue = `${effectiveWidthPx}px`;
    const layoutContent = getSidebarLayoutContentElement(sidebar);
    if (
      sidebar.dataset.sub2apiSidebarWidthApplied === 'true'
      && sidebar.style.getPropertyValue('--sub2api-helper-sidebar-width') === widthValue
      && layoutContent
      && layoutContent.dataset.sub2apiSidebarLayoutWidthApplied === 'true'
      && layoutContent.style.getPropertyValue('--sub2api-helper-sidebar-width') === widthValue
    ) {
      return true;
    }

    sidebar.dataset.sub2apiSidebarWidthApplied = 'true';
    sidebar.style.setProperty('--sub2api-helper-sidebar-width', widthValue);
    if (layoutContent) {
      layoutContent.dataset.sub2apiSidebarLayoutWidthApplied = 'true';
      layoutContent.style.setProperty('--sub2api-helper-sidebar-width', widthValue);
    } else {
      removeSidebarLayoutWidthOverride();
    }
    return true;
  }

  function restoreSavedSidebarState() {
    if (!isFeatureEnabled(FEATURE_IDS.SIDEBAR_STATE)) {
      return false;
    }

    if (isSidebarSelectionActive()) {
      return false;
    }

    if (sidebarRestoreInFlightUntil && Date.now() <= sidebarRestoreInFlightUntil) {
      return false;
    }

    const savedState = getSavedSidebarCollapsedState();
    if (savedState === null) {
      return false;
    }

    const toggleButton = getSidebarToggleButton();
    const currentState = getSidebarCollapsedStateFromButton(toggleButton);
    if (!toggleButton || currentState === null || currentState === savedState) {
      return false;
    }

    sidebarRestoreInFlightUntil = Date.now() + SIDEBAR_STATE_RESTORE_IN_FLIGHT_MS;
    toggleButton.click();
    window.setTimeout(() => {
      sidebarRestoreInFlightUntil = 0;
      applySavedSidebarWidth();
    }, SIDEBAR_STATE_RESTORE_IN_FLIGHT_MS);
    return true;
  }

  function isSidebarToggleTarget(target) {
    const button = target.closest('button');
    return Boolean(button && getSidebarCollapsedStateFromButton(button) !== null);
  }

  function markSidebarSelectionActive() {
    sidebarSelectionActiveUntil = Date.now() + PAGE_SIZE_SELECTION_WINDOW_MS;
    sidebarSelectionPreviousState = getCurrentSidebarCollapsedState();
  }

  function isSidebarSelectionActive() {
    return Boolean(sidebarSelectionActiveUntil && Date.now() <= sidebarSelectionActiveUntil);
  }

  function saveCurrentSidebarStateSoon() {
    const previousState = sidebarSelectionPreviousState;
    const startedAt = Date.now();
    const saveSettledSidebarState = () => {
      const currentState = getCurrentSidebarCollapsedState();

      if (currentState !== null && (previousState === null || currentState !== previousState)) {
        setSavedSidebarCollapsedState(currentState);
        applySavedSidebarWidth();
        sidebarSelectionActiveUntil = 0;
        sidebarSelectionPreviousState = null;
        return;
      }

      if (Date.now() - startedAt < SIDEBAR_STATE_SETTLE_TIMEOUT_MS) {
        window.setTimeout(saveSettledSidebarState, SIDEBAR_STATE_SETTLE_INTERVAL_MS);
        return;
      }

      if (currentState !== null) {
        setSavedSidebarCollapsedState(currentState);
      }

      applySavedSidebarWidth();
      sidebarSelectionActiveUntil = 0;
      sidebarSelectionPreviousState = null;
    };

    window.setTimeout(saveSettledSidebarState, SIDEBAR_STATE_SAVE_DELAY_MS);
  }

  function isLiveElement(element) {
    let current = element;
    while (current) {
      if (current.isConnected === false) {
        return false;
      }
      current = current.parentElement;
    }
    return Boolean(element);
  }

  function findSpanByText(text) {
    for (const element of document.querySelectorAll('span')) {
      if (element.textContent.trim() === text) {
        return element;
      }
    }
    return null;
  }

  function getLabeledSelectButton(labelText) {
    const cached = labeledSelectButtonCache.get(labelText);
    if (isLiveElement(cached)) {
      return cached;
    }

    let current = findSpanByText(labelText)?.parentElement || null;
    while (current) {
      const button = current.querySelector('button.select-trigger');
      if (button) {
        labeledSelectButtonCache.set(labelText, button);
        return button;
      }
      current = current.parentElement;
    }
    return null;
  }

  function getNativePageSizeSelect() {
    for (const label of document.querySelectorAll('label')) {
      if (!label.textContent.includes('每页')) {
        continue;
      }
      const select = label.querySelector('select');
      if (select && select.isConnected) {
        return select;
      }
    }
    return null;
  }

  function getPageSizeControl() {
    const definition = getActivePageSizeDefinition();
    if (!definition) {
      return null;
    }

    if (definition.kind === 'native') {
      const select = getNativePageSizeSelect();
      return select ? { element: select, type: 'native' } : null;
    }

    const button = getLabeledSelectButton(definition.kind === 'batch-image' ? '每页' : '每页:');
    return button ? { element: button, type: 'select' } : null;
  }

  function getPageSizeButton() {
    const control = getPageSizeControl();
    return control?.type === 'select' ? control.element : null;
  }

  function normalizePageSizeValue(value) {
    const normalizedValue = String(value || '').trim();
    return PAGE_SIZE_OPTIONS.includes(normalizedValue) ? normalizedValue : null;
  }

  function isSupportedPageSize(value) {
    return Boolean(normalizePageSizeValue(value));
  }

  function getCurrentPageSizeValue() {
    const control = getPageSizeControl();
    if (!control) {
      return null;
    }
    return normalizePageSizeValue(
      control.type === 'native' ? control.element.value : control.element.textContent,
    );
  }

  function getSavedPageSizeValue() {
    const storageName = getActivePageSizeStorageName();
    if (!storageName) {
      return null;
    }
    const savedValue = getStorageValue(storageName, null);
    return normalizePageSizeValue(savedValue);
  }

  function setSavedPageSizeValue(value) {
    const storageName = getActivePageSizeStorageName();
    const normalizedValue = normalizePageSizeValue(value);
    if (!storageName) {
      return;
    }
    if (!normalizedValue) {
      return;
    }
    setStorageValue(storageName, normalizedValue);
  }

  function isPageSizeButtonTarget(target) {
    const control = getPageSizeControl();
    return Boolean(
      control &&
      (control.element === target || control.element.contains(target))
    );
  }

  function markPageSizeSelectionActive() {
    cancelPageSizeRestore();
    cancelAdminAccountsFilterRestore();
    clearAdminAccountsFilterSelectionActive();
    pageSizeSelectionActiveUntil = Date.now() + PAGE_SIZE_SELECTION_WINDOW_MS;
    pageSizeSelectionPathname = location.pathname;
    pageSizeSelectionStorageName = getActivePageSizeStorageName();
    lastObservedPageSizeValue = getCurrentPageSizeValue();
  }

  function cancelPageSizeRestore() {
    pageSizeRestoreInFlight = false;
    pageSizeRestoreToken += 1;
  }

  function clearPageSizeSelectionActive() {
    pageSizeSelectionActiveUntil = 0;
    pageSizeSelectionPathname = null;
    pageSizeSelectionStorageName = null;
    lastObservedPageSizeValue = null;
  }

  function isPageSizeSelectionActive() {
    return Boolean(
      pageSizeSelectionActiveUntil &&
      Date.now() <= pageSizeSelectionActiveUntil &&
      location.pathname === pageSizeSelectionPathname &&
      getActivePageSizeStorageName() === pageSizeSelectionStorageName
    );
  }

  function saveCurrentPageSizeSoon(fallbackValue = null) {
    const normalizedFallbackValue = normalizePageSizeValue(fallbackValue);
    const storageName = getActivePageSizeStorageName();
    window.setTimeout(() => {
      if (!storageName || getActivePageSizeStorageName() !== storageName) {
        return;
      }

      const currentValue = getCurrentPageSizeValue();
      if (currentValue && (!normalizedFallbackValue || currentValue === normalizedFallbackValue)) {
        setStorageValue(storageName, currentValue);
        return;
      }

      if (normalizedFallbackValue) {
        setStorageValue(storageName, normalizedFallbackValue);
      }
    }, PAGE_SIZE_SAVE_DELAY_MS);
  }

  function handlePageSizeValueChange() {
    if (!getActivePageSizeStorageName() || !isActivePageSizeFeatureEnabled()) {
      return;
    }

    const currentValue = getCurrentPageSizeValue();
    if (!currentValue || currentValue === lastObservedPageSizeValue) {
      return;
    }

    lastObservedPageSizeValue = currentValue;
    if (!isPageSizeSelectionActive()) {
      return;
    }

    setSavedPageSizeValue(currentValue);
    pageSizeSelectionActiveUntil = 0;
  }

  function getGranularityButton() {
    return getLabeledSelectButton('粒度:');
  }

  function normalizeSelectText(value) {
    return String(value || '').trim() || null;
  }

  function getVisibleSelectButtons() {
    return [...document.querySelectorAll('button.select-trigger')].filter((button) => {
      if (!button.isConnected) {
        return false;
      }

      const text = normalizeSelectText(button.textContent);
      return Boolean(text);
    });
  }

  function getAdminAccountsFilterCandidateButtons() {
    const pageSizeButton = getPageSizeButton();
    return getVisibleSelectButtons().filter((button) => button !== pageSizeButton);
  }

  function findSelectButtonByText(text) {
    return getVisibleSelectButtons().find((button) => normalizeSelectText(button.textContent) === text) || null;
  }

  function getAdminAccountsFilterButtonByPosition(filter) {
    const filterIndex = ADMIN_ACCOUNTS_FILTERS.findIndex((item) => item.id === filter.id);
    if (filterIndex < 0) {
      return null;
    }

    return getAdminAccountsFilterCandidateButtons()[filterIndex] || null;
  }

  function tagAdminAccountsFilterButton(button, filter) {
    if (!button || !filter) {
      return null;
    }

    button.dataset.sub2apiAdminAccountsFilterId = filter.id;
    button.setAttribute('data-sub2api-admin-accounts-filter-id', filter.id);
    return filter;
  }

  function getAdminAccountsFilterByButtonPosition(button) {
    const filterIndex = getAdminAccountsFilterCandidateButtons().indexOf(button);
    if (filterIndex < 0) {
      return null;
    }

    return ADMIN_ACCOUNTS_FILTERS[filterIndex] || null;
  }

  function getAdminAccountsFilterButton(filter) {
    const taggedButton = getVisibleSelectButtons().find(
      (button) => button.dataset.sub2apiAdminAccountsFilterId === filter.id,
    );
    if (taggedButton) {
      return taggedButton;
    }

    const defaultButton = findSelectButtonByText(filter.defaultLabel);
    if (defaultButton) {
      tagAdminAccountsFilterButton(defaultButton, filter);
    }
    if (defaultButton) {
      return defaultButton;
    }

    const positionedButton = getAdminAccountsFilterButtonByPosition(filter);
    if (positionedButton) {
      tagAdminAccountsFilterButton(positionedButton, filter);
    }
    return positionedButton || null;
  }

  function getAdminAccountsFilterButtons() {
    if (!isAdminAccountsPage()) {
      return [];
    }

    return ADMIN_ACCOUNTS_FILTERS
      .map((filter) => getAdminAccountsFilterButton(filter))
      .filter(Boolean);
  }

  function getAdminAccountsFilterByButton(button) {
    if (!button || !isAdminAccountsPage()) {
      return null;
    }

    const taggedFilter = getAdminAccountsFilterById(button.dataset.sub2apiAdminAccountsFilterId);
    if (taggedFilter) {
      return taggedFilter;
    }

    const currentText = normalizeSelectText(button.textContent);
    const filter = ADMIN_ACCOUNTS_FILTERS.find((item) => item.defaultLabel === currentText) || null;
    if (filter) {
      return tagAdminAccountsFilterButton(button, filter);
    }

    return tagAdminAccountsFilterButton(button, getAdminAccountsFilterByButtonPosition(button));
  }

  function getAdminAccountsFilterById(filterId) {
    return ADMIN_ACCOUNTS_FILTERS.find((filter) => filter.id === filterId) || null;
  }

  function getCurrentAdminAccountsFilterValue(filter) {
    return normalizeSelectText(getAdminAccountsFilterButton(filter)?.textContent);
  }

  function getSavedAdminAccountsFilterValue(filter) {
    return normalizeSelectText(getStorageValue(filter.storageName, null));
  }

  function setSavedAdminAccountsFilterValue(filter, value) {
    const normalizedValue = normalizeSelectText(value);
    if (!normalizedValue) {
      return;
    }

    setStorageValue(filter.storageName, normalizedValue);
  }

  function isAdminAccountsFilterButtonTarget(target) {
    if (!isAdminAccountsFiltersFeatureEnabled()) {
      return false;
    }

    const button = target.closest('button.select-trigger');
    return Boolean(getAdminAccountsFilterByButton(button));
  }

  function markAdminAccountsFilterSelectionActive(target) {
    const button = target.closest('button.select-trigger');
    const filter = getAdminAccountsFilterByButton(button);
    if (!filter) {
      return;
    }

    cancelAdminAccountsFilterRestore();
    cancelPageSizeRestore();
    clearPageSizeSelectionActive();
    adminAccountsFilterSelectionActiveUntil = Date.now() + PAGE_SIZE_SELECTION_WINDOW_MS;
    activeAdminAccountsFilterId = filter.id;
  }

  function isAdminAccountsFilterSelectionActive() {
    return Boolean(
      adminAccountsFilterSelectionActiveUntil &&
      Date.now() <= adminAccountsFilterSelectionActiveUntil
    );
  }

  function clearAdminAccountsFilterSelectionActive() {
    adminAccountsFilterSelectionActiveUntil = 0;
    activeAdminAccountsFilterId = null;
  }

  function cancelAdminAccountsFilterRestore() {
    adminAccountsFilterRestoreInFlight = false;
    adminAccountsFilterRestoreToken += 1;
  }

  function getActiveAdminAccountsFilter() {
    if (!isAdminAccountsFilterSelectionActive()) {
      return null;
    }

    return getAdminAccountsFilterById(activeAdminAccountsFilterId);
  }

  function hasDatePickerFingerprint() {
    return Boolean(getTrigger() || getDateInputs().length === 2 || getPresetButtons().length > 0);
  }
  const SETTINGS_THEME_PALETTES = {
    light: {
      accent: '#0f766e',
      cardBorder: 'rgba(148, 163, 184, 0.35)',
      controlBorder: 'rgba(148, 163, 184, 0.45)',
      controlText: '#334155',
      dangerText: '#ef4444',
      faintText: '#94a3b8',
      idleBg: '#f8fafc',
      idleBorder: '#e2e8f0',
      itemBorder: '#cbd5e1',
      mutedText: '#64748b',
      okBg: '#ecfdf5',
      okBorder: '#bbf7d0',
      okText: '#047857',
      overlay: 'rgba(15, 23, 42, 0.36)',
      panelBg: '#ffffff',
      panelShadow: '0 24px 80px rgba(15, 23, 42, 0.22)',
      panelText: '#0f172a',
      raisedBg: '#ffffff',
    },
    dark: {
      accent: '#2dd4bf',
      cardBorder: 'rgba(148, 163, 184, 0.22)',
      controlBorder: 'rgba(148, 163, 184, 0.3)',
      controlText: '#cbd5e1',
      dangerText: '#f87171',
      faintText: '#64748b',
      idleBg: '#1e293b',
      idleBorder: '#334155',
      itemBorder: '#334155',
      mutedText: '#94a3b8',
      okBg: 'rgba(6, 78, 59, 0.35)',
      okBorder: '#14532d',
      okText: '#6ee7b7',
      overlay: 'rgba(2, 6, 23, 0.62)',
      panelBg: '#0f172a',
      panelShadow: '0 24px 80px rgba(0, 0, 0, 0.55)',
      panelText: '#e2e8f0',
      raisedBg: '#1e293b',
    },
  };

  function hasSub2apiInjectedConfigShape(config) {
    return Boolean(
      config &&
        typeof config === 'object' &&
        !Array.isArray(config) &&
        typeof config.site_name === 'string' &&
        typeof config.version === 'string' &&
        typeof config.backend_mode_enabled === 'boolean' &&
        typeof config.table_default_page_size === 'number' &&
        Array.isArray(config.table_page_size_options) &&
        Array.isArray(config.custom_menu_items),
    );
  }

  function hasSub2apiInjectedConfig() {
    return hasSub2apiInjectedConfigShape(globalThis.__APP_CONFIG__) || hasSub2apiInjectedConfigShape(window.__APP_CONFIG__);
  }

  function hasSub2apiInjectedConfigScript() {
    return [...document.querySelectorAll('script')].some((script) => {
      const text = script.textContent || '';
      return (
        text.includes('window.__APP_CONFIG__=') &&
        text.includes('"site_name"') &&
        text.includes('"version"') &&
        text.includes('"backend_mode_enabled"') &&
        text.includes('"table_default_page_size"') &&
        text.includes('"table_page_size_options"') &&
        text.includes('"custom_menu_items"')
      );
    });
  }

  function hasSub2apiShellFingerprint() {
    const sidebar = document.querySelector('aside.sidebar');
    if (!sidebar || !sidebar.querySelector('.sidebar-nav')) {
      return false;
    }

    return [...sidebar.querySelectorAll('a.sidebar-link, button.sidebar-link')].some((item) => {
      const href = item.getAttribute('href') || '';
      return (
        href === '/dashboard' ||
        href === '/usage' ||
        href === '/keys' ||
        href === '/admin/dashboard' ||
        href === '/admin/accounts' ||
        href === '/admin/groups' ||
        href === '/admin/usage' ||
        href === '/admin/users' ||
        href === '/admin/settings'
      );
    });
  }

  function hasSub2apiAppFingerprint() {
    return hasSub2apiInjectedConfig() || hasSub2apiInjectedConfigScript() || hasSub2apiShellFingerprint();
  }

  function hasUsagePageFingerprint() {
    return Boolean(
      isUsagePage() &&
        getRefreshButton() &&
        hasDatePickerFingerprint() &&
        (getPageSizeButton() || getGranularityButton()),
    );
  }

  function hasDashboardPageFingerprint() {
    return Boolean(isDashboardPage() && getRefreshButton() && hasDatePickerFingerprint() && getGranularityButton());
  }

  function hasAdminAccountsPageFingerprint() {
    return Boolean(isAdminAccountsPage() && getAdminAccountsFilterButtons().length > 0);
  }

  function hasSidebarFingerprint() {
    return Boolean(getSidebarToggleButton());
  }

  function shouldEnableSub2apiHelper() {
    if (isCurrentOriginExcluded()) {
      return false;
    }
    return (
      hasSub2apiAppFingerprint() &&
      (
        hasUsagePageFingerprint() ||
        hasDashboardPageFingerprint() ||
        hasAdminAccountsPageFingerprint() ||
        hasSidebarFingerprint()
      )
    );
  }

  function shouldRetrySub2apiHelperActivation() {
    if (isCurrentOriginExcluded()) {
      return false;
    }
    return hasSub2apiAppFingerprint() && (isUsagePage() || isDashboardPage());
  }

  function isFeatureRelevantToCurrentPage(featureId) {
    switch (featureId) {
      case FEATURE_IDS.THEME_SYNC:
        return shouldEnableSub2apiHelper();
      case FEATURE_IDS.SIDEBAR_STATE:
        return hasSidebarFingerprint();
      case FEATURE_IDS.USAGE_DATE_RANGE:
      case FEATURE_IDS.USAGE_GRANULARITY:
      case FEATURE_IDS.USAGE_PAGE_SIZE:
        return isUserUsagePage();
      case FEATURE_IDS.USAGE_AUTO_REFRESH:
        return isUsageAutoRefreshPage();
      case FEATURE_IDS.ADMIN_USAGE_DATE_RANGE:
      case FEATURE_IDS.ADMIN_USAGE_GRANULARITY:
      case FEATURE_IDS.ADMIN_USAGE_PAGE_SIZE:
        return isAdminUsagePage();
      case FEATURE_IDS.ADMIN_ACCOUNTS_FILTERS:
      case FEATURE_IDS.ADMIN_ACCOUNTS_HIT_RATE:
      case FEATURE_IDS.ADMIN_ACCOUNTS_PAGE_SIZE:
        return isAdminAccountsPage();
      case FEATURE_IDS.ADMIN_ACCOUNTS_USAGE_LINK:
        return isAdminAccountsPage() || isAdminUsagePage();
      case FEATURE_IDS.ADMIN_GROUPS_PAGE_SIZE:
        return isAdminGroupsPage();
      case FEATURE_IDS.ADMIN_USERS_PAGE_SIZE:
        return isAdminUsersPage();
      case FEATURE_IDS.EXTRA_PAGE_SIZE:
        return getActivePageSizeDefinition()?.featureId === FEATURE_IDS.EXTRA_PAGE_SIZE;
      case FEATURE_IDS.PAGE_NUMBER_MEMORY:
        return Boolean(getActivePageNumberDefinition());
      case FEATURE_IDS.DASHBOARD_DATE_RANGE:
      case FEATURE_IDS.DASHBOARD_GRANULARITY:
        return isUserDashboardPage();
      case FEATURE_IDS.ADMIN_DASHBOARD_DATE_RANGE:
      case FEATURE_IDS.ADMIN_DASHBOARD_GRANULARITY:
        return isAdminDashboardPage();
      default:
        return false;
    }
  }

  function getActiveDateRangeFeatureId() {
    if (isAdminUsagePage()) {
      return FEATURE_IDS.ADMIN_USAGE_DATE_RANGE;
    }
    if (isUserUsagePage()) {
      return FEATURE_IDS.USAGE_DATE_RANGE;
    }
    if (isAdminDashboardPage()) {
      return FEATURE_IDS.ADMIN_DASHBOARD_DATE_RANGE;
    }
    if (isUserDashboardPage()) {
      return FEATURE_IDS.DASHBOARD_DATE_RANGE;
    }
    return null;
  }

  function isActiveDateRangeFeatureEnabled() {
    const featureId = getActiveDateRangeFeatureId();
    return Boolean(featureId && isFeatureEnabled(featureId));
  }

  function getActiveGranularityFeatureId() {
    if (isAdminUsagePage()) {
      return FEATURE_IDS.ADMIN_USAGE_GRANULARITY;
    }
    if (isUserUsagePage()) {
      return FEATURE_IDS.USAGE_GRANULARITY;
    }
    if (isAdminDashboardPage()) {
      return FEATURE_IDS.ADMIN_DASHBOARD_GRANULARITY;
    }
    if (isUserDashboardPage()) {
      return FEATURE_IDS.DASHBOARD_GRANULARITY;
    }
    return null;
  }

  function isActiveGranularityFeatureEnabled() {
    const featureId = getActiveGranularityFeatureId();
    return Boolean(featureId && isFeatureEnabled(featureId));
  }

  function getActivePageSizeFeatureId() {
    return getActivePageSizeDefinition()?.featureId || null;
  }

  function isActivePageSizeFeatureEnabled() {
    const featureId = getActivePageSizeFeatureId();
    return Boolean(featureId && isFeatureEnabled(featureId));
  }

  function isAdminAccountsFiltersFeatureEnabled() {
    return isAdminAccountsPage() && isFeatureEnabled(FEATURE_IDS.ADMIN_ACCOUNTS_FILTERS);
  }

  function getFeatureState(feature) {
    const globalEnabled = getGlobalFeatureEnabled(feature.id);
    const pageEnabled = getCurrentPageFeatureEnabled(feature.id);
    return {
      ...feature,
      enabled: globalEnabled && pageEnabled,
      globalEnabled,
      pageEnabled,
      relevant: isFeatureRelevantToCurrentPage(feature.id),
    };
  }

  function getSettingsState() {
    const isExcluded = isCurrentOriginExcluded();
    const isSub2apiPage = !isExcluded && shouldEnableSub2apiHelper();
    const features = FEATURE_SETTINGS.map(getFeatureState);
    const enabledRelevantFeatureCount = features.filter((feature) => feature.relevant && feature.enabled).length;
    const relevantFeatureCount = features.filter((feature) => feature.relevant).length;
    return {
      effectiveEnabled: Boolean(isSub2apiPage && enabledRelevantFeatureCount),
      enabledRelevantFeatureCount,
      excludedOrigins: getExcludedOrigins(),
      features,
      isCurrentOriginExcluded: isExcluded,
      isSub2apiPage,
      relevantFeatureCount,
      sidebarWidth: getSidebarWidthSettingsState(),
      themeMode: getSavedThemeMode(),
    };
  }

  function getSettingsStatusText(state) {
    if (state.isCurrentOriginExcluded) {
      return '此网站已排除';
    }
    if (!state.isSub2apiPage) {
      return '当前页面不匹配';
    }
    if (!state.effectiveEnabled) {
      return '已关闭';
    }
    return `生效中 (${state.enabledRelevantFeatureCount}/${state.relevantFeatureCount} 项开启)`;
  }

  function getSettingsAddressText() {
    return `当前地址: ${getCurrentOrigin()}${location.pathname}`;
  }

  function getSettingsPanelTheme() {
    return hasSub2apiAppFingerprint() ? getCurrentPageTheme() : getPreferredPageTheme();
  }

  function getSettingsPalette() {
    return SETTINGS_THEME_PALETTES[getSettingsPanelTheme()] || SETTINGS_THEME_PALETTES.light;
  }

  function syncSettingsPanelTheme() {
    if (!settingsPanelRoot?.isConnected) {
      return;
    }
    if (settingsPanelRoot.dataset.sub2apiSettingsTheme !== getSettingsPanelTheme()) {
      refreshSettingsPanel();
    }
  }

  function installSettingsPanelThemeWatcher() {
    if (!settingsPanelThemeObserver) {
      settingsPanelThemeObserver = new MutationObserver(syncSettingsPanelTheme);
      settingsPanelThemeObserver.observe(document.documentElement, {
        attributeFilter: ['class'],
        attributes: true,
      });
    }

    if (!settingsPanelThemeMediaHandler) {
      settingsPanelThemeMediaHandler = syncSettingsPanelTheme;
      const mediaQuery = getBrowserThemeMediaQuery();
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', settingsPanelThemeMediaHandler);
      } else {
        mediaQuery.addListener(settingsPanelThemeMediaHandler);
      }
    }
  }

  function removeSettingsPanelThemeWatcher() {
    settingsPanelThemeObserver?.disconnect();
    settingsPanelThemeObserver = null;

    if (!settingsPanelThemeMediaHandler) {
      return;
    }
    const mediaQuery = getBrowserThemeMediaQuery();
    if (typeof mediaQuery.removeEventListener === 'function') {
      mediaQuery.removeEventListener('change', settingsPanelThemeMediaHandler);
    } else if (typeof mediaQuery.removeListener === 'function') {
      mediaQuery.removeListener(settingsPanelThemeMediaHandler);
    }
    settingsPanelThemeMediaHandler = null;
  }

  function setStyles(element, styles) {
    Object.assign(element.style, styles);
  }

  function createSettingsText(text, styles = {}) {
    const element = document.createElement('div');
    element.textContent = text;
    setStyles(element, styles);
    return element;
  }

  function applySettingsRootDataset(state) {
    if (!settingsPanelRoot) {
      return;
    }
    settingsPanelRoot.dataset.sub2apiSettingsIsSub2api = String(state.isSub2apiPage);
    settingsPanelRoot.dataset.sub2apiSettingsEffectiveEnabled = String(state.effectiveEnabled);
    settingsPanelRoot.dataset.sub2apiSettingsEnabledFeatureCount = String(state.enabledRelevantFeatureCount);
  }

  function syncSettingsOptionCard(input, checked) {
    if (!input) {
      return;
    }
    input.checked = checked;
    const label = input.closest?.('label');
    if (!label) {
      return;
    }
    const palette = getSettingsPalette();
    setStyles(label, {
      border: `1px solid ${checked ? palette.accent : palette.cardBorder}`,
      color: checked ? palette.accent : palette.controlText,
    });
  }

  function syncSettingsStatusText(state) {
    const palette = getSettingsPalette();
    const statusCard = settingsPanelRoot?.querySelector('[data-sub2api-settings-status-card="true"]');
    if (statusCard) {
      setStyles(statusCard, {
        background: state.effectiveEnabled ? palette.okBg : palette.idleBg,
        border: `1px solid ${state.effectiveEnabled ? palette.okBorder : palette.idleBorder}`,
      });
    }

    const addressText = settingsPanelRoot?.querySelector('[data-sub2api-settings-current-address="true"]');
    if (addressText) {
      addressText.textContent = getSettingsAddressText();
    }

    const pageStatusText = settingsPanelRoot?.querySelector('[data-sub2api-settings-page-status="true"]');
    if (pageStatusText) {
      pageStatusText.textContent = `当前页面: ${state.isCurrentOriginExcluded ? '已排除网站' : (state.isSub2apiPage ? 'Sub2API 页面' : '非 Sub2API 页面')}`;
    }

    const effectStatusText = settingsPanelRoot?.querySelector('[data-sub2api-settings-effect-status="true"]');
    if (effectStatusText) {
      effectStatusText.textContent = `修改功能: ${getSettingsStatusText(state)}`;
      setStyles(effectStatusText, {
        color: state.effectiveEnabled ? palette.okText : palette.mutedText,
      });
    }

    const siteExclusionSwitch = settingsPanelRoot?.querySelector('input[data-sub2api-site-exclusion-switch="true"]');
    if (siteExclusionSwitch) {
      siteExclusionSwitch.checked = !state.isCurrentOriginExcluded;
    }
  }

  function syncSettingsFeatureSwitches(features) {
    for (const feature of features) {
      const globalInput = settingsPanelRoot?.querySelector(
        `input[data-sub2api-feature-global-switch="${feature.id}"]`,
      );
      if (globalInput) {
        globalInput.checked = feature.globalEnabled;
      }

      const pageInput = settingsPanelRoot?.querySelector(`input[data-sub2api-feature-page-switch="${feature.id}"]`);
      if (pageInput) {
        pageInput.checked = feature.pageEnabled;
      }
    }
  }

  function syncSettingsThemeModeOptions(themeMode) {
    for (const option of THEME_MODE_OPTIONS) {
      syncSettingsOptionCard(
        settingsPanelRoot?.querySelector(`input[data-sub2api-theme-mode-option="${option.value}"]`),
        themeMode === option.value,
      );
    }
  }

  function syncSettingsSidebarWidthControls(sidebarWidth) {
    for (const option of SIDEBAR_WIDTH_MODE_OPTIONS) {
      syncSettingsOptionCard(
        settingsPanelRoot?.querySelector(`input[data-sub2api-sidebar-width-mode-option="${option.value}"]`),
        sidebarWidth.mode === option.value,
      );
    }

    const customInput = settingsPanelRoot?.querySelector('[data-sub2api-sidebar-width-custom-input="true"]');
    if (customInput) {
      customInput.disabled = sidebarWidth.mode !== SIDEBAR_WIDTH_MODE_VALUES.CUSTOM;
      customInput.value = String(sidebarWidth.savedWidthPx);
    }
  }

  function syncSettingsPanelState() {
    if (!settingsPanelRoot?.isConnected) {
      return;
    }

    const state = getSettingsState();
    if (settingsPanelRoot.dataset.sub2apiSettingsIsSub2api !== String(state.isSub2apiPage)) {
      refreshSettingsPanel();
      return;
    }

    applySettingsRootDataset(state);
    syncSettingsStatusText(state);
    syncSettingsFeatureSwitches(state.features);

    if (!state.isSub2apiPage) {
      return;
    }

    if (
      !settingsPanelRoot.querySelector('div[data-sub2api-sidebar-width-row="true"]') ||
      !settingsPanelRoot.querySelector('div[data-sub2api-theme-mode-row="true"]')
    ) {
      refreshSettingsPanel();
      return;
    }

    syncSettingsSidebarWidthControls(state.sidebarWidth);
    syncSettingsThemeModeOptions(state.themeMode);
  }

  function removeAutoRefreshControl() {
    closeAutoRefreshMenu();
    const root = document.querySelector('[data-sub2api-auto-refresh-root="true"]');
    root?.remove();
    autoRefreshButton = null;
  }

  function removeSettingsLauncherButton() {
    settingsLauncherButton?.remove();
    settingsLauncherButton = null;
  }

  function installSettingsLauncherButton() {
    if (!shouldEnableSub2apiHelper()) {
      removeSettingsLauncherButton();
      return false;
    }

    if (settingsLauncherButton && !settingsLauncherButton.isConnected) {
      settingsLauncherButton = null;
    }
    if (settingsLauncherButton) {
      settingsLauncherButton.dataset.sub2apiSettingsLauncherVersion = SCRIPT_VERSION;
      return true;
    }

    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = '设置';
    button.dataset.sub2apiSettingsLauncher = 'true';
    button.dataset.sub2apiSettingsLauncherVersion = SCRIPT_VERSION;
    button.setAttribute('aria-label', '打开 Sub2API Helper 设置');
    setStyles(button, {
      alignItems: 'center',
      background: '#0f766e',
      border: '1px solid rgba(255, 255, 255, 0.45)',
      borderRadius: '8px',
      bottom: '18px',
      boxShadow: '0 10px 28px rgba(15, 23, 42, 0.18)',
      color: '#ffffff',
      cursor: 'pointer',
      display: 'inline-flex',
      font: '700 13px/1 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      height: '34px',
      justifyContent: 'center',
      padding: '0 12px',
      position: 'fixed',
      right: '18px',
      zIndex: '2147483646',
    });
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      openSettingsPanel();
    });

    document.body.appendChild(button);
    settingsLauncherButton = button;
    return true;
  }

  function cleanupDisabledFeatures() {
    if (!isFeatureEnabled(FEATURE_IDS.USAGE_AUTO_REFRESH) || !isUsageAutoRefreshPage()) {
      stopAutoRefresh();
      removeAutoRefreshControl();
    }

    if (!isFeatureEnabled(FEATURE_IDS.ADMIN_ACCOUNTS_USAGE_LINK) || !isAdminAccountsPage()) {
      cleanupAccountUsageLinks();
    }

    if (!isFeatureEnabled(FEATURE_IDS.ADMIN_ACCOUNTS_USAGE_LINK) || !isAdminUsagePage()) {
      cleanupAccountUsageDeepLink();
    }

    if (!isFeatureEnabled(FEATURE_IDS.ADMIN_ACCOUNTS_HIT_RATE) || !isAdminAccountsPage()) {
      cleanupAccountHitRate();
    }
  }

  function applySettingsStateChange() {
    cleanupDisabledFeatures();

    if (shouldEnableSub2apiHelper()) {
      if (helperActivated) {
        applyPageEnhancements();
      } else {
        tryActivateSub2apiHelper();
      }
    } else {
      removeSettingsLauncherButton();
    }
    syncSettingsPanelState();
  }

  function createFeatureScopeSwitch({ checked, featureId, label, scope }) {
    const wrap = document.createElement('label');
    setStyles(wrap, {
      alignItems: 'center',
      color: getSettingsPalette().controlText,
      display: 'inline-flex',
      fontSize: '12px',
      fontWeight: '700',
      gap: '6px',
      whiteSpace: 'nowrap',
    });

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = checked;
    input.setAttribute('role', 'switch');
    if (scope === 'global') {
      input.setAttribute('data-sub2api-feature-global-switch', featureId);
    } else {
      input.setAttribute('data-sub2api-feature-page-switch', featureId);
    }
    input.addEventListener('change', () => {
      if (scope === 'global') {
        setGlobalFeatureEnabled(featureId, Boolean(input.checked));
      } else {
        setCurrentPageFeatureEnabled(featureId, Boolean(input.checked));
      }
      applySettingsStateChange();
    });

    const labelText = document.createElement('span');
    labelText.textContent = label;
    wrap.appendChild(labelText);
    wrap.appendChild(input);
    return wrap;
  }

  function createFeatureSettingsRow(feature) {
    const row = document.createElement('div');
    row.setAttribute('data-sub2api-feature-row', feature.id);
    const palette = getSettingsPalette();
    setStyles(row, {
      alignItems: 'center',
      border: `1px solid ${palette.cardBorder}`,
      borderRadius: '8px',
      display: 'flex',
      flexWrap: 'wrap',
      gap: '12px',
      justifyContent: 'space-between',
      padding: '12px',
    });

    const textWrap = document.createElement('span');
    setStyles(textWrap, {
      display: 'grid',
      flex: '1 1 240px',
      gap: '4px',
    });

    const title = document.createElement('span');
    title.textContent = feature.label;
    setStyles(title, {
      color: palette.panelText,
      fontSize: '14px',
      fontWeight: '700',
    });

    const hint = document.createElement('span');
    hint.textContent = feature.description;
    setStyles(hint, {
      color: palette.mutedText,
      fontSize: '12px',
      lineHeight: '1.4',
    });

    const controls = document.createElement('span');
    setStyles(controls, {
      alignItems: 'center',
      display: 'inline-flex',
      flexShrink: '0',
      gap: '10px',
    });
    controls.appendChild(
      createFeatureScopeSwitch({
        checked: feature.globalEnabled,
        featureId: feature.id,
        label: '全局',
        scope: 'global',
      }),
    );
    controls.appendChild(
      createFeatureScopeSwitch({
        checked: feature.pageEnabled,
        featureId: feature.id,
        label: '当前页',
        scope: 'page',
      }),
    );

    textWrap.appendChild(title);
    textWrap.appendChild(hint);
    row.appendChild(textWrap);
    row.appendChild(controls);
    return row;
  }

  function createThemeModeOption({ checked, option }) {
    const label = document.createElement('label');
    const palette = getSettingsPalette();
    setStyles(label, {
      alignItems: 'center',
      border: `1px solid ${checked ? palette.accent : palette.cardBorder}`,
      borderRadius: '8px',
      color: checked ? palette.accent : palette.controlText,
      cursor: 'pointer',
      display: 'grid',
      gap: '4px',
      padding: '10px',
    });

    const title = document.createElement('span');
    setStyles(title, {
      alignItems: 'center',
      display: 'inline-flex',
      fontSize: '13px',
      fontWeight: '800',
      gap: '8px',
    });

    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'sub2api-theme-mode';
    input.value = option.value;
    input.checked = checked;
    input.setAttribute('data-sub2api-theme-mode-option', option.value);
    input.addEventListener('change', () => {
      if (!input.checked) {
        return;
      }
      setSavedThemeMode(option.value);
      applySettingsStateChange();
    });

    const hint = document.createElement('span');
    hint.textContent = option.description;
    setStyles(hint, {
      color: palette.mutedText,
      fontSize: '12px',
      lineHeight: '1.35',
    });

    const labelText = document.createElement('span');
    labelText.textContent = option.label;

    title.appendChild(input);
    title.appendChild(labelText);
    label.appendChild(title);
    label.appendChild(hint);
    return label;
  }

  function createThemeModeSettingsRow(themeMode) {
    const row = document.createElement('div');
    row.setAttribute('data-sub2api-theme-mode-row', 'true');
    const palette = getSettingsPalette();
    setStyles(row, {
      border: `1px solid ${palette.cardBorder}`,
      borderRadius: '8px',
      display: 'grid',
      gap: '10px',
      padding: '12px',
    });

    const textWrap = document.createElement('div');
    setStyles(textWrap, {
      display: 'grid',
      gap: '4px',
    });

    const title = document.createElement('span');
    title.textContent = '主题模式';
    setStyles(title, {
      color: palette.panelText,
      fontSize: '14px',
      fontWeight: '800',
    });

    const hint = document.createElement('span');
    hint.textContent = '选择 Sub2API 使用深色、浅色，或跟随系统。';
    setStyles(hint, {
      color: palette.mutedText,
      fontSize: '12px',
      lineHeight: '1.4',
    });

    const controls = document.createElement('div');
    setStyles(controls, {
      display: 'grid',
      gap: '8px',
      gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
    });

    for (const option of THEME_MODE_OPTIONS) {
      controls.appendChild(
        createThemeModeOption({
          checked: themeMode === option.value,
          option,
        }),
      );
    }

    textWrap.appendChild(title);
    textWrap.appendChild(hint);
    row.appendChild(textWrap);
    row.appendChild(controls);
    return row;
  }

  function createSidebarWidthModeOption({ checked, option }) {
    const label = document.createElement('label');
    const palette = getSettingsPalette();
    setStyles(label, {
      alignItems: 'center',
      border: `1px solid ${checked ? palette.accent : palette.cardBorder}`,
      borderRadius: '8px',
      color: checked ? palette.accent : palette.controlText,
      cursor: 'pointer',
      display: 'grid',
      gap: '4px',
      padding: '10px',
    });

    const title = document.createElement('span');
    setStyles(title, {
      alignItems: 'center',
      display: 'inline-flex',
      fontSize: '13px',
      fontWeight: '800',
      gap: '8px',
    });

    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'sub2api-sidebar-width-mode';
    input.value = option.value;
    input.checked = checked;
    input.setAttribute('data-sub2api-sidebar-width-mode-option', option.value);
    input.addEventListener('change', () => {
      if (!input.checked) {
        return;
      }
      setSavedSidebarWidthMode(option.value);
      if (option.value === SIDEBAR_WIDTH_MODE_VALUES.CUSTOM && !getSavedSidebarWidthPx()) {
        setSavedSidebarWidthPx(SIDEBAR_WIDTH_COMPACT_PX);
      }
      applySettingsStateChange();
    });

    const labelText = document.createElement('span');
    labelText.textContent = option.label;

    const hint = document.createElement('span');
    hint.textContent = option.description;
    setStyles(hint, {
      color: palette.mutedText,
      fontSize: '12px',
      lineHeight: '1.35',
    });

    title.appendChild(input);
    title.appendChild(labelText);
    label.appendChild(title);
    label.appendChild(hint);
    return label;
  }

  function createSidebarWidthSettingsRow(sidebarWidth) {
    const row = document.createElement('div');
    row.setAttribute('data-sub2api-sidebar-width-row', 'true');
    const palette = getSettingsPalette();
    setStyles(row, {
      border: `1px solid ${palette.cardBorder}`,
      borderRadius: '8px',
      display: 'grid',
      gap: '10px',
      padding: '12px',
    });

    const textWrap = document.createElement('div');
    setStyles(textWrap, {
      display: 'grid',
      gap: '4px',
    });

    const title = document.createElement('span');
    title.textContent = '侧边栏宽度';
    setStyles(title, {
      color: palette.panelText,
      fontSize: '14px',
      fontWeight: '800',
    });

    const hint = document.createElement('span');
    hint.textContent = `仅影响当前 Sub2API 域名，桌面窗口生效，自定义范围 ${SIDEBAR_WIDTH_MIN_PX}-${SIDEBAR_WIDTH_MAX_PX}px。`;
    setStyles(hint, {
      color: palette.mutedText,
      fontSize: '12px',
      lineHeight: '1.4',
    });

    const controls = document.createElement('div');
    setStyles(controls, {
      display: 'grid',
      gap: '8px',
      gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
    });

    for (const option of SIDEBAR_WIDTH_MODE_OPTIONS) {
      controls.appendChild(
        createSidebarWidthModeOption({
          checked: sidebarWidth.mode === option.value,
          option,
        }),
      );
    }

    const customControl = document.createElement('label');
    setStyles(customControl, {
      alignItems: 'center',
      color: palette.controlText,
      display: 'inline-flex',
      fontSize: '12px',
      fontWeight: '700',
      gap: '8px',
    });

    const customLabel = document.createElement('span');
    customLabel.textContent = '自定义 px';

    const customInput = document.createElement('input');
    customInput.type = 'number';
    customInput.min = String(SIDEBAR_WIDTH_MIN_PX);
    customInput.max = String(SIDEBAR_WIDTH_MAX_PX);
    customInput.step = '1';
    customInput.value = String(sidebarWidth.savedWidthPx);
    customInput.disabled = sidebarWidth.mode !== SIDEBAR_WIDTH_MODE_VALUES.CUSTOM;
    customInput.setAttribute('data-sub2api-sidebar-width-custom-input', 'true');
    setStyles(customInput, {
      border: `1px solid ${palette.controlBorder}`,
      borderRadius: '8px',
      color: palette.panelText,
      font: '13px/1.2 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      padding: '7px 9px',
      width: '88px',
    });
    customInput.addEventListener('change', () => {
      const widthPx = normalizeSidebarWidthPx(customInput.value);
      if (widthPx !== null) {
        setSavedSidebarWidthPx(widthPx);
        setSavedSidebarWidthMode(SIDEBAR_WIDTH_MODE_VALUES.CUSTOM);
      }
      applySettingsStateChange();
    });

    customControl.appendChild(customLabel);
    customControl.appendChild(customInput);
    textWrap.appendChild(title);
    textWrap.appendChild(hint);
    row.appendChild(textWrap);
    row.appendChild(controls);
    row.appendChild(customControl);
    return row;
  }

  function createAccountHitRateSettingsRow() {
    const row = document.createElement('div');
    row.setAttribute('data-sub2api-account-hit-rate-settings-row', 'true');
    const palette = getSettingsPalette();
    setStyles(row, {
      border: `1px solid ${palette.cardBorder}`,
      borderRadius: '8px',
      display: 'grid',
      gap: '10px',
      padding: '12px',
    });

    const textWrap = document.createElement('div');
    setStyles(textWrap, { display: 'grid', gap: '4px' });

    const title = document.createElement('span');
    title.textContent = '账号缓存命中率自动获取';
    setStyles(title, { color: palette.panelText, fontSize: '14px', fontWeight: '800' });

    const hint = document.createElement('span');
    hint.textContent = `仅对账号管理页标记的监控账户生效，错峰自动获取：每个监控账户在间隔窗口内随机错开时刻查询，间隔范围 ${ACCOUNT_HIT_RATE_MIN_INTERVAL_MINUTES}-${ACCOUNT_HIT_RATE_MAX_INTERVAL_MINUTES} 分钟。`;
    setStyles(hint, { color: palette.mutedText, fontSize: '12px', lineHeight: '1.4' });

    const control = document.createElement('label');
    setStyles(control, {
      alignItems: 'center',
      color: palette.controlText,
      display: 'inline-flex',
      fontSize: '12px',
      fontWeight: '700',
      gap: '8px',
    });

    const controlLabel = document.createElement('span');
    controlLabel.textContent = '每账号间隔（分钟）';

    const input = document.createElement('input');
    input.type = 'number';
    input.min = String(ACCOUNT_HIT_RATE_MIN_INTERVAL_MINUTES);
    input.max = String(ACCOUNT_HIT_RATE_MAX_INTERVAL_MINUTES);
    input.step = '1';
    input.value = String(getAccountHitRateIntervalMinutes());
    input.setAttribute('data-sub2api-account-hit-rate-interval-input', 'true');
    setStyles(input, {
      border: `1px solid ${palette.controlBorder}`,
      borderRadius: '8px',
      color: palette.panelText,
      font: '13px/1.2 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      padding: '7px 9px',
      width: '88px',
    });
    input.addEventListener('change', () => {
      setAccountHitRateIntervalMinutes(input.value);
      input.value = String(getAccountHitRateIntervalMinutes());
      resetAccountHitRateSchedule();
    });

    const tracked = document.createElement('span');
    tracked.setAttribute('data-sub2api-account-hit-rate-tracked-count', 'true');
    tracked.textContent = `已监控 ${getTrackedAccountIds().length} 个账号`;
    setStyles(tracked, { color: palette.mutedText, fontSize: '12px', fontWeight: '600' });

    control.appendChild(controlLabel);
    control.appendChild(input);
    textWrap.appendChild(title);
    textWrap.appendChild(hint);
    row.appendChild(textWrap);
    row.appendChild(control);
    row.appendChild(tracked);
    return row;
  }

  function createExcludedOriginsSettingsRow(excludedOrigins) {
    const row = document.createElement('div');
    row.dataset.sub2apiExcludedOriginsRow = 'true';
    row.setAttribute('data-sub2api-excluded-origins-row', 'true');
    const palette = getSettingsPalette();
    setStyles(row, {
      border: `1px solid ${palette.cardBorder}`,
      borderRadius: '8px',
      display: 'grid',
      gap: '10px',
      padding: '12px',
    });

    const textWrap = document.createElement('div');
    setStyles(textWrap, {
      display: 'grid',
      gap: '4px',
    });

    const title = document.createElement('span');
    title.textContent = `已排除网站 (${excludedOrigins.length})`;
    setStyles(title, {
      color: palette.panelText,
      fontSize: '14px',
      fontWeight: '800',
    });

    const hint = document.createElement('span');
    hint.textContent = '被排除的网站将彻底静默运行，不产生任何 DOM 注入与网络拦截。';
    setStyles(hint, {
      color: palette.mutedText,
      fontSize: '12px',
      lineHeight: '1.4',
    });

    textWrap.appendChild(title);
    textWrap.appendChild(hint);
    row.appendChild(textWrap);

    const listWrap = document.createElement('div');
    listWrap.setAttribute('data-sub2api-excluded-origins-list', 'true');
    setStyles(listWrap, {
      display: 'grid',
      gap: '6px',
    });

    if (excludedOrigins.length === 0) {
      const emptyText = document.createElement('div');
      emptyText.textContent = '暂无已排除网站';
      setStyles(emptyText, {
        color: palette.faintText,
        fontSize: '12px',
      });
      listWrap.appendChild(emptyText);
    } else {
      for (const origin of excludedOrigins) {
        const item = document.createElement('div');
        item.setAttribute('data-sub2api-excluded-origin-item', origin);
        setStyles(item, {
          alignItems: 'center',
          background: palette.idleBg,
          border: `1px solid ${palette.itemBorder}`,
          borderRadius: '6px',
          display: 'flex',
          justifyContent: 'space-between',
          padding: '6px 10px',
        });

        const originText = document.createElement('span');
        originText.textContent = origin;
        setStyles(originText, {
          color: palette.controlText,
          fontFamily: 'monospace',
          fontSize: '12px',
          overflowWrap: 'anywhere',
        });

        const removeButton = document.createElement('button');
        removeButton.type = 'button';
        removeButton.textContent = '移除';
        removeButton.setAttribute('data-sub2api-remove-excluded-origin', origin);
        setStyles(removeButton, {
          background: palette.raisedBg,
          border: `1px solid ${palette.itemBorder}`,
          borderRadius: '4px',
          color: palette.dangerText,
          cursor: 'pointer',
          fontSize: '12px',
          fontWeight: '600',
          padding: '2px 8px',
        });
        removeButton.addEventListener('click', () => {
          setOriginExcluded(origin, false);
          if (origin === getCurrentOrigin() && typeof location.reload === 'function') {
            location.reload();
          } else {
            refreshSettingsPanel();
          }
        });

        item.appendChild(originText);
        item.appendChild(removeButton);
        listWrap.appendChild(item);
      }
    }

    row.appendChild(listWrap);
    return row;
  }

  function getSettingsGroupMeta(groupId) {
    switch (groupId) {
      case SETTINGS_GROUPS.USAGE:
        return {
          description: '使用记录 tab (/usage)',
          title: '使用记录',
        };
      case SETTINGS_GROUPS.ADMIN_USAGE:
        return {
          description: '管理端使用记录 tab (/admin/usage)',
          title: '管理端使用记录',
        };
      case SETTINGS_GROUPS.ADMIN_ACCOUNTS:
        return {
          description: '账号管理 tab (/admin/accounts)',
          title: '账号管理',
        };
      case SETTINGS_GROUPS.ADMIN_GROUPS:
        return {
          description: '分组管理 tab (/admin/groups)',
          title: '分组管理',
        };
      case SETTINGS_GROUPS.ADMIN_USERS:
        return {
          description: '用户管理 tab (/admin/users)',
          title: '用户管理',
        };
      case SETTINGS_GROUPS.DASHBOARD:
        return {
          description: '仪表盘 tab (/dashboard)',
          title: '仪表盘',
        };
      case SETTINGS_GROUPS.ADMIN_DASHBOARD:
        return {
          description: '管理端仪表盘 tab (/admin/dashboard)',
          title: '管理端仪表盘',
        };
      case SETTINGS_GROUPS.OTHER_PAGES:
        return {
          description: '其它带分页的页面；每个页面独立保存',
          title: '其它页面',
        };
      default:
        return null;
    }
  }

  function createFeatureSettingsGroup(groupId, features) {
    const groupMeta = getSettingsGroupMeta(groupId);
    const group = document.createElement('section');
    const palette = getSettingsPalette();
    group.dataset.sub2apiSettingsGroup = groupId;
    group.setAttribute('data-sub2api-settings-group', groupId);
    setStyles(group, {
      border: `1px solid ${palette.cardBorder}`,
      borderRadius: '8px',
      display: 'grid',
      gap: '10px',
      padding: '12px',
    });

    if (!groupMeta) {
      for (const feature of features) {
        group.appendChild(createFeatureSettingsRow(feature));
      }
      return group;
    }

    const header = document.createElement('div');
    setStyles(header, {
      display: 'grid',
      gap: '2px',
    });

    const title = document.createElement('span');
    title.textContent = groupMeta.title;
    setStyles(title, {
      color: palette.panelText,
      fontSize: '14px',
      fontWeight: '800',
    });

    const hint = document.createElement('span');
    hint.textContent = groupMeta.description;
    setStyles(hint, {
      color: palette.mutedText,
      fontSize: '12px',
      lineHeight: '1.4',
    });

    const items = document.createElement('div');
    setStyles(items, {
      display: 'grid',
      gap: '10px',
    });

    for (const feature of features) {
      items.appendChild(createFeatureSettingsRow(feature));
    }

    header.appendChild(title);
    header.appendChild(hint);
    group.appendChild(header);
    group.appendChild(items);
    return group;
  }

  function refreshSettingsPanel() {
    if (!settingsPanelRoot?.isConnected) {
      return;
    }

    const state = getSettingsState();
    const panelTheme = getSettingsPanelTheme();
    const palette = SETTINGS_THEME_PALETTES[panelTheme];
    const scrollContainer = settingsPanelRoot.querySelector('[data-sub2api-settings-scroll="true"]');
    const scrollTop = scrollContainer ? scrollContainer.scrollTop : 0;
    settingsPanelRoot.dataset.sub2apiSettingsTheme = panelTheme;
    setStyles(settingsPanelRoot, {
      background: palette.overlay,
      colorScheme: panelTheme,
    });
    settingsPanelRoot.textContent = '';
    applySettingsRootDataset(state);

    const panel = document.createElement('section');
    setStyles(panel, {
      background: palette.panelBg,
      border: `1px solid ${palette.cardBorder}`,
      borderRadius: '8px',
      boxShadow: palette.panelShadow,
      boxSizing: 'border-box',
      color: palette.panelText,
      display: 'grid',
      font: '14px/1.5 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      gap: '14px',
      maxWidth: '560px',
      padding: '18px',
      width: 'min(560px, calc(100vw - 32px))',
    });

    const header = document.createElement('div');
    setStyles(header, {
      alignItems: 'start',
      display: 'flex',
      gap: '12px',
      justifyContent: 'space-between',
    });

    const titleWrap = document.createElement('div');
    titleWrap.appendChild(
      createSettingsText('Sub2API Helper 设置', {
        color: palette.panelText,
        fontSize: '16px',
        fontWeight: '800',
      }),
    );
    const addressText = createSettingsText(getSettingsAddressText(), {
        color: palette.mutedText,
        fontSize: '12px',
        marginTop: '2px',
        overflowWrap: 'anywhere',
      });
    addressText.dataset.sub2apiSettingsCurrentAddress = 'true';
    titleWrap.appendChild(addressText);
    titleWrap.appendChild(
      createSettingsText(`脚本版本: ${SCRIPT_VERSION}`, {
        color: palette.mutedText,
        fontSize: '12px',
        marginTop: '2px',
      }),
    );

    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.textContent = '×';
    closeButton.dataset.sub2apiSettingsClose = 'true';
    closeButton.setAttribute('aria-label', '关闭设置');
    setStyles(closeButton, {
      alignItems: 'center',
      background: palette.idleBg,
      border: `1px solid ${palette.controlBorder}`,
      borderRadius: '8px',
      color: palette.controlText,
      cursor: 'pointer',
      display: 'inline-flex',
      fontSize: '18px',
      fontWeight: '700',
      height: '32px',
      justifyContent: 'center',
      lineHeight: '1',
      padding: '0',
      width: '32px',
    });
    closeButton.addEventListener('click', closeSettingsPanel);

    header.appendChild(titleWrap);
    header.appendChild(closeButton);

    const status = document.createElement('div');
    status.dataset.sub2apiSettingsStatusCard = 'true';
    setStyles(status, {
      background: state.effectiveEnabled ? palette.okBg : palette.idleBg,
      border: `1px solid ${state.effectiveEnabled ? palette.okBorder : palette.idleBorder}`,
      borderRadius: '8px',
      display: 'grid',
      gap: '4px',
      padding: '12px',
    });
    const pageStatusText = createSettingsText(`当前页面: ${state.isCurrentOriginExcluded ? '已排除网站' : (state.isSub2apiPage ? 'Sub2API 页面' : '非 Sub2API 页面')}`, {
      color: palette.panelText,
      fontWeight: '700',
    });
    pageStatusText.dataset.sub2apiSettingsPageStatus = 'true';
    status.appendChild(pageStatusText);

    const effectStatusText = createSettingsText(`修改功能: ${getSettingsStatusText(state)}`, {
      color: state.effectiveEnabled ? palette.okText : palette.mutedText,
      fontWeight: '700',
    });
    effectStatusText.dataset.sub2apiSettingsEffectStatus = 'true';
    status.appendChild(effectStatusText);

    const originSwitchRow = document.createElement('div');
    setStyles(originSwitchRow, {
      alignItems: 'center',
      borderTop: '1px solid ' + (state.effectiveEnabled ? palette.okBorder : palette.idleBorder),
      display: 'flex',
      justifyContent: 'space-between',
      marginTop: '4px',
      paddingTop: '6px',
    });

    const originSwitchLabel = document.createElement('span');
    originSwitchLabel.textContent = '在此网站启用脚本';
    setStyles(originSwitchLabel, {
      color: palette.controlText,
      fontSize: '13px',
      fontWeight: '600',
    });

    const originSwitchInput = document.createElement('input');
    originSwitchInput.type = 'checkbox';
    originSwitchInput.checked = !state.isCurrentOriginExcluded;
    originSwitchInput.setAttribute('role', 'switch');
    originSwitchInput.setAttribute('data-sub2api-site-exclusion-switch', 'true');
    originSwitchInput.addEventListener('change', () => {
      const currentOrigin = getCurrentOrigin();
      if (!currentOrigin) {
        return;
      }
      setOriginExcluded(currentOrigin, !originSwitchInput.checked);
      if (typeof location.reload === 'function') {
        location.reload();
      } else {
        refreshSettingsPanel();
      }
    });

    originSwitchRow.appendChild(originSwitchLabel);
    originSwitchRow.appendChild(originSwitchInput);
    status.appendChild(originSwitchRow);

    const featureGroups = document.createElement('div');
    featureGroups.setAttribute('data-sub2api-settings-scroll', 'true');
    setStyles(featureGroups, {
      display: 'grid',
      gap: '10px',
      maxHeight: 'min(52vh, 520px)',
      overflow: 'auto',
    });
    const featuresByGroup = new Map();
    const standaloneFeatures = [];
    for (const feature of state.features) {
      if (feature.groupId) {
        const groupedFeatures = featuresByGroup.get(feature.groupId) || [];
        groupedFeatures.push(feature);
        featuresByGroup.set(feature.groupId, groupedFeatures);
      } else {
        standaloneFeatures.push(feature);
      }
    }

    for (const [groupId, features] of featuresByGroup.entries()) {
      featureGroups.appendChild(createFeatureSettingsGroup(groupId, features));
    }
    for (const feature of standaloneFeatures) {
      featureGroups.appendChild(createFeatureSettingsRow(feature));
    }
    if (state.isSub2apiPage) {
      featureGroups.appendChild(createSidebarWidthSettingsRow(state.sidebarWidth));
      featureGroups.appendChild(createThemeModeSettingsRow(state.themeMode));
    }
    featureGroups.appendChild(createAccountHitRateSettingsRow());
    featureGroups.appendChild(createExcludedOriginsSettingsRow(state.excludedOrigins));
    panel.appendChild(header);
    panel.appendChild(status);
    panel.appendChild(featureGroups);
    settingsPanelRoot.appendChild(panel);

    if (scrollTop) {
      featureGroups.scrollTop = scrollTop;
    }
  }

  function closeSettingsPanel() {
    removeSettingsPanelThemeWatcher();
    settingsPanelRoot?.remove();
    settingsPanelRoot = null;
  }

  function openSettingsPanel() {
    if (settingsPanelRoot?.isConnected) {
      refreshSettingsPanel();
      return;
    }

    settingsPanelRoot = document.createElement('div');
    settingsPanelRoot.dataset.sub2apiSettingsRoot = 'true';
    setStyles(settingsPanelRoot, {
      alignItems: 'center',
      boxSizing: 'border-box',
      display: 'flex',
      inset: '0',
      justifyContent: 'center',
      padding: '16px',
      position: 'fixed',
      zIndex: '2147483647',
    });
    settingsPanelRoot.addEventListener('click', (event) => {
      if (event.target === settingsPanelRoot) {
        closeSettingsPanel();
      }
    });

    document.body.appendChild(settingsPanelRoot);
    refreshSettingsPanel();
    installSettingsPanelThemeWatcher();
  }

  function registerSettingsMenu() {
    if (typeof GM_registerMenuCommand !== 'function') {
      return;
    }

    const currentOrigin = getCurrentOrigin();
    const isExcluded = isCurrentOriginExcluded();

    try {
      if (currentOrigin) {
        if (isExcluded) {
          GM_registerMenuCommand(`✅ 恢复在此网站启用 (${currentOrigin})`, () => {
            setOriginExcluded(currentOrigin, false);
            if (typeof location.reload === 'function') {
              location.reload();
            }
          });
        } else {
          GM_registerMenuCommand(`🚫 排除当前网站 (${currentOrigin})`, () => {
            setOriginExcluded(currentOrigin, true);
            if (typeof location.reload === 'function') {
              location.reload();
            }
          });
        }
      }

      GM_registerMenuCommand(SETTINGS_MENU_LABEL, openSettingsPanel);
    } catch (error) {
      // Some userscript managers expose GM_registerMenuCommand only in specific contexts.
    }
  }
  function getActiveGranularityStorageName() {
    if (isAdminUsagePage()) {
      return STORAGE_NAMES.ADMIN_USAGE_GRANULARITY;
    }
    if (isUserUsagePage()) {
      return STORAGE_NAMES.USAGE_GRANULARITY;
    }
    if (isAdminDashboardPage()) {
      return STORAGE_NAMES.ADMIN_DASHBOARD_GRANULARITY;
    }
    if (isUserDashboardPage()) {
      return STORAGE_NAMES.DASHBOARD_GRANULARITY;
    }
    return null;
  }

  function normalizeGranularityValue(value) {
    const normalizedValue = String(value || '').trim();
    return normalizedValue || null;
  }

  function getCurrentGranularityValue() {
    return normalizeGranularityValue(getGranularityButton()?.textContent.trim());
  }

  function getSavedGranularityValue() {
    const storageName = getActiveGranularityStorageName();
    if (!storageName) {
      return null;
    }
    const savedValue = getStorageValue(storageName, null);
    return normalizeGranularityValue(savedValue);
  }

  function setSavedGranularityValue(value) {
    const storageName = getActiveGranularityStorageName();
    const normalizedValue = normalizeGranularityValue(value);
    if (!storageName) {
      return;
    }
    if (!normalizedValue) {
      return;
    }
    setStorageValue(storageName, normalizedValue);
  }

  function isGranularityButtonTarget(target) {
    const granularityButton = getGranularityButton();
    return Boolean(granularityButton && granularityButton.contains(target));
  }

  function markGranularitySelectionActive() {
    granularitySelectionActiveUntil = Date.now() + PAGE_SIZE_SELECTION_WINDOW_MS;
    lastObservedGranularityValue = getCurrentGranularityValue();
  }

  function isGranularitySelectionActive() {
    return Date.now() <= granularitySelectionActiveUntil;
  }

  function saveCurrentGranularitySoon(fallbackValue = null) {
    const normalizedFallbackValue = normalizeGranularityValue(fallbackValue);
    window.setTimeout(() => {
      const currentValue = getCurrentGranularityValue();
      if (currentValue && (!normalizedFallbackValue || currentValue === normalizedFallbackValue)) {
        setSavedGranularityValue(currentValue);
        return;
      }

      setSavedGranularityValue(normalizedFallbackValue);
    }, PAGE_SIZE_SAVE_DELAY_MS);
  }

  function handleGranularityValueChange() {
    if (!getActiveGranularityStorageName() || !isActiveGranularityFeatureEnabled()) {
      return;
    }

    const currentValue = getCurrentGranularityValue();
    if (!currentValue || currentValue === lastObservedGranularityValue) {
      return;
    }

    lastObservedGranularityValue = currentValue;
    if (!isGranularitySelectionActive()) {
      return;
    }

    setSavedGranularityValue(currentValue);
    granularitySelectionActiveUntil = 0;
  }

  function getAutoRefreshOption(value) {
    return AUTO_REFRESH_OPTIONS.find((option) => option.value === String(value)) || AUTO_REFRESH_OPTIONS[0];
  }

  function getBrowserThemeMediaQuery() {
    if (!browserThemeMediaQuery) {
      browserThemeMediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    }
    return browserThemeMediaQuery;
  }

  function getPreferredPageTheme() {
    return getBrowserThemeMediaQuery().matches ? 'dark' : 'light';
  }

  function getTargetPageTheme() {
    const themeMode = getSavedThemeMode();
    if (themeMode === THEME_MODE_VALUES.DARK || themeMode === THEME_MODE_VALUES.LIGHT) {
      return themeMode;
    }
    return getPreferredPageTheme();
  }

  function getCurrentPageTheme() {
    if (document.documentElement.classList.contains('dark')) {
      return 'dark';
    }

    const toggleButton = getThemeToggleButton();
    if (toggleButton) {
      const text = toggleButton.textContent.trim();
      const title = toggleButton.getAttribute('title')?.trim();
      if (text === '浅色模式' || title === '浅色模式') {
        return 'dark';
      }
      if (text === '深色模式' || title === '深色模式') {
        return 'light';
      }
    }

    return localStorage.getItem(PAGE_THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  }

  function getSavedAutoRefreshValue() {
    const savedValue = getStorageValue(STORAGE_NAMES.AUTO_REFRESH, 'off');
    return getAutoRefreshOption(savedValue).value;
  }

  function setSavedAutoRefreshValue(value) {
    setStorageValue(STORAGE_NAMES.AUTO_REFRESH, getAutoRefreshOption(value).value);
  }

  function isPickerOpen() {
    return Boolean(getApplyButton() && getDateInputs().length === 2);
  }

  function markDateRangeSelectionActive() {
    dateRangeSelectionActiveUntil = Date.now() + DATE_RANGE_SELECTION_WINDOW_MS;
  }

  function clearDateRangeSelectionActive() {
    dateRangeSelectionActiveUntil = 0;
  }

  function isDateRangeSelectionActive() {
    return Boolean(dateRangeSelectionActiveUntil && Date.now() <= dateRangeSelectionActiveUntil);
  }

  function formatCustomLabel(dateText) {
    const [year, month, day] = dateText.split('-').map(Number);
    if (!year || !month || !day) {
      return '';
    }
    return `${month}月${day}日`;
  }

  function buildCustomDisplayText(start, end) {
    return `${formatCustomLabel(start)} - ${formatCustomLabel(end)}`;
  }

  function getActivePresetButton() {
    return getPresetButtons().find((button) =>
      button.classList.contains('date-picker-preset-active'),
    );
  }

  function readDraftRange() {
    const activePreset = getActivePresetButton();
    if (activePreset) {
      return {
        type: 'preset',
        label: activePreset.textContent.trim(),
      };
    }

    const inputs = getDateInputs();
    if (inputs.length !== 2) {
      return null;
    }

    const [startInput, endInput] = inputs;
    if (!startInput.value || !endInput.value) {
      return null;
    }

    return {
      type: 'custom',
      start: startInput.value,
      end: endInput.value,
      displayText: buildCustomDisplayText(startInput.value, endInput.value),
    };
  }

  function setNativeInputValue(input, value) {
    const descriptor = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value',
    );

    descriptor.set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  async function openPicker(timeoutMs = RANGE_RESTORE_SETTLE_TIMEOUT_MS) {
    if (isPickerOpen()) {
      return true;
    }

    const trigger = await waitFor(getTrigger, timeoutMs);
    if (!trigger) {
      return false;
    }

    return Boolean(await waitFor(() => {
      if (isPickerOpen()) {
        return true;
      }

      const currentTrigger = getTrigger();
      if (!currentTrigger) {
        return null;
      }

      currentTrigger.click();
      return isPickerOpen() ? true : null;
    }, timeoutMs));
  }

  function currentTriggerText() {
    return getTriggerValueElement()?.textContent.trim() || getTrigger()?.textContent.trim() || '';
  }

  function isAlreadyApplied(savedRange) {
    const triggerText = currentTriggerText();
    if (!triggerText) {
      return false;
    }

    if (savedRange.type === 'preset') {
      return triggerText === savedRange.label;
    }

    if (savedRange.type === 'custom') {
      return triggerText === getExpectedRangeTriggerText(savedRange);
    }

    return false;
  }

  function getExpectedRangeTriggerText(savedRange) {
    if (savedRange.type === 'preset') {
      return savedRange.label;
    }

    if (savedRange.type === 'custom') {
      return savedRange.displayText || buildCustomDisplayText(savedRange.start, savedRange.end);
    }

    return '';
  }

  async function waitForRestoredTriggerText(savedRange) {
    const expectedText = getExpectedRangeTriggerText(savedRange);
    if (!expectedText) {
      return currentTriggerText();
    }

    const settledText = await waitFor(
      () => currentTriggerText() === expectedText ? expectedText : null,
      RANGE_RESTORE_SETTLE_TIMEOUT_MS,
    );
    return settledText || currentTriggerText();
  }

  async function restoreSavedRange() {
    if (!isActiveDateRangeFeatureEnabled()) {
      return false;
    }

    if (rangeRestoreInFlight) {
      return false;
    }

    if (isDateRangeSelectionActive()) {
      return false;
    }

    const savedRange = getSavedRangeForCurrentPage();
    if (!savedRange) {
      return false;
    }

    rangeRestoreInFlight = true;
    const restoreToken = ++rangeRestoreToken;
    const restorePathname = location.pathname;
    const trigger = await waitFor(getTrigger, RANGE_RESTORE_SETTLE_TIMEOUT_MS);
    if (!trigger) {
      if (restoreToken === rangeRestoreToken) {
        rangeRestoreInFlight = false;
      }
      return false;
    }
    if (restoreToken !== rangeRestoreToken || location.pathname !== restorePathname) {
      if (restoreToken === rangeRestoreToken) {
        rangeRestoreInFlight = false;
      }
      return false;
    }

    if (isAlreadyApplied(savedRange)) {
      if (restoreToken === rangeRestoreToken) {
        rangeRestoreInFlight = false;
      }
      return false;
    }

    try {
      for (let attempt = 0; attempt < RANGE_RESTORE_ATTEMPT_LIMIT; attempt += 1) {
        if (isDateRangeSelectionActive()) {
          return false;
        }

        const opened = await openPicker();
        if (!opened || restoreToken !== rangeRestoreToken || location.pathname !== restorePathname) {
          return false;
        }

        if (savedRange.type === 'preset') {
          const presetButton = await waitFor(() =>
            getPresetButtons().find(
              (button) => button.textContent.trim() === savedRange.label,
            ),
          );
          if (!presetButton || restoreToken !== rangeRestoreToken || location.pathname !== restorePathname) {
            return false;
          }
          presetButton.click();
        } else if (savedRange.type === 'custom') {
          const inputs = await waitFor(() => {
            const elements = getDateInputs();
            return elements.length === 2 ? elements : null;
          });

          if (!inputs || restoreToken !== rangeRestoreToken || location.pathname !== restorePathname) {
            return false;
          }

          setNativeInputValue(inputs[0], savedRange.start);
          setNativeInputValue(inputs[1], savedRange.end);
        } else {
          return false;
        }

        const applyButton = await waitFor(getApplyButton);
        if (!applyButton || restoreToken !== rangeRestoreToken || location.pathname !== restorePathname) {
          return false;
        }
        applyButton.click();
        await waitForRestoredTriggerText(savedRange);
        if (isAlreadyApplied(savedRange)) {
          return true;
        }
      }

      return false;
    } finally {
      if (restoreToken === rangeRestoreToken) {
        rangeRestoreInFlight = false;
      }
    }
  }

  function isAdminDashboardDateRangeRequestPath(pathname) {
    return ADMIN_DASHBOARD_DATE_RANGE_API_PATHS.includes(pathname);
  }

  function isAdminUsageDateRangeRequestPath(pathname) {
    return (
      pathname.startsWith('/api/v1/usage') ||
      pathname.startsWith('/api/v1/admin/usage') ||
      isAdminDashboardDateRangeRequestPath(pathname)
    );
  }

  function isDateRangeRequestPath(pathname) {
    if (isAdminUsagePage()) {
      return isAdminUsageDateRangeRequestPath(pathname);
    }

    return (
      pathname.startsWith('/api/v1/usage') ||
      (isDashboardPage() && isAdminDashboardDateRangeRequestPath(pathname))
    );
  }

  function rewriteUsageRequestUrl(urlInput) {
    if (
      !isActiveDateRangeFeatureEnabled() ||
      (!isUsagePage() && !isDashboardPage()) ||
      !urlInput
    ) {
      return urlInput;
    }

    const savedRange = getSavedRangeForCurrentPage();
    if (!savedRange) {
      return urlInput;
    }

    const requestUrl = new URL(String(urlInput), location.href);
    if (requestUrl.origin !== getCurrentOrigin() || !isDateRangeRequestPath(requestUrl.pathname)) {
      return urlInput;
    }

    const timeZone =
      requestUrl.searchParams.get('timezone') ||
      Intl.DateTimeFormat().resolvedOptions().timeZone ||
      'UTC';
    const resolvedRange = resolveSavedRange(savedRange, timeZone);
    if (!resolvedRange) {
      return urlInput;
    }

    requestUrl.searchParams.set('start_date', resolvedRange.start);
    requestUrl.searchParams.set('end_date', resolvedRange.end);
    return requestUrl.toString();
  }

  function rewriteFetchInput(input) {
    if (typeof input === 'string' || input instanceof URL) {
      return rewriteUsageRequestUrl(String(input));
    }

    if (input && typeof input.url === 'string') {
      const rewrittenUrl = rewriteUsageRequestUrl(input.url);
      if (rewrittenUrl === input.url || typeof Request !== 'function') {
        return input;
      }
      return new Request(rewrittenUrl, input);
    }

    return input;
  }

  function isUsageLogListRequestUrl(urlInput) {
    if (!urlInput) {
      return false;
    }

    const requestUrl = new URL(String(urlInput), location.href);
    if (requestUrl.origin !== getCurrentOrigin()) {
      return false;
    }

    return requestUrl.pathname === '/api/v1/usage' || requestUrl.pathname === '/api/v1/admin/usage';
  }

  function normalizeUsageLogListResponse(responseBody) {
    if (!responseBody || typeof responseBody !== 'object') {
      return null;
    }

    if (Array.isArray(responseBody.items)) {
      return responseBody.items;
    }

    if (responseBody.data && typeof responseBody.data === 'object') {
      if (Array.isArray(responseBody.data.items)) {
        return responseBody.data.items;
      }
      if (Array.isArray(responseBody.data)) {
        return responseBody.data;
      }
    }

    if (Array.isArray(responseBody)) {
      return responseBody;
    }

    return null;
  }

  function cacheUsageLogRowsFromResponse(urlInput, responseBody) {
    if (!isUsageLogListRequestUrl(urlInput)) {
      return;
    }

    const rows = normalizeUsageLogListResponse(responseBody);
    if (!rows) {
      return;
    }

    for (const row of rows) {
      cacheUsageLogRow(row);
    }

    scheduleUsageTableEnhancement();
  }

  function cacheUsageLogRow(row) {
    if (!row || typeof row !== 'object') {
      return;
    }

    const id = row.id;
    const requestId = row.request_id;
    if (id !== null && id !== undefined && String(id)) {
      usageLogRowsById.set(String(id), row);
    }
    if (requestId !== null && requestId !== undefined && String(requestId)) {
      usageLogRowsByRequestId.set(String(requestId), row);
    }

    trimUsageLogRowCache(usageLogRowsById);
    trimUsageLogRowCache(usageLogRowsByRequestId);
  }

  function trimUsageLogRowCache(cache) {
    while (cache.size > USAGE_LOG_ROW_CACHE_LIMIT) {
      const firstKey = cache.keys().next().value;
      cache.delete(firstKey);
    }
  }

  function inspectFetchUsageLogResponse(urlInput, responsePromise) {
    responsePromise
      .then((response) => {
        if (!response || typeof response.clone !== 'function') {
          return;
        }
        const responseClone = response.clone();
        if (typeof responseClone.json !== 'function') {
          return;
        }
        return responseClone
          .json()
          .then((body) => {
            cacheUsageLogRowsFromResponse(urlInput, body);
          })
          .catch(() => {});
      })
      .catch(() => {});
  }

  function installUsageRequestRewriter() {
    if (usageRequestRewriteInstalled) {
      return;
    }

    if (typeof window.fetch === 'function') {
      const originalFetch = window.fetch.bind(window);
      const patchedFetch = function patchedFetch(input, init) {
        if (isCurrentOriginExcluded()) {
          return originalFetch(input, init);
        }
        const rewrittenInput = rewriteFetchInput(input);
        const urlInput = typeof rewrittenInput === 'string' || rewrittenInput instanceof URL
          ? String(rewrittenInput)
          : rewrittenInput?.url;
        const responsePromise = originalFetch(rewrittenInput, init);
        inspectFetchUsageLogResponse(urlInput, responsePromise);
        return responsePromise;
      };
      window.fetch = patchedFetch;
      globalThis.fetch = patchedFetch;
    }

    if (typeof XMLHttpRequest !== 'undefined' && XMLHttpRequest.prototype?.open) {
      const originalOpen = XMLHttpRequest.prototype.open;
      XMLHttpRequest.prototype.open = function patchedOpen(method, url, ...rest) {
        if (isCurrentOriginExcluded()) {
          return originalOpen.call(this, method, url, ...rest);
        }
        const rewrittenUrl = rewriteUsageRequestUrl(url);
        this.__sub2apiUsageRequestUrl = rewrittenUrl;
        this.addEventListener?.('load', () => {
          if (!isUsageLogListRequestUrl(this.__sub2apiUsageRequestUrl)) {
            return;
          }
          const responseText = this.responseText;
          if (!responseText) {
            return;
          }
          try {
            cacheUsageLogRowsFromResponse(this.__sub2apiUsageRequestUrl, JSON.parse(responseText));
          } catch {
            // Ignore non-JSON or inaccessible responses.
          }
        });
        return originalOpen.call(this, method, rewrittenUrl, ...rest);
      };
    }

    usageRequestRewriteInstalled = true;
  }

  async function restoreSavedPageSize() {
    if (
      !isActivePageSizeFeatureEnabled() ||
      isPageSizeSelectionActive() ||
      pageSizeRestoreInFlight ||
      (
        isAdminAccountsPage() &&
        (adminAccountsFilterRestoreInFlight || isAdminAccountsFilterSelectionActive())
      )
    ) {
      return false;
    }

    const storageName = getActivePageSizeStorageName();
    const savedPageSize = getSavedPageSizeValue();
    if (!storageName || !savedPageSize) {
      return false;
    }

    const restorePathname = location.pathname;
    const restoreToken = ++pageSizeRestoreToken;
    const isCurrentRestore = () => (
      restoreToken === pageSizeRestoreToken &&
      location.pathname === restorePathname &&
      getActivePageSizeStorageName() === storageName &&
      isActivePageSizeFeatureEnabled() &&
      !isPageSizeSelectionActive() &&
      !(
        isAdminAccountsPage() &&
        (adminAccountsFilterRestoreInFlight || isAdminAccountsFilterSelectionActive())
      )
    );
    pageSizeRestoreInFlight = true;

    try {
      const control = getPageSizeControl();
      if (
        !control ||
        !isCurrentRestore() ||
        getCurrentPageSizeValue() === savedPageSize
      ) {
        return false;
      }

      if (control.type === 'native') {
        control.element.value = savedPageSize;
        control.element.dispatchEvent(new Event('change', { bubbles: true }));
        setStorageValue(storageName, savedPageSize);
        return true;
      }

      control.element.click();
      const targetOption = await waitFor(() =>
        [...document.querySelectorAll('[role="option"]')].find(
          (option) => option.textContent.trim() === savedPageSize,
        ),
      );
      if (!targetOption || !isCurrentRestore()) {
        return false;
      }

      targetOption.click();
      setStorageValue(storageName, savedPageSize);
      return true;
    } finally {
      if (restoreToken === pageSizeRestoreToken) {
        pageSizeRestoreInFlight = false;
      }
    }
  }

  async function restoreSavedGranularity() {
    if (!isActiveGranularityFeatureEnabled()) {
      return;
    }

    const savedGranularity = getSavedGranularityValue();
    if (!savedGranularity) {
      return;
    }

    const granularityButton = await waitFor(getGranularityButton);
    if (!granularityButton || getCurrentGranularityValue() === savedGranularity) {
      return;
    }

    granularityButton.click();
    const targetOption = await waitFor(() =>
      [...document.querySelectorAll('[role="option"]')].find(
        (option) => option.textContent.trim() === savedGranularity,
      ),
    );

    if (targetOption) {
      targetOption.click();
      setSavedGranularityValue(savedGranularity);
    }
  }

  function isCurrentAdminAccountsFilterRestore(restoreToken, restorePathname) {
    return Boolean(
      restoreToken === adminAccountsFilterRestoreToken &&
      location.pathname === restorePathname &&
      isAdminAccountsFiltersFeatureEnabled() &&
      !isAdminAccountsFilterSelectionActive() &&
      !pageSizeRestoreInFlight &&
      !isPageSizeSelectionActive()
    );
  }

  async function restoreAdminAccountsFilter(filter, restoreToken, restorePathname) {
    if (!isCurrentAdminAccountsFilterRestore(restoreToken, restorePathname)) {
      return false;
    }

    const savedValue = getSavedAdminAccountsFilterValue(filter);
    if (!savedValue) {
      return false;
    }

    const filterButton = await waitFor(() => getAdminAccountsFilterButton(filter), RANGE_RESTORE_SETTLE_TIMEOUT_MS);
    if (!filterButton || !isCurrentAdminAccountsFilterRestore(restoreToken, restorePathname)) {
      return false;
    }

    if (getCurrentAdminAccountsFilterValue(filter) === savedValue) {
      return false;
    }

    filterButton.click();
    const targetOption = await waitFor(() =>
      [...document.querySelectorAll('[role="option"]')].find(
        (option) => option.textContent.trim() === savedValue,
      ),
      RANGE_RESTORE_SETTLE_TIMEOUT_MS,
    );
    if (targetOption && isCurrentAdminAccountsFilterRestore(restoreToken, restorePathname)) {
      targetOption.click();
      setSavedAdminAccountsFilterValue(filter, savedValue);
      return true;
    }

    if (filter.fallbackOnMissing && savedValue !== filter.defaultLabel) {
      const fallbackOption = [...document.querySelectorAll('[role="option"]')].find(
        (option) => option.textContent.trim() === filter.defaultLabel,
      );
      if (fallbackOption && isCurrentAdminAccountsFilterRestore(restoreToken, restorePathname)) {
        fallbackOption.click();
        setSavedAdminAccountsFilterValue(filter, filter.defaultLabel);
        return true;
      }
    }

    if (isCurrentAdminAccountsFilterRestore(restoreToken, restorePathname)) {
      filterButton.click();
    }
    return false;
  }

  async function restoreSavedAdminAccountsFilters() {
    if (!isAdminAccountsFiltersFeatureEnabled()) {
      return;
    }

    if (
      adminAccountsFilterRestoreInFlight ||
      isAdminAccountsFilterSelectionActive() ||
      pageSizeRestoreInFlight ||
      isPageSizeSelectionActive()
    ) {
      return;
    }

    const restorePathname = location.pathname;
    const restoreToken = ++adminAccountsFilterRestoreToken;
    adminAccountsFilterRestoreInFlight = true;
    try {
      for (const filter of ADMIN_ACCOUNTS_FILTERS) {
        if (!isCurrentAdminAccountsFilterRestore(restoreToken, restorePathname)) {
          return;
        }
        await restoreAdminAccountsFilter(filter, restoreToken, restorePathname);
      }
    } finally {
      if (restoreToken === adminAccountsFilterRestoreToken) {
        adminAccountsFilterRestoreInFlight = false;
      }
    }
  }

  async function syncPageThemeWithBrowserTheme() {
    if (themeSyncInFlight) {
      return;
    }

    themeSyncInFlight = true;
    try {
      const targetTheme = getTargetPageTheme();
      if (getCurrentPageTheme() === targetTheme) {
        return;
      }

      const deadline = Date.now() + THEME_TOGGLE_WAIT_TIMEOUT_MS;
      while (Date.now() < deadline) {
        if (getCurrentPageTheme() === targetTheme) {
          return;
        }

        const toggleButton = getThemeToggleButton();
        if (toggleButton) {
          toggleButton.click();
        }

        await sleep(THEME_SYNC_RETRY_DELAY_MS);
      }
    } finally {
      themeSyncInFlight = false;
    }
  }
  function closeAutoRefreshMenu() {
    autoRefreshMenu?.remove();
    autoRefreshMenu = null;
    autoRefreshButton?.setAttribute('aria-expanded', 'false');
  }

  function getRemainingAutoRefreshSeconds() {
    if (!nextAutoRefreshAt) {
      return null;
    }
    return Math.max(0, Math.ceil((nextAutoRefreshAt - Date.now()) / 1000));
  }

  function ensureAutoRefreshButtonContent() {
    if (!autoRefreshButton) {
      return {};
    }

    let label = autoRefreshButton.querySelector('[data-sub2api-auto-refresh-label="true"]');
    if (!label) {
      autoRefreshButton.textContent = '';
      label = document.createElement('span');
      label.dataset.sub2apiAutoRefreshLabel = 'true';
      autoRefreshButton.appendChild(label);
    }

    let badge = autoRefreshButton.querySelector('[data-sub2api-auto-refresh-badge="true"]');
    if (!badge) {
      badge = document.createElement('span');
      badge.dataset.sub2apiAutoRefreshBadge = 'true';
      badge.style.display = 'none';
      badge.style.alignItems = 'center';
      badge.style.justifyContent = 'center';
      badge.style.minWidth = '44px';
      badge.style.height = '28px';
      badge.style.padding = '0 10px';
      badge.style.borderRadius = '999px';
      badge.style.backgroundColor = '#dcfce7';
      badge.style.color = '#166534';
      badge.style.fontWeight = '700';
      badge.style.lineHeight = '1';
      badge.style.whiteSpace = 'nowrap';
      autoRefreshButton.appendChild(badge);
    }

    return { label, badge };
  }

  function updateAutoRefreshButtonLabel(value) {
    if (!autoRefreshButton) {
      return;
    }

    const { label, badge } = ensureAutoRefreshButtonContent();
    if (!label || !badge) {
      return;
    }

    const option = getAutoRefreshOption(value);
    if (!option.ms || activeAutoRefreshValue !== option.value || !nextAutoRefreshAt) {
      label.textContent = `自动刷新: ${option.label}`;
      badge.style.display = 'none';
      badge.textContent = '';
      autoRefreshButton.setAttribute('aria-label', label.textContent);
      updateAutoRefreshDebugAttributes();
      return;
    }

    const remainingSeconds = getRemainingAutoRefreshSeconds();
    label.textContent = `自动刷新 ${option.label}`;
    badge.textContent = `${remainingSeconds}s后`;
    badge.style.display = 'inline-flex';
    autoRefreshButton.setAttribute('aria-label', `${label.textContent} ${badge.textContent}`);
    updateAutoRefreshDebugAttributes();
  }

  function buildAutoRefreshMenu(currentValue, onSelect) {
    const menu = document.createElement('div');
    menu.dataset.sub2apiAutoRefreshMenu = 'true';
    menu.style.position = 'absolute';
    menu.style.top = 'calc(100% + 8px)';
    menu.style.right = '0';
    menu.style.minWidth = '132px';
    menu.style.padding = '6px';
    menu.style.borderRadius = '12px';
    menu.style.background = '#fff';
    menu.style.boxShadow = '0 12px 30px rgba(15, 23, 42, 0.16)';
    menu.style.border = '1px solid rgba(148, 163, 184, 0.25)';
    menu.style.zIndex = '9999';

    for (const option of AUTO_REFRESH_OPTIONS) {
      const item = document.createElement('button');
      item.type = 'button';
      item.textContent = option.label;
      item.style.display = 'block';
      item.style.width = '100%';
      item.style.padding = '8px 10px';
      item.style.border = 'none';
      item.style.borderRadius = '8px';
      item.style.background = option.value === currentValue ? '#e6fffb' : 'transparent';
      item.style.color = option.value === currentValue ? '#0f766e' : '#334155';
      item.style.textAlign = 'left';
      item.style.cursor = 'pointer';
      item.style.whiteSpace = 'nowrap';
      item.addEventListener('click', (event) => {
        event.stopPropagation();
        onSelect(option.value);
      });
      menu.appendChild(item);
    }

    return menu;
  }

  function installAutoRefreshControl() {
    if (!isFeatureEnabled(FEATURE_IDS.USAGE_AUTO_REFRESH)) {
      removeAutoRefreshControl();
      return false;
    }

    if (autoRefreshButton && !autoRefreshButton.isConnected) {
      autoRefreshButton = null;
    }
    if (autoRefreshMenu && !autoRefreshMenu.isConnected) {
      autoRefreshMenu = null;
    }

    const actionRow = getActionButtonRow();
    const refreshButton = getRefreshButton();
    if (!actionRow || !refreshButton) {
      return false;
    }

    const existingRoot = actionRow.querySelector('[data-sub2api-auto-refresh-root="true"]');
    if (existingRoot) {
      autoRefreshButton = existingRoot.querySelector('[data-sub2api-auto-refresh-button="true"]');
      updateAutoRefreshButtonLabel(getSavedAutoRefreshValue());
      return Boolean(autoRefreshButton);
    }

    const root = document.createElement('div');
    root.dataset.sub2apiAutoRefreshRoot = 'true';
    root.style.position = 'relative';
    root.style.display = 'inline-flex';

    const actionRowStyle = window.getComputedStyle(actionRow);
    const actionRowGap = Number.parseFloat(actionRowStyle.columnGap || actionRowStyle.gap || '0');
    if (!Number.isFinite(actionRowGap) || actionRowGap === 0) {
      root.style.marginLeft = '12px';
    }

    const refreshButtonStyle = window.getComputedStyle(refreshButton);
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.sub2apiAutoRefreshButton = 'true';
    button.className = refreshButton.className;
    button.style.height = refreshButtonStyle.height;
    button.style.padding = refreshButtonStyle.padding;
    button.style.borderRadius = refreshButtonStyle.borderRadius;
    button.style.whiteSpace = 'nowrap';
    button.style.display = 'inline-flex';
    button.style.alignItems = 'center';
    button.style.justifyContent = 'center';
    button.style.gap = '10px';
    button.style.boxSizing = 'border-box';
    button.style.cursor = 'pointer';
    if (!button.className) {
      button.style.border = refreshButtonStyle.border;
      button.style.backgroundColor = refreshButtonStyle.backgroundColor;
      button.style.color = refreshButtonStyle.color;
      button.style.font = refreshButtonStyle.font;
    }
    button.setAttribute('aria-haspopup', 'menu');
    button.setAttribute('aria-expanded', 'false');

    autoRefreshButton = button;
    updateAutoRefreshButtonLabel(getSavedAutoRefreshValue());

    button.addEventListener('click', (event) => {
      event.stopPropagation();
      if (autoRefreshMenu) {
        closeAutoRefreshMenu();
        return;
      }

      autoRefreshMenu = buildAutoRefreshMenu(getSavedAutoRefreshValue(), (value) => {
        applyAutoRefreshValue(value);
        closeAutoRefreshMenu();
      });
      root.appendChild(autoRefreshMenu);
      button.setAttribute('aria-expanded', 'true');
    });

    root.appendChild(button);
    refreshButton.insertAdjacentElement('afterend', root);
    recordAutoRefreshEvent('control-installed');
    return true;
  }

  function clearAutoRefreshTimers() {
    if (autoRefreshTimer) {
      clearInterval(autoRefreshTimer);
      autoRefreshTimer = null;
    }
    if (autoRefreshCountdownTimer) {
      clearInterval(autoRefreshCountdownTimer);
      autoRefreshCountdownTimer = null;
    }
    nextAutoRefreshAt = null;
  }

  function stopAutoRefresh() {
    clearAutoRefreshTimers();
    autoRefreshState = AUTO_REFRESH_STATE.OFF;
    activeAutoRefreshValue = 'off';
    autoRefreshPausedByBackground = false;
    recordAutoRefreshEvent('stop');
    updateAutoRefreshButtonLabel(activeAutoRefreshValue);
  }

  function pauseAutoRefreshForHidden(reason = 'hidden') {
    const option = getAutoRefreshOption(activeAutoRefreshValue);
    clearAutoRefreshTimers();
    autoRefreshState = option.ms ? AUTO_REFRESH_STATE.PAUSED_HIDDEN : AUTO_REFRESH_STATE.OFF;
    autoRefreshPausedByBackground = Boolean(option.ms);
    lastKnownForeground = false;
    recordAutoRefreshEvent('pause', reason);
    updateAutoRefreshButtonLabel(activeAutoRefreshValue);
  }

  function resetAutoRefreshCountdown(ms) {
    nextAutoRefreshAt = Date.now() + ms;
    updateAutoRefreshButtonLabel(activeAutoRefreshValue);
  }

  function triggerRefresh(reason = 'auto') {
    if (!isFeatureEnabled(FEATURE_IDS.USAGE_AUTO_REFRESH)) {
      cleanupDisabledFeatures();
      return false;
    }

    if (!isUsageAutoRefreshPage() || !isPageVisible()) {
      recordAutoRefreshEvent('refresh-skip', reason);
      return false;
    }

    const refreshButton = getRefreshButton();
    if (refreshButton && !refreshButton.disabled) {
      refreshButton.click();
      recordAutoRefreshEvent('refresh-click', reason);
      return true;
    }

    recordAutoRefreshEvent('refresh-miss', reason);
    return false;
  }

  async function triggerRefreshWhenReady(reason = 'auto') {
    return Boolean(
      await waitFor(
        () => (isPageForeground() ? triggerRefresh(reason) : false),
        FOREGROUND_REFRESH_WAIT_TIMEOUT_MS,
      ),
    );
  }

  function startAutoRefresh(value, { resetPauseFlag = false, reason = 'start' } = {}) {
    if (!isFeatureEnabled(FEATURE_IDS.USAGE_AUTO_REFRESH)) {
      cleanupDisabledFeatures();
      return;
    }

    const option = getAutoRefreshOption(value);
    activeAutoRefreshValue = option.value;
    clearAutoRefreshTimers();
    if (resetPauseFlag) {
      autoRefreshPausedByBackground = false;
    }
    updateAutoRefreshButtonLabel(option.value);
    if (!option.ms) {
      autoRefreshState = AUTO_REFRESH_STATE.OFF;
      autoRefreshPausedByBackground = false;
      recordAutoRefreshEvent('start-off', reason);
      updateAutoRefreshButtonLabel(option.value);
      return;
    }
    if (!isUsageAutoRefreshPage() || !isPageVisible()) {
      autoRefreshState = AUTO_REFRESH_STATE.PAUSED_HIDDEN;
      autoRefreshPausedByBackground = true;
      recordAutoRefreshEvent('start-paused', reason);
      updateAutoRefreshButtonLabel(option.value);
      return;
    }

    autoRefreshState = AUTO_REFRESH_STATE.RUNNING;
    lastKnownForeground = true;
    recordAutoRefreshEvent('start-running', reason);
    resetAutoRefreshCountdown(option.ms);
    autoRefreshCountdownTimer = window.setInterval(() => {
      if (!isUsageAutoRefreshPage() || !isPageVisible()) {
        pauseAutoRefreshForHidden('countdown-hidden');
        return;
      }
      updateAutoRefreshButtonLabel(activeAutoRefreshValue);
    }, AUTO_REFRESH_COUNTDOWN_INTERVAL_MS);

    autoRefreshTimer = window.setInterval(() => {
      if (!isUsageAutoRefreshPage() || !isPageVisible()) {
        pauseAutoRefreshForHidden('interval-hidden');
        return;
      }
      triggerRefresh('interval');
      resetAutoRefreshCountdown(option.ms);
    }, option.ms);
  }

  function applyAutoRefreshValue(value) {
    const normalizedValue = getAutoRefreshOption(value).value;
    setSavedAutoRefreshValue(normalizedValue);
    startAutoRefresh(normalizedValue, { resetPauseFlag: true, reason: 'select' });
  }

  function restoreAutoRefresh() {
    const value = getSavedAutoRefreshValue();
    updateAutoRefreshButtonLabel(value);
    startAutoRefresh(value, { resetPauseFlag: true, reason: 'restore' });
  }

  async function resumeAutoRefreshAfterForeground({ force = false, reason = 'foreground' } = {}) {
    if (!isPageForeground() || autoRefreshState === AUTO_REFRESH_STATE.RESUMING) {
      recordAutoRefreshEvent('resume-skip', reason);
      return;
    }

    const value = getSavedAutoRefreshValue();
    const option = getAutoRefreshOption(value);
    if (!option.ms) {
      stopAutoRefresh();
      return;
    }

    const shouldRefresh =
      force ||
      autoRefreshPausedByBackground ||
      autoRefreshState === AUTO_REFRESH_STATE.PAUSED_HIDDEN ||
      !autoRefreshTimer;
    if (!shouldRefresh && autoRefreshState === AUTO_REFRESH_STATE.RUNNING) {
      recordAutoRefreshEvent('resume-keep-running', reason);
      return;
    }

    const resumeToken = ++autoRefreshResumeToken;
    clearAutoRefreshTimers();
    autoRefreshState = AUTO_REFRESH_STATE.RESUMING;
    activeAutoRefreshValue = value;
    lastKnownForeground = true;
    recordAutoRefreshEvent('resume-start', reason);
    updateAutoRefreshButtonLabel(value);

    try {
      const controlReady = await ensureAutoRefreshControl();
      if (
        resumeToken !== autoRefreshResumeToken ||
        autoRefreshState !== AUTO_REFRESH_STATE.RESUMING ||
        !isPageForeground() ||
        getSavedAutoRefreshValue() !== value
      ) {
        return;
      }

      const refreshed = controlReady
        ? await triggerRefreshWhenReady(`foreground-${reason}`)
        : false;
      if (resumeToken !== autoRefreshResumeToken || getSavedAutoRefreshValue() !== value) {
        return;
      }

      if (!refreshed) {
        return;
      }

      lastForegroundRefreshAt = Date.now();
      startAutoRefresh(value, {
        resetPauseFlag: true,
        reason: `foreground-refreshed-${reason}`,
      });
    } finally {
      if (autoRefreshState === AUTO_REFRESH_STATE.RESUMING) {
        if (!isUsageAutoRefreshPage() || !getAutoRefreshOption(getSavedAutoRefreshValue()).ms) {
          stopAutoRefresh();
        } else if (!isPageVisible()) {
          pauseAutoRefreshForHidden('resume-hidden');
        } else {
          autoRefreshState = AUTO_REFRESH_STATE.PAUSED_HIDDEN;
          lastKnownForeground = false;
          recordAutoRefreshEvent('resume-waiting-refresh', reason);
          updateAutoRefreshButtonLabel(activeAutoRefreshValue);
        }
      }
    }
  }

  function handleAutoRefreshBackground(reason = 'background') {
    if (!isFeatureEnabled(FEATURE_IDS.USAGE_AUTO_REFRESH)) {
      cleanupDisabledFeatures();
      return;
    }

    if (!isUsageAutoRefreshPage()) {
      return;
    }

    const value = getSavedAutoRefreshValue();
    if (!getAutoRefreshOption(value).ms) {
      return;
    }

    activeAutoRefreshValue = value;
    pauseAutoRefreshForHidden(reason);
  }

  function handleAutoRefreshForeground(reason = 'foreground') {
    if (!isFeatureEnabled(FEATURE_IDS.USAGE_AUTO_REFRESH)) {
      cleanupDisabledFeatures();
      return;
    }

    if (!isPageForeground()) {
      return;
    }

    syncPageThemeWithBrowserTheme();
    resumeAutoRefreshAfterForeground({ force: true, reason });
  }

  function checkAutoRefreshForegroundState() {
    if (!isFeatureEnabled(FEATURE_IDS.USAGE_AUTO_REFRESH)) {
      cleanupDisabledFeatures();
      lastKnownForeground = false;
      return;
    }

    const now = Date.now();
    const elapsedSinceLastCheck = lastForegroundWatchAt ? now - lastForegroundWatchAt : 0;
    lastForegroundWatchAt = now;
    const isForeground = isPageForeground();
    if (lastKnownForeground === null) {
      lastKnownForeground = isForeground;
      return;
    }

    const resumedAfterTimerGap =
      isForeground &&
      lastKnownForeground &&
      elapsedSinceLastCheck > FOREGROUND_WATCH_GAP_MS;

    if (!isForeground) {
      if (lastKnownForeground) {
        handleAutoRefreshBackground('watch-hidden');
      }
      lastKnownForeground = false;
      return;
    }

    if (!lastKnownForeground || resumedAfterTimerGap) {
      handleAutoRefreshForeground(resumedAfterTimerGap ? 'watch-gap' : 'watch-visible');
    }
    lastKnownForeground = true;
  }

  async function ensureAutoRefreshControl() {
    if (installAutoRefreshControl()) {
      return true;
    }

    const actionRow = await waitFor(() => getActionButtonRow());
    if (!actionRow) {
      return false;
    }

    return installAutoRefreshControl();
  }

  function scheduleUsageTableEnhancement() {
    if (usageTableEnhancementScheduled) {
      return;
    }

    usageTableEnhancementScheduled = true;
    window.setTimeout(() => {
      usageTableEnhancementScheduled = false;
      enhanceUsageTables();
    }, 0);
  }

  function enhanceUsageTables() {
    if (!isUsagePage() || !shouldEnableSub2apiHelper()) {
      return;
    }

    enhanceUsageTokenSummaryCards();
    enhanceUsageCostSummaryCards();
    for (const table of document.querySelectorAll('table')) {
      enhanceUsageTable(table);
    }
  }

  function toFiniteUsageNumber(value) {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  function calculateUsageCacheHitRatePercent({
    input_tokens: inputTokens,
    cache_creation_tokens: cacheCreationTokens,
    cache_read_tokens: cacheReadTokens,
  } = {}) {
    const input = toFiniteUsageNumber(inputTokens) ?? 0;
    const creation = toFiniteUsageNumber(cacheCreationTokens) ?? 0;
    const read = toFiniteUsageNumber(cacheReadTokens) ?? 0;
    const promptTokens = input + creation + read;
    if (promptTokens <= 0 || read < 0) {
      return null;
    }

    const hitRate = (read / promptTokens) * 100;
    return Number.isFinite(hitRate) ? hitRate : null;
  }

  function isUsagePageChineseLocale() {
    const lang = String(document.documentElement?.lang || '').toLowerCase();
    if (!lang) {
      return true;
    }
    return lang.startsWith('zh');
  }

  function formatUsageCacheHitRateLabel(hitRate, isChinese) {
    return `${isChinese ? '命中率' : 'Hit Rate'}: ${hitRate.toFixed(2)}%`;
  }

  // Mirror latency health text colors; higher hit rate is healthier.
  // Bands: ≥90 good, 80–90 warn, 70–80 slow, <60 critical.
  // The 60–70 gap folds into slow so every value still maps to a band.
  const USAGE_CACHE_HIT_RATE_TEXT_CLASSES = {
    good: 'text-emerald-600 dark:text-emerald-400',
    warn: 'text-amber-600 dark:text-amber-400',
    slow: 'text-orange-600 dark:text-orange-400',
    critical: 'text-red-600 dark:text-red-400',
  };

  function getUsageCacheHitRateSeverity(hitRate) {
    if (hitRate >= 90) {
      return 'good';
    }
    if (hitRate >= 80) {
      return 'warn';
    }
    if (hitRate >= 60) {
      return 'slow';
    }
    return 'critical';
  }

  function getUsageCacheHitRateTextClass(hitRate) {
    return USAGE_CACHE_HIT_RATE_TEXT_CLASSES[getUsageCacheHitRateSeverity(hitRate)];
  }

  function getUsageCacheHitRateTitle(isChinese) {
    return isChinese
      ? '缓存命中率 = 缓存读取 / (输入 + 缓存创建 + 缓存读取)；≥90% 好 / 80–90% 一般 / 60–80% 偏低 / <60% 差'
      : 'Cache hit rate = cache read / (input + cache creation + cache read); ≥90% good / 80–90% warn / 60–80% slow / <60% critical';
  }

  function isUsageImageBillingRow(row) {
    const imageCount = toFiniteUsageNumber(row?.image_count) ?? 0;
    const billingMode = String(row?.billing_mode || '');
    return imageCount > 0 && billingMode !== 'token' && billingMode !== 'video';
  }

  function enhanceUsageTable(table) {
    const columnIndexes = getUsageTableColumnIndexes(table);
    if (!columnIndexes || columnIndexes.tokens < 0) {
      return;
    }

    const enhancedCells = new Set();
    for (const rowElement of table.querySelectorAll('tr')) {
      const cells = [...rowElement.children].filter((child) => child.tagName === 'TD');
      if (!cells.length) {
        continue;
      }

      const tokensCell = cells[columnIndexes.tokens];
      if (!tokensCell) {
        continue;
      }

      enhancedCells.add(tokensCell);
      enhanceUsageTokensCell({
        cell: tokensCell,
        usageRow: getUsageLogRowForTableRow(rowElement),
      });
    }

    for (const marker of table.querySelectorAll(
      '[data-sub2api-usage-row-cache-hit-rate="true"], [data-sub2api-usage-row-cache-hit-rate-separator="true"]',
    )) {
      const cell = marker.closest('td');
      if (!cell || !enhancedCells.has(cell)) {
        marker.remove();
      }
    }
  }

  function getUsageTableColumnIndexes(table) {
    const labels = [...table.querySelectorAll('th')].map((header) => normalizeUsageColumnLabel(header.textContent));
    if (!labels.length) {
      return null;
    }

    return {
      tokens: findUsageColumnIndex(labels, (label) =>
        (label.includes('tokens') || label.includes('token') || label.includes('令牌')) &&
        !label.includes('first') &&
        !label.includes('首'),
      ),
    };
  }

  function normalizeUsageColumnLabel(value) {
    return String(value || '')
      .trim()
      .replace(/\s+/g, '')
      .toLowerCase();
  }

  function findUsageColumnIndex(labels, predicate) {
    const index = labels.findIndex(predicate);
    return index >= 0 ? index : -1;
  }

  function getUsageLogRowForTableRow(rowElement) {
    const rowId = rowElement.getAttribute('data-row-id');
    if (rowId) {
      return usageLogRowsById.get(rowId) || usageLogRowsByRequestId.get(rowId) || null;
    }

    return null;
  }

  function enhanceUsageTokensCell({ cell, usageRow }) {
    if (!cell || !usageRow || isUsageImageBillingRow(usageRow)) {
      removeUsageRowCacheHitRate(cell);
      return;
    }

    const hitRate = calculateUsageCacheHitRatePercent(usageRow);
    if (hitRate === null) {
      removeUsageRowCacheHitRate(cell);
      return;
    }

    const placement = chooseUsageRowCacheHitRatePlacement(cell);
    if (!placement?.mount) {
      removeUsageRowCacheHitRate(cell);
      return;
    }

    const { mount, onCacheLine } = placement;
    const isChinese = isUsagePageChineseLocale();
    const rateElement = getOrCreateUsageRowCacheHitRateElement(cell);
    const separator = getOrCreateUsageRowCacheHitRateSeparator(cell);
    rateElement.className = `font-medium tabular-nums ${getUsageCacheHitRateTextClass(hitRate)} whitespace-nowrap`;
    rateElement.title = getUsageCacheHitRateTitle(isChinese);
    rateElement.setAttribute('aria-label', isChinese ? '缓存命中率' : 'Cache hit rate');
    separator.className = 'text-gray-400 dark:text-gray-500';
    setUsageTextIfChanged(rateElement, formatUsageRowCacheHitRateLabel(hitRate));
    setUsageTextIfChanged(separator, onCacheLine ? '/' : '·');
    placeUsageRowCacheHitRate({ mount, onCacheLine, rateElement, separator });
  }

  function formatUsageRowCacheHitRateLabel(hitRate) {
    return `${Math.round(hitRate)}%`;
  }

  function getUsageTokensStack(cell) {
    return cell.querySelector('.space-y-1') || null;
  }

  function isUsageRowCacheHitRateMarker(element) {
    return (
      element?.dataset?.sub2apiUsageRowCacheHitRate === 'true' ||
      element?.dataset?.sub2apiUsageRowCacheHitRateSeparator === 'true'
    );
  }

  function isUsageCacheTokenLine(line) {
    return [...line.querySelectorAll('span')].some((element) =>
      !isUsageRowCacheHitRateMarker(element) &&
      /(?:^|\s)text-(?:sky|amber)-/.test(element.className || ''),
    );
  }

  function hasUsageSkyTokenClass(element) {
    return /(?:^|\s)text-sky-/.test(element?.className || '');
  }

  function getUsageTokenLines(cell) {
    const stack = getUsageTokensStack(cell);
    if (!stack) {
      return { cacheLine: null, ioLine: cell, stack: null };
    }

    const lines = [...stack.children].filter((child) => !isUsageRowCacheHitRateMarker(child));
    if (!lines.length) {
      return { cacheLine: null, ioLine: stack, stack };
    }

    const cacheLine = lines.find((line) => isUsageCacheTokenLine(line)) || null;
    const ioLine = lines.find((line) => line !== cacheLine) || lines[0];
    return { cacheLine, ioLine, stack };
  }

  function measureUsageLineWidth(line) {
    if (!line) {
      return 0;
    }

    const markers = [...line.querySelectorAll(
      '[data-sub2api-usage-row-cache-hit-rate="true"], [data-sub2api-usage-row-cache-hit-rate-separator="true"]',
    )];
    const previousDisplay = markers.map((marker) => marker.style.display);
    for (const marker of markers) {
      marker.style.display = 'none';
    }

    try {
      const rectWidth = Number(line.getBoundingClientRect?.()?.width);
      if (Number.isFinite(rectWidth) && rectWidth > 0) {
        return rectWidth;
      }
      return String(line.textContent || '').replace(/\s+/g, ' ').trim().length;
    } finally {
      markers.forEach((marker, index) => {
        marker.style.display = previousDisplay[index] || '';
      });
    }
  }

  function chooseUsageRowCacheHitRatePlacement(cell) {
    const { cacheLine, ioLine } = getUsageTokenLines(cell);
    if (!cacheLine) {
      return { mount: ioLine, onCacheLine: false };
    }

    const ioWidth = measureUsageLineWidth(ioLine);
    const cacheWidth = measureUsageLineWidth(cacheLine);
    // Top longer or equal → put rate on cache line; bottom longer → put on IO tail.
    if (ioWidth >= cacheWidth) {
      return { mount: cacheLine, onCacheLine: true };
    }
    return { mount: ioLine, onCacheLine: false };
  }

  function getUsageCacheReadGroup(mount) {
    return [...mount.children].find((child) => {
      if (isUsageRowCacheHitRateMarker(child)) {
        return false;
      }
      if (child.tagName === 'SPAN' && hasUsageSkyTokenClass(child)) {
        return true;
      }
      return [...child.querySelectorAll('span')].some((element) =>
        !isUsageRowCacheHitRateMarker(element) && hasUsageSkyTokenClass(element),
      );
    }) || null;
  }

  function placeUsageRowCacheHitRate({ mount, onCacheLine, rateElement, separator }) {
    const cacheReadGroup = onCacheLine ? getUsageCacheReadGroup(mount) : null;
    const anchor = cacheReadGroup;
    const mountChildren = [...mount.children];
    const separatorIndex = mountChildren.indexOf(separator);
    const rateIndex = mountChildren.indexOf(rateElement);

    if (anchor) {
      const anchorIndex = mountChildren.indexOf(anchor);
      if (
        separator.parentElement === mount &&
        rateElement.parentElement === mount &&
        separatorIndex === anchorIndex + 1 &&
        rateIndex === separatorIndex + 1
      ) {
        return;
      }
      placeUsageSummaryElementAfter(anchor, separator);
      placeUsageSummaryElementAfter(separator, rateElement);
      return;
    }

    if (
      separator.parentElement === mount &&
      rateElement.parentElement === mount &&
      separatorIndex >= 0 &&
      rateIndex === separatorIndex + 1
    ) {
      return;
    }

    separator.remove();
    rateElement.remove();
    mount.appendChild(separator);
    mount.appendChild(rateElement);
  }

  function getOrCreateUsageRowCacheHitRateSeparator(cell) {
    const existing = cell.querySelector('[data-sub2api-usage-row-cache-hit-rate-separator="true"]');
    if (existing) {
      return existing;
    }

    const separator = document.createElement('span');
    separator.dataset.sub2apiUsageRowCacheHitRateSeparator = 'true';
    return separator;
  }

  function getOrCreateUsageRowCacheHitRateElement(cell) {
    const existing = cell.querySelector('[data-sub2api-usage-row-cache-hit-rate="true"]');
    if (existing) {
      return existing;
    }

    const rateElement = document.createElement('span');
    rateElement.dataset.sub2apiUsageRowCacheHitRate = 'true';
    return rateElement;
  }

  function removeUsageRowCacheHitRate(cell) {
    if (!cell) {
      return;
    }

    for (const marker of cell.querySelectorAll(
      '[data-sub2api-usage-row-cache-hit-rate="true"], [data-sub2api-usage-row-cache-hit-rate-separator="true"]',
    )) {
      marker.remove();
    }
  }

  function enhanceUsageTokenSummaryCards() {
    const summaryLines = new Map();
    for (const candidate of document.querySelectorAll('span')) {
      if (!isUsageCacheSummaryLabel(getUsageElementOwnText(candidate))) {
        continue;
      }

      const summary = getUsageTokenSummaryLine(candidate);
      if (summary) {
        summaryLines.set(summary.line, summary);
      }
    }

    for (const summary of summaryLines.values()) {
      enhanceUsageTokenSummaryLine(summary);
    }

    for (const marker of document.querySelectorAll(
      '[data-sub2api-usage-cache-hit-rate="true"], [data-sub2api-usage-cache-hit-rate-separator="true"]',
    )) {
      if (!summaryLines.has(marker.parentElement)) {
        marker.remove();
      }
    }
  }

  function getUsageTokenSummaryLine(cacheLabel) {
    let current = cacheLabel;
    while (current?.parentElement) {
      const line = current.parentElement;
      const hasInputLabel = [...line.querySelectorAll('span')]
        .some((candidate) => isUsageInputSummaryLabel(getUsageElementOwnText(candidate)));
      if (hasInputLabel) {
        return { cacheLabel, cacheRoot: current, line };
      }
      current = line;
    }
    return null;
  }

  function enhanceUsageTokenSummaryLine({ cacheLabel, cacheRoot, line }) {
    const inputLabel = [...line.querySelectorAll('span')]
      .find((candidate) => isUsageInputSummaryLabel(getUsageElementOwnText(candidate)));
    const inputTokens = parseUsageSummaryTokenValue(getUsageElementOwnText(inputLabel));
    const displayedCacheTokens = parseUsageSummaryTokenValue(getUsageElementOwnText(cacheLabel));
    if (inputTokens === null || displayedCacheTokens === null) {
      removeUsageCacheHitRate(line);
      return;
    }

    const cacheBreakdown = getUsageCacheBreakdown(cacheRoot);
    const hasCacheBreakdown = cacheBreakdown.creation !== null || cacheBreakdown.read !== null;
    const cacheCreationTokens = hasCacheBreakdown ? (cacheBreakdown.creation || 0) : 0;
    const cacheReadTokens = hasCacheBreakdown
      ? (cacheBreakdown.read || 0)
      : displayedCacheTokens;
    const hitRate = calculateUsageCacheHitRatePercent({
      input_tokens: inputTokens,
      cache_creation_tokens: cacheCreationTokens,
      cache_read_tokens: cacheReadTokens,
    });
    if (hitRate === null) {
      removeUsageCacheHitRate(line);
      return;
    }

    const separator = getOrCreateUsageCacheHitRateSeparator(line);
    const rateElement = getOrCreateUsageCacheHitRateElement(line);
    const isChinese = /缓存/.test(getUsageElementOwnText(cacheLabel));
    separator.className = findUsageSummarySeparatorClass(line);
    rateElement.className = inputLabel?.className || '';
    rateElement.style.whiteSpace = 'nowrap';
    rateElement.title = getUsageCacheHitRateTitle(isChinese);
    rateElement.setAttribute('aria-label', isChinese ? '缓存命中率' : 'Cache hit rate');
    setUsageTextIfChanged(separator, '/');
    setUsageTextIfChanged(rateElement, formatUsageCacheHitRateLabel(hitRate, isChinese));
    placeUsageSummaryElementAfter(cacheRoot, separator);
    placeUsageSummaryElementAfter(separator, rateElement);
  }

  function getUsageCacheBreakdown(cacheRoot) {
    let creation = null;
    let read = null;
    for (const label of cacheRoot.querySelectorAll('span')) {
      const labelText = getUsageElementOwnText(label).toLowerCase();
      if (!/^(缓存创建|cache creation)$/.test(labelText) &&
        !/^(缓存读取|cache read)$/.test(labelText)) {
        continue;
      }

      const parent = label.parentElement;
      if (!parent) {
        continue;
      }
      const siblings = [...parent.children];
      const valueElement = siblings[siblings.indexOf(label) + 1];
      const value = parseUsageSummaryTokenValue(valueElement?.textContent);
      if (labelText === '缓存创建' || labelText === 'cache creation') {
        creation = value;
      } else {
        read = value;
      }
    }
    return { creation, read };
  }

  function getOrCreateUsageCacheHitRateSeparator(line) {
    const existing = [...line.querySelectorAll(
      '[data-sub2api-usage-cache-hit-rate-separator="true"]',
    )].find((element) => element.parentElement === line);
    if (existing) {
      return existing;
    }

    const separator = document.createElement('span');
    separator.dataset.sub2apiUsageCacheHitRateSeparator = 'true';
    return separator;
  }

  function getOrCreateUsageCacheHitRateElement(line) {
    const existing = [...line.querySelectorAll('[data-sub2api-usage-cache-hit-rate="true"]')]
      .find((element) => element.parentElement === line);
    if (existing) {
      return existing;
    }

    const rateElement = document.createElement('span');
    rateElement.dataset.sub2apiUsageCacheHitRate = 'true';
    return rateElement;
  }

  function findUsageSummarySeparatorClass(line) {
    return [...line.children]
      .find((element) => normalizeUsageCellText(element) === '/')
      ?.className || '';
  }

  function placeUsageSummaryElementAfter(anchor, element) {
    if (!anchor?.parentElement || anchor === element) {
      return;
    }

    element.remove();
    anchor.insertAdjacentElement('afterend', element);
  }

  function removeUsageCacheHitRate(line) {
    if (!line) {
      return;
    }

    for (const marker of line.querySelectorAll(
      '[data-sub2api-usage-cache-hit-rate="true"], [data-sub2api-usage-cache-hit-rate-separator="true"]',
    )) {
      marker.remove();
    }
  }

  function enhanceUsageCostSummaryCards() {
    const summaryLines = new Map();
    for (const candidate of document.querySelectorAll('span')) {
      if (!isUsageAccountCostSummaryLabel(getUsageElementOwnText(candidate))) {
        continue;
      }

      const summary = getUsageCostSummary(candidate);
      if (summary) {
        summaryLines.set(summary.line, summary);
      }
    }

    for (const summary of summaryLines.values()) {
      enhanceUsageCostSummaryLine(summary);
    }

    for (const marker of document.querySelectorAll(
      '[data-sub2api-usage-income="true"], [data-sub2api-usage-income-separator="true"]',
    )) {
      if (!summaryLines.has(marker.parentElement)) {
        marker.remove();
      }
    }
  }

  function getUsageCostSummary(costLabel) {
    const line = costLabel.parentElement;
    const card = line?.parentElement;
    if (!line || !card) {
      return null;
    }

    const hasTotalLabel = [...card.children].some((element) =>
      isUsageTotalCostSummaryLabel(getUsageElementOwnText(element)),
    );
    if (!hasTotalLabel) {
      return null;
    }

    const totalElement = [...card.children].find((element) =>
      element !== line && parseUsageMoneyValue(getUsageElementOwnText(element)) !== null,
    );
    if (!totalElement) {
      return null;
    }

    return { costLabel, line, totalElement };
  }

  function enhanceUsageCostSummaryLine({ costLabel, line, totalElement }) {
    const totalCost = parseUsageMoneyValue(getUsageElementOwnText(totalElement));
    const accountCost = parseUsageMoneyValue(getUsageElementOwnText(costLabel));
    if (totalCost === null || accountCost === null) {
      removeUsageIncome(line);
      return;
    }

    const income = Number((totalCost - accountCost).toFixed(4));
    if (!Number.isFinite(income)) {
      removeUsageIncome(line);
      return;
    }

    const separator = getOrCreateUsageIncomeSeparator(line);
    const incomeElement = getOrCreateUsageIncomeElement(line);
    const isChinese = /成本/.test(getUsageElementOwnText(costLabel));
    separator.className = findUsageCostSummarySeparatorClass(line);
    incomeElement.className = income < 0
      ? 'text-red-600 dark:text-red-400'
      : 'text-emerald-600 dark:text-emerald-400';
    incomeElement.style.whiteSpace = 'nowrap';
    incomeElement.title = isChinese
      ? '收入 = 总消费 - 成本'
      : 'Income = Total Cost - Cost';
    incomeElement.setAttribute('aria-label', isChinese ? '收入' : 'Income');
    setUsageTextIfChanged(separator, ' · ');
    setUsageTextIfChanged(
      incomeElement,
      `${isChinese ? '收入' : 'Income'} ${formatUsageSignedMoney(income)}`,
    );
    placeUsageSummaryElementAfter(costLabel, separator);
    placeUsageSummaryElementAfter(separator, incomeElement);
  }

  function getOrCreateUsageIncomeSeparator(line) {
    const existing = [...line.querySelectorAll('[data-sub2api-usage-income-separator="true"]')]
      .find((element) => element.parentElement === line);
    if (existing) {
      return existing;
    }

    const separator = document.createElement('span');
    separator.dataset.sub2apiUsageIncomeSeparator = 'true';
    return separator;
  }

  function getOrCreateUsageIncomeElement(line) {
    const existing = [...line.querySelectorAll('[data-sub2api-usage-income="true"]')]
      .find((element) => element.parentElement === line);
    if (existing) {
      return existing;
    }

    const incomeElement = document.createElement('span');
    incomeElement.dataset.sub2apiUsageIncome = 'true';
    return incomeElement;
  }

  function findUsageCostSummarySeparatorClass(line) {
    return [...line.children]
      .find((element) =>
        element.dataset?.sub2apiUsageIncomeSeparator !== 'true' &&
        normalizeUsageCellText(element) === '·',
      )
      ?.className || '';
  }

  function removeUsageIncome(line) {
    if (!line) {
      return;
    }

    for (const marker of line.querySelectorAll(
      '[data-sub2api-usage-income="true"], [data-sub2api-usage-income-separator="true"]',
    )) {
      marker.remove();
    }
  }

  function isUsageAccountCostSummaryLabel(text) {
    return /^(成本|cost)\s*\$\s*[0-9]/i.test(String(text || '').trim());
  }

  function isUsageTotalCostSummaryLabel(text) {
    return /^(总消费|total cost)$/i.test(String(text || '').trim());
  }

  function parseUsageMoneyValue(text) {
    const match = String(text || '').replace(/,/g, '').match(/\$\s*(-?[0-9]+(?:\.[0-9]+)?)/);
    if (!match) {
      return null;
    }

    const value = Number(match[1]);
    return Number.isFinite(value) ? value : null;
  }

  function formatUsageSignedMoney(value) {
    const sign = value < 0 ? '-' : '';
    return `${sign}$${Math.abs(value).toFixed(4)}`;
  }

  function isUsageInputSummaryLabel(text) {
    return /^(输入|input)\s*[:：]/i.test(String(text || '').trim());
  }

  function isUsageCacheSummaryLabel(text) {
    return /^(缓存|cache)\s*[:：]/i.test(String(text || '').trim());
  }

  function parseUsageSummaryTokenValue(text) {
    const match = String(text || '').replace(/,/g, '').match(
      /([0-9]+(?:\.[0-9]+)?)\s*([KMBT])?/i,
    );
    if (!match) {
      return null;
    }

    const baseValue = Number(match[1]);
    const multiplier = {
      K: 1e3,
      M: 1e6,
      B: 1e9,
      T: 1e12,
    }[String(match[2] || '').toUpperCase()] || 1;
    const value = baseValue * multiplier;
    return Number.isFinite(value) ? value : null;
  }

  function setUsageTextIfChanged(element, text) {
    if (element.textContent === text) {
      return;
    }
    element.textContent = text;
  }

  function getUsageElementOwnText(element) {
    let text = element.textContent || '';
    for (const child of element.children || []) {
      text = text.replace(child.textContent || '', '');
    }
    return text.trim();
  }

  function normalizeUsageCellText(element) {
    return String(element?.textContent || '').trim().replace(/\s+/g, ' ');
  }
  const ACCOUNT_USAGE_LINK_ATTRIBUTE = 'data-sub2api-account-usage-link';
  const ACCOUNT_USAGE_LINK_ID_ATTRIBUTE = 'data-sub2api-account-usage-id';
  const ACCOUNT_USAGE_GUTTER_ATTRIBUTE = 'data-sub2api-account-usage-gutter';
  const ACCOUNT_USAGE_NOTICE_ATTRIBUTE = 'data-sub2api-account-usage-notice';
  const ACCOUNT_USAGE_ACTION_GUTTER_EM = 1.6;
  const ACCOUNT_USAGE_LINK_INJECTION_DELAY_MS = 50;
  const ACCOUNT_USAGE_DEEP_LINK_TIMEOUT_MS = 8000;
  const ACCOUNT_USAGE_SELECTION_TIMEOUT_MS = 2500;
  const ACCOUNT_USAGE_NOTICE_WATCH_INTERVAL_MS = 500;

  let accountUsageLinkObserver = null;
  let accountUsageLinkInjectionTimer = null;
  let accountUsageLinkInjectionPending = false;
  let accountUsageDeepLinkToken = 0;
  let accountUsageDeepLinkRunning = false;
  let accountUsageDeepLinkActiveKey = null;
  let accountUsageDeepLinkAppliedKey = null;
  let accountUsageNoticeWatchTimer = null;

  function isAccountUsageShortcutEnabled() {
    return isFeatureEnabled(FEATURE_IDS.ADMIN_ACCOUNTS_USAGE_LINK);
  }

  function createAccountUsageLinkIcon() {
    if (typeof document.createElementNS !== 'function') {
      return null;
    }

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.8');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M7 3h7l4 4v14H7zM14 3v5h5M10 12h5M10 16h5');
    svg.appendChild(path);
    return svg;
  }

  function createAccountUsageLink(accountId) {
    const link = document.createElement('a');
    link.className = 'inline-flex items-center justify-center text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300';
    setStyles(link, {
      boxSizing: 'border-box',
      height: '1em',
      left: '0',
      lineHeight: '1',
      position: 'absolute',
      top: '0.15em',
      width: '1em',
    });
    link.setAttribute('href', `/admin/usage?account_id=${encodeURIComponent(String(accountId))}`);
    link.setAttribute('target', '_blank');
    link.setAttribute('rel', 'noopener noreferrer');
    link.setAttribute('title', '查看该账号的使用记录');
    link.setAttribute('aria-label', '查看该账号的使用记录');
    link.setAttribute(ACCOUNT_USAGE_LINK_ATTRIBUTE, 'true');
    link.setAttribute(ACCOUNT_USAGE_LINK_ID_ATTRIBUTE, String(accountId));

    const icon = createAccountUsageLinkIcon();
    if (icon) {
      link.appendChild(icon);
    }

    return link;
  }

  function findAccountNameCell(row) {
    const cells = [...row.children].filter((child) => child.tagName === 'TD');
    for (const cell of cells) {
      if (cell.querySelector('.font-medium') || cell.querySelector('a')) {
        return cell;
      }
    }
    return cells[1] || null;
  }

  function applyAccountUsageGutter(container) {
    if (!container) {
      return;
    }

    if (container.getAttribute(ACCOUNT_USAGE_GUTTER_ATTRIBUTE) !== 'true') {
      container.setAttribute(ACCOUNT_USAGE_GUTTER_ATTRIBUTE, 'true');
    }

    const paddingLeft = `${ACCOUNT_USAGE_ACTION_GUTTER_EM}em`;
    if (container.style.paddingLeft !== paddingLeft) {
      container.style.paddingLeft = paddingLeft;
    }
    if (container.style.position !== 'relative') {
      container.style.position = 'relative';
    }
  }

  function resetAccountUsageGutter(container) {
    if (!container || container.getAttribute(ACCOUNT_USAGE_GUTTER_ATTRIBUTE) !== 'true') {
      return;
    }

    container.removeAttribute(ACCOUNT_USAGE_GUTTER_ATTRIBUTE);
    setStyles(container, {
      paddingLeft: '',
      position: '',
    });
  }

  function injectAccountUsageLinks() {
    if (!isAdminAccountsPage() || !isAccountUsageShortcutEnabled()) {
      return;
    }

    for (const row of document.querySelectorAll('tr')) {
      const accountId = row.getAttribute('data-row-id');
      if (!accountId || !/^\d+$/.test(accountId)) {
        continue;
      }

      const nameCell = findAccountNameCell(row);
      if (!nameCell) {
        continue;
      }

      const container = nameCell.querySelector('div') || nameCell;
      const existingLink = row.querySelector(`[${ACCOUNT_USAGE_LINK_ATTRIBUTE}="true"]`);
      if (existingLink) {
        const existingContainer = existingLink.parentElement;
        if (
          existingLink.getAttribute(ACCOUNT_USAGE_LINK_ID_ATTRIBUTE) === accountId
          && existingContainer === container
        ) {
          applyAccountUsageGutter(container);
          continue;
        }
        existingLink.remove();
        if (existingContainer && existingContainer !== container) {
          resetAccountUsageGutter(existingContainer);
        }
      }

      applyAccountUsageGutter(container);
      container.appendChild(createAccountUsageLink(accountId));
    }
  }

  function scheduleAccountUsageLinkInjection() {
    if (accountUsageLinkInjectionPending) {
      return;
    }

    accountUsageLinkInjectionPending = true;
    accountUsageLinkInjectionTimer = window.setTimeout(() => {
      accountUsageLinkInjectionPending = false;
      accountUsageLinkInjectionTimer = null;
      injectAccountUsageLinks();
    }, ACCOUNT_USAGE_LINK_INJECTION_DELAY_MS);
  }

  function isAccountUsageLinkRelevantRecord(record) {
    if (record.type === 'attributes') {
      return record.attributeName === 'data-row-id' && record.target?.tagName === 'TR';
    }

    if (record.target?.closest?.('[data-sub2api-account-hit-rate-row="true"], [data-sub2api-account-hit-rate-grid="true"]')) {
      return false;
    }

    if (record.target?.closest?.('tr')) {
      return true;
    }

    return [...(record.addedNodes || [])].some((node) => (
      typeof node?.tagName === 'string'
      && (node.tagName === 'TR' || Boolean(node.querySelector?.('tr')))
    ));
  }

  function installAccountUsageLinks() {
    if (!isAdminAccountsPage() || !isAccountUsageShortcutEnabled()) {
      cleanupAccountUsageLinks();
      return;
    }

    scheduleAccountUsageLinkInjection();
    if (accountUsageLinkObserver) {
      return;
    }

    accountUsageLinkObserver = new MutationObserver((records) => {
      if (records.length === 0 || records.some(isAccountUsageLinkRelevantRecord)) {
        scheduleAccountUsageLinkInjection();
      }
    });
    accountUsageLinkObserver.observe(document.documentElement, {
      attributeFilter: ['data-row-id'],
      attributes: true,
      childList: true,
      subtree: true,
    });
  }

  function cleanupAccountUsageLinks() {
    if (accountUsageLinkObserver) {
      accountUsageLinkObserver.disconnect();
      accountUsageLinkObserver = null;
    }

    if (accountUsageLinkInjectionTimer) {
      window.clearTimeout(accountUsageLinkInjectionTimer);
      accountUsageLinkInjectionTimer = null;
    }
    accountUsageLinkInjectionPending = false;

    for (const link of document.querySelectorAll(`[${ACCOUNT_USAGE_LINK_ATTRIBUTE}="true"]`)) {
      link.remove();
    }

    for (const container of document.querySelectorAll(`[${ACCOUNT_USAGE_GUTTER_ATTRIBUTE}="true"]`)) {
      resetAccountUsageGutter(container);
    }
  }

  function getAccountUsageDeepLinkId() {
    let requestUrl;
    try {
      requestUrl = new URL(location.href, location.origin);
    } catch {
      return null;
    }

    const rawAccountId = requestUrl.searchParams.get('account_id');
    if (!rawAccountId || !/^\d+$/.test(rawAccountId)) {
      return null;
    }

    const accountId = Number(rawAccountId);
    return Number.isSafeInteger(accountId) && accountId > 0 ? accountId : null;
  }

  function findAccountUsageFilterContainer() {
    let placeholderMatch = null;
    for (const container of document.querySelectorAll('.usage-filter-dropdown')) {
      const labelText = container.querySelector('label')?.textContent.trim() || '';
      if (/账户|账号|account/i.test(labelText)) {
        return container;
      }

      const placeholder = container.querySelector('input')?.getAttribute('placeholder') || '';
      if (!placeholderMatch && /账户|账号|account/i.test(placeholder)) {
        placeholderMatch = container;
      }
    }
    return placeholderMatch;
  }

  function findAccountUsageClearButton(container) {
    const labelledButton = container?.querySelector('button[aria-label="Clear account filter"]')
      || document.querySelector('button[aria-label="Clear account filter"]');
    if (labelledButton) {
      return labelledButton;
    }

    if (!container) {
      return null;
    }

    for (const button of container.querySelectorAll('button')) {
      if (String(button.textContent || '').trim() === '✕') {
        return button;
      }
    }
    return null;
  }

  function normalizeAccountUsageText(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  function findAccountUsageDropdownButton(container, accountId, accountName) {
    const candidates = [];
    const seenCandidates = new Set();
    const addCandidates = (root) => {
      if (!root) {
        return;
      }
      for (const selector of ['button', '[role="option"]']) {
        for (const element of root.querySelectorAll(selector)) {
          if (!seenCandidates.has(element)) {
            seenCandidates.add(element);
            candidates.push(element);
          }
        }
      }
    };

    addCandidates(container);
    addCandidates(document);

    const normalizedName = normalizeAccountUsageText(accountName);
    let nameMatch = null;
    let nameMatchCount = 0;

    for (const element of candidates) {
      if (element.getAttribute('aria-label') === 'Clear account filter') {
        continue;
      }

      const text = normalizeAccountUsageText(element.textContent);
      const idMatches = [...text.matchAll(/#(\d+)/g)];
      if (
        idMatches.length
        && Number(idMatches[idMatches.length - 1][1]) === accountId
      ) {
        return element;
      }

      if (normalizedName && idMatches.length && text.startsWith(normalizedName)) {
        nameMatch = element;
        nameMatchCount += 1;
      }
    }

    return nameMatchCount === 1 ? nameMatch : null;
  }

  function dispatchAccountUsageInputEvent(input, type, bubbles = false) {
    try {
      input.dispatchEvent(new Event(type, { bubbles }));
    } catch {
      // Ignore synthetic event failures on unusual host pages.
    }
  }

  function logAccountUsageDeepLinkFailure(accountId, accountName) {
    try {
      const candidates = [];
      for (const element of document.querySelectorAll('button, [role="option"]')) {
        const text = normalizeAccountUsageText(element.textContent);
        if (!text) {
          continue;
        }
        if (!text.includes(String(accountId)) && !text.includes(accountName)) {
          continue;
        }
        candidates.push({
          ariaLabel: element.getAttribute('aria-label') || '',
          tagName: element.tagName,
          text,
        });
      }

      console.warn('[Sub2API Helper] account usage shortcut failed', {
        accountId,
        accountName,
        candidates,
        version: SCRIPT_VERSION,
      });
    } catch {
      // Ignore diagnostics failures on unusual host pages.
    }
  }

  async function fetchAdminAccountName(accountId) {
    const fetchFunction = typeof window.fetch === 'function'
      ? window.fetch.bind(window)
      : (typeof fetch === 'function' ? fetch : null);
    if (!fetchFunction) {
      return { status: 'error' };
    }

    const requestUrl = new URL(`/api/v1/admin/accounts/${accountId}`, location.origin).toString();
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const abortTimer = controller
      ? window.setTimeout(() => controller.abort(), ACCOUNT_USAGE_DEEP_LINK_TIMEOUT_MS)
      : null;

    let authToken = '';
    try {
      authToken = localStorage.getItem('auth_token') || '';
    } catch {
      authToken = '';
    }

    const headers = {
      Accept: 'application/json',
      'X-Admin-UI-Request': '1',
    };
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }

    let response;
    try {
      response = await fetchFunction(requestUrl, {
        credentials: 'same-origin',
        headers,
        signal: controller?.signal,
      });
    } catch {
      return { status: 'error' };
    } finally {
      if (abortTimer) {
        window.clearTimeout(abortTimer);
      }
    }

    if (!response) {
      return { status: 'error' };
    }
    if (response.status === 404) {
      return { status: 'missing' };
    }
    if (response.ok === false) {
      return { status: 'error' };
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      return { status: 'error' };
    }

    const account = payload?.data?.account || payload?.data || payload?.account || payload;
    const accountName = account && typeof account.name === 'string' ? account.name.trim() : '';
    if (!accountName) {
      return { status: 'missing' };
    }
    return { status: 'ok', name: accountName };
  }

  function removeAccountUsageNotice() {
    if (accountUsageNoticeWatchTimer) {
      window.clearInterval(accountUsageNoticeWatchTimer);
      accountUsageNoticeWatchTimer = null;
    }

    for (const notice of document.querySelectorAll(`[${ACCOUNT_USAGE_NOTICE_ATTRIBUTE}="true"]`)) {
      notice.remove();
    }
  }

  function createAccountUsageNoticeButton(label, onClick) {
    const button = document.createElement('button');
    button.setAttribute('type', 'button');
    button.className = 'rounded-md border border-current px-2 py-0.5 text-xs font-medium';
    button.textContent = label;
    button.addEventListener('click', onClick);
    return button;
  }

  function showAccountUsageNotice({ accountId, accountName = '', missing = false }) {
    if (!isAdminUsagePage() || !isAccountUsageShortcutEnabled() || !shouldEnableSub2apiHelper()) {
      return;
    }

    removeAccountUsageNotice();

    const filterContainer = findAccountUsageFilterContainer();
    const pageContainer = filterContainer?.closest('.space-y-6')
      || document.querySelector('main')
      || document.body;
    if (!pageContainer) {
      return;
    }

    const notice = document.createElement('div');
    notice.setAttribute(ACCOUNT_USAGE_NOTICE_ATTRIBUTE, 'true');
    notice.className = 'flex flex-wrap items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-900/30 dark:text-amber-200';
    setStyles(notice, { marginBottom: '4px' });

    const message = document.createElement('span');
    message.className = 'min-w-0 break-all';
    const accountLabel = accountName || `#${accountId}`;
    message.textContent = missing
      ? `无法读取账号 ${accountLabel}，可能已被删除。`
      : `未能自动选中账号「${accountLabel}」(#${accountId})，请在账户筛选中手动选择。`;
    notice.appendChild(message);

    const actions = document.createElement('span');
    actions.className = 'ml-auto inline-flex items-center gap-2';

    if (!missing) {
      actions.appendChild(createAccountUsageNoticeButton('重试', () => {
        removeAccountUsageNotice();
        accountUsageDeepLinkAppliedKey = null;
        applyAccountUsageDeepLink();
      }));
    }

    actions.appendChild(createAccountUsageNoticeButton('关闭', () => {
      removeAccountUsageNotice();
    }));
    notice.appendChild(actions);

    const firstChild = pageContainer.children && pageContainer.children[0];
    if (typeof pageContainer.insertBefore === 'function') {
      pageContainer.insertBefore(notice, firstChild || null);
    } else {
      pageContainer.appendChild(notice);
    }

    accountUsageNoticeWatchTimer = window.setInterval(() => {
      if (!notice.isConnected) {
        removeAccountUsageNotice();
        return;
      }

      const currentContainer = findAccountUsageFilterContainer();
      if (currentContainer && findAccountUsageClearButton(currentContainer)) {
        removeAccountUsageNotice();
      }
    }, ACCOUNT_USAGE_NOTICE_WATCH_INTERVAL_MS);
  }

  async function runAccountUsageDeepLink(accountId, token) {
    const initialContainer = findAccountUsageFilterContainer();
    if (initialContainer && findAccountUsageClearButton(initialContainer)) {
      return;
    }

    const filterContainer = await waitFor(
      findAccountUsageFilterContainer,
      ACCOUNT_USAGE_DEEP_LINK_TIMEOUT_MS,
    );
    if (token !== accountUsageDeepLinkToken) {
      return;
    }
    if (!filterContainer) {
      showAccountUsageNotice({ accountId });
      return;
    }

    if (findAccountUsageClearButton(filterContainer)) {
      return;
    }

    const accountResult = await fetchAdminAccountName(accountId);
    if (token !== accountUsageDeepLinkToken) {
      return;
    }

    if (accountResult.status === 'missing') {
      showAccountUsageNotice({ accountId, missing: true });
      return;
    }
    if (accountResult.status !== 'ok') {
      showAccountUsageNotice({ accountId });
      return;
    }

    const accountName = accountResult.name;
    const currentFilterContainer = findAccountUsageFilterContainer() || filterContainer;
    if (findAccountUsageClearButton(currentFilterContainer)) {
      return;
    }

    const input = currentFilterContainer.querySelector('input');
    if (!input) {
      showAccountUsageNotice({ accountId, accountName });
      return;
    }

    input.value = accountName;
    dispatchAccountUsageInputEvent(input, 'input', true);
    if (typeof input.focus === 'function') {
      try {
        input.focus();
      } catch {
        // Ignore focus failures on background tabs.
      }
    }
    dispatchAccountUsageInputEvent(input, 'focus');
    const expectedInputValue = input.value;

    let selectedClearButton = null;
    for (let attempt = 0; attempt < 3 && !selectedClearButton; attempt += 1) {
      const dropdownButton = await waitFor(
        () => findAccountUsageDropdownButton(
          findAccountUsageFilterContainer(),
          accountId,
          accountName,
        ),
        attempt === 0 ? ACCOUNT_USAGE_DEEP_LINK_TIMEOUT_MS : 1000,
      );
      if (token !== accountUsageDeepLinkToken) {
        return;
      }
      if (!dropdownButton) {
        break;
      }

      const liveContainer = findAccountUsageFilterContainer();
      if (liveContainer && findAccountUsageClearButton(liveContainer)) {
        return;
      }

      const liveInput = liveContainer?.querySelector('input');
      if (liveInput && liveInput.value !== expectedInputValue) {
        return;
      }

      const clickContainer = liveContainer || findAccountUsageFilterContainer();
      const originalParent = dropdownButton.parentElement;
      const originalNextSibling = dropdownButton.nextSibling || null;
      const shouldRelocate = Boolean(
        clickContainer
        && originalParent
        && dropdownButton.tagName === 'BUTTON'
        && !clickContainer.contains(dropdownButton)
      );
      if (shouldRelocate) {
        clickContainer.appendChild(dropdownButton);
      }

      dropdownButton.click();

      if (shouldRelocate && originalParent) {
        if (originalParent.isConnected && dropdownButton.isConnected) {
          const reference = originalNextSibling
            && originalNextSibling.parentNode === originalParent
            ? originalNextSibling
            : null;
          originalParent.insertBefore(dropdownButton, reference);
        } else if (dropdownButton.parentElement === clickContainer) {
          dropdownButton.remove();
        }
      }

      selectedClearButton = await waitFor(
        () => findAccountUsageClearButton(findAccountUsageFilterContainer()),
        ACCOUNT_USAGE_SELECTION_TIMEOUT_MS,
      );
      if (token !== accountUsageDeepLinkToken) {
        return;
      }
    }

    if (!selectedClearButton) {
      logAccountUsageDeepLinkFailure(accountId, accountName);
      showAccountUsageNotice({ accountId, accountName });
      return;
    }

    removeAccountUsageNotice();
  }

  function applyAccountUsageDeepLink() {
    if (!isAdminUsagePage() || !isAccountUsageShortcutEnabled()) {
      cleanupAccountUsageDeepLink();
      return;
    }

    const accountId = getAccountUsageDeepLinkId();
    if (!accountId) {
      cleanupAccountUsageDeepLink();
      return;
    }

    const deepLinkKey = `${location.pathname}?account_id=${accountId}`;
    if (accountUsageDeepLinkActiveKey !== deepLinkKey) {
      accountUsageDeepLinkToken += 1;
      accountUsageDeepLinkRunning = false;
      accountUsageDeepLinkActiveKey = deepLinkKey;
      accountUsageDeepLinkAppliedKey = null;
      removeAccountUsageNotice();
    }

    if (accountUsageDeepLinkRunning || accountUsageDeepLinkAppliedKey === deepLinkKey) {
      return;
    }

    accountUsageDeepLinkAppliedKey = deepLinkKey;
    accountUsageDeepLinkRunning = true;
    const token = ++accountUsageDeepLinkToken;
    runAccountUsageDeepLink(accountId, token)
      .catch(() => {
        if (token === accountUsageDeepLinkToken) {
          showAccountUsageNotice({ accountId });
        }
      })
      .finally(() => {
        if (token === accountUsageDeepLinkToken) {
          accountUsageDeepLinkRunning = false;
        }
      });
  }

  function cleanupAccountUsageDeepLink() {
    accountUsageDeepLinkToken += 1;
    accountUsageDeepLinkRunning = false;
    accountUsageDeepLinkActiveKey = null;
    accountUsageDeepLinkAppliedKey = null;
    removeAccountUsageNotice();
  }
  const ACCOUNT_HIT_RATE_BADGE_ATTRIBUTE = 'data-sub2api-account-hit-rate';
  const ACCOUNT_HIT_RATE_ROW_ATTRIBUTE = 'data-sub2api-account-hit-rate-row';
  const ACCOUNT_HIT_RATE_RENDER_KEY_ATTRIBUTE = 'data-sub2api-account-hit-rate-render-key';
  const ACCOUNT_HIT_RATE_GRID_ATTRIBUTE = 'data-sub2api-account-hit-rate-grid';
  const ACCOUNT_HIT_RATE_LABEL_ATTRIBUTE = 'data-sub2api-account-hit-rate-original-label';
  const ACCOUNT_HIT_RATE_TRACK_ATTRIBUTE = 'data-sub2api-account-hit-rate-track';
  const ACCOUNT_HIT_RATE_NOTICE_ATTRIBUTE = 'data-sub2api-account-hit-rate-notice';
  const ACCOUNT_HIT_RATE_TICK_MS = 1000;
  const ACCOUNT_HIT_RATE_BOOTSTRAP_SPACING_MS = 1500;
  const ACCOUNT_HIT_RATE_MIN_INTERVAL_MINUTES = 30;
  const ACCOUNT_HIT_RATE_MAX_INTERVAL_MINUTES = 1440;
  const ACCOUNT_HIT_RATE_DEFAULT_INTERVAL_MINUTES = 30;
  const ACCOUNT_HIT_RATE_REQUEST_TIMEOUT_MS = 8000;
  const ACCOUNT_HIT_RATE_JITTER_MIN_MS = 1000;
  const ACCOUNT_HIT_RATE_JITTER_MAX_MS = 2000;
  const ACCOUNT_HIT_RATE_HOVER_DELAY_MS = 150;
  const ACCOUNT_HIT_RATE_FAILURE_THRESHOLD = 2;
  const ACCOUNT_HIT_RATE_QUERY_CACHE_LIMIT = 200;
  const ACCOUNT_HIT_RATE_DAY_LABELS = { yesterday: '昨', today: '今' };
  const ACCOUNT_HIT_RATE_DAYS = ['today', 'yesterday'];

  const accountHitRateTodayEntries = new Map();
  const accountHitRateInFlight = new Map();

  let accountHitRateNotice = null;
  let accountHitRateTicker = null;
  let accountHitRateSchedulerBusy = false;
  let accountHitRateNextAllowedAt = 0;
  const accountHitRateFailures = new Map();
  const accountHitRateBroken = new Set();
  const accountHitRateNextDueAt = new Map();
  let accountHitRateVisibilityInstalled = false;
  let accountHitRateObserver = null;
  let accountHitRateObservedTableBody = null;
  let accountHitRateResolvedTimeZone = null;
  let accountHitRateTrackedCache = null;
  let accountHitRateYesterdayCache = null;
  let accountHitRatePrunedDate = '';
  let accountHitRateStyleElement = null;

  function isAccountHitRateEnabled() {
    return isFeatureEnabled(FEATURE_IDS.ADMIN_ACCOUNTS_HIT_RATE);
  }

  function getAccountHitRateTimeZone() {
    if (accountHitRateResolvedTimeZone === null) {
      accountHitRateResolvedTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    }
    return accountHitRateResolvedTimeZone;
  }

  function resolveAccountHitRateDates() {
    const timeZone = getAccountHitRateTimeZone();
    const today = getTodayIsoDate(timeZone);
    if (!today) {
      return null;
    }
    return { timeZone, today, yesterday: shiftIsoDate(today, -1) };
  }

  function normalizeAccountHitRateInterval(value) {
    const minutes = Number.parseInt(String(value ?? ''), 10);
    if (!Number.isFinite(minutes)) {
      return ACCOUNT_HIT_RATE_DEFAULT_INTERVAL_MINUTES;
    }
    return Math.min(
      ACCOUNT_HIT_RATE_MAX_INTERVAL_MINUTES,
      Math.max(ACCOUNT_HIT_RATE_MIN_INTERVAL_MINUTES, minutes),
    );
  }

  function getAccountHitRateIntervalMinutes() {
    return normalizeAccountHitRateInterval(
      getStorageValue(
        STORAGE_NAMES.ADMIN_ACCOUNTS_HIT_RATE_INTERVAL,
        ACCOUNT_HIT_RATE_DEFAULT_INTERVAL_MINUTES,
      ),
    );
  }

  function setAccountHitRateIntervalMinutes(value) {
    setStorageValue(
      STORAGE_NAMES.ADMIN_ACCOUNTS_HIT_RATE_INTERVAL,
      normalizeAccountHitRateInterval(value),
    );
  }

  function getTrackedAccountIds() {
    const now = Date.now();
    if (
      accountHitRateTrackedCache
      && now - accountHitRateTrackedCache.at < STORAGE_READ_CACHE_MS
    ) {
      return accountHitRateTrackedCache.ids;
    }

    const raw = getStorageValue(STORAGE_NAMES.ADMIN_ACCOUNTS_HIT_RATE_TRACKED, []);
    const ids = [];
    if (Array.isArray(raw)) {
      for (const value of raw) {
        const accountId = Number(value);
        if (Number.isSafeInteger(accountId) && accountId > 0 && !ids.includes(accountId)) {
          ids.push(accountId);
        }
      }
    }

    accountHitRateTrackedCache = { at: now, ids };
    return ids;
  }

  function setTrackedAccountIds(ids) {
    const normalized = (ids || [])
      .filter((id) => Number.isSafeInteger(Number(id)) && Number(id) > 0)
      .map(Number);
    setStorageValue(STORAGE_NAMES.ADMIN_ACCOUNTS_HIT_RATE_TRACKED, normalized);
    accountHitRateTrackedCache = { at: Date.now(), ids: normalized };
  }

  function isAccountHitRateTracked(accountId) {
    return getTrackedAccountIds().includes(Number(accountId));
  }

  function setAccountHitRateTracked(accountId, tracked) {
    const normalizedId = Number(accountId);
    if (!Number.isSafeInteger(normalizedId) || normalizedId <= 0) {
      return 'invalid';
    }

    const ids = getTrackedAccountIds();
    const exists = ids.includes(normalizedId);
    if (tracked && !exists) {
      setTrackedAccountIds([...ids, normalizedId]);
      return 'added';
    }

    if (!tracked && exists) {
      setTrackedAccountIds(ids.filter((id) => id !== normalizedId));
      accountHitRateTodayEntries.delete(normalizedId);
      accountHitRateInFlight.delete(normalizedId);
      deleteAccountHitRateYesterday(normalizedId);
      accountHitRateNextDueAt.delete(normalizedId);
      accountHitRateFailures.delete(normalizedId);
      accountHitRateBroken.delete(normalizedId);
      return 'removed';
    }

    return 'unchanged';
  }

  function loadAccountHitRateYesterdayStore() {
    const raw = getStorageValue(STORAGE_NAMES.ADMIN_ACCOUNTS_HIT_RATE_YESTERDAY, {});
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? { ...raw } : {};
  }

  function getAccountHitRateYesterdayStore() {
    const now = Date.now();
    if (
      accountHitRateYesterdayCache
      && now - accountHitRateYesterdayCache.at < STORAGE_READ_CACHE_MS
    ) {
      return accountHitRateYesterdayCache.store;
    }

    const store = loadAccountHitRateYesterdayStore();
    accountHitRateYesterdayCache = { at: now, store };
    return store;
  }

  function getAccountHitRateYesterday(accountId, yesterdayDate) {
    const entry = getAccountHitRateYesterdayStore()[String(accountId)];
    if (!entry || entry.date !== yesterdayDate) {
      return null;
    }
    return entry;
  }

  function setAccountHitRateYesterday(accountId, yesterdayDate, hitRate) {
    const store = getAccountHitRateYesterdayStore();
    for (const [key, entry] of Object.entries(store)) {
      if (!entry || entry.date !== yesterdayDate) {
        delete store[key];
      }
    }
    store[String(accountId)] = { date: yesterdayDate, fetchedAt: Date.now(), hitRate };
    setStorageValue(STORAGE_NAMES.ADMIN_ACCOUNTS_HIT_RATE_YESTERDAY, store);
    accountHitRateYesterdayCache = { at: Date.now(), store };
  }

  function deleteAccountHitRateYesterday(accountId) {
    const store = getAccountHitRateYesterdayStore();
    if (!(String(accountId) in store)) {
      return;
    }
    delete store[String(accountId)];
    setStorageValue(STORAGE_NAMES.ADMIN_ACCOUNTS_HIT_RATE_YESTERDAY, store);
    accountHitRateYesterdayCache = { at: Date.now(), store };
  }

  function getAccountHitRateTodayEntry(accountId, todayDate) {
    const entry = accountHitRateTodayEntries.get(Number(accountId));
    if (!entry || entry.date !== todayDate) {
      return null;
    }
    return entry;
  }

  function setAccountHitRateTodayEntry(accountId, todayDate, payload) {
    accountHitRateTodayEntries.set(Number(accountId), { date: todayDate, ...payload });
    while (accountHitRateTodayEntries.size > ACCOUNT_HIT_RATE_QUERY_CACHE_LIMIT) {
      accountHitRateTodayEntries.delete(accountHitRateTodayEntries.keys().next().value);
    }
  }

  function pruneAccountHitRateTodayEntries(todayDate) {
    if (accountHitRatePrunedDate === todayDate) {
      return;
    }
    accountHitRatePrunedDate = todayDate;
    for (const [accountId, entry] of [...accountHitRateTodayEntries.entries()]) {
      if (!entry || entry.date !== todayDate) {
        accountHitRateTodayEntries.delete(accountId);
      }
    }
  }

  function getAccountHitRateAuthToken() {
    try {
      return localStorage.getItem('auth_token') || '';
    } catch {
      return '';
    }
  }

  function parseAccountHitRateRetryAfter(response) {
    const raw = typeof response?.headers?.get === 'function'
      ? response.headers.get('Retry-After')
      : null;
    if (!raw) {
      return 0;
    }

    const seconds = Number(raw);
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(seconds * 1000, 60 * 60 * 1000);
    }

    const retryAt = Date.parse(raw);
    if (Number.isFinite(retryAt)) {
      return Math.min(Math.max(retryAt - Date.now(), 0), 60 * 60 * 1000);
    }
    return 0;
  }

  function parseAccountHitRateTrendDays(payload) {
    const data = payload?.data || payload;
    const trend = Array.isArray(data?.trend)
      ? data.trend
      : (Array.isArray(data) ? data : null);
    if (!trend) {
      return null;
    }

    const days = {};
    for (const point of trend) {
      const date = String(point?.date || '').slice(0, 10);
      if (!date) {
        continue;
      }
      days[date] = calculateUsageCacheHitRatePercent({
        cache_creation_tokens: point.cache_creation_tokens,
        cache_read_tokens: point.cache_read_tokens,
        input_tokens: point.input_tokens,
      });
    }
    return days;
  }

  function fetchAccountHitRateTrend(accountId, request) {
    const fetchFunction = typeof window.fetch === 'function'
      ? window.fetch.bind(window)
      : (typeof fetch === 'function' ? fetch : null);
    if (!fetchFunction) {
      return Promise.resolve({ status: 'error' });
    }

    const requestUrl = new URL('/api/v1/admin/dashboard/trend', location.origin);
    requestUrl.searchParams.set('account_id', String(accountId));
    requestUrl.searchParams.set('start_date', request.start);
    requestUrl.searchParams.set('end_date', request.end);
    requestUrl.searchParams.set('granularity', 'day');
    requestUrl.searchParams.set('timezone', request.timeZone);

    const headers = {
      Accept: 'application/json',
      'X-Admin-UI-Request': '1',
    };
    const authToken = getAccountHitRateAuthToken();
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }

    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const abortTimer = controller
      ? window.setTimeout(() => controller.abort(), ACCOUNT_HIT_RATE_REQUEST_TIMEOUT_MS)
      : null;

    return Promise.resolve(
      fetchFunction(requestUrl.toString(), {
        credentials: 'same-origin',
        headers,
        signal: controller?.signal,
      }),
    )
      .then((response) => {
        if (!response) {
          return { status: 'error' };
        }
        if (response.status === 401 || response.status === 403) {
          return { status: 'auth' };
        }
        if (!response.ok) {
          return { retryAfterMs: parseAccountHitRateRetryAfter(response), status: 'error' };
        }

        return Promise.resolve(response.json())
          .then((payload) => {
            const days = parseAccountHitRateTrendDays(payload);
            if (!days) {
              return { status: 'error' };
            }
            return { days, status: 'ok' };
          })
          .catch(() => ({ status: 'error' }));
      })
      .catch(() => ({ status: 'error' }))
      .finally(() => {
        if (abortTimer) {
          window.clearTimeout(abortTimer);
        }
      });
  }

  function isAccountHitRateRefreshNeeded(accountId, dates, forceToday) {
    if (forceToday || !getAccountHitRateTodayEntry(accountId, dates.today)) {
      return true;
    }
    return !getAccountHitRateYesterday(accountId, dates.yesterday);
  }

  function requestAccountHitRate(accountId, { forceToday = false } = {}) {
    const normalizedId = Number(accountId);
    if (!Number.isSafeInteger(normalizedId) || normalizedId <= 0) {
      return Promise.resolve(null);
    }

    const dates = resolveAccountHitRateDates();
    if (!dates) {
      return Promise.resolve(null);
    }

    pruneAccountHitRateTodayEntries(dates.today);
    if (!isAccountHitRateRefreshNeeded(normalizedId, dates, forceToday)) {
      return Promise.resolve(getAccountHitRateTodayEntry(normalizedId, dates.today));
    }

    const pending = accountHitRateInFlight.get(normalizedId);
    if (pending) {
      return pending;
    }

    const needYesterday = !getAccountHitRateYesterday(normalizedId, dates.yesterday);
    const promise = fetchAccountHitRateTrend(normalizedId, {
      end: dates.today,
      start: needYesterday ? dates.yesterday : dates.today,
      timeZone: dates.timeZone,
    })
      .then((result) => {
        if (result.status === 'ok') {
          const todayRate = Object.prototype.hasOwnProperty.call(result.days, dates.today)
            ? result.days[dates.today]
            : null;
          setAccountHitRateTodayEntry(normalizedId, dates.today, {
            fetchedAt: Date.now(),
            hitRate: todayRate,
            status: 'ok',
          });
          if (needYesterday) {
            const yesterdayRate = Object.prototype.hasOwnProperty.call(result.days, dates.yesterday)
              ? result.days[dates.yesterday]
              : null;
            setAccountHitRateYesterday(normalizedId, dates.yesterday, yesterdayRate);
          }
          accountHitRateFailures.delete(normalizedId);
          accountHitRateBroken.delete(normalizedId);
        } else {
          if (result.status === 'auth') {
            showAccountHitRateNotice('缓存命中率自动获取登录态失效，请重新登录后点击账号行徽标重试。');
          }
          const failures = (accountHitRateFailures.get(normalizedId) || 0) + 1;
          accountHitRateFailures.set(normalizedId, failures);
          if (failures >= ACCOUNT_HIT_RATE_FAILURE_THRESHOLD) {
            accountHitRateBroken.add(normalizedId);
          }
        }
        return { ...result, accountId: normalizedId };
      })
      .finally(() => {
        accountHitRateInFlight.delete(normalizedId);
        renderAccountHitRateRow(normalizedId);
      });

    accountHitRateInFlight.set(normalizedId, promise);
    renderAccountHitRateRow(normalizedId);
    return promise;
  }

  function formatAccountHitRateLabel(hitRate) {
    if (!Number.isFinite(hitRate)) {
      return '–';
    }
    return `${Math.round(hitRate)}%`;
  }

  function formatAccountHitRateAge(fetchedAt) {
    const minutes = Math.floor(Math.max(Date.now() - fetchedAt, 0) / 60000);
    if (minutes < 1) {
      return '刚刚';
    }
    if (minutes < 60) {
      return `${minutes} 分钟前`;
    }
    const hours = Math.floor(minutes / 60);
    return hours < 24 ? `${hours} 小时前` : `${Math.floor(hours / 24)} 天前`;
  }

  function getAccountHitRateDayEntry(accountId, day, dates) {
    if (!dates) {
      return null;
    }
    return day === 'today'
      ? getAccountHitRateTodayEntry(accountId, dates.today)
      : getAccountHitRateYesterday(accountId, dates.yesterday);
  }

  function buildAccountHitRateDayTitle(accountId, day, dates) {
    if (!dates) {
      return '缓存命中率：无法确定当前日期';
    }

    const dayLabel = day === 'today' ? '今天' : '昨天';
    const dateText = day === 'today' ? dates.today : dates.yesterday;
    if (day === 'today' && accountHitRateBroken.has(Number(accountId))) {
      return `缓存命中率·今天（${dateText}）：连续 ${ACCOUNT_HIT_RATE_FAILURE_THRESHOLD} 次查询失败，已停止自动获取，点击重试`;
    }
    const entry = getAccountHitRateDayEntry(accountId, day, dates);

    if (accountHitRateInFlight.has(Number(accountId)) && !entry) {
      return `正在查询${dayLabel}（${dateText}）的缓存命中率…`;
    }
    if (!entry) {
      return `缓存命中率·${dayLabel}（${dateText}）：未查询，悬停或点击刷新`;
    }
    if (entry.status === 'error' || entry.status === 'auth') {
      return `缓存命中率·${dayLabel}（${dateText}）：查询失败`;
    }
    if (entry.hitRate === null) {
      return `缓存命中率·${dayLabel}（${dateText}）：该日没有 Prompt Token`;
    }

    const fetchedAt = new Date(entry.fetchedAt);
    const clock = `${String(fetchedAt.getHours()).padStart(2, '0')}:${String(fetchedAt.getMinutes()).padStart(2, '0')}`;
    return `缓存命中率·${dayLabel}（${dateText}）：${formatAccountHitRateLabel(entry.hitRate)}，数据时间 ${clock}（${formatAccountHitRateAge(entry.fetchedAt)}）`;
  }

  function getAccountHitRateTextClass(hitRate) {
    if (!Number.isFinite(hitRate)) {
      return 'text-gray-400 dark:text-gray-500';
    }
    return USAGE_CACHE_HIT_RATE_TEXT_CLASSES[getUsageCacheHitRateSeverity(hitRate)];
  }

  function getAccountHitRateDayState(accountId, day, dates) {
    const pending = accountHitRateInFlight.has(Number(accountId));
    const entry = getAccountHitRateDayEntry(accountId, day, dates);
    const prefix = ACCOUNT_HIT_RATE_DAY_LABELS[day];

    if (pending && !entry) {
      return { label: `${prefix} …`, textClass: 'text-gray-400 dark:text-gray-500' };
    }
    if (entry && entry.status !== 'error' && entry.status !== 'auth') {
      return {
        label: `${prefix} ${formatAccountHitRateLabel(entry.hitRate)}`,
        textClass: getAccountHitRateTextClass(entry.hitRate),
      };
    }
    return { label: `${prefix} –`, textClass: 'text-gray-400 dark:text-gray-500' };
  }

  function getAccountHitRateRenderModel(accountId, dates) {
    const days = ACCOUNT_HIT_RATE_DAYS.map((day) => ({
      day,
      state: getAccountHitRateDayState(accountId, day, dates),
      title: buildAccountHitRateDayTitle(accountId, day, dates),
    }));

    return { days, tracked: isAccountHitRateTracked(accountId) };
  }

  // Cheap signature: primitives only, so an unchanged row never builds labels
  // or titles. The minute bucket keeps the tooltip age from freezing.
  function getAccountHitRateRenderKey(accountId, dates) {
    if (!dates) {
      return 'nodates';
    }

    const now = Date.now();
    const pending = accountHitRateInFlight.has(Number(accountId));
    const parts = [
      isAccountHitRateTracked(accountId) ? '1' : '0',
      accountHitRateBroken.has(Number(accountId)) ? 'B' : '0',
    ];

    for (const day of ACCOUNT_HIT_RATE_DAYS) {
      const entry = getAccountHitRateDayEntry(accountId, day, dates);
      if (!entry) {
        parts.push(`${day}:${pending ? 'pending' : 'none'}`);
        continue;
      }

      const hasRate = Number.isFinite(entry.hitRate);
      parts.push([
        day,
        entry.date,
        entry.status || 'ok',
        hasRate ? entry.hitRate : 'n',
        entry.fetchedAt,
        hasRate ? Math.floor(Math.max(now - entry.fetchedAt, 0) / 60000) : '',
      ].join(':'));
    }

    return parts.join('|');
  }

  function createAccountHitRateBadge(accountId, day) {
    const badge = document.createElement('button');
    badge.setAttribute('type', 'button');
    badge.setAttribute(ACCOUNT_HIT_RATE_BADGE_ATTRIBUTE, day);
    badge.setAttribute('data-sub2api-account-hit-rate-id', String(accountId));

    let hoverTimer = null;
    badge.addEventListener('mouseenter', () => {
      const dates = resolveAccountHitRateDates();
      if (!dates) {
        return;
      }
      if (!isAccountHitRateRefreshNeeded(accountId, dates, false)) {
        return;
      }
      hoverTimer = window.setTimeout(() => {
        hoverTimer = null;
        if (!badge.isConnected) {
          return;
        }
        requestAccountHitRate(accountId);
      }, ACCOUNT_HIT_RATE_HOVER_DELAY_MS);
    });
    badge.addEventListener('mouseleave', () => {
      if (hoverTimer) {
        window.clearTimeout(hoverTimer);
        hoverTimer = null;
      }
    });
    badge.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const normalizedId = Number(accountId);
      accountHitRateBroken.delete(normalizedId);
      accountHitRateFailures.delete(normalizedId);
      requestAccountHitRate(normalizedId, { forceToday: day === 'today' }).then(() => {
        setAccountHitRateNextDue(normalizedId, getAccountHitRateIntervalMs());
      });
    });

    return badge;
  }

  function createAccountHitRateTrackToggle(accountId) {
    const toggle = document.createElement('button');
    toggle.setAttribute('type', 'button');
    toggle.setAttribute(ACCOUNT_HIT_RATE_TRACK_ATTRIBUTE, 'true');
    toggle.setAttribute('data-sub2api-account-hit-rate-track-id', String(accountId));

    if (typeof document.createElementNS === 'function') {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('width', '100%');
      svg.setAttribute('height', '100%');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '1.8');
      svg.setAttribute('stroke-linejoin', 'round');
      svg.setAttribute('aria-hidden', 'true');

      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M12 4l2.3 4.9 5.4.7-4 3.7 1.1 5.3-4.8-2.7-4.8 2.7 1.1-5.3-4-3.7 5.4-.7z');
      svg.appendChild(path);
      toggle.appendChild(svg);
    } else {
      toggle.textContent = '★';
    }

    toggle.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const normalizedId = Number(accountId);
      const nextTracked = !isAccountHitRateTracked(normalizedId);
      const outcome = setAccountHitRateTracked(normalizedId, nextTracked);

      hideAccountHitRateNotice();
      if (nextTracked && outcome === 'added') {
        requestAccountHitRate(normalizedId).then(() => {
          setAccountHitRateNextDue(normalizedId, getAccountHitRateIntervalMs());
        });
      }
      restartAccountHitRateScheduler();

      refreshSettingsPanel();
      injectAccountHitRateRows();
    });

    return toggle;
  }

  function getAccountHitRateTable() {
    const main = document.querySelector('main');
    return (main && main.querySelector('table')) || document.querySelector('table');
  }

  function getAccountHitRateHeaderRow() {
    const table = getAccountHitRateTable();
    if (!table) {
      return null;
    }

    const headRow = table.tHead?.rows?.[0];
    if (headRow) {
      return headRow;
    }

    // Fallback for hosts that render a thead element without the tHead
    // accessor. The real accounts table always takes the O(1) path above.
    for (const row of table.querySelectorAll('tr')) {
      if (row.parentElement && row.parentElement.tagName === 'THEAD') {
        return row;
      }
    }
    return null;
  }

  function getAccountHitRateTableBody() {
    const table = getAccountHitRateTable();
    return table ? table.querySelector('tbody') : null;
  }

  function getAccountHitRateTableState() {
    const headerRow = getAccountHitRateHeaderRow();
    if (!headerRow) {
      return { index: null, ready: false };
    }

    const headers = [...headerRow.children].filter((child) => child.tagName === 'TH');
    if (!headers.length) {
      return { index: null, ready: false };
    }

    const index = headers.findIndex((header) =>
      /今日|today/i.test(String(header.textContent || '').replace(/\s+/g, ' ').trim()),
    );
    return { index: index >= 0 ? index : null, ready: true };
  }

  function getAccountHitRateCell(row, columnIndex) {
    if (columnIndex === null || columnIndex === undefined) {
      return null;
    }
    const cell = row.children[columnIndex];
    return cell && cell.tagName === 'TD' ? cell : null;
  }

  function getAccountHitRateStatsContainer(cell) {
    if (!cell) {
      return null;
    }

    for (const container of cell.querySelectorAll('div')) {
      const className = String(container.className || '');
      if (className.includes('space-y-0.5') && className.includes('text-xs')) {
        return container;
      }
    }
    return null;
  }

  const ACCOUNT_HIT_RATE_SHORT_LABELS = [
    { pattern: /^(账号计费|account)/i, short: '账号' },
    { pattern: /^(用户扣费|user)/i, short: '用户' },
  ];

  function applyAccountHitRateShortLabels(container) {
    for (const line of [...container.children]) {
      if (line.getAttribute(ACCOUNT_HIT_RATE_ROW_ATTRIBUTE) === 'true') {
        continue;
      }

      const label = [...line.children].find((child) => child.tagName === 'SPAN');
      if (!label) {
        continue;
      }

      const original = String(label.textContent || '').trim();
      const matched = ACCOUNT_HIT_RATE_SHORT_LABELS.find((entry) => entry.pattern.test(original));
      if (!matched) {
        continue;
      }

      if (label.getAttribute(ACCOUNT_HIT_RATE_LABEL_ATTRIBUTE) === null) {
        label.setAttribute(ACCOUNT_HIT_RATE_LABEL_ATTRIBUTE, original);
      }

      const suffix = original.endsWith(':') || original.endsWith('：') ? original.slice(-1) : '';
      const nextText = `${matched.short}${suffix}`;
      if (label.textContent !== nextText) {
        label.textContent = nextText;
      }
    }
  }

  function resetAccountHitRateShortLabels(container) {
    for (const line of [...container.children]) {
      for (const label of [...line.children]) {
        const original = label.getAttribute(ACCOUNT_HIT_RATE_LABEL_ATTRIBUTE);
        if (original === null) {
          continue;
        }
        if (label.textContent !== original) {
          label.textContent = original;
        }
        label.removeAttribute(ACCOUNT_HIT_RATE_LABEL_ATTRIBUTE);
      }
    }
  }

  function applyAccountHitRateGrid(container) {
    if (!container) {
      return;
    }

    if (container.getAttribute(ACCOUNT_HIT_RATE_GRID_ATTRIBUTE) !== 'true') {
      container.setAttribute(ACCOUNT_HIT_RATE_GRID_ATTRIBUTE, 'true');
    }

    applyAccountHitRateShortLabels(container);
  }

  function resetAccountHitRateGrid(container) {
    if (!container || container.getAttribute(ACCOUNT_HIT_RATE_GRID_ATTRIBUTE) !== 'true') {
      return;
    }

    container.removeAttribute(ACCOUNT_HIT_RATE_GRID_ATTRIBUTE);
    resetAccountHitRateShortLabels(container);
  }

  function ensureAccountHitRateStyleElement() {
    if (accountHitRateStyleElement?.isConnected) {
      return accountHitRateStyleElement;
    }

    const existing = document.querySelector('[data-sub2api-account-hit-rate-style="true"]');
    if (existing) {
      accountHitRateStyleElement = existing;
      return accountHitRateStyleElement;
    }

    const style = document.createElement('style');
    style.setAttribute('data-sub2api-account-hit-rate-style', 'true');
    style.textContent = `
[data-sub2api-account-hit-rate] {
  background: transparent;
  border: 0;
  cursor: pointer;
  font: inherit;
  padding: 0;
}

[data-sub2api-account-hit-rate-row="true"] {
  align-items: center;
  display: flex;
  gap: 4px;
  margin-top: 4px !important;
}

[data-sub2api-account-hit-rate-grid="true"] {
  column-gap: 0.75em !important;
  display: grid !important;
  grid-template-columns: auto auto !important;
  justify-content: start !important;
  row-gap: 0.15em !important;
}

[data-sub2api-account-hit-rate-grid="true"] > * {
  margin-top: 0 !important;
}

[data-sub2api-account-hit-rate-grid="true"] > [data-sub2api-account-hit-rate-row="true"] {
  grid-column: 1 / -1 !important;
  margin-top: 0 !important;
}

[data-sub2api-account-hit-rate-track="true"] {
  background: transparent;
  border: 0;
  cursor: pointer;
  height: 1em;
  line-height: 1;
  padding: 0;
  width: 1em;
}
`;
    (document.head || document.documentElement).appendChild(style);
    accountHitRateStyleElement = style;
    return accountHitRateStyleElement;
  }

  function createAccountHitRateLine(accountId) {
    const line = document.createElement('div');
    line.setAttribute(ACCOUNT_HIT_RATE_ROW_ATTRIBUTE, 'true');
    line.className = 'text-xs';

    const label = document.createElement('span');
    label.setAttribute('data-sub2api-account-hit-rate-label', 'true');
    label.className = 'text-gray-500 dark:text-gray-400';
    label.textContent = '命中率:';
    line.appendChild(label);

    line.appendChild(createAccountHitRateBadge(accountId, 'today'));

    const separator = document.createElement('span');
    separator.setAttribute('data-sub2api-account-hit-rate-separator', 'true');
    separator.className = 'text-gray-400 dark:text-gray-500';
    separator.textContent = '·';
    line.appendChild(separator);

    line.appendChild(createAccountHitRateBadge(accountId, 'yesterday'));
    line.appendChild(createAccountHitRateTrackToggle(accountId));

    return line;
  }

  function renderAccountHitRateDayBadge(line, entry) {
    const badge = line.querySelector(`[${ACCOUNT_HIT_RATE_BADGE_ATTRIBUTE}="${entry.day}"]`);
    if (!badge) {
      return;
    }

    const className = `inline-flex items-center font-medium tabular-nums whitespace-nowrap ${entry.state.textClass}`;
    if (badge.className !== className) {
      badge.className = className;
    }
    if (badge.textContent !== entry.state.label) {
      badge.textContent = entry.state.label;
    }
    if (badge.getAttribute('title') !== entry.title) {
      badge.setAttribute('title', entry.title);
      badge.setAttribute('aria-label', entry.title);
    }
  }

  const ACCOUNT_HIT_RATE_TOGGLE_CLASS_TRACKED = 'inline-flex items-center justify-center text-amber-500 hover:text-amber-600 dark:text-amber-400';
  const ACCOUNT_HIT_RATE_TOGGLE_CLASS_IDLE = 'inline-flex items-center justify-center text-gray-300 hover:text-gray-500 dark:text-gray-600 dark:hover:text-gray-400';

  function renderAccountHitRateLine(line, model) {
    for (const entry of model.days) {
      renderAccountHitRateDayBadge(line, entry);
    }

    const toggle = line.querySelector(`[${ACCOUNT_HIT_RATE_TRACK_ATTRIBUTE}="true"]`);
    if (!toggle) {
      return;
    }

    const trackClass = model.tracked
      ? ACCOUNT_HIT_RATE_TOGGLE_CLASS_TRACKED
      : ACCOUNT_HIT_RATE_TOGGLE_CLASS_IDLE;
    if (toggle.className !== trackClass) {
      toggle.className = trackClass;
    }
    const toggleTitle = model.tracked ? '停止自动获取该账号的缓存命中率' : '自动获取该账号的缓存命中率';
    if (toggle.getAttribute('title') !== toggleTitle) {
      toggle.setAttribute('title', toggleTitle);
      toggle.setAttribute('aria-label', toggleTitle);
    }
    const pressed = model.tracked ? 'true' : 'false';
    if (toggle.getAttribute('aria-pressed') !== pressed) {
      toggle.setAttribute('aria-pressed', pressed);
    }
  }

  function renderAccountHitRateRow(accountId) {
    if (!isPageVisible()) {
      return;
    }

    const { index } = getAccountHitRateTableState();
    if (index === null) {
      return;
    }

    const dates = resolveAccountHitRateDates();
    const normalizedId = Number(accountId);
    const row = document.querySelector(`tr[data-row-id="${normalizedId}"]`);
    if (row) {
      renderAccountHitRateRowElement(row, index, dates);
    }
  }

  function renderAccountHitRateRowElement(row, columnIndex, dates) {
    const accountId = Number(row.getAttribute('data-row-id'));
    if (!Number.isSafeInteger(accountId) || accountId <= 0) {
      return;
    }

    const cell = getAccountHitRateCell(row, columnIndex);
    if (!cell) {
      return;
    }

    const modelKey = getAccountHitRateRenderKey(accountId, dates);
    let line = cell.querySelector(`[${ACCOUNT_HIT_RATE_ROW_ATTRIBUTE}="true"]`);

    if (line) {
      // Reading the parent's attribute is enough for the common case: the line
      // already sits inside the grid, so an unchanged row costs nothing.
      const parentIsGrid = line.parentElement
        && line.parentElement.getAttribute(ACCOUNT_HIT_RATE_GRID_ATTRIBUTE) === 'true';

      if (!parentIsGrid) {
        // The today stats cell swaps between `-` and the stats stack, so the
        // line may need to follow the stack when it appears later.
        const lateContainer = getAccountHitRateStatsContainer(cell);
        if (lateContainer) {
          if (line.parentElement !== lateContainer) {
            lateContainer.appendChild(line);
          }
          applyAccountHitRateGrid(lateContainer);
        } else {
          const mount = cell.querySelector('div') || cell;
          if (line.parentElement !== mount) {
            mount.appendChild(line);
          }
        }
      }

      if (line.getAttribute(ACCOUNT_HIT_RATE_RENDER_KEY_ATTRIBUTE) === modelKey) {
        return;
      }
      renderAccountHitRateLine(line, getAccountHitRateRenderModel(accountId, dates));
      line.setAttribute(ACCOUNT_HIT_RATE_RENDER_KEY_ATTRIBUTE, modelKey);
      return;
    }

    const statsContainer = getAccountHitRateStatsContainer(cell);
    const mount = statsContainer || cell.querySelector('div') || cell;

    line = createAccountHitRateLine(accountId);
    mount.appendChild(line);

    if (statsContainer) {
      applyAccountHitRateGrid(statsContainer);
    }

    renderAccountHitRateLine(line, getAccountHitRateRenderModel(accountId, dates));
    line.setAttribute(ACCOUNT_HIT_RATE_RENDER_KEY_ATTRIBUTE, modelKey);
  }

  function clearAccountHitRateRows() {
    for (const line of document.querySelectorAll(`[${ACCOUNT_HIT_RATE_ROW_ATTRIBUTE}="true"]`)) {
      const container = line.parentElement;
      line.remove();
      if (container) {
        resetAccountHitRateGrid(container);
      }
    }
  }

  function isAccountHitRateOwnedNode(node) {
    if (!node || typeof node.tagName !== 'string') {
      return false;
    }
    return Boolean(
      node.getAttribute?.(ACCOUNT_HIT_RATE_ROW_ATTRIBUTE)
      || node.getAttribute?.(ACCOUNT_HIT_RATE_BADGE_ATTRIBUTE)
      || node.getAttribute?.(ACCOUNT_HIT_RATE_TRACK_ATTRIBUTE),
    );
  }

  function collectAccountHitRateRowsFromRecords(records) {
    const rows = new Set();
    for (const record of records) {
      if (record.target?.closest?.(`[${ACCOUNT_HIT_RATE_ROW_ATTRIBUTE}="true"]`)) {
        continue;
      }

      const addedNodes = record.addedNodes ? [...record.addedNodes] : [];
      if (addedNodes.length && addedNodes.every(isAccountHitRateOwnedNode)) {
        continue;
      }

      const targetRow = record.target?.closest?.('tr');
      if (targetRow?.getAttribute?.('data-row-id')) {
        rows.add(targetRow);
      }

      for (const node of addedNodes) {
        if (!node || typeof node.tagName !== 'string' || isAccountHitRateOwnedNode(node)) {
          continue;
        }
        if (node.tagName === 'TR' && node.getAttribute?.('data-row-id')) {
          rows.add(node);
          continue;
        }
        for (const nested of node.querySelectorAll?.('tr') || []) {
          if (nested.getAttribute?.('data-row-id')) {
            rows.add(nested);
          }
        }
      }
    }
    return rows;
  }

  function injectAccountHitRateRows(records) {
    if (!isAdminAccountsPage() || !isAccountHitRateEnabled() || !isPageVisible()) {
      return;
    }

    ensureAccountHitRateStyleElement();

    const tableBody = getAccountHitRateTableBody();
    if (!tableBody) {
      return;
    }

    const { index, ready } = getAccountHitRateTableState();
    if (!ready) {
      return;
    }

    if (index === null) {
      clearAccountHitRateRows();
      stopAccountHitRateSchedule();
      return;
    }

    const dates = resolveAccountHitRateDates();
    if (dates) {
      pruneAccountHitRateTodayEntries(dates.today);
    }

    // Full passes happen on install, visibility resume, and explicit refresh.
    // Mutation-driven passes only touch the rows named by the records.
    const rows = Array.isArray(records) && records.length > 0
      ? [...collectAccountHitRateRowsFromRecords(records)]
      : document.querySelectorAll('tr');

    for (const row of rows) {
      const accountId = Number(row.getAttribute('data-row-id'));
      if (Number.isSafeInteger(accountId) && accountId > 0) {
        renderAccountHitRateRowElement(row, index, dates);
      }
    }

    ensureAccountHitRatePolling();
  }

  function ensureAccountHitRatePolling() {
    if (!isAdminAccountsPage() || !isAccountHitRateEnabled()) {
      return;
    }
    if (getTrackedAccountIds().length === 0) {
      stopAccountHitRateSchedule();
      return;
    }
    if (accountHitRateTicker || accountHitRateSchedulerBusy) {
      return;
    }
    if (isPageVisible()) {
      ensureAccountHitRateTicker();
    }
  }

  function createAccountHitRateNotice() {
    const notice = document.createElement('div');
    notice.setAttribute(ACCOUNT_HIT_RATE_NOTICE_ATTRIBUTE, 'true');
    setStyles(notice, {
      alignItems: 'center',
      background: 'rgba(254, 243, 199, 0.95)',
      border: '1px solid rgba(217, 119, 6, 0.45)',
      borderRadius: '8px',
      color: '#92400e',
      display: 'flex',
      flexWrap: 'wrap',
      fontSize: '13px',
      gap: '8px',
      marginBottom: '8px',
      padding: '8px 12px',
    });

    const message = document.createElement('span');
    message.setAttribute('data-sub2api-account-hit-rate-notice-text', 'true');
    notice.appendChild(message);

    const closeButton = document.createElement('button');
    closeButton.setAttribute('type', 'button');
    closeButton.setAttribute('data-sub2api-account-hit-rate-notice-close', 'true');
    closeButton.textContent = '关闭';
    setStyles(closeButton, { cursor: 'pointer', marginLeft: 'auto' });
    closeButton.addEventListener('click', () => hideAccountHitRateNotice());
    notice.appendChild(closeButton);

    return notice;
  }

  function getAccountHitRateNoticeAnchor() {
    return document.querySelector('.space-y-6') || document.querySelector('main') || document.body;
  }

  function showAccountHitRateNotice(text) {
    if (!accountHitRateNotice?.isConnected) {
      const anchor = getAccountHitRateNoticeAnchor();
      if (!anchor) {
        return;
      }
      accountHitRateNotice = createAccountHitRateNotice();
      anchor.insertBefore(accountHitRateNotice, anchor.firstChild || null);
    }

    const message = accountHitRateNotice.querySelector(
      '[data-sub2api-account-hit-rate-notice-text="true"]',
    );
    if (message && message.textContent !== text) {
      message.textContent = text;
    }
  }

  function hideAccountHitRateNotice() {
    accountHitRateNotice?.remove();
    accountHitRateNotice = null;
  }

  function isAccountHitRateColumnAvailable() {
    const { index, ready } = getAccountHitRateTableState();
    return !ready || index !== null;
  }

  function getAccountHitRateIntervalMs() {
    return getAccountHitRateIntervalMinutes() * 60 * 1000;
  }

  function setAccountHitRateNextDue(accountId, delayMs) {
    accountHitRateNextDueAt.set(Number(accountId), Date.now() + delayMs);
  }

  function ensureAccountHitRateTicker() {
    if (accountHitRateTicker) {
      return;
    }
    accountHitRateTicker = window.setInterval(
      runAccountHitRateSchedulerTick,
      ACCOUNT_HIT_RATE_TICK_MS,
    );
  }

  function stopAccountHitRateSchedule() {
    if (accountHitRateTicker) {
      window.clearInterval(accountHitRateTicker);
      accountHitRateTicker = null;
    }
  }

  function restartAccountHitRateScheduler() {
    if (getTrackedAccountIds().length > 0 && isPageVisible()) {
      ensureAccountHitRateTicker();
    } else {
      stopAccountHitRateSchedule();
    }
  }

  function resetAccountHitRateSchedule() {
    accountHitRateNextDueAt.clear();
    restartAccountHitRateScheduler();
  }

  function pickDueAccountHitRate(now, intervalMs) {
    const accountIds = getTrackedAccountIds();
    const bootstrapWindow = Math.min(
      intervalMs,
      accountIds.length * ACCOUNT_HIT_RATE_BOOTSTRAP_SPACING_MS,
    );
    let pick = null;
    let pickDue = Infinity;
    for (const accountId of accountIds) {
      if (accountHitRateBroken.has(accountId)) {
        continue;
      }
      if (!accountHitRateNextDueAt.has(accountId)) {
        // ponytail: bootstrap phases are in-memory only; persist per-account
        // schedules if the first-round spread ever needs to survive reloads.
        accountHitRateNextDueAt.set(accountId, now + Math.random() * bootstrapWindow);
      }
      const due = accountHitRateNextDueAt.get(accountId);
      if (due <= now && due < pickDue) {
        pick = accountId;
        pickDue = due;
      }
    }
    return pick;
  }

  function runAccountHitRateSchedulerTick() {
    if (!isAdminAccountsPage() || !isAccountHitRateEnabled() || !isPageVisible()) {
      return;
    }
    if (!isAccountHitRateColumnAvailable()) {
      stopAccountHitRateSchedule();
      return;
    }
    if (accountHitRateSchedulerBusy || Date.now() < accountHitRateNextAllowedAt) {
      return;
    }

    const intervalMs = getAccountHitRateIntervalMs();
    const accountId = pickDueAccountHitRate(Date.now(), intervalMs);
    if (accountId === null) {
      return;
    }

    accountHitRateSchedulerBusy = true;
    requestAccountHitRate(accountId, { forceToday: true })
      .then((result) => {
        setAccountHitRateNextDue(
          accountId,
          intervalMs + Math.random() * ACCOUNT_HIT_RATE_JITTER_MAX_MS,
        );
        const gapMs = ACCOUNT_HIT_RATE_JITTER_MIN_MS
          + Math.random() * (ACCOUNT_HIT_RATE_JITTER_MAX_MS - ACCOUNT_HIT_RATE_JITTER_MIN_MS);
        accountHitRateNextAllowedAt = Date.now() + Math.max(gapMs, result?.retryAfterMs || 0);
      })
      .finally(() => {
        accountHitRateSchedulerBusy = false;
      });
  }

  function installAccountHitRateVisibilityWatcher() {
    if (accountHitRateVisibilityInstalled) {
      return;
    }
    accountHitRateVisibilityInstalled = true;

    const resumeIfPending = () => {
      if (!isAdminAccountsPage() || !isAccountHitRateEnabled() || !isPageVisible()) {
        return;
      }
      if (getTrackedAccountIds().length > 0 && !accountHitRateTicker) {
        ensureAccountHitRateTicker();
      }
    };

    document.addEventListener('visibilitychange', () => {
      if (!isAdminAccountsPage()) {
        return;
      }
      if (!isPageVisible()) {
        stopAccountHitRateSchedule();
        return;
      }
      // Passes were skipped while the page was hidden; catch the injection up.
      injectAccountHitRateRows();
      resumeIfPending();
    });

    window.addEventListener('focus', resumeIfPending);
  }

  function installAccountHitRateLinks() {
    if (!isAdminAccountsPage() || !isAccountHitRateEnabled()) {
      cleanupAccountHitRate();
      return;
    }

    installAccountHitRateVisibilityWatcher();

    const tableBody = getAccountHitRateTableBody();
    if (!tableBody) {
      return;
    }
    if (accountHitRateObserver && tableBody === accountHitRateObservedTableBody) {
      return;
    }

    if (accountHitRateObserver) {
      accountHitRateObserver.disconnect();
    } else {
      // Run in the mutation turn, not on a timer: the virtualized accounts
      // table paints and measures a new row before a timer fires, and the
      // later height change (stats grid + hit rate line) makes it correct
      // scrollTop on every mount, which jumps while scrolling up. Only the
      // rows named by the mutation records are rendered, and the observer
      // drops the records produced by its own writes, so this stays cheap.
      accountHitRateObserver = new MutationObserver((records) => {
        try {
          injectAccountHitRateRows(records);
        } finally {
          accountHitRateObserver?.takeRecords?.();
        }
      });
    }
    accountHitRateObserver.observe(tableBody, {
      attributeFilter: ['data-row-id'],
      attributes: true,
      childList: true,
      subtree: true,
    });
    accountHitRateObservedTableBody = tableBody;
    injectAccountHitRateRows();
  }

  function cleanupAccountHitRate() {
    stopAccountHitRateSchedule();
    hideAccountHitRateNotice();

    if (accountHitRateObserver) {
      accountHitRateObserver.disconnect();
      accountHitRateObserver = null;
    }
    accountHitRateObservedTableBody = null;
    accountHitRatePrunedDate = '';

    clearAccountHitRateRows();
  }
  const pageNumberRequestRecords = new Map();
  let pageNumberRequestSequence = 0;
  let pageNumberRequestTrackerInstalled = false;
  let pageNumberRouteKey = '';
  let pageNumberRestoreSettled = false;
  let pageNumberRestoreInFlight = false;
  let pageNumberRestoreScheduled = false;
  let pageNumberRestoreTimer = null;
  let pageNumberRestoreToken = 0;
  let pageNumberLastSavedState = null;

  function normalizePageNumberApiPath(pathname) {
    const normalized = String(pathname || '').replace(/\/+$/, '');
    return normalized || '/';
  }

  function buildPageNumberSignature(searchParams) {
    const entries = [];
    for (const [key, value] of searchParams.entries()) {
      if (PAGE_NUMBER_IGNORED_QUERY_KEYS.has(key)) {
        continue;
      }
      entries.push([key, value]);
    }
    entries.sort(([leftKey, leftValue], [rightKey, rightValue]) => {
      if (leftKey !== rightKey) {
        return leftKey < rightKey ? -1 : 1;
      }
      if (leftValue !== rightValue) {
        return leftValue < rightValue ? -1 : 1;
      }
      return 0;
    });
    return JSON.stringify(entries);
  }

  function readPageNumberRequest(urlInput, method) {
    if (!urlInput || String(method || 'GET').toUpperCase() !== 'GET') {
      return null;
    }

    try {
      const url = new URL(String(urlInput), location.href);
      if (url.origin !== getCurrentOrigin()) {
        return null;
      }

      const apiPath = normalizePageNumberApiPath(url.pathname);
      if (!PAGE_NUMBER_API_PATH_SET.has(apiPath)) {
        return null;
      }

      const rawPage = Number(url.searchParams.get('page') || '1');
      const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
      const rawPageSize = Number(url.searchParams.get('page_size') || '0');
      const pageSize = Number.isFinite(rawPageSize) && rawPageSize > 0 ? rawPageSize : 0;

      return {
        apiPath,
        at: Date.now(),
        id: ++pageNumberRequestSequence,
        page,
        pageSize,
        signature: buildPageNumberSignature(url.searchParams),
        total: null,
      };
    } catch {
      return null;
    }
  }

  function extractPageNumberTotal(body) {
    if (!body || typeof body !== 'object') {
      return null;
    }

    const candidates = [
      body.total,
      body.data?.total,
      body.pagination?.total,
      body.meta?.total,
    ];
    for (const candidate of candidates) {
      const total = Number(candidate);
      if (Number.isFinite(total) && total >= 0) {
        return total;
      }
    }
    return null;
  }

  function updatePageNumberRequestTotal(apiPath, requestId, total) {
    const record = pageNumberRequestRecords.get(apiPath);
    if (!record || record.id !== requestId) {
      return;
    }
    record.total = total;
  }

  function inspectPageNumberResponse(responsePromise, request) {
    const definition = getActivePageNumberDefinition();
    if (!definition || definition.apiPath !== request.apiPath) {
      return;
    }

    responsePromise
      .then((response) => {
        if (!response || typeof response.clone !== 'function') {
          return;
        }
        const clone = response.clone();
        if (!clone || typeof clone.json !== 'function') {
          return;
        }
        return clone
          .json()
          .then((body) => {
            const total = extractPageNumberTotal(body);
            if (total !== null) {
              updatePageNumberRequestTotal(request.apiPath, request.id, total);
            }
          })
          .catch(() => {});
      })
      .catch(() => {});
  }

  function recordPageNumberRequest(request) {
    if (!request || isCurrentOriginExcluded()) {
      return;
    }

    const existing = pageNumberRequestRecords.get(request.apiPath);
    if (existing && existing.id > request.id) {
      return;
    }

    pageNumberRequestRecords.set(request.apiPath, request);
    savePageNumberStateFromRequest(request);
    if (request.apiPath === getActivePageNumberDefinition()?.apiPath) {
      schedulePageNumberRestore();
    }
  }

  function installPageNumberRequestTracker() {
    if (pageNumberRequestTrackerInstalled) {
      return;
    }
    pageNumberRequestTrackerInstalled = true;

    const originalFetch =
      typeof window?.fetch === 'function'
        ? window.fetch.bind(window)
        : typeof globalThis?.fetch === 'function'
          ? globalThis.fetch.bind(globalThis)
          : null;
    if (originalFetch) {
      const patchedFetch = function patchedPageNumberFetch(input, init) {
        const method = init?.method || (input && typeof input === 'object' ? input.method : 'GET');
        const urlInput =
          typeof input === 'string' || input instanceof URL
            ? String(input)
            : input?.url;
        const request = readPageNumberRequest(urlInput, method);
        if (request) {
          recordPageNumberRequest(request);
        }
        const responsePromise = originalFetch(input, init);
        if (request) {
          inspectPageNumberResponse(responsePromise, request);
        }
        return responsePromise;
      };
      window.fetch = patchedFetch;
      globalThis.fetch = patchedFetch;
    }

    if (typeof XMLHttpRequest !== 'undefined' && XMLHttpRequest.prototype?.open) {
      const originalOpen = XMLHttpRequest.prototype.open;
      XMLHttpRequest.prototype.open = function patchedPageNumberOpen(method, url, ...rest) {
        const request = readPageNumberRequest(url, method);
        if (request) {
          recordPageNumberRequest(request);
          this.addEventListener?.('load', () => {
            if (request.apiPath !== getActivePageNumberDefinition()?.apiPath) {
              return;
            }
            const responseText = this.responseText;
            if (!responseText) {
              return;
            }
            try {
              const total = extractPageNumberTotal(JSON.parse(responseText));
              if (total !== null) {
                updatePageNumberRequestTotal(request.apiPath, request.id, total);
              }
            } catch {
              // Ignore non-JSON or inaccessible responses.
            }
          });
        }
        return originalOpen.call(this, method, url, ...rest);
      };
    }
  }

  function isPageNumberElementVisible(element) {
    if (!element || !element.isConnected) {
      return false;
    }

    if (typeof element.closest === 'function' && element.closest('[role="dialog"], [aria-modal="true"]')) {
      return false;
    }

    for (let node = element; node; node = node.parentElement) {
      if (node.hidden) {
        return false;
      }
      if (typeof node.getAttribute === 'function' && node.getAttribute('aria-hidden') === 'true') {
        return false;
      }
      if (node.style && (node.style.display === 'none' || node.style.visibility === 'hidden')) {
        return false;
      }
      if (typeof window?.getComputedStyle === 'function') {
        try {
          const style = window.getComputedStyle(node);
          if (style && (style.display === 'none' || style.visibility === 'hidden')) {
            return false;
          }
        } catch {
          // Ignore unavailable computed styles.
        }
      }
      if (node === node.ownerDocument?.documentElement) {
        break;
      }
    }

    if (typeof element.getClientRects === 'function') {
      try {
        if (element.getClientRects().length > 0) {
          return true;
        }
      } catch {
        // Fall through to the structural check.
      }
    }

    return true;
  }

  function walkPageNumberVueInstances(visitor) {
    const container = document.querySelector('[id="app"]');
    const rootVNode = container?._vnode;
    if (!rootVNode) {
      return;
    }

    const seen = new Set();
    const stack = [rootVNode];
    while (stack.length > 0) {
      const vnode = stack.pop();
      if (!vnode || typeof vnode !== 'object' || seen.has(vnode)) {
        continue;
      }
      seen.add(vnode);

      if (vnode.component) {
        if (visitor(vnode.component) === false) {
          return;
        }
        if (vnode.component.subTree) {
          stack.push(vnode.component.subTree);
        }
      }
      if (Array.isArray(vnode.children)) {
        for (const child of vnode.children) {
          stack.push(child);
        }
      }
      if (vnode.suspense?.activeBranch) {
        stack.push(vnode.suspense.activeBranch);
      }
      if (vnode.ssContent) {
        stack.push(vnode.ssContent);
      }
      if (vnode.ssFallback) {
        stack.push(vnode.ssFallback);
      }
    }
  }

  function isPageNumberPaginationInstance(instance) {
    if (!instance || typeof instance !== 'object') {
      return false;
    }
    const props = instance.props;
    if (!props || typeof props !== 'object') {
      return false;
    }
    if (!('page' in props) || !('total' in props) || !('pageSize' in props)) {
      return false;
    }
    return typeof instance.setupState?.goToPage === 'function';
  }

  function readPageNumberPaginationState(instance) {
    const props = instance?.props || {};
    const page = Number(props.page);
    const pageSize = Number(props.pageSize);
    const total = Number(props.total);
    const normalizedPage = Number.isFinite(page) && page > 0 ? page : 1;
    const normalizedPageSize = Number.isFinite(pageSize) && pageSize > 0 ? pageSize : 0;
    const normalizedTotal = Number.isFinite(total) && total >= 0 ? total : 0;
    return {
      page: normalizedPage,
      pageSize: normalizedPageSize,
      total: normalizedTotal,
      totalPages:
        normalizedPageSize > 0
          ? Math.max(1, Math.ceil(normalizedTotal / normalizedPageSize))
          : 1,
    };
  }

  function findVisiblePageNumberPagination(record) {
    const candidates = [];
    walkPageNumberVueInstances((instance) => {
      if (!isPageNumberPaginationInstance(instance)) {
        return;
      }
      const element = instance.vnode?.el || instance.subTree?.el;
      if (!isPageNumberElementVisible(element)) {
        return;
      }
      const state = readPageNumberPaginationState(instance);
      if (record.pageSize > 0 && state.pageSize !== record.pageSize) {
        return;
      }
      if (record.total !== null && Number.isFinite(record.total) && state.total !== record.total) {
        return;
      }
      candidates.push({ element, instance, state });
    });

    return (
      candidates.find((candidate) => candidate.state.page === record.page) ||
      candidates[0] ||
      null
    );
  }

  function normalizeSavedPageNumberState(value) {
    if (!value || typeof value !== 'object') {
      return null;
    }
    const page = Number(value.page);
    const signature = typeof value.signature === 'string' ? value.signature : '';
    if (!signature || !Number.isInteger(page) || page < 1) {
      return null;
    }
    return { page, signature };
  }

  function getSavedPageNumberState(definition) {
    if (!definition) {
      return null;
    }
    return normalizeSavedPageNumberState(
      getStorageValue(definition.pageNumberStorageName, null),
    );
  }

  function savePageNumberState(definition, signature, page) {
    if (!definition || !signature || !isActivePageNumberFeatureEnabled()) {
      return;
    }

    const normalizedPage = Number.isInteger(page) && page > 0 ? page : 1;
    if (
      pageNumberLastSavedState &&
      pageNumberLastSavedState.storageName === definition.pageNumberStorageName &&
      pageNumberLastSavedState.signature === signature &&
      pageNumberLastSavedState.page === normalizedPage
    ) {
      return;
    }

    setStorageValue(definition.pageNumberStorageName, {
      page: normalizedPage,
      signature,
    });
    pageNumberLastSavedState = {
      page: normalizedPage,
      signature,
      storageName: definition.pageNumberStorageName,
    };
  }

  function ensurePageNumberRouteState() {
    const definition = getActivePageNumberDefinition();
    const routeKey = `${location.pathname}|${definition?.apiPath || ''}`;
    if (routeKey === pageNumberRouteKey) {
      return;
    }

    pageNumberRouteKey = routeKey;
    pageNumberRestoreToken += 1;
    pageNumberRestoreInFlight = false;
    pageNumberRestoreSettled = false;
    pageNumberRestoreScheduled = false;
    pageNumberLastSavedState = null;
    if (pageNumberRestoreTimer) {
      window.clearTimeout(pageNumberRestoreTimer);
      pageNumberRestoreTimer = null;
    }
  }

  function savePageNumberStateFromRequest(request) {
    const definition = getActivePageNumberDefinition();
    if (!definition || definition.apiPath !== request.apiPath) {
      return;
    }

    ensurePageNumberRouteState();
    if (!isActivePageNumberFeatureEnabled() || !pageNumberRestoreSettled) {
      return;
    }

    savePageNumberState(definition, request.signature, request.page);
  }

  function restorePageNumber(pagination, targetPage) {
    const goToPage = pagination.instance?.setupState?.goToPage;
    if (typeof goToPage === 'function') {
      try {
        goToPage(targetPage);
        return true;
      } catch {
        // Fall back to a visible page button.
      }
    }

    const element = pagination.element;
    if (!element || typeof element.querySelectorAll !== 'function') {
      return false;
    }

    const targetButton = [...element.querySelectorAll('button')].find(
      (button) =>
        button &&
        !button.disabled &&
        String(button.textContent || '').trim() === String(targetPage),
    );
    if (!targetButton) {
      return false;
    }

    targetButton.click();
    return true;
  }

  async function restoreSavedPageNumber(token) {
    const definition = getActivePageNumberDefinition();
    if (!definition || !isActivePageNumberFeatureEnabled()) {
      pageNumberRestoreSettled = true;
      return false;
    }

    const restorePathname = location.pathname;
    const isCurrent = () =>
      token === pageNumberRestoreToken &&
      location.pathname === restorePathname &&
      getActivePageNumberDefinition()?.apiPath === definition.apiPath;

    const match = await waitFor(() => {
      if (!isCurrent()) {
        return null;
      }
      if (pageSizeRestoreInFlight || isPageSizeSelectionActive()) {
        return null;
      }
      if (
        isAdminAccountsPage() &&
        (adminAccountsFilterRestoreInFlight || isAdminAccountsFilterSelectionActive())
      ) {
        return null;
      }

      const record = pageNumberRequestRecords.get(definition.apiPath);
      if (!record) {
        return null;
      }
      const pagination = findVisiblePageNumberPagination(record);
      if (!pagination || pagination.state.pageSize <= 0) {
        return null;
      }
      if (record.total === null && pagination.state.total <= 0) {
        return null;
      }
      return { pagination, record };
    }, PAGE_NUMBER_RESTORE_TIMEOUT_MS);

    if (!match || !isCurrent() || !isActivePageNumberFeatureEnabled()) {
      pageNumberRestoreSettled = true;
      return false;
    }

    const { pagination, record } = match;
    const currentPage = pagination.state.page;
    if (currentPage > 1) {
      savePageNumberState(definition, record.signature, currentPage);
      pageNumberRestoreSettled = true;
      return true;
    }

    const saved = getSavedPageNumberState(definition);
    if (!saved || saved.signature !== record.signature || saved.page <= 1) {
      savePageNumberState(definition, record.signature, 1);
      pageNumberRestoreSettled = true;
      return false;
    }

    const targetPage = Math.min(saved.page, pagination.state.totalPages);
    if (targetPage <= 1) {
      savePageNumberState(definition, record.signature, 1);
      pageNumberRestoreSettled = true;
      return false;
    }
    if (currentPage === targetPage) {
      savePageNumberState(definition, record.signature, targetPage);
      pageNumberRestoreSettled = true;
      return true;
    }

    pageNumberRestoreSettled = true;
    if (!restorePageNumber(pagination, targetPage)) {
      return false;
    }
    savePageNumberState(definition, record.signature, targetPage);
    return true;
  }

  function schedulePageNumberRestore() {
    ensurePageNumberRouteState();
    const definition = getActivePageNumberDefinition();
    if (!definition || !pageNumberRequestRecords.has(definition.apiPath)) {
      return;
    }
    if (
      !isActivePageNumberFeatureEnabled() ||
      pageNumberRestoreSettled ||
      pageNumberRestoreInFlight ||
      pageNumberRestoreScheduled
    ) {
      return;
    }

    pageNumberRestoreScheduled = true;
    pageNumberRestoreTimer = window.setTimeout(() => {
      pageNumberRestoreTimer = null;
      pageNumberRestoreScheduled = false;
      ensurePageNumberRouteState();
      if (
        !isActivePageNumberFeatureEnabled() ||
        pageNumberRestoreSettled ||
        pageNumberRestoreInFlight
      ) {
        return;
      }

      const token = ++pageNumberRestoreToken;
      pageNumberRestoreInFlight = true;
      restoreSavedPageNumber(token)
        .catch(() => {})
        .finally(() => {
          if (token === pageNumberRestoreToken) {
            pageNumberRestoreInFlight = false;
          }
        });
    }, PAGE_NUMBER_RESTORE_DELAY_MS);
  }

  function clearPageNumberMemoryForCurrentPage() {
    const definition = getActivePageNumberDefinition();
    if (!definition) {
      return;
    }
    deleteStorageValue(definition.pageNumberStorageName);
    pageNumberLastSavedState = null;
    pageNumberRestoreSettled = true;
  }

  installPageNumberRequestTracker();
  async function applyPageEnhancements() {
    if (isCurrentOriginExcluded() || !shouldEnableSub2apiHelper()) {
      if (!isCurrentOriginExcluded()) {
        scheduleActivationRetry();
      }
      removeSettingsLauncherButton();
      cleanupDisabledFeatures();
      return;
    }

    installSettingsLauncherButton();
    cleanupDisabledFeatures();
    await syncPageThemeWithBrowserTheme();
    restoreSavedSidebarState();
    applySavedSidebarWidth();

    if (isAdminAccountsPage()) {
      stopAutoRefresh();
      closeAutoRefreshMenu();
      installAccountUsageLinks();
      installAccountHitRateLinks();
      await restoreSavedAdminAccountsFilters();
      await restoreSavedPageSize();
      schedulePageNumberRestore();
      return;
    }

    if (isAdminGroupsPage()) {
      stopAutoRefresh();
      closeAutoRefreshMenu();
      stopAccountHitRateSchedule();
      await restoreSavedPageSize();
      schedulePageNumberRestore();
      return;
    }

    if (isAdminUsersPage()) {
      stopAutoRefresh();
      closeAutoRefreshMenu();
      stopAccountHitRateSchedule();
      await restoreSavedPageSize();
      schedulePageNumberRestore();
      return;
    }

    if (!isUsagePage() && !isDashboardPage()) {
      stopAutoRefresh();
      closeAutoRefreshMenu();
      stopAccountHitRateSchedule();
      await restoreSavedPageSize();
      schedulePageNumberRestore();
      return;
    }

    if (isAdminUsagePage()) {
      applyAccountUsageDeepLink();
    }

    const rangeRestored = await restoreSavedRange();

    if (isDashboardPage()) {
      await restoreSavedGranularity();
      if (rangeRestored) {
        const refreshButton = await waitFor(getRefreshButton);
        if (refreshButton && !refreshButton.disabled) {
          refreshButton.click();
        }
      }
      stopAutoRefresh();
      closeAutoRefreshMenu();
      return;
    }

    if (rangeRestored) {
      const refreshButton = await waitFor(getRefreshButton);
      if (refreshButton && !refreshButton.disabled) {
        refreshButton.click();
      }
    }

    await restoreSavedPageSize();
    await restoreSavedGranularity();
    schedulePageNumberRestore();
    scheduleUsageTableEnhancement();
    if (!isUsageAutoRefreshPage()) {
      stopAutoRefresh();
      closeAutoRefreshMenu();
      return;
    }

    const controlReady = isFeatureEnabled(FEATURE_IDS.USAGE_AUTO_REFRESH)
      ? await ensureAutoRefreshControl()
      : false;
    if (controlReady && isFeatureEnabled(FEATURE_IDS.USAGE_AUTO_REFRESH)) {
      restoreAutoRefresh();
    }
  }

  function installClickHooks() {
    if (clickHooksInstalled) {
      return;
    }

    document.addEventListener(
      'click',
      (event) => {
        const target = event.target;
        if (!(target instanceof Element)) {
          return;
        }

        if (event.isTrusted === false) {
          return;
        }

        if (isFeatureEnabled(FEATURE_IDS.SIDEBAR_STATE) && isSidebarToggleTarget(target)) {
          markSidebarSelectionActive();
          saveCurrentSidebarStateSoon();
        }

        if (isActivePageSizeFeatureEnabled() && isPageSizeButtonTarget(target)) {
          markPageSizeSelectionActive();
        }

        if (isActiveGranularityFeatureEnabled() && isGranularityButtonTarget(target)) {
          markGranularitySelectionActive();
        }

        if (isAdminAccountsFilterButtonTarget(target)) {
          markAdminAccountsFilterSelectionActive(target);
        }

        const option = target.closest('[role="option"]');
        const adminAccountsFilter = getActiveAdminAccountsFilter();
        const adminAccountsFilterValue = normalizeSelectText(option?.textContent.trim());
        if (
          isAdminAccountsFiltersFeatureEnabled() &&
          adminAccountsFilter &&
          adminAccountsFilterValue &&
          isAdminAccountsFilterSelectionActive()
        ) {
          setSavedAdminAccountsFilterValue(adminAccountsFilter, adminAccountsFilterValue);
          clearAdminAccountsFilterSelectionActive();
          return;
        }

        const pageSizeValue = normalizePageSizeValue(option?.textContent.trim());
        const pageSizeButtonExpanded = getPageSizeButton()?.getAttribute('aria-expanded') === 'true';
        if (
          isActivePageSizeFeatureEnabled() &&
          pageSizeValue &&
          pageSizeButtonExpanded &&
          isPageSizeSelectionActive()
        ) {
          setSavedPageSizeValue(pageSizeValue);
          saveCurrentPageSizeSoon(pageSizeValue);
          clearPageSizeSelectionActive();
          return;
        }

        const granularityValue = normalizeGranularityValue(option?.textContent.trim());
        const granularityButtonExpanded = getGranularityButton()?.getAttribute('aria-expanded') === 'true';
        if (
          getActiveGranularityStorageName() &&
          isActiveGranularityFeatureEnabled() &&
          granularityValue &&
          (granularityButtonExpanded || isGranularitySelectionActive())
        ) {
          setSavedGranularityValue(granularityValue);
          saveCurrentGranularitySoon(granularityValue);
          granularitySelectionActiveUntil = 0;
          return;
        }

        const button = target.closest('button');
        if (!button) {
          return;
        }

        const text = button.textContent.trim();
        if (text === '应用') {
          const draft = readDraftRange();
          const storageName = getActiveDateRangeStorageName();
          if (draft && storageName && isActiveDateRangeFeatureEnabled()) {
            setStorageValue(storageName, draft);
          }
          clearDateRangeSelectionActive();
          return;
        }

        if (button.classList.contains('date-picker-trigger')) {
          markDateRangeSelectionActive();
          return;
        }

        if (button.classList.contains('date-picker-preset')) {
          markDateRangeSelectionActive();
          const storageName = getActiveDateRangeStorageName();
          if (storageName && isActiveDateRangeFeatureEnabled()) {
            setStorageValue(storageName, { type: 'preset', label: text });
          }
          return;
        }

        if (text === '重置') {
          if (isUsagePage()) {
            if (isActiveDateRangeFeatureEnabled()) {
              const storageName = getActiveDateRangeStorageName();
              if (storageName) {
                deleteStorageValue(storageName);
              }
            }
            if (isActiveGranularityFeatureEnabled()) {
              const storageName = getActiveGranularityStorageName();
              if (storageName) {
                deleteStorageValue(storageName);
              }
            }
            const pageSizeStorageName = getActivePageSizeStorageName();
            if (pageSizeStorageName && isActivePageSizeFeatureEnabled()) {
              deleteStorageValue(pageSizeStorageName);
            }
            clearPageNumberMemoryForCurrentPage();
            return;
          }

          if (isDashboardPage() && isActiveDateRangeFeatureEnabled()) {
            const storageName = getActiveDateRangeStorageName();
            if (storageName) {
              deleteStorageValue(storageName);
            }
          }
        }
      },
      true,
    );

    document.addEventListener(
      'change',
      (event) => {
        const target = event.target;
        if (!(target instanceof Element)) {
          return;
        }

        const control = getPageSizeControl();
        if (!control || control.type !== 'native' || control.element !== target) {
          return;
        }
        if (!isActivePageSizeFeatureEnabled()) {
          return;
        }

        const value = normalizePageSizeValue(control.element.value);
        if (!value) {
          return;
        }

        setSavedPageSizeValue(value);
        clearPageSizeSelectionActive();
      },
      true,
    );
    clickHooksInstalled = true;
  }

  function installAutoRefreshMenuCloseHook() {
    if (autoRefreshMenuCloseHookInstalled) {
      return;
    }

    document.addEventListener(
      'click',
      (event) => {
        const target = event.target;
        if (!(target instanceof Element)) {
          return;
        }
        if (target.closest('[data-sub2api-auto-refresh-root="true"]')) {
          return;
        }
        closeAutoRefreshMenu();
      },
      true,
    );
    autoRefreshMenuCloseHookInstalled = true;
  }

  function installBrowserThemeWatcher() {
    if (browserThemeWatcherInstalled) {
      return;
    }

    const mediaQuery = getBrowserThemeMediaQuery();
    const handleThemeChange = () => {
      syncPageThemeWithBrowserTheme();
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleThemeChange);
    } else {
      mediaQuery.addListener(handleThemeChange);
    }

    browserThemeWatcherInstalled = true;
  }

  function installPageVisibilityWatcher() {
    if (pageVisibilityWatcherInstalled) {
      return;
    }

    document.addEventListener('visibilitychange', () => {
      if (!isUsageAutoRefreshPage()) {
        return;
      }

      if (!isPageVisible()) {
        handleAutoRefreshBackground('visibility-hidden');
        return;
      }

      handleAutoRefreshForeground('visibility-visible');
    });

    window.addEventListener('focus', () => {
      handleAutoRefreshForeground('focus');
    });

    window.addEventListener('pageshow', () => {
      handleAutoRefreshForeground('pageshow');
    });

    window.addEventListener('blur', () => {
      handleAutoRefreshBackground('blur');
    });

    window.addEventListener('pagehide', () => {
      handleAutoRefreshBackground('pagehide');
    });

    pageVisibilityWatcherInstalled = true;
  }

  function installForegroundWatcher() {
    if (foregroundWatcherInstalled) {
      return;
    }

    lastKnownForeground = isPageForeground();
    lastForegroundWatchAt = Date.now();
    window.setInterval(checkAutoRefreshForegroundState, FOREGROUND_WATCH_INTERVAL_MS);
    foregroundWatcherInstalled = true;
  }

  function installSidebarWidthResizeWatcher() {
    if (sidebarWidthResizeWatcherInstalled) {
      return;
    }

    window.addEventListener('resize', () => {
      applySavedSidebarWidth();
    });
    sidebarWidthResizeWatcherInstalled = true;
  }

  const PAGE_SIZE_WATCHER_DEBOUNCE_MS = 100;
  const PAGE_SIZE_WATCHER_MAX_WAIT_MS = 300;
  let pageSizeWatcherTimer = null;
  let pageSizeWatcherBurstStartedAt = 0;
  let pageSizeWatcherRunning = false;
  let pageSizeWatcherDirty = false;

  async function runPageSizeWatcher() {
    if (pageSizeWatcherRunning) {
      pageSizeWatcherDirty = true;
      return;
    }

    pageSizeWatcherRunning = true;
    try {
      installSettingsLauncherButton();
      cleanupDisabledFeatures();
      restoreSavedSidebarState();
      applySavedSidebarWidth();
      restoreSavedRange();
      if (isAdminAccountsPage()) {
        await restoreSavedAdminAccountsFilters();
      }
      handlePageSizeValueChange();
      if (getActivePageSizeStorageName()) {
        await restoreSavedPageSize();
      }
      schedulePageNumberRestore();
      handleGranularityValueChange();
      scheduleUsageTableEnhancement();
      if (isAdminAccountsPage()) {
        installAccountHitRateLinks();
      }
    } finally {
      pageSizeWatcherRunning = false;
      if (pageSizeWatcherDirty) {
        pageSizeWatcherDirty = false;
        schedulePageSizeWatcher();
      }
    }
  }

  function startPageSizeWatcherRun() {
    runPageSizeWatcher().catch(() => {});
  }

  function schedulePageSizeWatcher() {
    const now = Date.now();
    if (!pageSizeWatcherBurstStartedAt) {
      pageSizeWatcherBurstStartedAt = now;
    }

    const remainingMaxWait = PAGE_SIZE_WATCHER_MAX_WAIT_MS
      - (now - pageSizeWatcherBurstStartedAt);
    const waitMs = Math.max(
      0,
      Math.min(PAGE_SIZE_WATCHER_DEBOUNCE_MS, remainingMaxWait),
    );

    if (pageSizeWatcherTimer) {
      window.clearTimeout(pageSizeWatcherTimer);
    }
    pageSizeWatcherTimer = window.setTimeout(() => {
      pageSizeWatcherTimer = null;
      pageSizeWatcherBurstStartedAt = 0;
      startPageSizeWatcherRun();
    }, waitMs);
  }

  function installPageSizeWatcher() {
    if (pageSizeWatcherInstalled) {
      return;
    }

    const observer = new MutationObserver(() => {
      schedulePageSizeWatcher();
    });
    observer.observe(document.documentElement, {
      childList: true,
      characterData: true,
      subtree: true,
    });

    pageSizeWatcherInstalled = true;
  }

  function installUrlWatcher() {
    if (urlWatcherInstalled) {
      return;
    }

    let lastHref = location.href;
    const observer = new MutationObserver(() => {
      if (
        isFeatureEnabled(FEATURE_IDS.USAGE_AUTO_REFRESH) &&
        isUsageAutoRefreshPage() &&
        getRefreshButton() &&
        !document.querySelector('[data-sub2api-auto-refresh-root="true"]')
      ) {
        installAutoRefreshControl();
      }

      if (location.href === lastHref) {
        return;
      }

      lastHref = location.href;
      rangeRestoreInFlight = false;
      rangeRestoreToken += 1;
      cancelPageSizeRestore();
      cancelAdminAccountsFilterRestore();
      clearPageSizeSelectionActive();
      clearAdminAccountsFilterSelectionActive();
      ensurePageNumberRouteState();
      applyPageEnhancements();
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
    urlWatcherInstalled = true;
  }

  function activateSub2apiHelper() {
    if (helperActivated) {
      document.documentElement.dataset.sub2apiHelperVersion = SCRIPT_VERSION;
      applyPageEnhancements();
      return true;
    }

    helperActivated = true;
    if (activationWatcherObserver) {
      activationWatcherObserver.disconnect();
      activationWatcherObserver = null;
    }
    document.documentElement.dataset.sub2apiHelperVersion = SCRIPT_VERSION;
    installClickHooks();
    installAutoRefreshMenuCloseHook();
    installUsageRequestRewriter();
    installBrowserThemeWatcher();
    installPageVisibilityWatcher();
    installForegroundWatcher();
    installSidebarWidthResizeWatcher();
    installPageSizeWatcher();
    installUrlWatcher();
    applyPageEnhancements();
    return true;
  }

  async function scheduleActivationRetry() {
    if (activationRetryInFlight || !shouldRetrySub2apiHelperActivation()) {
      return;
    }

    activationRetryInFlight = true;
    const retryToken = ++activationRetryToken;
    try {
      const ready = await waitFor(() => shouldEnableSub2apiHelper() ? true : null, RANGE_RESTORE_SETTLE_TIMEOUT_MS);
      if (ready && retryToken === activationRetryToken) {
        applyPageEnhancements();
      }
    } finally {
      if (retryToken === activationRetryToken) {
        activationRetryInFlight = false;
      }
    }
  }

  function tryActivateSub2apiHelper() {
    if (isCurrentOriginExcluded()) {
      return false;
    }
    if (helperActivated) {
      return true;
    }

    if (!shouldEnableSub2apiHelper()) {
      scheduleActivationRetry();
      removeSettingsLauncherButton();
      return false;
    }

    return activateSub2apiHelper();
  }

  function installActivationWatcher() {
    if (activationWatcherInstalled) {
      return;
    }

    activationWatcherObserver = new MutationObserver(() => {
      tryActivateSub2apiHelper();
    });
    activationWatcherObserver.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
    activationWatcherInstalled = true;
  }

  function startSub2apiEnhancements() {
    if (isCurrentOriginExcluded()) {
      return;
    }
    installActivationWatcher();
    tryActivateSub2apiHelper();
  }

  function startSub2apiEnhancementsWhenDomIsReady() {
    if (document.documentElement) {
      startSub2apiEnhancements();
      return;
    }

    window.addEventListener('DOMContentLoaded', startSub2apiEnhancements, { once: true });
  }

  installUsageRequestRewriter();
  registerSettingsMenu();
  startSub2apiEnhancementsWhenDomIsReady();
})();
