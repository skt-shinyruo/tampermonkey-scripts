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
