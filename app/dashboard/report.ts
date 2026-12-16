export type Counts = {
  likes: number;
  saves: number;
  replies: number;
  shares: number;
  follows: number;
  trivia: number;
  submissions: number;
};
export type Account = Counts & {
  handle: string;
  name: string;
  avatar: string;
  joined: number | null;
  channel: string | null;
  last: number | null;
  activeDays: number;
};
export type Report = {
  asOf: number;
  days: number;
  page: number;
  overview: {
    total: number;
    signups: number;
    active: number;
    creators: number;
    early: number;
    eligible: number;
    returned: number;
    fullWeek: number;
  } & Counts;
  trend: { day: number; signups: number; active: number }[];
  channels: { name: string; value: number }[];
  matches: number;
  accounts: Account[];
};
export const pageSize = 15;
