import { Participant, Prize, Category } from '../types';

const API_BASE = '/api';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

// --- Admin PIN (#4) ---
export const getAdminPin = (): string => {
    try {
        return localStorage.getItem('adminPin') || '1234';
    } catch {
        return '1234';
    }
};

export const setAdminPin = (pin: string): void => {
    try {
        localStorage.setItem('adminPin', pin);
    } catch {}
};

/** Headers for regular read/write requests (no PIN needed) */
const headers = () => ({ ...JSON_HEADERS });

/** Headers for destructive requests that require admin PIN */
const adminHeaders = () => ({
    ...JSON_HEADERS,
    'x-admin-pin': getAdminPin(),
});

// Helper for error handling
async function handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API Error ${response.status}: ${errorText}`);
    }
    return response.json();
}

export const api = {
    // Health
    checkHealth: () => fetch(`${API_BASE}/health`).then(r => r.json()),

    // State
    getInitialState: async () => {
        return handleResponse<any>(await fetch(`${API_BASE}/state`));
    },

    // Categories
    getCategories: async () => {
        return handleResponse<Category[]>(await fetch(`${API_BASE}/categories`));
    },

    addCategory: async (c: Category) => {
        return handleResponse<Category>(await fetch(`${API_BASE}/categories`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify(c),
        }));
    },

    updateCategory: async (c: Category) => {
        return handleResponse<Category>(await fetch(`${API_BASE}/categories/${c.id}`, {
            method: 'PUT',
            headers: headers(),
            body: JSON.stringify(c),
        }));
    },

    deleteCategory: async (id: string) => {
        return handleResponse<{ success: true }>(await fetch(`${API_BASE}/categories/${id}`, {
            method: 'DELETE',
            headers: adminHeaders(),
        }));
    },

    // Participants
    addParticipant: async (p: Participant) => {
        return handleResponse<Participant>(await fetch(`${API_BASE}/participants`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify(p),
        }));
    },

    bulkAddParticipants: async (participants: Participant[]) => {
        return handleResponse<Participant[]>(await fetch(`${API_BASE}/participants/bulk`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify(participants),
        }));
    },

    deleteParticipant: async (id: string) => {
        return handleResponse<{ success: true }>(await fetch(`${API_BASE}/participants/${id}`, {
            method: 'DELETE',
            headers: adminHeaders(),
        }));
    },

    // Prizes
    addPrize: async (p: Prize) => {
        return handleResponse<Prize>(await fetch(`${API_BASE}/prizes`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify(p),
        }));
    },

    bulkAddPrizes: async (prizes: Prize[]) => {
        return handleResponse<any>(await fetch(`${API_BASE}/prizes/bulk`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify(prizes),
        }));
    },

    updatePrize: async (p: Prize) => {
        return handleResponse<Prize>(await fetch(`${API_BASE}/prizes/${p.id}`, {
            method: 'PUT',
            headers: headers(),
            body: JSON.stringify(p),
        }));
    },

    deletePrize: async (id: string) => {
        return handleResponse<{ success: true }>(await fetch(`${API_BASE}/prizes/${id}`, {
            method: 'DELETE',
            headers: adminHeaders(),
        }));
    },

    // Settings
    updateSetting: async (key: string, value: string | null) => {
        return handleResponse<{ key: string; value: string }>(await fetch(`${API_BASE}/settings`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify({ key, value }),
        }));
    },

    // Complex Flows
    setWinner: async (winnerId: string, prizeId: string | null, cycle?: number) => {
        return handleResponse<{ success: true }>(await fetch(`${API_BASE}/winner`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify({ winnerId, prizeId, cycle })
        }));
    },

    // Reset actions require admin PIN
    resetRound: async () => {
        return handleResponse<{ success: true }>(await fetch(`${API_BASE}/reset-round`, {
            method: 'POST',
            headers: adminHeaders(),
        }));
    },

    resetData: async () => {
        return handleResponse<{ success: true }>(await fetch(`${API_BASE}/reset-data`, {
            method: 'POST',
            headers: adminHeaders(),
        }));
    }
};
