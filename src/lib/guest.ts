// Demo mode: lets people use the app without an account. Everything stays in this browser.
import type { User } from "@supabase/supabase-js";
import type { Applicant } from "./api";

export interface HistoryItem {
  id: string;
  user_id: string;
  applicant_email: string;
  applicant_name: string;
  apex_score: number;
  risk_level: string;
  applicant_data: Applicant;
  searched_at: string;
  created_at: string;
}

export interface GuestProfile {
  first_name: string | null;
  last_name: string | null;
  work_email: string | null;
  institution: string | null;
  department: string | null;
  position: string | null;
  avatar_url: string | null;
}

const KEYS = {
  active: "apexscore_guest",
  profile: "apexscore_guest_profile",
  history: "apexscore_guest_history",
};

const MAX_HISTORY = 50;

export const guestUser: User = {
  id: "guest",
  aud: "guest",
  app_metadata: {},
  user_metadata: {},
  created_at: "",
};

// localStorage can be full, blocked or hold broken data. None of that should stop the demo.
const read = <T>(key: string, fallback: T): T => {
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
};

const write = (key: string, value: unknown): void => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn("Could not save demo data:", error);
  }
};

export const guestStore = {
  isActive: () => read<boolean>(KEYS.active, false) === true,

  start: () => write(KEYS.active, true),

  end(): void {
    try {
      Object.values(KEYS).forEach((key) => window.localStorage.removeItem(key));
    } catch {
      // Nothing was saved, so there is nothing to remove.
    }
  },

  getProfile: (): GuestProfile => ({
    first_name: null,
    last_name: null,
    work_email: null,
    institution: null,
    department: null,
    position: null,
    avatar_url: null,
    ...read<Partial<GuestProfile>>(KEYS.profile, {}),
  }),

  saveProfile: (updates: Partial<GuestProfile>) =>
    write(KEYS.profile, { ...read<Partial<GuestProfile>>(KEYS.profile, {}), ...updates }),

  getHistory(): HistoryItem[] {
    const history = read<HistoryItem[]>(KEYS.history, []);
    return Array.isArray(history) ? history : [];
  },

  addToHistory(applicant: Applicant): void {
    const now = new Date().toISOString();
    const item: HistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      user_id: guestUser.id,
      applicant_email: applicant.email,
      applicant_name: applicant.name.full,
      apex_score: applicant.apex_score,
      risk_level: applicant.risk_level,
      applicant_data: applicant,
      searched_at: now,
      created_at: now,
    };
    write(KEYS.history, [item, ...guestStore.getHistory()].slice(0, MAX_HISTORY));
  },

  removeFromHistory: (id: string) =>
    write(KEYS.history, guestStore.getHistory().filter((item) => item.id !== id)),

  clearHistory: () => write(KEYS.history, []),
};
