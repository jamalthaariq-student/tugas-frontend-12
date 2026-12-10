// Modul Pertemuan 12: Client-Side Validation, Web Storage (localStorage), & Debouncing
// Proyek MyTani

const STORAGE_KEYS = {
    LAND_SEARCH: 'mytani_land_last_search',
    LAND_PER_PAGE: 'mytani_land_per_page',
    PLANT_SEARCH: 'mytani_plant_last_search',
    PLANT_PER_PAGE: 'mytani_plant_per_page'
};

// 1. Persistensi State ke localStorage (Dilindungi try-catch)
export const saveLandSearchPreference = (keyword) => {
    try {
        localStorage.setItem(STORAGE_KEYS.LAND_SEARCH, String(keyword || '').trim());
    } catch (err) {
        console.warn('[Storage Warning] Gagal menyimpan pencarian lahan:', err.message);
    }
};

export const loadLandSearchPreference = () => {
    try {
        return localStorage.getItem(STORAGE_KEYS.LAND_SEARCH) || '';
    } catch {
        return '';
    }
};

export const saveLandPerPagePreference = (perPageValue) => {
    try {
        localStorage.setItem(STORAGE_KEYS.LAND_PER_PAGE, String(perPageValue));
    } catch (err) {
        console.warn('[Storage Warning] Gagal menyimpan per_page lahan:', err.message);
    }
};

export const loadLandPerPagePreference = (defaultLimit = 5) => {
    try {
        const saved = Number(localStorage.getItem(STORAGE_KEYS.LAND_PER_PAGE));
        return [5, 10, 20].includes(saved) ? saved : defaultLimit;
    } catch {
        return defaultLimit;
    }
};

export const savePlantSearchPreference = (keyword) => {
    try {
        localStorage.setItem(STORAGE_KEYS.PLANT_SEARCH, String(keyword || '').trim());
    } catch (err) {
        console.warn('[Storage Warning] Gagal menyimpan pencarian tanaman:', err.message);
    }
};

export const loadPlantSearchPreference = () => {
    try {
        return localStorage.getItem(STORAGE_KEYS.PLANT_SEARCH) || '';
    } catch {
        return '';
    }
};

export const savePlantPerPagePreference = (perPageValue) => {
    try {
        localStorage.setItem(STORAGE_KEYS.PLANT_PER_PAGE, String(perPageValue));
    } catch (err) {
        console.warn('[Storage Warning] Gagal menyimpan per_page tanaman:', err.message);
    }
};

export const loadPlantPerPagePreference = (defaultLimit = 5) => {
    try {
        const saved = Number(localStorage.getItem(STORAGE_KEYS.PLANT_PER_PAGE));
        return [5, 10, 20].includes(saved) ? saved : defaultLimit;
    } catch {
        return defaultLimit;
    }
};

// 2. Helper Validasi & Aksesibilitas ARIA (Siap untuk Pertemuan 13)
const setFieldValidity = (inputEl, errorMessage) => {
    if (!inputEl) return true;
    const errorEl = inputEl.parentElement?.querySelector('.error-text');

    if (errorMessage) {
        inputEl.classList.add('input-invalid');
        inputEl.setAttribute('aria-invalid', 'true');
        if (errorEl) errorEl.textContent = errorMessage;
        return false;
    }

    inputEl.classList.remove('input-invalid');
    inputEl.removeAttribute('aria-invalid');
    if (errorEl) errorEl.textContent = '';
    return true;
};

// 3A. Validasi Formulir Kelola Lahan (lands.html)
export const validateLandFormClient = (fields) => {
    const { nameInput, areaInput, locationInput } = fields;

    const isNameValid = setFieldValidity(
        nameInput,
        nameInput.value.trim().length < 3
            ? 'Nama lahan wajib diisi minimal 3 karakter.'
            : ''
    );

    const numericArea = Number(areaInput.value);
    const isAreaValid = setFieldValidity(
        areaInput,
        !areaInput.value || Number.isNaN(numericArea) || numericArea <= 0
            ? 'Luas lahan wajib berupa angka lebih dari 0 Ha.'
            : ''
    );

    const isLocValid = setFieldValidity(
        locationInput,
        locationInput.value.trim().length < 3
            ? 'Lokasi lahan wajib diisi minimal 3 karakter.'
            : ''
    );

    if (!isNameValid) nameInput.focus();
    else if (!isAreaValid) areaInput.focus();
    else if (!isLocValid) locationInput.focus();

    return isNameValid && isAreaValid && isLocValid;
};

// 3B. Validasi Formulir Tanaman Reguler (plants.html)
export const validatePlantFormClient = (fields) => {
    const { landSelect, nameInput, qtyInput } = fields;

    const isLandValid = setFieldValidity(
        landSelect,
        !landSelect.value ? 'Silakan pilih lahan pertanian terlebih dahulu.' : ''
    );

    const isNameValid = setFieldValidity(
        nameInput,
        nameInput.value.trim().length < 3
            ? 'Nama tanaman wajib diisi minimal 3 karakter.'
            : ''
    );

    const numericQty = Number(qtyInput.value);
    const isQtyValid = setFieldValidity(
        qtyInput,
        !qtyInput.value || Number.isNaN(numericQty) || numericQty < 1
            ? 'Jumlah plot/pohon wajib berupa angka minimal 1.'
            : ''
    );

    if (!isLandValid) landSelect.focus();
    else if (!isNameValid) nameInput.focus();
    else if (!isQtyValid) qtyInput.focus();

    return isLandValid && isNameValid && isQtyValid;
};

// 3C. Validasi Formulir Atomik Lahan + Tanaman (plants.html)
export const validateAtomicFormClient = (fields) => {
    const { landNameInput, areaInput, locationInput, plantNameInput, qtyInput } = fields;

    const isLandNameValid = setFieldValidity(
        landNameInput,
        landNameInput.value.trim().length < 3
            ? 'Nama lahan baru wajib minimal 3 karakter.'
            : ''
    );

    const numericArea = Number(areaInput.value);
    const isAreaValid = setFieldValidity(
        areaInput,
        !areaInput.value || Number.isNaN(numericArea) || numericArea <= 0
            ? 'Luas lahan wajib berupa angka lebih dari 0 Ha.'
            : ''
    );

    const isLocValid = setFieldValidity(
        locationInput,
        locationInput.value.trim().length < 3
            ? 'Lokasi lahan wajib minimal 3 karakter.'
            : ''
    );

    const isPlantNameValid = setFieldValidity(
        plantNameInput,
        plantNameInput.value.trim().length < 3
            ? 'Nama tanaman pertama wajib minimal 3 karakter.'
            : ''
    );

    const numericQty = Number(qtyInput.value);
    const isQtyValid = setFieldValidity(
        qtyInput,
        !qtyInput.value || Number.isNaN(numericQty) || numericQty < 1
            ? 'Jumlah plot/batang wajib minimal 1.'
            : ''
    );

    if (!isLandNameValid) landNameInput.focus();
    else if (!isAreaValid) areaInput.focus();
    else if (!isLocValid) locationInput.focus();
    else if (!isPlantNameValid) plantNameInput.focus();
    else if (!isQtyValid) qtyInput.focus();

    return isLandNameValid && isAreaValid && isLocValid && isPlantNameValid && isQtyValid;
};

// 4. Higher-Order Function: Debounce Utility (400ms)
export const debounce = (callbackFn, delayMs = 400) => {
    let timerId = null;
    return (...args) => {
        if (timerId) clearTimeout(timerId);
        timerId = setTimeout(() => {
            callbackFn(...args);
        }, delayMs);
    };
};