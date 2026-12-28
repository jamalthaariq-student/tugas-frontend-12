import { fetchLands, fetchAllLandsReference, addLand, updateLand, getLands } from './modules/land_service.js';
import { fetchPlants, addPlant, updatePlant, addPlantAtomic } from './modules/plant_service.js';
import { renderLandCards, renderMetrics, renderLandsCRUD, renderPlantsCRUD, renderPlantCardsDashboard } from './modules/ui_renderer.js';
import { renderLoadingState, renderErrorState } from './modules/state_ui.js';
import { validateRegisterForm, validateLoginForm } from './modules/validator.js';
import {
    saveLandSearchPreference,
    loadLandSearchPreference,
    saveLandPerPagePreference,
    loadLandPerPagePreference,
    savePlantSearchPreference,
    loadPlantSearchPreference,
    savePlantPerPagePreference,
    loadPlantPerPagePreference,
    validateLandFormClient,
    validatePlantFormClient,
    validateAtomicFormClient,
    debounce
} from './modules/storage_validator.js';
import { getRealtimeDate } from './modules/dateTime_service.js';
import { initLandingPage } from './modules/landing_service.js';
import { initInvestorPage, initAdminInvestmentsPage } from './modules/investment_service.js';
import { apiRequest, getToken, getCurrentUser, isAdmin, saveSession, clearSession } from './modules/api_service.js';

document.addEventListener('DOMContentLoaded', async () => {
    const isLandingPage = Boolean(document.querySelector('#landing-page'));
    const isAuthPage = Boolean(document.querySelector('#login-form') || document.querySelector('#register-form'));

    if (isLandingPage) {
        await initLandingPage();
        return;
    }

    if (!isAuthPage && !getToken()) {
        window.location.href = 'login.html';
        return;
    }

    // PROTEKSI HALAMAN ADMIN-ONLY (RBAC GUARD)
    const isAdminOnlyPage = Boolean(
        document.querySelector('#land-crud-container') ||
        document.querySelector('#plant-crud-container') ||
        document.querySelector('#admin-investments-page')
    );

    if (!isAuthPage && isAdminOnlyPage && !isAdmin()) {
        window.location.href = 'investor.html';
        return;
    }

    const showBannerFeedback = (element, message, isSuccess = false) => {
        if (!element) return;
        element.textContent = message;
        element.className = isSuccess ? 'feedback-msg success' : 'feedback-msg error';
        element.style.display = 'block';
    };

    // SINKRONISASI AKUN & MENU SIDEBAR SESUAI ROLE
    const updateUIUserDisplay = () => {
        const currentUser = getCurrentUser();
        if (!currentUser) return;

        const roleLabel = currentUser.role === 'admin' ? 'Pemilik Lahan' : 'Investor';
        const displayNameElem = document.querySelector('#user-display-name');
        const sidebarNameElem = document.querySelector('#sidebar-user-name');

        if (displayNameElem) displayNameElem.textContent = `${currentUser.username} (${roleLabel})`;
        if (sidebarNameElem) sidebarNameElem.textContent = `${currentUser.username} [${currentUser.role.toUpperCase()}]`;

        const profileNameElem = document.querySelector('#profile-name');
        const profileEmailElem = document.querySelector('#profile-email');
        const profileInfoSubElem = document.querySelector('#profile-info-sub');

        if (profileNameElem) profileNameElem.textContent = currentUser.username;
        if (profileEmailElem) profileEmailElem.textContent = currentUser.email;
        if (profileInfoSubElem) {
            const phoneText = currentUser.phone ? ` • WA: ${currentUser.phone}` : '';
            profileInfoSubElem.textContent = `Email: ${currentUser.email}${phoneText} • Role: ${roleLabel}`;
        }

        if (!isAdmin()) {
            document.querySelectorAll('a[href="lands.html"], a[href="plants.html"], a[href="investments.html"]').forEach(link => {
                const parentLi = link.closest('li');
                if (parentLi) {
                    parentLi.style.display = 'none';
                } else {
                    link.style.display = 'none';
                }
            });
        }
    };

    updateUIUserDisplay();

    // Logout: ikuti href (mis. index.html di profile.html) atau fallback ke login.html
    document.querySelectorAll('#btn-logout, .btn-logout, a[data-logout="true"]').forEach(el => {
        el.addEventListener('click', (e) => {
            e.preventDefault();
            clearSession();
            const target = el.getAttribute('href') || 'login.html';
            window.location.href = target;
        });
    });

    // ==========================================
    // FITUR EDIT PROFIL (profile.html) - ADMIN & USER
    // ==========================================
    const btnBackProfile = document.querySelector('#btn-back-profile');
    if (btnBackProfile) {
        btnBackProfile.setAttribute('href', isAdmin() ? 'dashboard.html' : 'investor.html');
    }

    const btnToggleEdit = document.querySelector('#btn-toggle-edit');
    const btnCancelEdit = document.querySelector('#btn-cancel-profile-edit');
    const profileDisplayMode = document.querySelector('#profile-display-mode');
    const profileEditForm = document.querySelector('#profile-edit-form');

    if (btnToggleEdit && profileEditForm) {
        btnToggleEdit.addEventListener('click', () => {
            const currentUser = getCurrentUser() || {};
            document.querySelector('#edit-username').value = currentUser.username || '';
            document.querySelector('#edit-user-email').value = currentUser.email || '';
            const phoneInput = document.querySelector('#edit-user-phone');
            if (phoneInput) phoneInput.value = currentUser.phone || '';
            profileDisplayMode.style.display = 'none';
            profileEditForm.style.display = 'block';
        });
    }

    if (btnCancelEdit && profileEditForm) {
        btnCancelEdit.addEventListener('click', () => {
            profileEditForm.style.display = 'none';
            profileDisplayMode.style.display = 'flex';
        });
    }

    if (profileEditForm) {
        profileEditForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const feedback = document.querySelector('#profile-form-feedback');
            const submitBtn = profileEditForm.querySelector('button[type="submit"]');
            const newUsername = document.querySelector('#edit-username').value.trim();
            const newEmail = document.querySelector('#edit-user-email').value.trim();
            const phoneInput = document.querySelector('#edit-user-phone');
            const newPhone = phoneInput ? phoneInput.value.trim() : '';
            const currentUser = getCurrentUser();

            if (!newUsername || !newEmail) {
                showBannerFeedback(feedback, "Nama lengkap dan email tidak boleh kosong!", false);
                return;
            }

            if (submitBtn) submitBtn.disabled = true;
            try {
                const res = await apiRequest(`/users/${currentUser.id}`, {
                    method: 'PUT',
                    body: JSON.stringify({
                        username: newUsername,
                        email: newEmail,
                        phone: newPhone
                    })
                });
                const updatedUser = {
                    ...currentUser,
                    ...(res.data || {}),
                    username: res.data?.username ?? newUsername,
                    email: res.data?.email ?? newEmail,
                    phone: res.data?.phone ?? newPhone
                };
                saveSession(null, updatedUser);
                updateUIUserDisplay();
                showBannerFeedback(feedback, "Profil berhasil diperbarui!", true);

                setTimeout(() => {
                    if (feedback) {
                        feedback.textContent = '';
                        feedback.style.display = 'none';
                    }
                    profileEditForm.style.display = 'none';
                    profileDisplayMode.style.display = 'flex';
                }, 1200);
            } catch (err) {
                showBannerFeedback(feedback, err.message, false);
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    }

    // TANGGAL REAL-TIME
    const dateBadge = document.querySelector('#realtime-date-badge');
    if (dateBadge) {
        dateBadge.textContent = getRealtimeDate();
    }

    // ==========================================
    // HALAMAN INVESTOR (investor.html)
    // ==========================================
    if (document.querySelector('#investor-page')) {
        await initInvestorPage();
        return;
    }

    // ==========================================
    // HALAMAN ADMIN INVESTASI (investments.html)
    // ==========================================
    if (document.querySelector('#admin-investments-page')) {
        await initAdminInvestmentsPage();
        return;
    }

    // ==========================================
    // HALAMAN REGISTRASI (POST /api/v1/auth/register)
    // ==========================================
    const registerForm = document.querySelector('#register-form');
    if (registerForm) {
        const roleInput = document.querySelector('#reg-role');
        const roleHint = document.querySelector('#role-hint');
        const roleButtons = document.querySelectorAll('.role-seg-btn');

        roleButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                roleButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                const selectedRole = btn.dataset.role;
                if (roleInput) roleInput.value = selectedRole;
                if (roleHint) {
                    roleHint.innerHTML = selectedRole === 'admin'
                        ? 'Daftar sebagai <strong>Admin / Pemilik Lahan</strong> untuk mengelola lahan & investasi.'
                        : 'Daftar sebagai <strong>Client / Investor</strong> untuk mendanai lahan.';
                }
            });
        });

        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const feedback = document.querySelector('#form-feedback');
            const submitBtn = registerForm.querySelector('button[type="submit"]');

            if (!validateRegisterForm()) {
                showBannerFeedback(feedback, "Mohon perbaiki kolom masukan yang belum valid!", false);
                return;
            }

            const roleElem = document.querySelector('#reg-role');
            const phoneElem = document.querySelector('#reg-phone');
            const phoneVal = phoneElem ? phoneElem.value.trim() : '';

            if (!phoneVal) {
                showBannerFeedback(feedback, "Nomor WhatsApp / Telepon wajib diisi!", false);
                return;
            }

            const payload = {
                username: document.querySelector('#reg-username').value.trim(),
                email: document.querySelector('#reg-email').value.trim(),
                phone: phoneVal,
                password: document.querySelector('#reg-password').value,
                role: roleElem ? roleElem.value : 'user'
            };

            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Mendaftarkan Akun...';
            }

            try {
                await apiRequest('/auth/register', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
                showBannerFeedback(feedback, "Registrasi berhasil! Mengalihkan ke Halaman Login...", true);
                setTimeout(() => {
                    window.location.href = "login.html";
                }, 1200);
            } catch (err) {
                showBannerFeedback(feedback, err.message, false);
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Daftar Sekarang';
                }
            }
        });
    }

    // ==========================================
    // HALAMAN LOGIN (POST /api/v1/auth/login)
    // ==========================================
    const loginForm = document.querySelector('#login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const feedback = document.querySelector('#form-feedback');
            const submitBtn = loginForm.querySelector('button[type="submit"]');
            const usernameElem = document.querySelector('#login-username');
            const passwordElem = document.querySelector('#login-password');

            if (!validateLoginForm()) {
                showBannerFeedback(feedback, "Mohon isi username dan kata sandi Anda!", false);
                return;
            }

            const username = usernameElem.value.trim();
            const password = passwordElem.value;

            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Memverifikasi...';
            }

            try {
                const res = await apiRequest('/auth/login', {
                    method: 'POST',
                    body: JSON.stringify({ username, password })
                });

                saveSession(res.access_token, res.user);
                const targetPage = res.user.role === 'admin' ? 'dashboard.html' : 'investor.html';
                showBannerFeedback(
                    feedback,
                    `Login berhasil sebagai ${res.user.role.toUpperCase()}! Mengalihkan...`,
                    true
                );
                setTimeout(() => {
                    window.location.href = targetPage;
                }, 900);
            } catch (err) {
                showBannerFeedback(feedback, err.message || "Username atau password salah!", false);
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Masuk Ke Sistem';
                }
            }
        });
    }

    // ==========================================
    // 1. DASHBOARD ADMIN: PERSISTENSI LOCALSTORAGE, DEBOUNCE 400ms & PAGINASI
    // ==========================================
    const landCardContainer = document.querySelector('#land-card-container');
    const plantDashContainer = document.querySelector('#plant-dashboard-container');

    if (landCardContainer) {
        let activeLandFilter = 'Semua';
        let activePlantFilter = 'Semua';

        let landCurrentPage = 1;
        let landPerPage = loadLandPerPagePreference(5);
        let landSearchKeyword = loadLandSearchPreference();

        let plantCurrentPage = 1;
        let plantPerPage = loadPlantPerPagePreference(5);
        let plantSearchKeyword = loadPlantSearchPreference();

        const searchLandInput = document.querySelector('#search-land-input');
        const landPerPageSelect = document.querySelector('#land-per-page-select');
        const landPageInfo = document.querySelector('#land-pagination-info');
        const btnLandPrev = document.querySelector('#btn-land-prev');
        const btnLandNext = document.querySelector('#btn-land-next');
        const btnResetLand = document.querySelector('#btn-reset-land-filter');

        const searchPlantInput = document.querySelector('#search-plant-input');
        const plantPerPageSelect = document.querySelector('#plant-per-page-select');
        const plantPageInfo = document.querySelector('#plant-pagination-info');
        const btnPlantPrev = document.querySelector('#btn-plant-prev');
        const btnPlantNext = document.querySelector('#btn-plant-next');
        const btnResetPlant = document.querySelector('#btn-reset-plant-filter');

        if (searchLandInput) searchLandInput.value = landSearchKeyword;
        if (landPerPageSelect) landPerPageSelect.value = String(landPerPage);
        if (searchPlantInput) searchPlantInput.value = plantSearchKeyword;
        if (plantPerPageSelect) plantPerPageSelect.value = String(plantPerPage);

        const resetLandSearch = async () => {
            if (searchLandInput) searchLandInput.value = '';
            landSearchKeyword = '';
            saveLandSearchPreference('');
            activeLandFilter = 'Semua';
            landCurrentPage = 1;
            document.querySelectorAll('.btn-filter-land').forEach((b, idx) => b.classList.toggle('active', idx === 0));
            await fetchAndRenderLands();
        };

        const resetPlantSearch = async () => {
            if (searchPlantInput) searchPlantInput.value = '';
            plantSearchKeyword = '';
            savePlantSearchPreference('');
            activePlantFilter = 'Semua';
            plantCurrentPage = 1;
            document.querySelectorAll('.btn-filter-plant').forEach((b, idx) => b.classList.toggle('active', idx === 0));
            await fetchAndRenderPlants();
        };

        const fetchAndRenderLands = async () => {
            renderLoadingState(landCardContainer, 'Memuat data lahan dari server...');
            try {
                const res = await fetchLands({
                    page: landCurrentPage,
                    perPage: landPerPage,
                    search: landSearchKeyword,
                    status: activeLandFilter
                });
                const meta = res.pagination;
                if (meta && landPageInfo) {
                    landPageInfo.textContent = `Halaman ${meta.current_page} dari ${meta.total_pages || 1} (Total: ${meta.total_items} item)`;
                    if (btnLandPrev) btnLandPrev.disabled = meta.current_page <= 1;
                    if (btnLandNext) btnLandNext.disabled = meta.current_page >= meta.total_pages;
                }
                renderLandCards(res.data, landSearchKeyword, resetLandSearch);
                renderMetrics();
            } catch (err) {
                renderErrorState(landCardContainer, err.message, fetchAndRenderLands);
            }
        };

        const fetchAndRenderPlants = async () => {
            if (!plantDashContainer) return;
            renderLoadingState(plantDashContainer, 'Memuat data tanaman dari server...');
            try {
                const res = await fetchPlants({
                    page: plantCurrentPage,
                    perPage: plantPerPage,
                    search: plantSearchKeyword,
                    status: activePlantFilter
                });
                const meta = res.pagination;
                if (meta && plantPageInfo) {
                    plantPageInfo.textContent = `Halaman ${meta.current_page} dari ${meta.total_pages || 1} (Total: ${meta.total_items} item)`;
                    if (btnPlantPrev) btnPlantPrev.disabled = meta.current_page <= 1;
                    if (btnPlantNext) btnPlantNext.disabled = meta.current_page >= meta.total_pages;
                }
                renderPlantCardsDashboard(res.data, plantSearchKeyword, resetPlantSearch);
                renderMetrics();
            } catch (err) {
                renderErrorState(plantDashContainer, err.message, fetchAndRenderPlants);
            }
        };

        await fetchAllLandsReference().catch(() => {});
        await Promise.all([fetchAndRenderLands(), fetchAndRenderPlants()]);

        const handleDebouncedLandSearch = debounce((keyword) => {
            landSearchKeyword = keyword;
            saveLandSearchPreference(landSearchKeyword);
            landCurrentPage = 1;
            fetchAndRenderLands();
        }, 400);

        if (searchLandInput) {
            searchLandInput.addEventListener('input', (e) => handleDebouncedLandSearch(e.target.value));
        }

        if (landPerPageSelect) {
            landPerPageSelect.addEventListener('change', (e) => {
                landPerPage = Number(e.target.value);
                saveLandPerPagePreference(landPerPage);
                landCurrentPage = 1;
                fetchAndRenderLands();
            });
        }

        if (btnResetLand) btnResetLand.addEventListener('click', resetLandSearch);
        if (btnLandPrev) btnLandPrev.addEventListener('click', () => { if (landCurrentPage > 1) { landCurrentPage--; fetchAndRenderLands(); } });
        if (btnLandNext) btnLandNext.addEventListener('click', () => { landCurrentPage++; fetchAndRenderLands(); });

        document.querySelectorAll('.btn-filter-land').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.btn-filter-land').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                activeLandFilter = e.target.getAttribute('data-filter') || e.target.textContent.trim();
                landCurrentPage = 1;
                fetchAndRenderLands();
            });
        });

        const handleDebouncedPlantSearch = debounce((keyword) => {
            plantSearchKeyword = keyword;
            savePlantSearchPreference(plantSearchKeyword);
            plantCurrentPage = 1;
            fetchAndRenderPlants();
        }, 400);

        if (searchPlantInput) {
            searchPlantInput.addEventListener('input', (e) => handleDebouncedPlantSearch(e.target.value));
        }

        if (plantPerPageSelect) {
            plantPerPageSelect.addEventListener('change', (e) => {
                plantPerPage = Number(e.target.value);
                savePlantPerPagePreference(plantPerPage);
                plantCurrentPage = 1;
                fetchAndRenderPlants();
            });
        }

        if (btnResetPlant) btnResetPlant.addEventListener('click', resetPlantSearch);
        if (btnPlantPrev) btnPlantPrev.addEventListener('click', () => { if (plantCurrentPage > 1) { plantCurrentPage--; fetchAndRenderPlants(); } });
        if (btnPlantNext) btnPlantNext.addEventListener('click', () => { plantCurrentPage++; fetchAndRenderPlants(); });

        document.querySelectorAll('.btn-filter-plant').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.btn-filter-plant').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                activePlantFilter = e.target.getAttribute('data-filter') || e.target.textContent.trim();
                plantCurrentPage = 1;
                fetchAndRenderPlants();
            });
        });
    }

    // ==========================================
    // 2. KELOLA LAHAN (lands.html)
    // ==========================================
    const landCrudContainer = document.querySelector('#land-crud-container');
    if (landCrudContainer) {
        const loadLandsPageAsync = async () => {
            renderLoadingState(landCrudContainer, 'Memuat daftar lahan...');
            try {
                await fetchLands();
                renderLandsCRUD();
            } catch (err) {
                renderErrorState(landCrudContainer, err.message, loadLandsPageAsync);
            }
        };

        await loadLandsPageAsync();

        const soilTypeSelect = document.querySelector('#soil-type');
        const soilModal = document.querySelector('#soil-type-modal');
        const btnOpenSoilModal = document.querySelector('#btn-open-soil-modal');
        const btnCloseSoilModal = document.querySelector('#btn-close-soil-modal');
        const btnCancelSoilModal = document.querySelector('#btn-cancel-soil-modal');
        const soilTypeForm = document.querySelector('#soil-type-form');
        const newSoilNameInput = document.querySelector('#new-soil-type-name');
        const soilTypeFeedback = document.querySelector('#soil-type-feedback');
        const soilTypeError = document.querySelector('#soil-type-error');
        const btnSaveSoilType = document.querySelector('#btn-save-soil-type');

        const loadSoilTypes = async (selectedValue = '') => {
            if (!soilTypeSelect) return;
            try {
                const res = await apiRequest('/soil-types');
                const items = Array.isArray(res.data) ? res.data : [];

                if (!items.length) {
                    soilTypeSelect.innerHTML = '<option value="">-- Belum ada jenis tanah --</option>';
                    return;
                }

                soilTypeSelect.innerHTML = items.map(item =>
                    `<option value="${item.name}">${item.name}</option>`
                ).join('');

                if (selectedValue) {
                    soilTypeSelect.value = selectedValue;
                }
            } catch (err) {
                console.error('Gagal memuat jenis tanah:', err);
                soilTypeSelect.innerHTML = '<option value="">Gagal memuat jenis tanah</option>';
            }
        };

        let previousSoilFocusEl = null;

        const handleSoilEscapeKey = (e) => {
            if (e.key === 'Escape') closeSoilModal();
        };

        const openSoilModal = () => {
            if (!soilModal) return;
            previousSoilFocusEl = document.activeElement;
            soilModal.classList.add('open');
            soilModal.setAttribute('aria-hidden', 'false');
            if (soilTypeError) soilTypeError.textContent = '';
            if (soilTypeFeedback) {
                soilTypeFeedback.textContent = '';
                soilTypeFeedback.style.display = 'none';
            }
            document.addEventListener('keydown', handleSoilEscapeKey);
            if (newSoilNameInput) {
                newSoilNameInput.value = '';
                setTimeout(() => newSoilNameInput.focus(), 50);
            }
        };

        const closeSoilModal = () => {
            if (!soilModal) return;
            soilModal.classList.remove('open');
            soilModal.setAttribute('aria-hidden', 'true');
            document.removeEventListener('keydown', handleSoilEscapeKey);
            if (soilTypeForm) soilTypeForm.reset();
            if (previousSoilFocusEl && typeof previousSoilFocusEl.focus === 'function') {
                previousSoilFocusEl.focus();
            }
        };

        // Event listener tombol & overlay modal jenis tanah
        if (btnOpenSoilModal) {
            btnOpenSoilModal.addEventListener('click', openSoilModal);
        }
        if (btnCloseSoilModal) {
            btnCloseSoilModal.addEventListener('click', closeSoilModal);
        }
        if (btnCancelSoilModal) {
            btnCancelSoilModal.addEventListener('click', closeSoilModal);
        }
        if (soilModal) {
            soilModal.addEventListener('click', (e) => {
                if (e.target === soilModal) closeSoilModal();
            });
        }

        if (soilTypeForm) {
            soilTypeForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const name = newSoilNameInput ? newSoilNameInput.value.trim() : '';

                if (name.length < 2) {
                    if (soilTypeError) soilTypeError.textContent = 'Nama jenis tanah minimal 2 karakter.';
                    return;
                }
                if (soilTypeError) soilTypeError.textContent = '';

                if (btnSaveSoilType) {
                    btnSaveSoilType.disabled = true;
                    btnSaveSoilType.textContent = 'Menyimpan...';
                }

                try {
                    const res = await apiRequest('/soil-types', {
                        method: 'POST',
                        body: JSON.stringify({ name })
                    });
                    const savedName = res.data?.name || name;
                    await loadSoilTypes(savedName);
                    showBannerFeedback(soilTypeFeedback, `Jenis tanah "${savedName}" ditambahkan!`, true);
                    setTimeout(closeSoilModal, 700);
                } catch (err) {
                    showBannerFeedback(soilTypeFeedback, err.message || 'Gagal menambah jenis tanah.', false);
                } finally {
                    if (btnSaveSoilType) {
                        btnSaveSoilType.disabled = false;
                        btnSaveSoilType.textContent = 'Simpan';
                    }
                }
            });
        }

        await loadSoilTypes();

        const landForm = document.querySelector('#land-form');
        const cancelEditBtn = document.querySelector('#btn-cancel-edit');
        const submitLandBtn = document.querySelector('#btn-submit-land');

        const resetLandForm = () => {
            if (!landForm) return;
            landForm.reset();
            document.querySelector('#edit-land-id').value = '';
            document.querySelector('#form-title').textContent = 'Tambah Lahan Baru';
            if (submitLandBtn) submitLandBtn.textContent = 'Simpan Data Lahan';
            if (cancelEditBtn) cancelEditBtn.style.display = 'none';
        };

        if (cancelEditBtn) cancelEditBtn.addEventListener('click', resetLandForm);

        if (landForm) {
            landForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const feedback = document.querySelector('#form-feedback');

                const landFields = {
                    nameInput: document.querySelector('#land-name'),
                    areaInput: document.querySelector('#area-size'),
                    locationInput: document.querySelector('#location')
                };

                if (!validateLandFormClient(landFields)) return;

                const landData = {
                    landName: landFields.nameInput.value.trim(),
                    soilType: document.querySelector('#soil-type').value,
                    areaSize: parseFloat(landFields.areaInput.value),
                    status: document.querySelector('#land-status').value,
                    location: landFields.locationInput.value.trim()
                };

                const editId = document.querySelector('#edit-land-id').value;
                if (submitLandBtn) {
                    submitLandBtn.disabled = true;
                    submitLandBtn.textContent = 'Menyimpan...';
                }

                try {
                    if (editId) {
                        await updateLand(editId, landData);
                        showBannerFeedback(feedback, "Lahan berhasil diperbarui!", true);
                    } else {
                        await addLand(landData);
                        showBannerFeedback(feedback, "Lahan berhasil disimpan!", true);
                    }
                    renderLandsCRUD();
                    resetLandForm();
                    setTimeout(() => {
                        if (feedback) {
                            feedback.textContent = '';
                            feedback.style.display = 'none';
                        }
                    }, 2500);
                } catch (err) {
                    showBannerFeedback(feedback, err.message, false);
                } finally {
                    if (submitLandBtn) {
                        submitLandBtn.disabled = false;
                        submitLandBtn.textContent = document.querySelector('#edit-land-id').value
                            ? 'Perbarui Lahan'
                            : 'Simpan Data Lahan';
                    }
                }
            });
        }
    }

    // ==========================================
    // 3. KELOLA TANAMAN (plants.html)
    // ==========================================
    const plantCrudContainer = document.querySelector('#plant-crud-container');
    if (plantCrudContainer) {
        const updateLandDropdown = () => {
            const selectLandElem = document.querySelector('#plant-land-id');
            if (selectLandElem) {
                const lands = getLands();
                selectLandElem.innerHTML = '<option value="">-- Pilih Lahan --</option>';
                lands.forEach(land => {
                    selectLandElem.innerHTML += `<option value="${land.id}">${land.landName} (${land.location})</option>`;
                });
            }
        };

        const loadPlantsPageAsync = async () => {
            renderLoadingState(plantCrudContainer, 'Memuat daftar tanaman...');
            try {
                await Promise.all([fetchLands(), fetchPlants()]);
                updateLandDropdown();
                renderPlantsCRUD();
            } catch (err) {
                renderErrorState(plantCrudContainer, err.message, loadPlantsPageAsync);
            }
        };

        await loadPlantsPageAsync();

        const btnModeRegular = document.querySelector('#btn-mode-regular');
        const btnModeAtomic = document.querySelector('#btn-mode-atomic');
        const wrapperRegular = document.querySelector('#wrapper-regular-form');
        const wrapperAtomic = document.querySelector('#wrapper-atomic-form');

        if (btnModeRegular && btnModeAtomic) {
            btnModeRegular.addEventListener('click', () => {
                btnModeRegular.classList.add('active');
                btnModeAtomic.classList.remove('active');
                wrapperRegular.style.display = 'block';
                wrapperAtomic.style.display = 'none';
            });

            btnModeAtomic.addEventListener('click', () => {
                btnModeAtomic.classList.add('active');
                btnModeRegular.classList.remove('active');
                wrapperRegular.style.display = 'none';
                wrapperAtomic.style.display = 'block';
            });
        }

        const plantForm = document.querySelector('#plant-form');
        const cancelPlantEditBtn = document.querySelector('#btn-cancel-plant-edit');
        const submitPlantBtn = document.querySelector('#btn-submit-plant');

        const resetPlantForm = () => {
            if (!plantForm) return;
            plantForm.reset();
            document.querySelector('#edit-plant-id').value = '';
            document.querySelector('#plant-form-title').textContent = 'Tambah Tanaman Baru';
            if (submitPlantBtn) submitPlantBtn.textContent = 'Simpan Data Tanaman';
            if (cancelPlantEditBtn) cancelPlantEditBtn.style.display = 'none';
        };

        if (cancelPlantEditBtn) cancelPlantEditBtn.addEventListener('click', resetPlantForm);

        if (plantForm) {
            plantForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const feedback = document.querySelector('#plant-form-feedback');

                const plantFields = {
                    landSelect: document.querySelector('#plant-land-id'),
                    nameInput: document.querySelector('#plant-name'),
                    qtyInput: document.querySelector('#plant-quantity')
                };

                if (!validatePlantFormClient(plantFields)) return;

                const plantData = {
                    landId: Number(plantFields.landSelect.value),
                    plantName: plantFields.nameInput.value.trim(),
                    plantType: document.querySelector('#plant-type').value,
                    quantity: parseInt(plantFields.qtyInput.value) || 1,
                    status: document.querySelector('#plant-status').value
                };

                const editId = document.querySelector('#edit-plant-id').value;
                if (submitPlantBtn) {
                    submitPlantBtn.disabled = true;
                    submitPlantBtn.textContent = 'Menyimpan...';
                }

                try {
                    if (editId) {
                        await updatePlant(editId, plantData);
                        showBannerFeedback(feedback, "Tanaman berhasil diperbarui!", true);
                    } else {
                        await addPlant(plantData);
                        showBannerFeedback(feedback, "Tanaman berhasil disimpan!", true);
                    }
                    renderPlantsCRUD();
                    resetPlantForm();
                    setTimeout(() => {
                        if (feedback) {
                            feedback.textContent = '';
                            feedback.style.display = 'none';
                        }
                    }, 2500);
                } catch (err) {
                    showBannerFeedback(feedback, err.message, false);
                } finally {
                    if (submitPlantBtn) {
                        submitPlantBtn.disabled = false;
                        submitPlantBtn.textContent = document.querySelector('#edit-plant-id').value
                            ? 'Perbarui Tanaman'
                            : 'Simpan Data Tanaman';
                    }
                }
            });
        }

        const atomicForm = document.querySelector('#atomic-plant-form');
        if (atomicForm) {
            const submitAtomicBtn = atomicForm.querySelector('button[type="submit"]');
            atomicForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const feedback = document.querySelector('#atomic-form-feedback');

                const atomicFields = {
                    landNameInput: document.querySelector('#atomic-land-name'),
                    areaInput: document.querySelector('#atomic-area-size'),
                    locationInput: document.querySelector('#atomic-location'),
                    plantNameInput: document.querySelector('#atomic-plant-name'),
                    qtyInput: document.querySelector('#atomic-plant-quantity')
                };

                if (!validateAtomicFormClient(atomicFields)) return;

                const atomicData = {
                    landName: atomicFields.landNameInput.value.trim(),
                    soilType: document.querySelector('#atomic-soil-type').value,
                    areaSize: parseFloat(atomicFields.areaInput.value),
                    location: atomicFields.locationInput.value.trim(),
                    plantName: atomicFields.plantNameInput.value.trim(),
                    plantType: document.querySelector('#atomic-plant-type').value,
                    plantQuantity: parseInt(atomicFields.qtyInput.value) || 1
                };

                if (submitAtomicBtn) submitAtomicBtn.disabled = true;

                try {
                    await addPlantAtomic(atomicData);
                    showBannerFeedback(
                        feedback,
                        "Transaksi Atomik Sukses! Lahan Baru & Tanaman Pertama Berhasil Disimpan.",
                        true
                    );
                    await fetchAllLandsReference().catch(() => {});
                    renderPlantsCRUD();
                    updateLandDropdown();
                    atomicForm.reset();
                    setTimeout(() => {
                        if (feedback) {
                            feedback.textContent = '';
                            feedback.style.display = 'none';
                        }
                    }, 3000);
                } catch (err) {
                    showBannerFeedback(feedback, err.message || "Gagal melakukan transaksi atomik!", false);
                } finally {
                    if (submitAtomicBtn) submitAtomicBtn.disabled = false;
                }
            });
        }
    }
});