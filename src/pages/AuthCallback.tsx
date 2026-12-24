import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

const AuthCallback = () => {
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    const finish = async () => {
      // A refused sign-in comes back as ?error=... or #error=...
      const query = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const reason = query.get("error") ?? hash.get("error");
      if (reason) {
        console.error("Sign-in failed:", reason, query.get("error_description") ?? hash.get("error_description"));
        return `/auth?signin=${reason === "access_denied" ? "cancelled" : "failed"}`;
      }

      try {
        // The client reads the tokens from the URL by itself. getSession waits until that is done.
        const { data, error } = await supabase.auth.getSession();
        if (error) console.error("Sign-in failed:", error);
        return data.session ? "/home" : "/auth?signin=failed";
      } catch (error) {
        console.error("Sign-in failed:", error);
        return "/auth?signin=failed";
      }
    };

    finish().then((path) => {
      if (active) navigate(path, { replace: true });
    });

    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <>
      <Helmet>
        <title>Signing in… - ApexScore</title>
        <meta name="description" content="Completing your sign-in to ApexScore." />
        <link rel="canonical" href={`${window.location.origin}/auth/callback`} />
      </Helmet>
      <main className="min-h-screen flex items-center justify-center bg-background">
        <section className="text-center space-y-4" aria-label="Signing in">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Completing sign in…</p>
        </section>
      </main>
    </>
  );
};

export default AuthCallback;
