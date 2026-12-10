import { apiRequest, getCurrentUser } from './api_service.js';

let cachedLands = [];
let allLandsCache = [];

const mapLandFromApi = (item) => ({
    id: item.id,
    userId: item.user_id,
    landName: item.land_name,
    soilType: item.soil_type,
    areaSize: Number(item.area_size),
    status: item.status,
    location: item.location
});

export const fetchLands = async ({ page = 1, perPage = 100, search = '', status = '' } = {}) => {
    const params = new URLSearchParams({
        page: String(page),
        per_page: String(perPage)
    });
    if (search.trim()) params.set('search', search.trim());
    if (status && status !== 'Semua') params.set('status', status);

    const envelope = await apiRequest(`/lands?${params.toString()}`, { method: 'GET' });
    cachedLands = (envelope.data || []).map(mapLandFromApi);

    // Jika tidak sedang difilter, perbarui juga referensi seluruh lahan
    if (!search.trim() && (!status || status === 'Semua') && perPage >= 100) {
        allLandsCache = [...cachedLands];
    }

    return { data: cachedLands, pagination: envelope.pagination };
};

export const fetchAllLandsReference = async () => {
    const envelope = await apiRequest('/lands?page=1&per_page=100', { method: 'GET' });
    allLandsCache = (envelope.data || []).map(mapLandFromApi);
    return allLandsCache;
};

export const getLands = () => cachedLands;

export const getAllLandsReference = () => (allLandsCache.length > 0 ? allLandsCache : cachedLands);

export const addLand = async (landData) => {
    const user = getCurrentUser();
    const payload = {
        user_id: user ? Number(user.id) : 1,
        land_name: landData.landName,
        soil_type: landData.soilType,
        area_size: Number(landData.areaSize),
        status: landData.status || 'Aktif',
        location: landData.location
    };
    const res = await apiRequest('/lands', {
        method: 'POST',
        body: JSON.stringify(payload)
    });
    await Promise.all([fetchLands(), fetchAllLandsReference()]);
    return res.data;
};

export const updateLand = async (id, landData) => {
    const payload = {
        land_name: landData.landName,
        soil_type: landData.soilType,
        area_size: Number(landData.areaSize),
        status: landData.status,
        location: landData.location
    };
    const res = await apiRequest(`/lands/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
    });
    await Promise.all([fetchLands(), fetchAllLandsReference()]);
    return res.data;
};

export const deleteLand = async (id) => {
    await apiRequest(`/lands/${id}`, { method: 'DELETE' });
    await Promise.all([fetchLands(), fetchAllLandsReference()]);
};

export const calculateTotalArea = (lands = getAllLandsReference()) => {
    return lands.reduce((sum, item) => sum + (Number(item.areaSize) || 0), 0).toFixed(2);
};

export const filterLandsByStatus = (status) => {
    if (!status || status === 'Semua') return cachedLands;
    return cachedLands.filter(l => l.status === status);
};

export const searchLands = (query = '', status = 'Semua') => {
    const q = query.toLowerCase().trim();
    return filterLandsByStatus(status).filter(l =>
        l.landName.toLowerCase().includes(q) ||
        l.location.toLowerCase().includes(q) ||
        l.soilType.toLowerCase().includes(q)
    );
};