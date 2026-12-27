// Modul Komponen Antarmuka: Loading State, Empty State, dan Error State
// Hardening Aksesibilitas ARIA Live Regions (WCAG 2.1 AA — Pertemuan 14)

export const renderLoadingState = (container, message = 'Memuat data dari server MyTani...') => {
    if (!container) return;
    container.innerHTML = `
        <div class="state-box loading-state" role="status" aria-live="polite">
            <div class="spinner" aria-hidden="true"></div>
            <p class="state-title">${message}</p>
            <p class="state-desc">Menghubungi REST API Backend Flask (Port 5000)</p>
        </div>
    `;
};

export const renderEmptyState = (container, searchQuery = '', onResetCallback = null) => {
    if (!container) return;
    const desc = searchQuery
        ? `Tidak ditemukan data dengan kata kunci "<strong>${searchQuery}</strong>".`
        : 'Belum ada data yang tersimpan di dalam database.';

    container.innerHTML = `
        <div class="state-box empty-state" role="status" aria-live="polite">
            <div class="state-icon" aria-hidden="true">📭</div>
            <p class="state-title">Data Kosong (Empty State)</p>
            <p class="state-desc">${desc}</p>
            ${
                searchQuery
                    ? '<button type="button" class="btn-secondary-state btn-empty-reset">Reset Pencarian</button>'
                    : ''
            }
        </div>
    `;

    if (searchQuery && typeof onResetCallback === 'function') {
        const resetBtn = container.querySelector('.btn-empty-reset');
        if (resetBtn) resetBtn.addEventListener('click', onResetCallback);
    }
};

export const renderErrorState = (container, errorMessage, onRetryCallback) => {
    if (!container) return;
    container.innerHTML = `
        <div class="state-box error-state" role="alert" aria-live="assertive">
            <div class="state-icon" aria-hidden="true">⚠️</div>
            <p class="state-title">Gagal Mengambil Data dari Server!</p>
            <p class="state-desc">${errorMessage}</p>
            <button type="button" class="btn-retry"><span aria-hidden="true">🔄</span> Coba Lagi (Retry)</button>
        </div>
    `;

    const retryBtn = container.querySelector('.btn-retry');
    if (retryBtn && typeof onRetryCallback === 'function') {
        retryBtn.addEventListener('click', onRetryCallback);
    }
};