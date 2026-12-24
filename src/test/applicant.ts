import type { Applicant } from "@/lib/api";

/** A small but complete applicant for tests. */
export const makeApplicant = (email = "ada@gmail.com"): Applicant => ({
  id: "1",
  email,
  name: { first: "Ada", middle: "Grace", last: "Obi", full: "Ada Grace Obi" },
  phone: "+234 801234567",
  occupation: "Teacher",
  location: { city: "Lagos", country: "Nigeria", address: "1 Main Street", coordinates: { lat: 6.5, lng: 3.4 } },
  network: { isp: "MTN", ip_address: "10.0.0.1", ip_location: "Lagos", ip_matches_declared_address: true },
  sim_registration: "VERIFIED",
  activity_log: { last_email_login: "2026-12-01T10:00:00Z", last_sim_activity: "2026-12-01T11:00:00Z", email_sim_sync: true },
  device_fingerprint: {
    device_id: "d1",
    device_type: "Android",
    model: "Tecno Spark",
    os_version: "Android 13",
    is_rooted: false,
    vpn_detected: false,
  },
  bank_accounts: [{ bank_name: "GTBank", account_number: "0123456789", account_type: "Savings", status: "Active" }],
  tfd: { currency: "NGN", currency_symbol: "₦", outstanding_debt: 45000, loan_history: [] },
  bsi: { location_consistency: 90, device_stability: 85, sim_changes: 88, ip_region_match: 90, travel_frequency: 80 },
  apex_score: 82,
  risk_level: "Low",
  action_recommendation: {
    decision: "Approve",
    recommended_loan_amount: 100000,
    max_loan_amount: 140000,
    interest_rate_range: "10-14%",
    repayment_period: "6-12 months",
    reasoning: [],
    conditions: [],
  },
  created_at: "2026-12-01T12:00:00Z",
});
