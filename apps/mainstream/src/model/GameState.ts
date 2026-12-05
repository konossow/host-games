import type {MsRiddle} from "@host/shared";

export interface GameState {
  seed?: string;
  themes?: string[];
  // czas na odpowiedź (ms) - ustawiany przez hosta na ekranie konfiguracji, czytany przez wszystkie ekrany
  solvingTime: number;
  started: boolean;
  finished: boolean;
  countdown: boolean;
  totalRounds: number;
  // losowane przez hosta z Supabase (ms_get_riddles) po kliknięciu "Start"
  riddles: MsRiddle[];
  riddleIndex: number;
  revealAnswers: boolean;
}

export const defaultGameState: GameState = {
  solvingTime: 60,
  started: false,
  finished: false,
  totalRounds: 6,
  countdown: false,
  revealAnswers: false,
  riddles: [],
  riddleIndex: 0
}
