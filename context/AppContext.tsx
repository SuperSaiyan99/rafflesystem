import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { GlobalState, Action, AppStage } from '../types';
import { api } from '../utils/api';

const initialState: GlobalState = {
  participants: [],
  prizes: [],
  categories: [],
  currentPrizeId: null,
  selectedBatch: null,
  selectedWinnerId: null,
  stage: AppStage.ADMIN,
  eventLogo: undefined,
  repeatMode: 'STRICT_ONE_WIN_TOTAL',
  currentCycle: 1,
};

const reducer = (state: GlobalState, action: Action): GlobalState => {
  switch (action.type) {
    case 'LOAD_STATE':
      return { ...state, ...action.payload };
    case 'ADD_PARTICIPANT':
      return { ...state, participants: [...state.participants, action.payload] };
    case 'BULK_ADD_PARTICIPANTS':
      return { ...state, participants: [...state.participants, ...action.payload] };
    case 'DELETE_PARTICIPANT':
      return { ...state, participants: state.participants.filter(p => p.id !== action.payload) };
    case 'ADD_PRIZE':
      return { ...state, prizes: [...state.prizes, action.payload] };
    case 'UPDATE_PRIZE':
      return {
        ...state,
        prizes: state.prizes.map(p => (p.id === action.payload.id ? action.payload : p)),
      };
    case 'DELETE_PRIZE':
      return { ...state, prizes: state.prizes.filter(p => p.id !== action.payload) };
    case 'BULK_ADD_PRIZES':
      return { ...state, prizes: [...state.prizes, ...action.payload] };
    case 'ADD_CATEGORY':
      return { ...state, categories: [...state.categories, action.payload] };
    case 'UPDATE_CATEGORY':
      return {
        ...state,
        categories: state.categories.map(c => (c.id === action.payload.id ? action.payload : c)),
      };
    case 'DELETE_CATEGORY':
      return { ...state, categories: state.categories.filter(c => c.id !== action.payload) };
    case 'SET_CATEGORIES':
      return { ...state, categories: action.payload };
    case 'SET_STAGE':
      return { ...state, stage: action.payload };
    case 'SET_CURRENT_PRIZE':
      return { ...state, currentPrizeId: action.payload };
    case 'SET_SELECTED_BATCH':
      return { ...state, selectedBatch: action.payload };
    case 'SET_EVENT_LOGO':
      return { ...state, eventLogo: action.payload };
    case 'SET_REPEAT_MODE':
      return { ...state, repeatMode: action.payload };
    case 'SET_CURRENT_CYCLE':
      return { ...state, currentCycle: action.payload };
    case 'START_NEXT_CYCLE':
      return { ...state, currentCycle: state.currentCycle + 1 };
    case 'SET_WINNER': {
      const winnerId = typeof action.payload === 'string' ? action.payload : action.payload.winnerId;
      const cycle = typeof action.payload === 'string' ? state.currentCycle : (action.payload.cycle || state.currentCycle);

      const winnerParticipant = state.participants.find(p => p.id === winnerId);

      const updatedPrizes = state.prizes.map(p =>
        p.id === state.currentPrizeId ? {
          ...p,
          isAwarded: true,
          winnerId: winnerId,
          winnerName: winnerParticipant?.name,
          winnerBatch: winnerParticipant?.batch,
          cycle: cycle
        } : p
      );

      const updatedParticipants = state.participants.map(p =>
        p.id === winnerId ? { ...p, hasWon: true } : p
      );

      return {
        ...state,
        selectedWinnerId: winnerId,
        stage: AppStage.WINNER,
        prizes: updatedPrizes,
        participants: updatedParticipants
      };
    }
    case 'RESET_ROUND':
      return {
        ...state,
        stage: AppStage.STANDBY,
        currentPrizeId: null,
        selectedBatch: null,
        selectedWinnerId: null,
      };
    case 'RESET_DATA':
      return {
        participants: [],
        prizes: [],
        categories: [],
        currentPrizeId: null,
        selectedBatch: null,
        selectedWinnerId: null,
        stage: AppStage.ADMIN,
        eventLogo: undefined,
        repeatMode: 'STRICT_ONE_WIN_TOTAL',
        currentCycle: 1
      };
    default:
      return state;
  }
};

interface AppContextType {
  state: GlobalState;
  dispatch: (action: Action) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, rawDispatch] = useReducer(reducer, initialState);

  // Load initial state from API on mount
  useEffect(() => {
    api.getInitialState().then((data) => {
      if (data) rawDispatch({ type: 'LOAD_STATE', payload: data });
    }).catch(err => console.error('Failed to load initial state', err));
  }, []);

  // Poll server every 5 seconds to keep all open tabs in sync.
  useEffect(() => {
    const syncFromServer = () => {
      if (document.hidden) return;
      api.getInitialState()
        .then(data => {
          if (data) rawDispatch({ type: 'LOAD_STATE', payload: data });
        })
        .catch(err => console.error('State polling failed:', err));
    };

    const interval = setInterval(syncFromServer, 5000);
    return () => clearInterval(interval);
  }, []);

  const dispatch = async (action: Action): Promise<void> => {
    // Guard SET_WINNER — abort if no prize is currently selected
    if (action.type === 'SET_WINNER' && !state.currentPrizeId) {
      const msg = 'Cannot confirm winner: no prize is currently selected.';
      console.error(msg);
      throw new Error(msg);
    }

    // Optimistic update
    rawDispatch(action);

    // Sync with backend
    try {
      switch (action.type) {
        case 'ADD_PARTICIPANT':
          await api.addParticipant(action.payload);
          break;
        case 'BULK_ADD_PARTICIPANTS':
          await api.bulkAddParticipants(action.payload);
          break;
        case 'DELETE_PARTICIPANT':
          await api.deleteParticipant(action.payload);
          break;
        case 'ADD_PRIZE':
          await api.addPrize(action.payload);
          break;
        case 'UPDATE_PRIZE':
          await api.updatePrize(action.payload);
          break;
        case 'DELETE_PRIZE':
          await api.deletePrize(action.payload);
          break;
        case 'BULK_ADD_PRIZES':
          await api.bulkAddPrizes(action.payload);
          break;
        case 'ADD_CATEGORY':
          await api.addCategory(action.payload);
          break;
        case 'UPDATE_CATEGORY':
          await api.updateCategory(action.payload);
          break;
        case 'DELETE_CATEGORY':
          await api.deleteCategory(action.payload);
          break;
        case 'SET_CATEGORIES':
          // Local update only
          break;
        case 'SET_STAGE':
          await api.updateSetting('stage', action.payload);
          break;
        case 'SET_CURRENT_PRIZE':
          await api.updateSetting('currentPrizeId', action.payload);
          break;
        case 'SET_SELECTED_BATCH':
          await api.updateSetting('selectedBatch', action.payload);
          break;
        case 'SET_REPEAT_MODE':
          await api.updateSetting('repeatMode', action.payload);
          break;
        case 'SET_CURRENT_CYCLE':
          await api.updateSetting('currentCycle', String(action.payload));
          break;
        case 'START_NEXT_CYCLE':
          await api.updateSetting('currentCycle', String(state.currentCycle + 1));
          break;
        case 'SET_WINNER': {
          const winnerId = typeof action.payload === 'string' ? action.payload : action.payload.winnerId;
          const cycle = typeof action.payload === 'string' ? state.currentCycle : (action.payload.cycle || state.currentCycle);
          await api.setWinner(winnerId, state.currentPrizeId, cycle);
          break;
        }
        case 'SET_EVENT_LOGO':
          await api.updateSetting('eventLogo', action.payload || null);
          break;
        case 'RESET_ROUND':
          await api.resetRound();
          break;
        case 'RESET_DATA':
          await api.resetData();
          break;
        case 'LOAD_STATE':
          break;
      }
    } catch (error) {
      console.error('Failed to sync action to server:', action.type, error);

      // Rollback
      try {
        const freshState = await api.getInitialState();
        if (freshState) rawDispatch({ type: 'LOAD_STATE', payload: freshState });
      } catch (rollbackErr) {
        console.error('State rollback failed:', rollbackErr);
      }

      throw error;
    }
  };

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};