import { Component, ErrorInfo, ReactNode } from "react";
import { Button } from "@/components/ui/button";

/** Shows a way out when a page crashes, instead of a blank screen. */
class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("The page crashed:", error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center">
        <h1 className="font-display text-2xl font-bold text-foreground">This page stopped working</h1>
        <p className="max-w-md text-muted-foreground">Go back to the start and try again. Your account is not affected.</p>
        <Button variant="hero" onClick={() => window.location.assign("/")}>
          Back to the start
        </Button>
      </main>
    );
  }
}

export default ErrorBoundary;
