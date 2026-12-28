import { API_BASE_URL, getToken } from './api_service.js';
import { renderLoadingState, renderErrorState } from './state_ui.js';

function renderStats(lands = []) {
    const totalArea = lands.reduce((sum, l) => {
        const rawArea = l.area_size ?? l.area_hectares ?? l.areaSize ?? l.luas ?? 0;
        return sum + (parseFloat(rawArea) || 0);
    }, 0);

    const activeCount = lands.filter(l => {
        const st = String(l.status || '').toLowerCase();
        return st === 'aktif' || st.includes('tanam');
    }).length;

    const totalLandsEl = document.getElementById('stat-total-lands');
    const totalAreaEl = document.getElementById('stat-total-area');
    const activePlantingEl = document.getElementById('stat-active-planting');

    if (totalLandsEl) totalLandsEl.textContent = `${lands.length} Lahan`;
    if (totalAreaEl) totalAreaEl.textContent = `${totalArea.toFixed(1)} Ha`;
    if (activePlantingEl) activePlantingEl.textContent = `${activeCount} Lahan Aktif`;
}

function renderPublicLands(lands, container) {
    renderStats(lands);

    if (!lands.length) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <p>Belum ada lahan yang tersedia untuk pendanaan saat ini.</p>
            </div>
        `;
        return;
    }

    const targetHref = getToken() ? 'investor.html' : 'login.html';

    container.innerHTML = lands.map(land => {
        const name = land.land_name || land.landName || land.name || 'Lahan Pertanian';
        const location = land.location || '-';
        const area = land.area_size ?? land.area_hectares ?? land.areaSize ?? 0;
        const soil = land.soil_type || land.soilType || '-';
        const status = land.status || 'Aktif';
        const isPlanting = status.toLowerCase().includes('tanam');

        return `
            <article class="land-card public-land-card">
                <div class="public-land-top">
                    <h3>${name}</h3>
                    <span class="badge ${isPlanting ? 'badge-tertiary' : 'badge-aktif'}">${status}</span>
                </div>
                <div class="public-land-meta">
                    <span>Lokasi: ${location}</span>
                    <span>Luas: ${area} Ha • Tanah ${soil}</span>
                </div>
                <a href="${targetHref}" class="btn btn-tonal btn-block">Investasi Lahan Ini</a>
            </article>
        `;
    }).join('');
}

async function fetchPublicLandsFromDB() {
    const token = getToken();
    const headers = {
        'Accept': 'application/json',
        'ngrok-skip-browser-warning': 'true'
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    // Coba endpoint publik dulu; jika belum tersedia, coba endpoint /lands
    const endpoints = [`${API_BASE_URL}/lands/public`, `${API_BASE_URL}/lands`];
    let lastError = new Error('Gagal memuat data lahan dari server.');

    for (const url of endpoints) {
        try {
            const res = await fetch(url, { headers });
            if (!res.ok) {
                lastError = new Error(`Gagal memuat data (${res.status}).`);
                continue;
            }
            const json = await res.json();
            return Array.isArray(json.data) ? json.data : [];
        } catch (err) {
            lastError = err;
        }
    }

    throw lastError;
}

export async function initLandingPage() {
    const container = document.getElementById('public-lands-container');
    if (!container) return;

    const loadLands = async () => {
        renderLoadingState(container, 'Memuat data lahan dari database...');
        try {
            const lands = await fetchPublicLandsFromDB();
            renderPublicLands(lands, container);
        } catch (err) {
            renderStats([]);
            renderErrorState(
                container,
                err.message || 'Tidak dapat terhubung ke server database.',
                loadLands
            );
        }
    };

    await loadLands();
}