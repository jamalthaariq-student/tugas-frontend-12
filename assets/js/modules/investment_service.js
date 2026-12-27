import { fetchLands } from './land_service.js';
import { apiRequest, getCurrentUser } from './api_service.js';
import { renderLoadingState, renderErrorState } from './state_ui.js';

function formatRupiah(value) {
    return `Rp ${Number(value || 0).toLocaleString('id-ID')}`;
}

function formatDate(isoString) {
    if (!isoString) return '-';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

function formatWhatsAppNumber(raw = '') {
    let digits = String(raw).replace(/\D/g, '');
    if (digits.startsWith('0')) {
        digits = '62' + digits.slice(1);
    } else if (digits.startsWith('8')) {
        digits = '62' + digits;
    }
    return digits;
}

function buildWhatsAppUrl(inv) {
    const waNumber = formatWhatsAppNumber(inv.investor_phone || '');
    const message = [
        `Halo ${inv.investor_name || 'Investor'},`,
        `Pengajuan investasi Anda pada lahan *${inv.land_name || '-'}* sebesar *${formatRupiah(inv.amount)}* telah *DISETUJUI* oleh pemilik lahan MyTani.`,
        `Mari kita lanjutkan koordinasi terkait proses penanaman dan kemitraan. Terima kasih!`
    ].join('\n\n');

    return `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
}

async function fetchInvestmentsFromApi({ page = 1, perPage = 100, status = '' } = {}) {
    const params = new URLSearchParams({
        page: String(page),
        per_page: String(perPage)
    });
    if (status) params.set('status', status);

    const res = await apiRequest(`/investments?${params.toString()}`);
    return {
        data: Array.isArray(res.data) ? res.data : [],
        pagination: res.pagination || null
    };
}

function renderSummary(list) {
    const totalAmount = list.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const totalCount = list.length;
    const plantingCount = list.filter(item =>
        String(item.status || '').toLowerCase() === 'disetujui'
    ).length;

    const totalAmountEl = document.getElementById('investor-total-amount');
    const totalCountEl = document.getElementById('investor-total-count');
    const plantingCountEl = document.getElementById('investor-planting-count');

    if (totalAmountEl) totalAmountEl.textContent = formatRupiah(totalAmount);
    if (totalCountEl) totalCountEl.textContent = `${totalCount} Transaksi`;
    if (plantingCountEl) plantingCountEl.textContent = `${plantingCount} Lahan`;
}

function renderPortfolio(list) {
    renderSummary(list);

    const tbody = document.getElementById('investor-portfolio-tbody');
    if (!tbody) return;

    if (!list.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align:center; padding: 24px;">
                    Belum ada investasi. Pilih lahan di bawah untuk mulai mendanai.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = list.map(inv => {
        const isApproved = String(inv.status || '').toLowerCase() === 'disetujui';
        return `
            <tr>
                <td>${inv.land_name || '-'}</td>
                <td>${formatRupiah(inv.amount)}</td>
                <td>${formatDate(inv.created_at)}</td>
                <td>
                    <span class="badge ${isApproved ? 'badge-aktif' : 'badge-warning'}">
                        ${inv.status || 'Menunggu'}
                    </span>
                </td>
                <td>${inv.commodity || (isApproved ? 'Siap Ditanami' : 'Menunggu Persetujuan')}</td>
            </tr>
        `;
    }).join('');
}

function renderInvestorLands(lands, investedIds, container, onInvestClick) {
    if (!lands.length) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column:1 / -1;">
                <p>Lahan tidak ditemukan. Coba kata kunci atau filter lain.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = lands.map(land => {
        const id = Number(land.id);
        const name = land.land_name || land.landName || land.name || 'Lahan Pertanian';
        const location = land.location || '-';
        const area = land.area_size ?? land.areaSize ?? land.area_hectares ?? 0;
        const soil = land.soil_type || land.soilType || '-';
        const isInvested = investedIds.has(id);

        return `
            <article class="land-card investor-land-card">
                <div class="public-land-top">
                    <h3>${name}</h3>
                    <span class="badge ${isInvested ? 'badge-aktif' : 'badge-warning'}">
                        ${isInvested ? 'Aktif' : 'Nonaktif'}
                    </span>
                </div>
                <div class="public-land-meta">
                    <span>📍 ${location}</span>
                    <span>📐 ${area} Ha • Tanah ${soil}</span>
                </div>
                <button
                    type="button"
                    class="btn ${isInvested ? 'btn-tonal' : 'btn-success'} btn-block btn-open-invest"
                    data-id="${id}"
                    data-name="${name}">
                    ${isInvested ? 'Tambah Investasi' : 'Investasi Lahan Ini'}
                </button>
            </article>
        `;
    }).join('');

    container.querySelectorAll('.btn-open-invest').forEach(btn => {
        btn.addEventListener('click', () => {
            onInvestClick(btn.dataset.id, btn.dataset.name);
        });
    });
}

// ==========================================
// INISIALISASI HALAMAN INVESTOR (investor.html)
// ==========================================
export async function initInvestorPage() {
    const container = document.getElementById('investor-lands-container');
    if (!container) return;

    const currentUser = getCurrentUser() || {};
    const searchInput = document.getElementById('investor-search-input');
    const perPageSelect = document.getElementById('investor-per-page-select');
    const resetBtn = document.getElementById('btn-inv-reset');
    const filterButtons = document.querySelectorAll('.btn-inv-filter');

    const pageInfo = document.getElementById('investor-pagination-info');
    const btnPrev = document.getElementById('btn-inv-prev');
    const btnNext = document.getElementById('btn-inv-next');

    const modal = document.getElementById('invest-modal');
    const modalLandLabel = document.getElementById('invest-modal-land');
    const form = document.getElementById('invest-form');
    const landIdInput = document.getElementById('invest-land-id');
    const amountInput = document.getElementById('invest-amount');
    const notesInput = document.getElementById('invest-notes');
    const feedback = document.getElementById('invest-form-feedback');
    const cancelBtn = document.getElementById('btn-cancel-invest');

    let keyword = '';
    let activeFilter = 'Semua';
    let currentPage = 1;
    let perPage = perPageSelect ? Number(perPageSelect.value) || 5 : 5;
    let totalPages = 1;
    let totalItems = 0;
    let allLands = [];
    let myInvestments = [];
    let investedIds = new Set();

    const updatePaginationUI = () => {
        if (pageInfo) {
            pageInfo.textContent = `Halaman ${currentPage} dari ${totalPages || 1} (Total: ${totalItems} item)`;
        }
        if (btnPrev) btnPrev.disabled = currentPage <= 1;
        if (btnNext) btnNext.disabled = currentPage >= totalPages;
    };

    let previousInvestFocusEl = null;

    const handleInvestEscapeKey = (e) => {
        if (e.key === 'Escape') closeModal();
    };

    const openModal = (landId, landName) => {
        previousInvestFocusEl = document.activeElement;
        if (landIdInput) landIdInput.value = landId;
        if (modalLandLabel) modalLandLabel.textContent = `Lahan tujuan: ${landName}`;
        if (feedback) {
            feedback.style.display = 'none';
            feedback.textContent = '';
        }
        if (modal) {
            modal.classList.add('open');
            modal.style.display = 'flex';
            modal.setAttribute('aria-hidden', 'false');
        }
        document.addEventListener('keydown', handleInvestEscapeKey);
        setTimeout(() => amountInput?.focus(), 50);
    };

    const closeModal = () => {
        if (modal) {
            modal.classList.remove('open');
            modal.style.display = 'none';
            modal.setAttribute('aria-hidden', 'true');
        }
        document.removeEventListener('keydown', handleInvestEscapeKey);
        if (form) form.reset();
        if (previousInvestFocusEl && typeof previousInvestFocusEl.focus === 'function') {
            previousInvestFocusEl.focus();
        }
    };

    const applyFiltersAndRender = () => {
        const filtered = allLands.filter(land => {
            const isInvested = investedIds.has(Number(land.id));
            if (activeFilter === 'Aktif') return isInvested;
            if (activeFilter === 'Nonaktif') return !isInvested;
            return true;
        });
        renderInvestorLands(filtered, investedIds, container, openModal);
        updatePaginationUI();
    };

    const refreshPortfolio = async () => {
        try {
            const res = await fetchInvestmentsFromApi({ page: 1, perPage: 100 });
            myInvestments = res.data;
            investedIds = new Set(myInvestments.map(inv => Number(inv.land_id)));
            renderPortfolio(myInvestments);
            applyFiltersAndRender();
        } catch (err) {
            console.error('Gagal memuat portofolio investasi:', err);
        }
    };

    const loadLands = async () => {
        renderLoadingState(container, 'Memuat daftar lahan dari database...');
        try {
            const res = await fetchLands({
                page: currentPage,
                perPage: perPage,
                search: keyword,
                status: 'Semua'
            });
            allLands = Array.isArray(res.data) ? res.data : [];

            const meta = res.pagination;
            if (meta) {
                currentPage = meta.current_page || currentPage;
                totalPages = meta.total_pages || 1;
                totalItems = meta.total_items ?? allLands.length;
            } else {
                totalPages = 1;
                totalItems = allLands.length;
            }

            applyFiltersAndRender();
        } catch (err) {
            renderErrorState(container, err.message || 'Gagal memuat lahan.', loadLands);
        }
    };

    if (perPageSelect) {
        perPageSelect.addEventListener('change', (e) => {
            perPage = Number(e.target.value) || 5;
            currentPage = 1;
            loadLands();
        });
    }

    if (btnPrev) {
        btnPrev.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                loadLands();
            }
        });
    }

    if (btnNext) {
        btnNext.addEventListener('click', () => {
            if (currentPage < totalPages) {
                currentPage++;
                loadLands();
            }
        });
    }

    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeFilter = btn.dataset.filter || 'Semua';
            applyFiltersAndRender();
        });
    });

    if (searchInput) {
        let timer;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                keyword = e.target.value.trim();
                currentPage = 1;
                loadLands();
            }, 350);
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            keyword = '';
            activeFilter = 'Semua';
            currentPage = 1;
            perPage = 5;
            if (searchInput) searchInput.value = '';
            if (perPageSelect) perPageSelect.value = '5';
            filterButtons.forEach((b, idx) => b.classList.toggle('active', idx === 0));
            loadLands();
        });
    }

    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
    }

    if (form) {
        const submitBtn = form.querySelector('button[type="submit"]');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const amount = Number(amountInput.value);
            if (!amount || amount < 100000) {
                if (feedback) {
                    feedback.textContent = 'Minimal nominal investasi adalah Rp 100.000.';
                    feedback.className = 'feedback-msg error';
                    feedback.style.display = 'block';
                }
                return;
            }

            const payload = {
                land_id: Number(landIdInput.value),
                amount,
                notes: notesInput ? notesInput.value.trim() : ''
            };

            if (submitBtn) submitBtn.disabled = true;
            try {
                await apiRequest('/investments', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });

                if (feedback) {
                    feedback.textContent = currentUser.phone
                        ? 'Pengajuan investasi berhasil dikirim!'
                        : 'Pengajuan terkirim! Lengkapi nomor WhatsApp di Profil agar mudah dihubungi admin.';
                    feedback.className = 'feedback-msg success';
                    feedback.style.display = 'block';
                }

                await refreshPortfolio();
                setTimeout(closeModal, 900);
            } catch (err) {
                if (feedback) {
                    feedback.textContent = err.message || 'Gagal mengirim pengajuan investasi.';
                    feedback.className = 'feedback-msg error';
                    feedback.style.display = 'block';
                }
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    }

    await Promise.all([refreshPortfolio(), loadLands()]);
}

// ==========================================
// INISIALISASI HALAMAN ADMIN (investments.html)
// ==========================================
export async function initAdminInvestmentsPage() {
    const tbody = document.getElementById('admin-investments-tbody');
    if (!tbody) return;

    const loadAndRender = async () => {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center; padding: 24px;">
                    Memuat data pengajuan investasi dari server...
                </td>
            </tr>
        `;

        try {
            const { data: list } = await fetchInvestmentsFromApi({ page: 1, perPage: 100 });

            if (!list.length) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="7" style="text-align:center; padding: 24px;">
                            Belum ada pengajuan investasi yang masuk.
                        </td>
                    </tr>
                `;
                return;
            }

            tbody.innerHTML = list.map(inv => {
                const isApproved = String(inv.status || '').toLowerCase() === 'disetujui';
                const hasPhone = Boolean(formatWhatsAppNumber(inv.investor_phone || ''));

                return `
                    <tr>
                        <td>${inv.investor_name || '-'}</td>
                        <td>${inv.investor_phone || 'Belum ada nomor'}</td>
                        <td>${inv.land_name || '-'}</td>
                        <td>${formatRupiah(inv.amount)}</td>
                        <td>${inv.notes || '-'}</td>
                        <td>
                            <span class="badge ${isApproved ? 'badge-aktif' : 'badge-warning'}">
                                ${inv.status || 'Menunggu'}
                            </span>
                        </td>
                        <td>
                            <button
                                type="button"
                                class="btn ${isApproved ? 'btn-tonal' : 'btn-success'} btn-acc-wa"
                                data-id="${inv.id}"
                                data-approved="${isApproved}"
                                ${isApproved && !hasPhone ? 'disabled title="Nomor WhatsApp belum diisi investor"' : ''}>
                                ${isApproved ? 'Hubungi WA' : 'ACC'}
                            </button>
                        </td>
                    </tr>
                `;
            }).join('');

            tbody.querySelectorAll('.btn-acc-wa').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const invId = Number(btn.dataset.id);
                    const isAlreadyApproved = btn.dataset.approved === 'true';
                    const inv = list.find(item => Number(item.id) === invId);
                    if (!inv) return;

                    if (isAlreadyApproved) {
                        window.open(buildWhatsAppUrl(inv), '_blank', 'noopener,noreferrer');
                        return;
                    }

                    btn.disabled = true;
                    btn.textContent = 'Memproses...';
                    try {
                        await apiRequest(`/investments/${invId}/approve`, {
                            method: 'PATCH'
                        });
                        await loadAndRender();
                    } catch (err) {
                        alert(err.message || 'Gagal menyetujui pengajuan investasi.');
                        btn.disabled = false;
                        btn.textContent = 'ACC';
                    }
                });
            });
        } catch (err) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align:center; padding: 24px; color: #b3261e;">
                        ${err.message || 'Gagal memuat data investasi.'}
                    </td>
                </tr>
            `;
        }
    };

    await loadAndRender();
}