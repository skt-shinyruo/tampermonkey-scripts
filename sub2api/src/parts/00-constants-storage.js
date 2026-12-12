  const SCRIPT_VERSION = '0.22.6';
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
