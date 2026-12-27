import { getLands, getAllLandsReference, calculateTotalArea, deleteLand } from './land_service.js';
import { getPlants, getPlantById, deletePlant } from './plant_service.js';
import { isAdmin } from './api_service.js';
import { renderEmptyState } from './state_ui.js';

export const renderMetrics = () => {
    const lands = getAllLandsReference();
    const plants = getPlants();

    const totalAreaElem = document.querySelector('#metric-total-area');
    const activePlantsElem = document.querySelector('#metric-active-plants');
    const healthElem = document.querySelector('#metric-plant-health');
    const healthSubElem = document.querySelector('#metric-health-sub');
    const locationsElem = document.querySelector('#metric-locations');
    const locationsSubElem = document.querySelector('#metric-locations-sub');

    if (totalAreaElem) totalAreaElem.textContent = `${calculateTotalArea(lands)} ha`;

    if (activePlantsElem) {
        const totalPlot = plants.reduce((acc, p) => acc + (Number(p.quantity) || 1), 0);
        activePlantsElem.textContent = `${plants.length} Komoditas (${totalPlot} Plot)`;
    }

    if (healthElem) {
        if (!plants || plants.length === 0) {
            healthElem.textContent = '0%';
            if (healthSubElem) healthSubElem.textContent = 'Kondisi: Belum Ada Data';
        } else {
            const healthyPlants = plants.filter(
                (p) => p.status === 'Baik' || p.status === 'Baik & Subur'
            ).length;
            const healthPercentage = Math.round((healthyPlants / plants.length) * 100);
            healthElem.textContent = `${healthPercentage}%`;
            if (healthSubElem) {
                healthSubElem.textContent =
                    healthPercentage >= 80 ? 'Kondisi: Baik' : 'Kondisi: Perlu Perhatian';
            }
        }
    }

    if (locationsElem) {
        if (!lands || lands.length === 0) {
            locationsElem.textContent = '0 Lokasi';
            if (locationsSubElem) locationsSubElem.textContent = 'Tersebar di 0 Wilayah';
        } else {
            const uniqueLocations = new Set(
                lands.map((l) => (l.location || '').trim()).filter(Boolean)
            );
            locationsElem.textContent = `${uniqueLocations.size} Lokasi`;
            if (locationsSubElem) {
                locationsSubElem.textContent = `Tersebar di ${uniqueLocations.size} Wilayah`;
            }
        }
    }
};

export const renderLandCards = (
    dataList = getLands(),
    searchQuery = '',
    onResetCallback = null
) => {
    const container = document.querySelector('#land-card-container');
    if (!container) return;

    container.innerHTML = '';

    if (!dataList || dataList.length === 0) {
        renderEmptyState(container, searchQuery, onResetCallback);
        return;
    }

    dataList.forEach((land) => {
        const card = document.createElement('article');
        card.className = 'land-card';
        const badgeClass = land.status === 'Aktif' ? 'badge-aktif' : 'badge-perhatian';

        card.innerHTML = `
            <div>
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">
                    <h3>${land.landName}</h3>
                    <span class="badge ${badgeClass}">${land.status}</span>
                </div>
                <p style="font-size:0.9rem; color:#414941;">Jenis Tanah: <strong>${land.soilType}</strong></p>
                <p style="font-size:0.9rem; color:#414941;">Luas: <strong>${land.areaSize} Ha</strong></p>
                <p style="font-size:0.9rem; color:#414941;"><span aria-hidden="true">📍</span> ${land.location}</p>
            </div>
        `;
        container.append(card);
    });
};

export const renderPlantCardsDashboard = (
    dataList = getPlants(),
    searchQuery = '',
    onResetCallback = null
) => {
    const container = document.querySelector('#plant-dashboard-container');
    if (!container) return;

    const lands = getAllLandsReference();
    container.innerHTML = '';

    if (!dataList || dataList.length === 0) {
        renderEmptyState(container, searchQuery, onResetCallback);
        return;
    }

    dataList.forEach((plant) => {
        const parentLand = lands.find((l) => Number(l.id) === Number(plant.landId));
        const landName = parentLand ? parentLand.landName : 'Lahan Tidak Ditemukan';

        const card = document.createElement('article');
        card.className = 'land-card';
        const badgeClass =
            plant.status === 'Baik' || plant.status === 'Baik & Subur'
                ? 'badge-aktif'
                : 'badge-perhatian';

        card.innerHTML = `
            <div>
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">
                    <h3>${plant.name}</h3>
                    <span class="badge ${badgeClass}">${plant.status}</span>
                </div>
                <p style="font-size:0.9rem; color:#414941;">Lokasi Lahan: <strong><span aria-hidden="true">🌾</span> ${landName}</strong></p>
                <p style="font-size:0.9rem; color:#414941;">Kategori: <strong>${plant.type}</strong></p>
                <p style="font-size:0.9rem; color:#414941;">Jumlah Plot: <strong>${plant.quantity} Plot</strong></p>
            </div>
        `;
        container.append(card);
    });
};

export const renderLandsCRUD = () => {
    const container = document.querySelector('#land-crud-container');
    if (!container) return;

    const lands = getLands();
    const adminAccess = isAdmin();
    container.innerHTML = '';

    if (!lands || lands.length === 0) {
        renderEmptyState(container);
        return;
    }

    lands.forEach((land) => {
        const card = document.createElement('article');
        card.className = 'land-card';
        const badgeClass = land.status === 'Aktif' ? 'badge-aktif' : 'badge-perhatian';

        const actionButtons = adminAccess
            ? `
            <div style="display: flex; gap: 8px; align-items: center; margin-top: 12px;">
                <button type="button" class="btn-edit" data-id="${land.id}" aria-label="Edit lahan ${land.landName}" style="background: #E2E8F0; color: #1E293B; border: none; padding: 6px 12px; border-radius: 6px; cursor: pointer; font-weight: 600;">Edit <span aria-hidden="true">✏️</span></button>
                <button type="button" class="btn-delete" data-id="${land.id}" aria-label="Hapus lahan ${land.landName}">Hapus <span aria-hidden="true">🗑️</span></button>
            </div>
        `
            : `<span style="font-size: 0.8rem; color: #414941;">Mode Baca (User)</span>`;

        card.innerHTML = `
            <div>
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">
                    <h3>${land.landName}</h3>
                    <span class="badge ${badgeClass}">${land.status}</span>
                </div>
                <p style="font-size:0.9rem; color:#414941;">Jenis Tanah: <strong>${land.soilType}</strong></p>
                <p style="font-size:0.9rem; color:#414941;">Luas: <strong>${land.areaSize} Ha</strong></p>
                <p style="font-size:0.9rem; color:#414941;"><span aria-hidden="true">📍</span> ${land.location}</p>
            </div>
            ${actionButtons}
        `;

        if (adminAccess) {
            card.querySelector('.btn-edit').addEventListener('click', () => {
                document.querySelector('#edit-land-id').value = land.id;
                document.querySelector('#land-name').value = land.landName;
                document.querySelector('#soil-type').value = land.soilType;
                document.querySelector('#area-size').value = land.areaSize;
                document.querySelector('#land-status').value = land.status;
                document.querySelector('#location').value = land.location;
                document.querySelector('#form-title').textContent = 'Edit Data Lahan';
                document.querySelector('#btn-submit-land').textContent = 'Perbarui Lahan';
                const cancelBtn = document.querySelector('#btn-cancel-edit');
                if (cancelBtn) cancelBtn.style.display = 'inline-block';
                document.querySelector('#land-name')?.focus();
            });

            card.querySelector('.btn-delete').addEventListener('click', async () => {
                if (confirm(`Hapus lahan ${land.landName}?`)) {
                    try {
                        await deleteLand(land.id);
                        renderLandsCRUD();
                    } catch (err) {
                        alert(err.message);
                    }
                }
            });
        }

        container.append(card);
    });
};

export const renderPlantsCRUD = () => {
    const container = document.querySelector('#plant-crud-container');
    if (!container) return;

    const plants = getPlants();
    const lands = getAllLandsReference();
    const adminAccess = isAdmin();
    container.innerHTML = '';

    if (!plants || plants.length === 0) {
        renderEmptyState(container);
        return;
    }

    plants.forEach((plant) => {
        const parentLand = lands.find((l) => Number(l.id) === Number(plant.landId));
        const landName = parentLand ? parentLand.landName : 'Lahan Tidak Ditemukan';

        const card = document.createElement('article');
        card.className = 'land-card';
        const badgeClass =
            plant.status === 'Baik' || plant.status === 'Baik & Subur'
                ? 'badge-aktif'
                : 'badge-perhatian';

        const actionButtons = adminAccess
            ? `
            <div style="display: flex; gap: 8px; align-items: center; margin-top: 12px;">
                <button type="button" class="btn-edit" data-id="${plant.id}" aria-label="Edit tanaman ${plant.name}" style="background: #E2E8F0; color: #1E293B; border: none; padding: 6px 12px; border-radius: 6px; cursor: pointer; font-weight: 600;">Edit <span aria-hidden="true">✏️</span></button>
                <button type="button" class="btn-delete" data-id="${plant.id}" aria-label="Hapus tanaman ${plant.name}">Hapus <span aria-hidden="true">🗑️</span></button>
            </div>
        `
            : `<span style="font-size: 0.8rem; color: #414941;">Mode Baca (User)</span>`;

        card.innerHTML = `
            <div>
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">
                    <h3>${plant.name}</h3>
                    <span class="badge ${badgeClass}">${plant.status}</span>
                </div>
                <p style="font-size:0.9rem; color:#414941;">Lokasi Lahan: <strong><span aria-hidden="true">🌾</span> ${landName}</strong></p>
                <p style="font-size:0.9rem; color:#414941;">Kategori: <strong>${plant.type}</strong></p>
                <p style="font-size:0.9rem; color:#414941;">Jumlah Plot: <strong>${plant.quantity} Plot</strong></p>
            </div>
            ${actionButtons}
        `;

        if (adminAccess) {
            card.querySelector('.btn-edit').addEventListener('click', () => {
                const target = getPlantById(plant.id);
                if (!target) return;
                document.querySelector('#edit-plant-id').value = target.id;
                document.querySelector('#plant-land-id').value = target.landId;
                document.querySelector('#plant-name').value = target.name;
                document.querySelector('#plant-type').value = target.type;
                document.querySelector('#plant-quantity').value = target.quantity;
                document.querySelector('#plant-status').value = target.status;
                document.querySelector('#plant-form-title').textContent = 'Edit Data Tanaman';
                document.querySelector('#btn-submit-plant').textContent = 'Perbarui Tanaman';
                const cancelBtn = document.querySelector('#btn-cancel-plant-edit');
                if (cancelBtn) cancelBtn.style.display = 'inline-block';
                document.querySelector('#plant-name')?.focus();
            });

            card.querySelector('.btn-delete').addEventListener('click', async () => {
                if (confirm(`Hapus tanaman ${plant.name}?`)) {
                    try {
                        await deletePlant(plant.id);
                        renderPlantsCRUD();
                    } catch (err) {
                        alert(err.message);
                    }
                }
            });
        }

        container.append(card);
    });
};