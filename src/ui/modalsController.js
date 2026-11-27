import { getReligiousDayYears, getUpcomingReligiousDays } from '../core/religiousDays';
import { hijriMonthMap } from '../constants/prayerMeta';
import { formatDateKey } from '../utils/time';
import { focusDialog, lockBodyScroll, trapFocusKeydown, unlockBodyScroll } from './modalUtils';

export function createModalsController({ getEl, renderIcons, t, currentLang, onBeforeOpen }) {
    let currentPrayerData = null;
    let selectedReligiousFilter = 'upcoming';
    let lastFocusedMonthly = null;
    let lastFocusedReligious = null;
    let filtersDelegated = false;

    function setPrayerData(data) {
        currentPrayerData = data;
    }

    function toggleMonthlyModal(show) {
        const modal = getEl('monthly-modal');
        const dialog = getEl('monthly-dialog');
        if (!modal) return;

        const isHidden = modal.classList.contains('hidden');
        const shouldShow = show !== undefined ? Boolean(show) : isHidden;

        if (shouldShow === !isHidden) {
            return;
        }

        if (shouldShow) {
            onBeforeOpen?.('monthly');
            lastFocusedMonthly = document.activeElement;
            renderMonthlyTable();
            modal.classList.remove('hidden');
            modal.setAttribute('aria-hidden', 'false');
            lockBodyScroll();
            focusDialog(dialog);
        } else {
            modal.classList.add('hidden');
            modal.setAttribute('aria-hidden', 'true');
            unlockBodyScroll();
            if (lastFocusedMonthly && typeof lastFocusedMonthly.focus === 'function') {
                lastFocusedMonthly.focus();
                lastFocusedMonthly = null;
            }
        }
    }

    function renderMonthlyTable() {
        const container = getEl('monthly-table-body');
        const tableHead = getEl('monthly-table-head');
        if (!container) return;

        if (!currentPrayerData || currentPrayerData.length === 0) {
            if (tableHead) tableHead.classList.add('hidden');
            container.innerHTML = `
                <tr>
                    <td colspan="7" class="py-12 px-4 text-center">
                        <div class="flex flex-col items-center justify-center gap-3">
                            <div class="w-12 h-12 rounded-full bg-blue-50 dark:bg-slate-800 flex items-center justify-center text-blue-600 dark:text-blue-400">
                                <i data-lucide="map-pin" class="w-6 h-6"></i>
                            </div>
                            <p class="text-sm font-medium text-slate-700 dark:text-slate-300">
                                ${t('locNotSelectedMonthly')}
                            </p>
                            <button type="button" onclick="window.toggleMonthlyModal(false); window.toggleSettings(true);" class="mt-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-md transition-all">
                                ${t('openSettings')}
                            </button>
                        </div>
                    </td>
                </tr>
            `;
            renderIcons();
            return;
        }

        if (tableHead) tableHead.classList.remove('hidden');
        container.innerHTML = '';

        const todayStr = formatDateKey(new Date());
        const fragment = document.createDocumentFragment();
        let todayRowEl = null;

        currentPrayerData.forEach((dayData) => {
            const tr = document.createElement('tr');
            const isToday = dayData.MiladiTarihKisa === todayStr;

            tr.className = isToday
                ? 'monthly-today-row bg-blue-50/80 dark:bg-blue-900/40 font-bold'
                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800/60';

            const dateParts = (dayData.MiladiTarihKisa || '').split('.');
            const compactDateHtml = dateParts.length === 3
                ? `${dateParts[0]}.${dateParts[1]}<span class="hidden sm:inline">.${dateParts[2]}</span>`
                : dayData.MiladiTarihKisa;

            const todayBadgeHtml = isToday
                ? `<span class="ml-1 inline-block px-1.5 py-0.5 text-[9px] font-bold uppercase rounded bg-blue-600 text-white align-middle">${t('today')}</span>`
                : '';

            tr.innerHTML = `
                <td class="py-2.5 pl-2.5 pr-1 sm:py-3 sm:px-4 text-[11px] sm:text-sm text-slate-800 dark:text-slate-200 whitespace-nowrap">
                    <div class="font-medium">${compactDateHtml}${todayBadgeHtml}</div>
                    <div class="tiny-text text-slate-400 font-normal">${dayData.HicriTarihKisa || ''}</div>
                </td>
                <td class="py-2.5 px-1 sm:py-3 sm:px-3 text-[11px] sm:text-sm time-display text-slate-700 dark:text-slate-300 whitespace-nowrap">${dayData.Imsak}</td>
                <td class="py-2.5 px-1 sm:py-3 sm:px-3 text-[11px] sm:text-sm time-display text-slate-700 dark:text-slate-300 whitespace-nowrap">${dayData.Gunes}</td>
                <td class="py-2.5 px-1 sm:py-3 sm:px-3 text-[11px] sm:text-sm time-display text-slate-700 dark:text-slate-300 whitespace-nowrap">${dayData.Ogle}</td>
                <td class="py-2.5 px-1 sm:py-3 sm:px-3 text-[11px] sm:text-sm time-display text-slate-700 dark:text-slate-300 whitespace-nowrap">${dayData.Ikindi}</td>
                <td class="py-2.5 px-1 sm:py-3 sm:px-3 text-[11px] sm:text-sm time-display text-slate-700 dark:text-slate-300 whitespace-nowrap">${dayData.Aksam}</td>
                <td class="py-2.5 pl-1 pr-2 sm:py-3 sm:px-3 text-[11px] sm:text-sm time-display text-slate-700 dark:text-slate-300 whitespace-nowrap">${dayData.Yatsi || dayData.Yatsı || ''}</td>
            `;

            if (isToday) {
                todayRowEl = tr;
            }

            fragment.appendChild(tr);
        });

        container.appendChild(fragment);

        if (todayRowEl) {
            requestAnimationFrame(() => {
                todayRowEl.scrollIntoView({ block: 'center', behavior: 'instant' });
            });
        }
    }

    function toggleReligiousDaysModal(show) {
        const modal = getEl('religious-days-modal');
        const dialog = getEl('religious-dialog');
        if (!modal) return;

        const isHidden = modal.classList.contains('hidden');
        const shouldShow = show !== undefined ? Boolean(show) : isHidden;

        if (shouldShow === !isHidden) {
            return;
        }

        if (shouldShow) {
            onBeforeOpen?.('religious');
            lastFocusedReligious = document.activeElement;
            renderReligiousYearFilters();
            renderReligiousDaysList();
            modal.classList.remove('hidden');
            modal.setAttribute('aria-hidden', 'false');
            lockBodyScroll();
            focusDialog(dialog);
        } else {
            modal.classList.add('hidden');
            modal.setAttribute('aria-hidden', 'true');
            unlockBodyScroll();
            if (lastFocusedReligious && typeof lastFocusedReligious.focus === 'function') {
                lastFocusedReligious.focus();
                lastFocusedReligious = null;
            }
        }
    }

    function renderReligiousYearFilters() {
        const filterWrap = getEl('religious-year-filters');
        if (!filterWrap) return;

        if (!filtersDelegated) {
            filterWrap.addEventListener('click', (e) => {
                const btn = e.target.closest('button[data-filter]');
                if (!btn) return;
                selectedReligiousFilter = btn.dataset.filter;
                renderReligiousYearFilters();
                renderReligiousDaysList();
            });
            filtersDelegated = true;
        }

        const years = getReligiousDayYears();
        const options = [
            { value: 'upcoming', label: t('upcomingFilter') },
            ...years.map((y) => ({ value: String(y), label: String(y) }))
        ];

        filterWrap.innerHTML = options.map((opt) => {
            const isActive = selectedReligiousFilter === opt.value;
            const cls = isActive
                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent hover:bg-slate-200 dark:hover:bg-slate-700';
            return `<button type="button" data-filter="${opt.value}" class="px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors whitespace-nowrap flex-shrink-0 ${cls}">${opt.label}</button>`;
        }).join('');
    }

    function renderReligiousDaysList() {
        const container = getEl('religious-days-list');
        if (!container) return;

        container.innerHTML = '';

        const days = getUpcomingReligiousDays(new Date(), selectedReligiousFilter);
        const lang = currentLang() || 'tr';
        const fragment = document.createDocumentFragment();

        const hasMultipleYears = selectedReligiousFilter === 'upcoming' && new Set(days.map((d) => d.year)).size > 1;
        let lastYear = null;

        days.forEach((item) => {
            if (hasMultipleYears && item.year !== lastYear) {
                const yearHeader = document.createElement('div');
                yearHeader.className = 'text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 pt-1 px-1';
                yearHeader.textContent = String(item.year);
                fragment.appendChild(yearHeader);
                lastYear = item.year;
            }

            const card = document.createElement('div');
            const isToday = item.isToday;
            const isPast = item.isPast;

            const [year, month, day] = item.dateStr.split('-').map(Number);
            const formattedDate = new Date(year, month - 1, day).toLocaleDateString(
                lang === 'tr' ? 'tr-TR' : 'en-US',
                { day: 'numeric', month: 'long', year: 'numeric' }
            );

            let hijriStr = item.hijri;
            if (lang === 'en') {
                for (const [tr, en] of Object.entries(hijriMonthMap)) {
                    if (hijriStr.includes(tr)) {
                        hijriStr = hijriStr.replace(tr, en);
                        break;
                    }
                }
            }

            let badgeHtml = '';
            if (isToday) {
                badgeHtml = `<span class="px-2.5 py-1 text-[10px] font-bold uppercase rounded-full bg-blue-600 text-white shadow-sm">${t('today')}</span>`;
            } else if (isPast) {
                badgeHtml = `<span class="px-2.5 py-1 text-[10px] font-medium uppercase rounded-full bg-slate-200 dark:bg-slate-700 text-slate-500 opacity-60">${t('past')}</span>`;
            } else {
                badgeHtml = `<span class="px-2.5 py-1 text-[10px] font-semibold rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">${t('daysLeft').replace('{n}', item.daysLeft)}</span>`;
            }

            card.className = `p-4 sm:p-5 rounded-2xl sm:rounded-3xl border flex items-center justify-between gap-3 transition-all ${
                isToday
                    ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700 shadow-sm'
                    : isPast
                    ? 'bg-slate-50/40 dark:bg-slate-900/40 border-slate-200/50 dark:border-slate-800/50 opacity-60'
                    : 'bg-white dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/80 shadow-sm hover:shadow'
            }`;

            card.innerHTML = `
                <div class="min-w-0">
                    <h4 class="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 truncate">${item.name[lang] || item.name.tr}</h4>
                    <p class="tiny-text sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">${formattedDate} &bull; ${hijriStr}</p>
                </div>
                <div class="flex-shrink-0 text-right">
                    ${badgeHtml}
                </div>
            `;

            fragment.appendChild(card);
        });

        container.appendChild(fragment);
        container.scrollTop = 0;
    }

    function refreshOpenModals() {
        const monthlyModal = getEl('monthly-modal');
        if (monthlyModal && !monthlyModal.classList.contains('hidden')) {
            renderMonthlyTable();
        }
        const religiousModal = getEl('religious-days-modal');
        if (religiousModal && !religiousModal.classList.contains('hidden')) {
            renderReligiousYearFilters();
            renderReligiousDaysList();
        }
    }

    function bindEvents() {
        ['monthly-modal', 'religious-days-modal'].forEach((modalId) => {
            const modal = getEl(modalId);
            if (modal) {
                modal.addEventListener('click', (e) => {
                    if (e.target === modal) {
                        if (modalId === 'monthly-modal') toggleMonthlyModal(false);
                        else toggleReligiousDaysModal(false);
                    }
                });
            }
        });

        document.addEventListener('keydown', (e) => {
            const monthlyModal = getEl('monthly-modal');
            if (monthlyModal && !monthlyModal.classList.contains('hidden')) {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    toggleMonthlyModal(false);
                    return;
                }
                trapFocusKeydown(e, monthlyModal);
                return;
            }

            const religiousModal = getEl('religious-days-modal');
            if (religiousModal && !religiousModal.classList.contains('hidden')) {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    toggleReligiousDaysModal(false);
                    return;
                }
                trapFocusKeydown(e, religiousModal);
            }
        });
    }

    return {
        bindEvents,
        refreshOpenModals,
        setPrayerData,
        toggleMonthlyModal,
        toggleReligiousDaysModal
    };
}
