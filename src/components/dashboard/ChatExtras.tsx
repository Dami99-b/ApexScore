import { useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SAMPLE_APPLICANTS } from "@/hooks/useApplicantChat";

export const SampleApplicants = ({ onPick, disabled }: { onPick: (email: string) => void; disabled: boolean }) => (
  <div className="space-y-2">
    <p className="text-xs text-muted-foreground">Or try a sample applicant:</p>
    <div className="flex flex-wrap gap-2">
      {SAMPLE_APPLICANTS.map((sample) => (
        <Button
          key={sample.email}
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => onPick(sample.email)}
        >
          {sample.label}
        </Button>
      ))}
    </div>
  </div>
);

/** Sits after the last message and scrolls it into view when `follow` changes. */
export const ChatEnd = ({ follow }: { follow: unknown }) => {
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [follow]);

  return <div ref={end} />;
};

export const SearchProgress = ({ isSlow }: { isSlow: boolean }) => (
  <div className="flex items-center gap-3" role="status">
    <Loader2 className="h-5 w-5 flex-shrink-0 animate-spin text-primary" aria-hidden="true" />
    <p className={isSlow ? "text-sm text-muted-foreground" : "sr-only"}>
      {isSlow
        ? "Waking up the scoring server. It sleeps when nobody is using it, so this can take up to a minute."
        : "Searching"}
    </p>
  </div>
);
