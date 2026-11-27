import { focusDialog, lockBodyScroll, trapFocusKeydown, unlockBodyScroll } from './modalUtils';

export function createSettingsModalController({ getEl, onBeforeOpen, onAfterClose }) {
    let lastFocusedElement = null;

    function toggleSettings(show) {
        const modal = getEl('settings-modal');
        const dialog = getEl('settings-dialog');
        if (!modal) return;

        const isHidden = modal.classList.contains('hidden');
        const shouldOpen = show !== undefined ? Boolean(show) : isHidden;

        if (shouldOpen === !isHidden) {
            return;
        }

        if (shouldOpen) {
            onBeforeOpen?.('settings');
            lastFocusedElement = document.activeElement;
            modal.classList.remove('hidden');
            modal.setAttribute('aria-hidden', 'false');
            lockBodyScroll();
            focusDialog(dialog);
            return;
        }

        onAfterClose?.();
        modal.classList.add('hidden');
        modal.setAttribute('aria-hidden', 'true');
        unlockBodyScroll();

        if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
            lastFocusedElement.focus();
            lastFocusedElement = null;
        }
    }

    function bindKeydown() {
        document.addEventListener('keydown', (e) => {
            const modal = getEl('settings-modal');
            if (!modal || modal.classList.contains('hidden')) return;

            if (e.key === 'Escape') {
                e.preventDefault();
                toggleSettings(false);
                return;
            }

            trapFocusKeydown(e, modal);
        });
    }

    return {
        bindKeydown,
        toggleSettings
    };
}
