export type CategoryKind = "game" | "person" | "team" | "media";

export interface Nominee {
  id: string;
  title: string;
  subtitle?: string;
  developer?: string;
  publisher?: string;
  image?: string;
  gameKey?: string;
}

export interface Category {
  id: string;
  name: string;
  namePt: string;
  description: string;
  link?: { label: string; href: string };
  kind: CategoryKind;
  note?: string;
  nominees: Nominee[];
}

export interface Pick {
  prediction: string | null;
  wish: string | null;
  skipped: boolean;
}

export interface Ballot {
  deviceId: string;
  nickname: string;
  createdAt: Date;
  updatedAt: Date;
  picks: Record<string, Pick>;
}

export interface AppState {
  votingOpen: boolean;
  resultsReleased: boolean;
  winners: Record<string, string>;
}

export interface PersonalGame {
  id: string;
  title: string;
  developer: string;
  imageVersion: number | null;
}

export interface PersonalPick {
  skipped: boolean;
  game: PersonalGame | null;
}

export interface PersonalGameWithVoters extends PersonalGame {
  voters: string[];
}
