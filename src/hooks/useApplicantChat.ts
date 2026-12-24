import { useEffect, useState } from "react";
import { api, ApiError, Applicant } from "@/lib/api";

export interface ChatMessage {
  role: "assistant" | "user";
  content: string;
  applicant?: Applicant;
  timestamp: Date;
}

// Applicants the scoring server always has, one for each risk level.
export const SAMPLE_APPLICANTS = [
  { label: "Low risk", email: "fatimagarcia759@hotmail.com" },
  { label: "Medium risk", email: "gracejohnson774@outlook.com" },
  { label: "High risk", email: "blessingsilva961@gmail.com" },
];

const SLOW_AFTER_MS = 4_000;

const HELP =
  "I look applicants up by email. Type an address such as name@gmail.com, or pick one of the samples, and I'll check their identity, location, device, loan history and risk score.";

// Extract email from any input text
export const extractEmail = (text: string): string | null => {
  const match = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return match ? match[0].toLowerCase() : null;
};

const describe = (applicant: Applicant): string => {
  const { tfd } = applicant;
  return `Risk Assessment Complete for ${applicant.name.full}

Overall Risk Score: ${applicant.apex_score}/100 (${applicant.risk_level} Risk)
Location: ${applicant.location.city}, ${applicant.location.country}
IP Match: ${applicant.network.ip_matches_declared_address ? "Matches declared location" : "Location mismatch detected"}
VPN Status: ${applicant.device_fingerprint.vpn_detected ? "VPN Detected" : "No VPN"}
SIM Registration: ${applicant.sim_registration === "VERIFIED" ? "Verified" : "Unverified"}
Previous Loans: ${tfd.loan_history.length} loans on record
Outstanding Debt: ${tfd.currency_symbol}${tfd.outstanding_debt.toLocaleString()}

Decision: ${applicant.action_recommendation.decision}`;
};

/** The "type an email, get a risk assessment" chat shared by the home page and the dashboard. */
export const useApplicantChat = (greeting: string, onResult: (applicant: Applicant) => void) => {
  const [openedAt] = useState(() => new Date());
  const [replies, setReplies] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSlow, setIsSlow] = useState(false);

  // Wake the scoring server while the person is still reading the page.
  useEffect(() => api.wake(), []);

  useEffect(() => {
    if (!isLoading) {
      setIsSlow(false);
      return;
    }
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [isLoading]);

  const add = (message: Omit<ChatMessage, "timestamp">) =>
    setReplies((current) => [...current, { ...message, timestamp: new Date() }]);

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || isLoading) return;

    add({ role: "user", content });

    const email = extractEmail(content);
    if (!email) {
      add({ role: "assistant", content: HELP });
      return;
    }

    setIsLoading(true);
    try {
      const applicant = await api.searchByEmail(email);
      add({ role: "assistant", content: describe(applicant), applicant });
      onResult(applicant);
    } catch (error) {
      console.error("Search error:", error);
      add({
        role: "assistant",
        content: error instanceof ApiError ? error.message : "Something went wrong with that search. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const messages: ChatMessage[] = [{ role: "assistant", content: greeting, timestamp: openedAt }, ...replies];

  return { messages, isLoading, isSlow, send };
};
