// ApexScore API Service
const API_BASE = import.meta.env.VITE_API_URL || "https://apexscore.onrender.com";

// The scoring server sleeps when nobody uses it and can take up to a minute to wake up.
const TIMEOUT_MS = 75_000;
const RETRY_DELAYS_MS = [2_000, 5_000];
const SERVER_DOWN = "The scoring server didn't respond. Try again in a minute.";

export class ApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const request = async <T>(path: string): Promise<T> => {
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch(`${API_BASE}${path}`, { signal: controller.signal });
      if (response.ok) {
        return await response.json();
      }
      if (response.status < 500) {
        // The request itself was refused, so trying again would not help.
        const body = await response.json().catch(() => null);
        const reason = typeof body?.detail === "string" ? body.detail : "That request wasn't accepted.";
        throw new ApiError(reason, response.status);
      }
      if (attempt >= RETRY_DELAYS_MS.length) {
        throw new ApiError(SERVER_DOWN, response.status);
      }
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (controller.signal.aborted || attempt >= RETRY_DELAYS_MS.length) {
        throw new ApiError(SERVER_DOWN);
      }
    } finally {
      clearTimeout(timer);
    }

    await wait(RETRY_DELAYS_MS[attempt]);
  }
};

export interface ApplicantName {
  first: string;
  middle: string;
  last: string;
  full: string;
}

export interface Location {
  city: string;
  country: string;
  address: string;
  coordinates: {
    lat: number;
    lng: number;
  };
}

export interface Network {
  isp: string;
  ip_address: string;
  ip_location: string;
  ip_matches_declared_address: boolean;
}

export interface ActivityLog {
  last_email_login: string;
  last_sim_activity: string;
  email_sim_sync: boolean;
}

export interface DeviceFingerprint {
  device_id: string;
  device_type: string;
  model: string;
  os_version: string;
  is_rooted: boolean;
  vpn_detected: boolean;
}

export interface BankAccount {
  bank_name: string;
  account_number: string;
  account_type: string;
  status: string;
}

export interface LoanHistory {
  loan_id: string;
  institution: string;
  amount: number;
  currency: string;
  currency_symbol: string;
  purpose: string;
  disbursement_date: string;
  due_date: string;
  status: string;
  days_overdue: number | null;
  repayment_amount: number | null;
}

export interface TFD {
  currency: string;
  currency_symbol: string;
  outstanding_debt: number;
  loan_history: LoanHistory[];
}

export interface BSI {
  location_consistency: number;
  device_stability: number;
  sim_changes: number;
  ip_region_match: number;
  travel_frequency: number;
}

// AI Recommendation from API
export interface ActionRecommendation {
  decision: string;
  recommended_loan_amount: number;
  max_loan_amount: number;
  interest_rate_range: string;
  repayment_period: string;
  reasoning: string[];
  conditions: string[];
}

export interface Applicant {
  id: string;
  email: string;
  name: ApplicantName;
  phone: string;
  occupation: string;
  location: Location;
  network: Network;
  sim_registration: string;
  activity_log: ActivityLog;
  device_fingerprint: DeviceFingerprint;
  bank_accounts: BankAccount[];
  tfd: TFD;
  bsi: BSI;
  apex_score: number;
  risk_level: "Low" | "Medium" | "High";
  action_recommendation: ActionRecommendation;
  created_at: string;
}

export const api = {
  searchByEmail(email: string): Promise<Applicant> {
    return request(`/api/search?email=${encodeURIComponent(email)}`);
  },

  async getApplicant(id: string): Promise<Applicant | null> {
    try {
      return await request<Applicant>(`/api/applicant/${encodeURIComponent(id)}`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },

  listApplicants(limit: number = 50): Promise<{ applicants: Applicant[] }> {
    return request(`/api/applicants?limit=${limit}`);
  },

  getStats(): Promise<{
    total_applicants: number;
    active_defaults: number;
    high_risk_percentage: string;
  }> {
    return request("/api/stats");
  },

  /** Start waking the server early, so the first search is quick. */
  wake(): void {
    fetch(`${API_BASE}/`).catch(() => undefined);
  },
};
