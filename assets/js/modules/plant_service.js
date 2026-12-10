import { apiRequest, getCurrentUser } from './api_service.js';
import { fetchLands } from './land_service.js';

let cachedPlants = [];

const mapPlantFromApi = (item) => ({
    id: item.id,
    landId: Number(item.land_id),
    name: item.plant_name || item.name || 'Tanpa Nama',
    type: item.plant_type || item.category || item.type || '-',
    quantity: Number(item.plant_quantity ?? item.quantity ?? 0),
    status: item.status || 'Baik'
});

export const fetchPlants = async ({ page = 1, perPage = 100, search = '', status = '' } = {}) => {
    const params = new URLSearchParams({
        page: String(page),
        per_page: String(perPage)
    });
    if (search.trim()) params.set('search', search.trim());
    if (status && status !== 'Semua') params.set('status', status);

    const envelope = await apiRequest(`/plants?${params.toString()}`, { method: 'GET' });
    cachedPlants = (envelope.data || []).map(mapPlantFromApi);
    return { data: cachedPlants, pagination: envelope.pagination };
};

export const getPlants = () => cachedPlants;

export const getPlantById = (id) => cachedPlants.find(p => p.id === Number(id));

export const addPlant = async (plantData) => {
    const payload = {
        land_id: Number(plantData.landId || plantData.land_id),
        plant_name: plantData.plantName || plantData.name,
        plant_type: plantData.plantType || plantData.type,
        quantity: Number(plantData.plantQuantity ?? plantData.quantity) || 1,
        status: plantData.plantStatus || plantData.status || 'Baik'
    };
    const res = await apiRequest('/plants', {
        method: 'POST',
        body: JSON.stringify(payload)
    });
    await fetchPlants();
    return res.data;
};

export const addPlantAtomic = async (atomicData) => {
    const user = getCurrentUser();
    const payload = {
        user_id: user ? Number(user.id) : 1,
        land_name: atomicData.landName,
        soil_type: atomicData.soilType,
        area_size: Number(atomicData.areaSize),
        location: atomicData.location,
        plant_name: atomicData.plantName,
        plant_type: atomicData.plantType,
        plant_quantity: Number(atomicData.plantQuantity) || 1
    };
    const res = await apiRequest('/plants/atomic', {
        method: 'POST',
        body: JSON.stringify(payload)
    });
    await Promise.all([fetchLands(), fetchPlants()]);
    return res.data;
};

export const updatePlant = async (id, plantData) => {
    const payload = {
        land_id: Number(plantData.landId || plantData.land_id),
        plant_name: plantData.plantName || plantData.name,
        plant_type: plantData.plantType || plantData.type,
        quantity: Number(plantData.plantQuantity ?? plantData.quantity) || 1,
        status: plantData.plantStatus || plantData.status || 'Baik'
    };
    const res = await apiRequest(`/plants/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
    });
    await fetchPlants();
    return res.data;
};

export const deletePlant = async (id) => {
    await apiRequest(`/plants/${id}`, { method: 'DELETE' });
    await fetchPlants();
};

export const filterPlantsByStatus = (status) => {
    if (!status || status === 'Semua') return cachedPlants;
    return cachedPlants.filter(p => p.status === status);
};

export const searchPlants = (query = '', status = 'Semua') => {
    const q = query.toLowerCase().trim();
    return filterPlantsByStatus(status).filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.type.toLowerCase().includes(q)
    );
};