import { describe, it, expect, vi } from 'vitest';

// 1. Fungsi Validasi Data Lahan (selaras dengan storage_validator.js & validator.js)
const validateLandPayload = ({ landName, areaSize, location }) => {
    const name = String(landName || '').trim();
    const loc = String(location || '').trim();
    const area = Number(areaSize);

    if (name.length < 3) {
        throw new Error('Nama lahan wajib diisi minimal 3 karakter.');
    }
    if (!areaSize || Number.isNaN(area) || area <= 0) {
        throw new Error('Luas lahan wajib berupa angka lebih dari 0 Ha.');
    }
    if (loc.length < 3) {
        throw new Error('Lokasi lahan wajib diisi minimal 3 karakter.');
    }

    return { landName: name, areaSize: area, location: loc };
};

// 2. Fungsi Helper Deteksi Role User (selaras dengan api_service.js)
const resolveUserRole = (username, jwtRoleClaim = null) => {
    if (jwtRoleClaim) return String(jwtRoleClaim).trim().toLowerCase();
    return String(username || '').toLowerCase().includes('admin') ? 'admin' : 'user';
};

// 3. Fungsi Perhitungan Total Luas Lahan (selaras dengan land_service.js)
const calculateTotalArea = (lands = []) => {
    return lands.reduce((sum, item) => sum + (Number(item.areaSize) || 0), 0).toFixed(2);
};

// 4. Fungsi Debounce Pencarian (selaras dengan storage_validator.js)
const debounce = (callbackFn, delayMs = 400) => {
    let timerId = null;
    return (...args) => {
        if (timerId) clearTimeout(timerId);
        timerId = setTimeout(() => callbackFn(...args), delayMs);
    };
};

// ==================== SUITE PENGUJIAN UNIT ====================
describe('Unit Testing Logika Proyek MyTani', () => {
    it('validasi menerima payload lahan yang valid dan memangkas spasi', () => {
        const result = validateLandPayload({
            landName: '  Kebun Padi Rogojampi  ',
            areaSize: '2.5',
            location: '  Banyuwangi  '
        });

        expect(result).toEqual({
            landName: 'Kebun Padi Rogojampi',
            areaSize: 2.5,
            location: 'Banyuwangi'
        });
    });

    it('validasi melempar error jika nama lahan kurang dari 3 karakter (negative case)', () => {
        expect(() =>
            validateLandPayload({
                landName: 'AB',
                areaSize: 1.5,
                location: 'Banyuwangi'
            })
        ).toThrow('Nama lahan wajib diisi minimal 3 karakter.');
    });

    it('validasi melempar error jika luas lahan <= 0 (negative case)', () => {
        expect(() =>
            validateLandPayload({
                landName: 'Kebun Kopi',
                areaSize: 0,
                location: 'Glagah'
            })
        ).toThrow('Luas lahan wajib berupa angka lebih dari 0 Ha.');
    });

    it('resolveUserRole membedakan peran admin dan investor secara akurat', () => {
        expect(resolveUserRole('petani1', 'ADMIN')).toBe('admin');
        expect(resolveUserRole('admin_mytani', null)).toBe('admin');
        expect(resolveUserRole('investor_bwi', null)).toBe('user');
    });

    it('calculateTotalArea menjumlahkan luas seluruh lahan dengan format 2 desimal', () => {
        const sampleLands = [{ areaSize: 1.5 }, { areaSize: '2.25' }, { areaSize: 0.25 }];
        expect(calculateTotalArea(sampleLands)).toBe('4.00');
    });

    it('debounce hanya mengeksekusi callback 1 kali setelah jeda 400ms', () => {
        vi.useFakeTimers();
        const mockSearch = vi.fn();
        const debouncedSearch = debounce(mockSearch, 400);

        debouncedSearch('K');
        debouncedSearch('Ko');
        debouncedSearch('Kopi');

        expect(mockSearch).not.toHaveBeenCalled();
        vi.advanceTimersByTime(400);
        expect(mockSearch).toHaveBeenCalledTimes(1);
        expect(mockSearch).toHaveBeenCalledWith('Kopi');

        vi.useRealTimers();
    });
});