export const API_BASE_URL = 'https://guise-enforcer-cattail.ngrok-free.dev/api/v1';

export const getToken = () => localStorage.getItem('mytani_access_token');

export const getCurrentUser = () => {
    try {
        return JSON.parse(localStorage.getItem('taniKuy_registeredUser'));
    } catch {
        return null;
    }
};

export const isAdmin = () => {
    const user = getCurrentUser();
    return user && user.role === 'admin';
};

export const saveSession = (token, user) => {
    if (token) localStorage.setItem('mytani_access_token', token);
    if (user) localStorage.setItem('taniKuy_registeredUser', JSON.stringify(user));
};

export const clearSession = () => {
    localStorage.removeItem('mytani_access_token');
    localStorage.removeItem('taniKuy_registeredUser');
};

export async function apiRequest(endpoint, options = {}) {
    const token = getToken();
    const headers = {
        'Accept': 'application/json',
        'ngrok-skip-browser-warning': 'true',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {})
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers
    });

    const result = await response.json().catch(() => ({}));

    // Jangan redirect jika request berasal dari halaman login/register (/auth/) atau endpoint publik
    if (response.status === 401 && !endpoint.includes('/auth/') && !endpoint.includes('/public/')) {
        clearSession();
        window.location.href = 'login.html';
        throw new Error(result.message || 'Sesi berakhir. Silakan login kembali.');
    }

    if (!response.ok) {
        let errorMsg = result.message || `HTTP Error! Status: ${response.status} (${response.statusText})`;
        if (result.errors && typeof result.errors === 'object') {
            const firstErr = Object.values(result.errors)[0];
            errorMsg = Array.isArray(firstErr) ? firstErr[0] : firstErr;
        }
        throw new Error(errorMsg);
    }

    return result;
}