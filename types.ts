export interface Participant {
  id: string;
  name: string;
  batch: string;
  ticketNumber?: string;
  department?: string;
  hasWon: boolean;
}

export type CategoryRepeatType = 'ONCE_PER_EVENT' | 'ONCE_PER_CYCLE' | 'UNLIMITED';

export interface Category {
  id: string;
  name: string;
  description?: string;
  repeatType: CategoryRepeatType;
  skipBatchStep: boolean;
  badgeColor: string;
  icon: string;
  displayOrder?: number;
}

export interface Prize {
  id: string;
  name: string;
  categoryId?: string;
  categoryName?: string;
  category?: Category;
  image?: string; // Base64 string or file path
  isAwarded: boolean;
  winnerId?: string;
  winnerName?: string;
  winnerBatch?: string;
  cycle?: number;
}

export enum AppStage {
  ADMIN = 'ADMIN',
  STANDBY = 'STANDBY', // Cycling batches
  PRIZE_REVEAL = 'PRIZE_REVEAL', // Show prize
  SPIN_BATCH = 'SPIN_BATCH',
  SPIN_NAME = 'SPIN_NAME',
  WINNER = 'WINNER',
}

export type RepeatMode = 'STRICT_ONE_WIN_TOTAL' | 'SEPARATE_CATEGORY_POOLS' | 'UNLIMITED_SPECIAL';

export interface GlobalState {
  participants: Participant[];
  prizes: Prize[];
  categories: Category[];
  currentPrizeId: string | null;
  selectedBatch: string | null;
  selectedWinnerId: string | null;
  stage: AppStage;
  eventLogo?: string;
  repeatMode: RepeatMode;
  currentCycle: number;
}

export type Action =
  | { type: 'ADD_PARTICIPANT'; payload: Participant }
  | { type: 'BULK_ADD_PARTICIPANTS'; payload: Participant[] }
  | { type: 'DELETE_PARTICIPANT'; payload: string }
  | { type: 'ADD_PRIZE'; payload: Prize }
  | { type: 'UPDATE_PRIZE'; payload: Prize }
  | { type: 'DELETE_PRIZE'; payload: string }
  | { type: 'BULK_ADD_PRIZES'; payload: Prize[] }
  | { type: 'ADD_CATEGORY'; payload: Category }
  | { type: 'UPDATE_CATEGORY'; payload: Category }
  | { type: 'DELETE_CATEGORY'; payload: string }
  | { type: 'SET_CATEGORIES'; payload: Category[] }
  | { type: 'LOAD_STATE'; payload: GlobalState }
  | { type: 'SET_STAGE'; payload: AppStage }
  | { type: 'SET_CURRENT_PRIZE'; payload: string }
  | { type: 'SET_SELECTED_BATCH'; payload: string | null }
  | { type: 'SET_WINNER'; payload: { winnerId: string; cycle?: number } | string }
  | { type: 'SET_EVENT_LOGO'; payload: string | undefined }
  | { type: 'SET_REPEAT_MODE'; payload: RepeatMode }
  | { type: 'SET_CURRENT_CYCLE'; payload: number }
  | { type: 'START_NEXT_CYCLE' }
  | { type: 'RESET_ROUND' }
  | { type: 'RESET_DATA' };