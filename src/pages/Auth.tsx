import { useState, useEffect, ComponentProps, ReactNode } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Shield,
  Mail,
  Lock,
  User,
  Building,
  Briefcase,
  ArrowLeft,
  Users,
  Loader2,
  AlertTriangle,
  MailCheck,
  LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Helmet } from "react-helmet-async";
import { useAuth } from "@/hooks/useAuth";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import { supabase } from "@/integrations/supabase/client";
import TryDemoButton from "@/components/demo/TryDemoButton";

type Mode = "signin" | "signup" | "forgot" | "reset";

const MODES: Mode[] = ["signup", "forgot", "reset"];
const MIN_PASSWORD_LENGTH = 6;

const COPY: Record<Mode, { page: string; title: string; subtitle: string; description: string }> = {
  signin: {
    page: "Sign In",
    title: "Welcome Back",
    subtitle: "Sign in to access your dashboard",
    description: "Sign in to your ApexScore account",
  },
  signup: {
    page: "Sign Up",
    title: "Create Account",
    subtitle: "An account keeps your search history on every device",
    description: "Create your ApexScore account",
  },
  forgot: {
    page: "Reset Password",
    title: "Reset Password",
    subtitle: "We'll email you a link to choose a new password",
    description: "Reset your ApexScore password by email",
  },
  reset: {
    page: "New Password",
    title: "Choose a New Password",
    subtitle: "Pick a password you don't use anywhere else",
    description: "Choose a new password for your ApexScore account",
  },
};

// Set by AuthCallback. Only known codes are shown, never text taken from the URL.
const CALLBACK_ERRORS: Record<string, string> = {
  cancelled: "Google sign-in was cancelled.",
  failed: "Google sign-in didn't finish. Please try again.",
};

type FieldProps = Omit<ComponentProps<typeof Input>, "id"> & { id: string; label: ReactNode; icon?: LucideIcon };

const Field = ({ id, label, icon: Icon, ...input }: FieldProps) => (
  <div className="space-y-2">
    {typeof label === "string" ? <Label htmlFor={id}>{label}</Label> : label}
    <div className="relative">
      {Icon && <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />}
      <Input id={id} name={id} className={Icon ? "pl-10" : undefined} required {...input} />
    </div>
  </div>
);

const SubmitButton = ({ busy, children, className = "w-full" }: { busy: boolean; children: ReactNode; className?: string }) => (
  <Button type="submit" variant="hero" className={className} size="lg" disabled={busy}>
    {busy ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
    {children}
  </Button>
);

const Notice = ({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) => (
  <div className="space-y-4">
    <div className="flex items-start gap-3 rounded-xl border border-border bg-secondary/50 p-4">
      <Icon className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" aria-hidden="true" />
      <div>
        <p className="font-semibold text-foreground">{title}</p>
        <div className="mt-1 text-sm text-muted-foreground">{children}</div>
      </div>
    </div>
  </div>
);

const Divider = ({ children }: { children: ReactNode }) => (
  <div className="relative my-4">
    <div className="absolute inset-0 flex items-center">
      <div className="w-full border-t border-border" />
    </div>
    <div className="relative flex justify-center text-xs uppercase">
      <span className="bg-card px-2 text-muted-foreground">{children}</span>
    </div>
  </div>
);

const GoogleMark = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.2 1.54 7.62 2.83l5.54-5.54C33.69 3.61 29.33 1.5 24 1.5 14.84 1.5 6.96 6.74 3.16 14.43l6.68 5.19C11.52 13.41 17.3 9.5 24 9.5z"/>
    <path fill="#4285F4" d="M46.5 24.5c0-1.61-.14-2.78-.43-3.99H24v7.56h13.15c-.27 2.04-1.74 5.11-4.99 7.18l6.1 4.72C42.35 35.19 46.5 30.54 46.5 24.5z"/>
    <path fill="#FBBC05" d="M9.84 28.38A14.7 14.7 0 0 1 9 24c0-1.52.27-2.98.84-4.38l-6.68-5.19A23.9 23.9 0 0 0 1.5 24c0 3.83.92 7.44 2.66 10.57l5.68-6.19z"/>
    <path fill="#34A853" d="M24 46.5c5.33 0 9.82-1.76 13.09-4.78l-6.1-4.72c-1.63 1.14-3.82 1.93-6.99 1.93-6.7 0-12.48-3.91-14.16-10.12l-6.68 5.19C6.96 41.26 14.84 46.5 24 46.5z"/>
  </svg>
);

const Auth = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isGuest, isLoading: authLoading, signIn, signUp } = useAuth();
  const { state: server, google, check } = useAuthStatus();

  const mode = MODES.find((name) => name === searchParams.get("mode")) ?? "signin";
  const callbackError = CALLBACK_ERRORS[searchParams.get("signin") ?? ""];
  const account = isGuest ? null : user;

  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [emailSent, setEmailSent] = useState<"confirm" | "reset" | null>(null);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    firstName: "",
    lastName: "",
    institution: "",
    department: "",
    position: "",
  });

  useEffect(() => {
    setStep(1);
    setEmailSent(null);
  }, [mode]);

  // Redirect if already logged in. A password reset link also logs you in, so let that page show.
  useEffect(() => {
    if (!authLoading && account && mode !== "reset") {
      navigate("/home", { replace: true });
    }
  }, [account, authLoading, mode, navigate]);

  const field = (name: keyof typeof formData) => ({
    id: name,
    value: formData[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, [name]: e.target.value }),
  });

  const passwordsAreValid = () => {
    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match");
      return false;
    }
    if (formData.password.length < MIN_PASSWORD_LENGTH) {
      toast.error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
      return false;
    }
    return true;
  };

  /** Runs one form action: no double submits, and nothing fails silently. */
  const submit = (action: () => Promise<void>) => async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setIsLoading(true);
    try {
      await action();
    } catch (error) {
      console.error("Auth error:", error);
      toast.error("An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = submit(async () => {
    const { error } = await signIn(formData.email.trim(), formData.password);
    if (error) {
      toast.error(
        error.message.includes("Invalid login credentials") ? "Invalid email or password" : error.message
      );
      return;
    }
    toast.success("Signed in successfully!");
    navigate("/home");
  });

  const handleSignUp = submit(async () => {
    if (step === 1) {
      if (passwordsAreValid()) setStep(2);
      return;
    }

    const { error, needsConfirmation } = await signUp(formData.email.trim(), formData.password, {
      first_name: formData.firstName,
      last_name: formData.lastName,
      institution: formData.institution,
      department: formData.department,
      position: formData.position,
    });
    if (error) {
      toast.error(
        error.message.includes("already registered")
          ? "This email is already registered. Please sign in."
          : error.message
      );
      return;
    }
    if (needsConfirmation) {
      setEmailSent("confirm");
      return;
    }
    toast.success("Account created successfully!");
    navigate("/home");
  });

  const handleForgot = submit(async () => {
    const { error } = await supabase.auth.resetPasswordForEmail(formData.email.trim(), {
      redirectTo: `${window.location.origin}/auth?mode=reset`,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    setEmailSent("reset");
  });

  const handleReset = submit(async () => {
    if (!passwordsAreValid()) return;
    const { error } = await supabase.auth.updateUser({ password: formData.password });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated");
    navigate("/home", { replace: true });
  });

  const handleGoogle = submit(async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) toast.error(error.message);
  });

  const newPasswordFields = (label: string) => (
    <>
      <Field {...field("password")} label={label} icon={Lock} type="password" placeholder="••••••••" autoComplete="new-password" />
      <Field
        {...field("confirmPassword")}
        label="Confirm Password"
        icon={Lock}
        type="password"
        placeholder="••••••••"
        autoComplete="new-password"
      />
    </>
  );

  const emailField = (
    <Field {...field("email")} label="Email" icon={Mail} type="email" placeholder="you@company.com" autoComplete="email" />
  );

  const renderForm = () => {
    if (emailSent) {
      return (
        <Notice icon={MailCheck} title={formData.email.trim()}>
          {emailSent === "confirm"
            ? "We sent you a link. Open it to confirm your account, then sign in."
            : "If this address has an account, a link to choose a new password is on its way."}
        </Notice>
      );
    }

    if (mode === "forgot") {
      return (
        <form onSubmit={handleForgot} className="space-y-4">
          {emailField}
          <SubmitButton busy={isLoading}>Send reset link</SubmitButton>
        </form>
      );
    }

    if (mode === "reset") {
      if (!account) {
        return (
          <Notice icon={AlertTriangle} title="This link has expired">
            Reset links work once and for a short time.{" "}
            <Link to="/auth?mode=forgot" className="text-primary hover:underline">
              Send a new one
            </Link>
          </Notice>
        );
      }
      return (
        <form onSubmit={handleReset} className="space-y-4">
          {newPasswordFields("New Password")}
          <SubmitButton busy={isLoading}>Update Password</SubmitButton>
        </form>
      );
    }

    if (mode === "signup" && step === 2) {
      return (
        <form onSubmit={handleSignUp} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field {...field("firstName")} label="First Name" icon={User} placeholder="John" autoComplete="given-name" />
            <Field {...field("lastName")} label="Last Name" placeholder="Doe" autoComplete="family-name" />
          </div>
          <Field {...field("institution")} label="Financial Institution" icon={Building} placeholder="e.g., First National Bank" />
          <Field {...field("department")} label="Department" icon={Users} placeholder="e.g., Credit Risk" />
          <Field {...field("position")} label="Position / Role" icon={Briefcase} placeholder="e.g., Loan Officer" />
          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" size="lg" className="flex-1" onClick={() => setStep(1)}>
              Back
            </Button>
            <SubmitButton busy={isLoading} className="flex-1">
              Create Account
            </SubmitButton>
          </div>
        </form>
      );
    }

    return (
      <>
        <form onSubmit={mode === "signup" ? handleSignUp : handleSignIn} className="space-y-4">
          {emailField}
          {mode === "signup" ? (
            newPasswordFields("Password")
          ) : (
            <Field
              {...field("password")}
              label={
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link to="/auth?mode=forgot" className="text-xs text-primary hover:underline">
                    Forgot password?
                  </Link>
                </div>
              }
              icon={Lock}
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
            />
          )}
          <SubmitButton busy={isLoading}>{mode === "signup" ? "Continue" : "Sign In"}</SubmitButton>
        </form>

        {google && (
          <>
            <Divider>Or continue with</Divider>
            <Button
              type="button"
              variant="outline"
              className="w-full h-12 rounded-full justify-center gap-3 bg-card"
              size="lg"
              onClick={handleGoogle}
              disabled={isLoading}
            >
              <GoogleMark />
              Continue with Google
            </Button>
          </>
        )}
      </>
    );
  };

  const waiting = server === "checking" || (mode === "reset" && authLoading);
  const [title, subtitle] = emailSent
    ? ["Check Your Email", null]
    : mode === "signup" && step === 2
      ? ["Complete Profile", "Tell us about yourself"]
      : [COPY[mode].title, COPY[mode].subtitle];

  return (
    <>
      <Helmet>
        <title>{COPY[mode].page} - ApexScore</title>
        <meta name="description" content={COPY[mode].description} />
      </Helmet>

      <div className="min-h-screen bg-background flex">
        {/* Left panel - Branding */}
        <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-secondary/30">
          <div className="absolute inset-0 grid-pattern opacity-30" />
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/5 rounded-full blur-3xl" />
          
          <div className="relative z-10 flex flex-col justify-center p-12">
            <Link to="/" className="flex items-center gap-2 mb-12">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-glow">
                <Shield className="w-6 h-6 text-primary-foreground" />
              </div>
              <span className="font-display font-bold text-2xl text-foreground">
                Apex<span className="gradient-text">Score</span>
              </span>
            </Link>

            <h1 className="font-display text-4xl font-bold text-foreground mb-4">
              Secure Your Lending Decisions
            </h1>
            <p className="text-muted-foreground text-lg max-w-md">
              One risk score from identity, location, device and loan-history signals,
              with the reasons behind it.
            </p>

            <div className="mt-12 space-y-4">
              <div className="flex items-center gap-3 text-muted-foreground">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-xs font-bold text-primary">✓</span>
                </div>
                <span>Identity, location and device checks</span>
              </div>
              <div className="flex items-center gap-3 text-muted-foreground">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-xs font-bold text-primary">✓</span>
                </div>
                <span>Explainable risk scoring</span>
              </div>
              <div className="flex items-center gap-3 text-muted-foreground">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-xs font-bold text-primary">✓</span>
                </div>
                <span>Comprehensive loan history analysis</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right panel - Auth form */}
        <div className="w-full lg:w-1/2 flex items-center justify-center p-4 sm:p-8">
          <div className="w-full max-w-md">
            <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8 transition-colors lg:hidden">
              <ArrowLeft className="w-4 h-4" />
              Back to home
            </Link>

            <div className="lg:hidden flex items-center gap-2 mb-8">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-glow">
                <Shield className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-display font-bold text-xl text-foreground">
                Apex<span className="gradient-text">Score</span>
              </span>
            </div>

            <div className="glass-card p-6 sm:p-8">
              <h2 className="font-display text-2xl font-bold text-foreground mb-2">{title}</h2>

              {server === "offline" ? (
                <div className="space-y-4 pt-2">
                  <Notice icon={AlertTriangle} title="Accounts are offline right now">
                    The login server isn't responding, so signing in won't work. The demo has every feature and
                    needs no account.
                  </Notice>
                  <TryDemoButton variant="hero" size="lg" className="w-full" />
                  <Button type="button" variant="ghost" className="w-full" onClick={check}>
                    Check again
                  </Button>
                </div>
              ) : (
                <>
                  <p className="text-muted-foreground mb-6">{subtitle}</p>

                  {callbackError && (
                    <p role="alert" className="mb-6 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-foreground">
                      {callbackError}
                    </p>
                  )}

                  {waiting ? (
                    <div className="flex justify-center py-12" role="status">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
                      <span className="sr-only">Checking sign-in</span>
                    </div>
                  ) : (
                    renderForm()
                  )}

                  {(mode === "signin" || (mode === "signup" && step === 1)) && !emailSent && (
                    <>
                      <Divider>No account needed</Divider>
                      <TryDemoButton variant="outline" size="lg" className="w-full" />
                    </>
                  )}

                  <p className="text-center text-sm text-muted-foreground mt-6">
                    {mode === "signin" ? (
                      <>
                        Don't have an account?{" "}
                        <Link to="/auth?mode=signup" className="text-primary hover:underline">
                          Sign up
                        </Link>
                      </>
                    ) : mode === "signup" ? (
                      <>
                        Already have an account?{" "}
                        <Link to="/auth" className="text-primary hover:underline">
                          Sign in
                        </Link>
                      </>
                    ) : (
                      <Link to="/auth" className="text-primary hover:underline">
                        Back to sign in
                      </Link>
                    )}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Auth;
