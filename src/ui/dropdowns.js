function escapeAttr(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

export function createDropdownManager({
    dropdownTypes,
    dropdownConfig,
    getEl,
    getNoResultsText,
    formatName,
    onSelect,
    onBeforeCountryOpen
}) {
    const searchDebounceTimers = {
        country: null,
        region: null,
        city: null
    };
    const delegatedLists = new Set();

    function bindListDelegation(type) {
        if (delegatedLists.has(type)) return;
        const list = getEl(`list-${type}`);
        if (!list) return;

        list.addEventListener('click', (e) => {
            const btn = e.target.closest('button[data-id]');
            if (!btn) return;
            selectItem(type, btn.dataset.id, btn.dataset.name);
        });
        delegatedLists.add(type);
    }

    function applyDropdownLayout(type) {
        const btn = getEl(`btn-${type}`);
        const dropdown = getEl(`dropdown-${type}`);
        const list = getEl(`list-${type}`);
        if (!btn || !dropdown || !list) return;

        const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        const rect = btn.getBoundingClientRect();
        const safeGap = 12;
        const isMobile = window.matchMedia('(max-width: 639px)').matches;

        const dropdownFixedPart = isMobile ? 68 : 88;
        const minListHeight = isMobile ? 110 : 140;
        const preferredMinBelow = isMobile ? 170 : 220;
        const maxListHeight = isMobile ? 240 : 420;

        const availableBelow = Math.floor(viewportHeight - rect.bottom - safeGap - dropdownFixedPart);
        const availableAbove = Math.floor(rect.top - safeGap - dropdownFixedPart);

        const openUp = availableAbove > availableBelow && availableBelow < preferredMinBelow;
        dropdown.classList.toggle('dropdown-open-up', openUp);

        const rawAvailable = openUp ? availableAbove : availableBelow;
        const computedListHeight = Math.min(Math.max(minListHeight, rawAvailable), maxListHeight);
        list.style.maxHeight = `${computedListHeight}px`;
    }

    function closeDropdown(type) {
        const dropdown = getEl(`dropdown-${type}`);
        const icon = getEl(`icon-${type}`);
        const list = getEl(`list-${type}`);
        const field = getEl(`field-${type}`);
        if (!dropdown) return;

        dropdown.classList.add('hidden');
        dropdown.classList.remove('dropdown-open-up');
        if (field) field.classList.remove('z-40');
        if (icon) icon.classList.remove('rotate-180');
        if (list) list.style.maxHeight = '';
    }

    function closeAllDropdowns(exceptType = null) {
        dropdownTypes.forEach((type) => {
            if (type !== exceptType) {
                closeDropdown(type);
            }
        });
    }

    function renderList(type, data, idKey, nameKey, filterQuery = '') {
        const list = getEl(`list-${type}`);
        if (!list) return;

        bindListDelegation(type);

        const lowerQuery = filterQuery.toLocaleLowerCase('tr-TR');
        const filtered = data.filter((item) =>
            (item.__searchName || item[nameKey].toLocaleLowerCase('tr-TR')).includes(lowerQuery)
        );

        if (filtered.length === 0) {
            list.innerHTML = `<li class="px-4 py-4 text-sm text-slate-500 dark:text-slate-400 text-center font-medium">${escapeAttr(getNoResultsText())}</li>`;
            return;
        }

        list.innerHTML = filtered.map((item) => {
            const rawName = item[nameKey];
            const displayName = formatName ? formatName(rawName) : rawName;
            return `
                <li>
                    <button type="button" data-id="${escapeAttr(item[idKey])}" data-name="${escapeAttr(rawName)}" class="w-full text-left px-4 py-2.5 sm:py-3 rounded-2xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors truncate">
                        ${escapeAttr(displayName)}
                    </button>
                </li>
            `;
        }).join('');
    }

    function renderListByType(type, query = '') {
        const config = dropdownConfig[type];
        if (!config) return;

        const data = config.getData();
        renderList(type, data, config.idKey, config.nameKey, query);
    }

    function filterDropdown(type, query) {
        if (!dropdownConfig[type]) return;

        if (searchDebounceTimers[type]) {
            clearTimeout(searchDebounceTimers[type]);
        }

        const normalizedQuery = typeof query === 'string' ? query : '';
        searchDebounceTimers[type] = setTimeout(() => {
            renderListByType(type, normalizedQuery);
            searchDebounceTimers[type] = null;
        }, 90);
    }

    function toggleDropdown(type) {
        if (type === 'country' && onBeforeCountryOpen?.()) {
            closeAllDropdowns();
            return;
        }

        closeAllDropdowns(type);

        const btn = getEl(`btn-${type}`);
        if (btn.disabled) return;

        const dropdown = getEl(`dropdown-${type}`);
        const icon = getEl(`icon-${type}`);
        const search = getEl(`search-${type}`);

        dropdown.classList.toggle('hidden');
        icon.classList.toggle('rotate-180');

        if (!dropdown.classList.contains('hidden')) {
            const field = getEl(`field-${type}`);
            if (field) field.classList.add('z-40');
            search.value = '';
            renderListByType(type);
            applyDropdownLayout(type);
            setTimeout(() => search.focus(), 100);
        } else {
            closeDropdown(type);
        }
    }

    function selectItem(type, id, name) {
        if (searchDebounceTimers[type]) {
            clearTimeout(searchDebounceTimers[type]);
            searchDebounceTimers[type] = null;
        }

        getEl(`text-${type}`).innerText = formatName ? formatName(name) : name;
        closeDropdown(type);
        onSelect(type, id, name);
    }

    function prepareSearchIndex(data, nameKey) {
        data.forEach((item) => {
            const sourceName = item?.[nameKey] ?? '';
            if (item.__searchSource === sourceName && item.__searchName) {
                return;
            }

            item.__searchSource = sourceName;
            item.__searchName = sourceName.toLocaleLowerCase('tr-TR');
        });
    }

    return {
        applyDropdownLayout,
        closeAllDropdowns,
        filterDropdown,
        prepareSearchIndex,
        selectItem,
        toggleDropdown
    };
}
