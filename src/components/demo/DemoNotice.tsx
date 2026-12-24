import { Link } from "react-router-dom";
import { FlaskConical } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

/** Tells people in the demo what is real and where their data goes. */
const DemoNotice = ({ className = "" }: { className?: string }) => {
  const { isGuest } = useAuth();
  if (!isGuest) return null;

  return (
    <div
      role="note"
      className={`flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-left text-sm text-foreground ${className}`}
    >
      <FlaskConical className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" aria-hidden="true" />
      <p>
        You're in the demo. Every applicant is made up, and your history stays in this browser.{" "}
        <Link to="/auth" className="whitespace-nowrap font-medium text-primary underline-offset-4 hover:underline">
          Sign in
        </Link>{" "}
        to use an account.
      </p>
    </div>
  );
};

export default DemoNotice;
