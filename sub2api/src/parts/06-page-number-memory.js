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
