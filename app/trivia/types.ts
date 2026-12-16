export const groupLimit = 12,
  rounds = 5,
  seconds = 30;
export type Card = {
  id: string;
  name: string;
  listed: boolean;
  size: number;
  stage: number;
  host: boolean;
};
export type Directory = { mine: Card[]; open: Card[] };
export type Player = {
  id: string;
  name: string;
  avatar: string;
  handle: string;
  score: number;
  answered: boolean;
};
export type Question = {
  prompt: string;
  options: string[];
  topic: string;
  mine: number | null;
  end: number;
  reveal: null | {
    correct: number;
    explanation: string;
    source: string;
    url: string;
  };
};
export type Room = {
  id: string;
  name: string;
  listed: boolean;
  code: string;
  stage: number;
  round: string;
  serverTime: number;
  host: string;
  players: Player[];
  question: Question | null;
  canAdvance: boolean;
  canStart: boolean;
};
