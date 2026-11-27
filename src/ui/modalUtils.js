let scrollLockCount = 0;
let scrollYBeforeModal = 0;

export function lockBodyScroll() {
    if (scrollLockCount === 0) {
        scrollYBeforeModal = window.scrollY || window.pageYOffset || 0;
        document.documentElement.classList.add('modal-open');
        document.body.classList.add('modal-open');
        document.body.style.position = 'fixed';
        document.body.style.top = `-${scrollYBeforeModal}px`;
        document.body.style.left = '0';
        document.body.style.right = '0';
        document.body.style.width = '100%';
        document.body.style.overflow = 'hidden';
    }
    scrollLockCount += 1;
}

export function unlockBodyScroll() {
    if (scrollLockCount <= 0) {
        scrollLockCount = 0;
        return;
    }

    scrollLockCount -= 1;
    if (scrollLockCount === 0) {
        document.documentElement.classList.remove('modal-open');
        document.body.classList.remove('modal-open');
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.left = '';
        document.body.style.right = '';
        document.body.style.width = '';
        document.body.style.overflow = '';
        window.scrollTo(0, scrollYBeforeModal);
        scrollYBeforeModal = 0;
    }
}

export function getFocusableElements(container) {
    if (!container) return [];

    return Array.from(
        container.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter((el) => !el.disabled && !el.getAttribute('aria-hidden') && el.offsetParent !== null);
}

export function trapFocusKeydown(e, modal) {
    if (e.key !== 'Tab') return;

    const focusableEls = getFocusableElements(modal);
    if (focusableEls.length === 0) return;

    const firstEl = focusableEls[0];
    const lastEl = focusableEls[focusableEls.length - 1];

    if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
    } else if (!e.shiftKey && (document.activeElement === lastEl || !modal.contains(document.activeElement))) {
        e.preventDefault();
        firstEl.focus();
    }
}

export function focusDialog(dialog) {
    if (!dialog) return;
    setTimeout(() => {
        dialog.focus({ preventScroll: true });
    }, 0);
}
