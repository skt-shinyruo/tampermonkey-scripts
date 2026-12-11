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
