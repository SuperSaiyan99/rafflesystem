import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { GlobalState, Action, AppStage, Participant, Prize } from '../types';
import { api } from '../utils/api';

const initialState: GlobalState = {
  participants: [],
  prizes: [],
  currentPrizeId: null,
  selectedBatch: null,
  selectedWinnerId: null,
  stage: AppStage.ADMIN,
  eventLogo: undefined,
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
    case 'SET_STAGE':
      return { ...state, stage: action.payload };
    case 'SET_CURRENT_PRIZE':
      return { ...state, currentPrizeId: action.payload };
    case 'SET_SELECTED_BATCH':
      return { ...state, selectedBatch: action.payload };
    case 'SET_EVENT_LOGO':
      return { ...state, eventLogo: action.payload };
    case 'SET_WINNER':
      const winnerParticipant = state.participants.find(p => p.id === action.payload);
      const currentPrize = state.prizes.find(p => p.id === state.currentPrizeId);

      const updatedPrizes = state.prizes.map(p =>
        p.id === state.currentPrizeId ? {
          ...p,
          isAwarded: true,
          winnerName: winnerParticipant?.name,
          winnerBatch: winnerParticipant?.batch
        } : p
      );

      const updatedParticipants = state.participants.map(p =>
        p.id === action.payload && currentPrize?.category === 'NORMAL'
          ? { ...p, hasWon: true }
          : p
      );

      return {
        ...state,
        selectedWinnerId: action.payload,
        stage: AppStage.WINNER,
        prizes: updatedPrizes,
        participants: updatedParticipants
      };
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
        currentPrizeId: null,
        selectedBatch: null,
        selectedWinnerId: null,
        stage: AppStage.ADMIN,
        eventLogo: undefined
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

  // Load initial state from API
  useEffect(() => {
    api.getInitialState().then((data) => {
      // Basic validation or just trusting the backend
      if (data) {
        rawDispatch({ type: 'LOAD_STATE', payload: data });
      }
    }).catch(err => console.error("Failed to load state", err));
  }, []);

  const dispatch = async (action: Action) => {
    // Optimistic Update
    rawDispatch(action);

    // Sync with Backend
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
        case 'SET_STAGE':
          await api.updateSetting('stage', action.payload);
          break;
        case 'SET_CURRENT_PRIZE':
          await api.updateSetting('currentPrizeId', action.payload);
          break;
        case 'SET_SELECTED_BATCH':
          await api.updateSetting('selectedBatch', action.payload);
          break;
        case 'SET_WINNER':
          // Logic implies current prize is the one being won
          await api.setWinner(action.payload, state.currentPrizeId);
          break;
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
          // No-op for backend
          break;
      }
    } catch (error) {
      console.error("Failed to sync action", action.type, error);
      // In a production app, we might revert state here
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