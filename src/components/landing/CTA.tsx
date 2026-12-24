import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";
import TryDemoButton from "@/components/demo/TryDemoButton";

const CTA = () => {
  return (
    <section className="py-24 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 bg-gradient-to-b from-secondary/50 to-background" />
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-accent/10 rounded-full blur-3xl" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/30 mb-8 animate-pulse-glow">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm text-primary font-medium">No account needed</span>
          </div>

          <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold mb-6">
            Ready to Secure Your{" "}
            <span className="gradient-text">Lending Decisions?</span>
          </h2>

          <p className="text-muted-foreground text-lg max-w-2xl mx-auto mb-10">
            Search for an applicant and see the score, the signals behind it, and the
            loan decision it leads to.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <TryDemoButton variant="hero" size="xl" className="w-full sm:w-auto">
              Try the demo
              <ArrowRight className="w-5 h-5" />
            </TryDemoButton>
            <Link to="/auth">
              <Button variant="outline-glow" size="xl" className="w-full sm:w-auto">
                Sign In
              </Button>
            </Link>
          </div>

          <p className="text-sm text-muted-foreground mt-6">
            Every applicant in the demo is made up. No real financial records are used.
          </p>
        </div>
      </div>
    </section>
  );
};

export default CTA;
