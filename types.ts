export interface Participant {
  id: string;
  name: string;
  batch: string;
  hasWon: boolean;
}

export type PrizeCategory = 'NORMAL' | 'SPECIAL';

export interface Prize {
  id: string;
  name: string;
  category: PrizeCategory;
  image?: string; // Base64 string
  isAwarded: boolean;
  winnerName?: string;
  winnerBatch?: string;
}

export enum AppStage {
  ADMIN = 'ADMIN',
  STANDBY = 'STANDBY', // Cycling batches
  PRIZE_REVEAL = 'PRIZE_REVEAL', // Show prize
  SPIN_BATCH = 'SPIN_BATCH',
  SPIN_NAME = 'SPIN_NAME',
  WINNER = 'WINNER',
}

export interface GlobalState {
  participants: Participant[];
  prizes: Prize[];
  currentPrizeId: string | null;
  selectedBatch: string | null;
  selectedWinnerId: string | null;
  stage: AppStage;
  eventLogo?: string;
}

export type Action =
  | { type: 'ADD_PARTICIPANT'; payload: Participant }
  | { type: 'BULK_ADD_PARTICIPANTS'; payload: Participant[] }
  | { type: 'DELETE_PARTICIPANT'; payload: string }
  | { type: 'ADD_PRIZE'; payload: Prize }
  | { type: 'UPDATE_PRIZE'; payload: Prize }
  | { type: 'DELETE_PRIZE'; payload: string }
  | { type: 'BULK_ADD_PRIZES'; payload: Prize[] }
  | { type: 'LOAD_STATE'; payload: GlobalState }
  | { type: 'SET_STAGE'; payload: AppStage }
  | { type: 'SET_CURRENT_PRIZE'; payload: string }
  | { type: 'SET_SELECTED_BATCH'; payload: string | null }
  | { type: 'SET_WINNER'; payload: string }
  | { type: 'SET_EVENT_LOGO'; payload: string | undefined }
  | { type: 'RESET_ROUND' }
  | { type: 'RESET_DATA' };