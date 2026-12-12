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
