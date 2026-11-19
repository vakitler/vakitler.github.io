import { getUpcomingReligiousDays } from '../core/religiousDays';
import { hijriMonthMap } from '../constants/prayerMeta';
import { formatDateKey } from '../utils/time';

export function createModalsController({ getEl, renderIcons, t, currentLang }) {
    let currentPrayerData = null;

    function setPrayerData(data) {
        currentPrayerData = data;
    }

    function toggleMonthlyModal(show) {
        const modal = getEl('monthly-modal');
        if (!modal) return;

        const isHidden = modal.classList.contains('hidden');
        const shouldShow = show !== undefined ? show : isHidden;

        if (shouldShow) {
            renderMonthlyTable();
            modal.classList.remove('hidden');
            modal.setAttribute('aria-hidden', 'false');
            document.body.classList.add('modal-open');
        } else {
            modal.classList.add('hidden');
            modal.setAttribute('aria-hidden', 'true');
            document.body.classList.remove('modal-open');
        }
    }

    function renderMonthlyTable() {
        const container = getEl('monthly-table-body');
        if (!container) return;

        if (!currentPrayerData || currentPrayerData.length === 0) {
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
                            <button type="button" onclick="window.toggleMonthlyModal(false); window.toggleSettings();" class="mt-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-md transition-all">
                                ${t('openSettings')}
                            </button>
                        </div>
                    </td>
                </tr>
            `;
            renderIcons();
            return;
        }

        container.innerHTML = '';

        const todayStr = formatDateKey(new Date());

        const fragment = document.createDocumentFragment();

        currentPrayerData.forEach((dayData) => {
            const tr = document.createElement('tr');
            const isToday = dayData.MiladiTarihKisa === todayStr;

            tr.className = isToday
                ? 'bg-blue-50/80 dark:bg-blue-900/40 font-bold border-l-4 border-blue-600 dark:border-blue-400'
                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800/60';

            tr.innerHTML = `
                <td class="py-3 px-3 sm:px-4 text-xs sm:text-sm text-slate-800 dark:text-slate-200">
                    <div class="font-medium">${dayData.MiladiTarihKisa}</div>
                    <div class="tiny-text text-slate-400 font-normal">${dayData.HicriTarihKisa || ''}</div>
                </td>
                <td class="py-3 px-2 sm:px-3 text-xs sm:text-sm time-display text-slate-700 dark:text-slate-300">${dayData.Imsak}</td>
                <td class="py-3 px-2 sm:px-3 text-xs sm:text-sm time-display text-slate-700 dark:text-slate-300">${dayData.Gunes}</td>
                <td class="py-3 px-2 sm:px-3 text-xs sm:text-sm time-display text-slate-700 dark:text-slate-300">${dayData.Ogle}</td>
                <td class="py-3 px-2 sm:px-3 text-xs sm:text-sm time-display text-slate-700 dark:text-slate-300">${dayData.Ikindi}</td>
                <td class="py-3 px-2 sm:px-3 text-xs sm:text-sm time-display text-slate-700 dark:text-slate-300">${dayData.Aksam}</td>
                <td class="py-3 px-2 sm:px-3 text-xs sm:text-sm time-display text-slate-700 dark:text-slate-300">${dayData.Yatsi || dayData.Yatsı || ''}</td>
            `;

            fragment.appendChild(tr);
        });

        container.appendChild(fragment);
    }

    function toggleReligiousDaysModal(show) {
        const modal = getEl('religious-days-modal');
        if (!modal) return;

        const isHidden = modal.classList.contains('hidden');
        const shouldShow = show !== undefined ? show : isHidden;

        if (shouldShow) {
            renderReligiousDaysList();
            modal.classList.remove('hidden');
            modal.setAttribute('aria-hidden', 'false');
            document.body.classList.add('modal-open');
        } else {
            modal.classList.add('hidden');
            modal.setAttribute('aria-hidden', 'true');
            document.body.classList.remove('modal-open');
        }
    }

    function renderReligiousDaysList() {
        const container = getEl('religious-days-list');
        if (!container) return;

        container.innerHTML = '';

        const days = getUpcomingReligiousDays();
        const lang = currentLang() || 'tr';
        const fragment = document.createDocumentFragment();

        days.forEach((item) => {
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
    }

    function bindEvents() {
        // Close on backdrop click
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

        // Close on Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const monthlyModal = getEl('monthly-modal');
                if (monthlyModal && !monthlyModal.classList.contains('hidden')) {
                    toggleMonthlyModal(false);
                    return;
                }
                const religiousModal = getEl('religious-days-modal');
                if (religiousModal && !religiousModal.classList.contains('hidden')) {
                    toggleReligiousDaysModal(false);
                }
            }
        });
    }

    return {
        bindEvents,
        setPrayerData,
        toggleMonthlyModal,
        toggleReligiousDaysModal
    };
}
