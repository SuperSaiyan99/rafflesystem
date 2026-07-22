import { Participant, Prize, AppStage } from '../types';

const API_BASE = '/api';

const headers = {
    'Content-Type': 'application/json',
};

// Helper for error handling
async function handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API Error: ${response.status} - ${errorText}`);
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

    // Participants
    addParticipant: async (p: Participant) => {
        return handleResponse<Participant>(await fetch(`${API_BASE}/participants`, {
            method: 'POST',
            headers,
            body: JSON.stringify(p),
        }));
    },

    bulkAddParticipants: async (participants: Participant[]) => {
        return handleResponse<Participant[]>(await fetch(`${API_BASE}/participants/bulk`, {
            method: 'POST',
            headers,
            body: JSON.stringify(participants),
        }));
    },

    deleteParticipant: async (id: string) => {
        return handleResponse<{ success: true }>(await fetch(`${API_BASE}/participants/${id}`, {
            method: 'DELETE',
        }));
    },

    // Prizes
    addPrize: async (p: Prize) => {
        return handleResponse<Prize>(await fetch(`${API_BASE}/prizes`, {
            method: 'POST',
            headers,
            body: JSON.stringify(p),
        }));
    },

    bulkAddPrizes: async (prizes: Prize[]) => {
        return handleResponse<any>(await fetch(`${API_BASE}/prizes/bulk`, {
            method: 'POST',
            headers,
            body: JSON.stringify(prizes),
        }));
    },

    updatePrize: async (p: Prize) => {
        return handleResponse<Prize>(await fetch(`${API_BASE}/prizes/${p.id}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify(p),
        }));
    },

    deletePrize: async (id: string) => {
        return handleResponse<{ success: true }>(await fetch(`${API_BASE}/prizes/${id}`, {
            method: 'DELETE',
        }));
    },

    // Settings
    updateSetting: async (key: string, value: string | null) => {
        return handleResponse<{ key: string; value: string }>(await fetch(`${API_BASE}/settings`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ key, value }),
        }));
    },

    // Complex Flows
    setWinner: async (winnerId: string, prizeId: string | null) => {
        return handleResponse<{ success: true }>(await fetch(`${API_BASE}/winner`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ winnerId, prizeId })
        }));
    },

    resetRound: async () => {
        return handleResponse<{ success: true }>(await fetch(`${API_BASE}/reset-round`, {
            method: 'POST'
        }));
    },

    resetData: async () => {
        return handleResponse<{ success: true }>(await fetch(`${API_BASE}/reset-data`, {
            method: 'POST'
        }));
    }
};
