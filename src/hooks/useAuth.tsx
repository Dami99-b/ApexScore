import { useState, useEffect, createContext, useContext, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { guestStore, guestUser } from "@/lib/guest";

interface Profile {
  id: string;
  user_id: string;
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  work_email: string | null;
  institution: string | null;
  department: string | null;
  position: string | null;
  avatar_url: string | null;
}

export type SignUpDetails = Partial<
  Pick<Profile, "first_name" | "last_name" | "institution" | "department" | "position">
>;

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  isLoading: boolean;
  /** True while someone is using the demo without an account. */
  isGuest: boolean;
  startGuest: () => void;
  signUp: (
    email: string,
    password: string,
    details?: SignUpDetails
  ) => Promise<{ error: Error | null; needsConfirmation: boolean }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ error: Error | null }>;
  refreshProfile: () => Promise<void>;
}

// If the login server is down, stop waiting for it after this long.
const SESSION_TIMEOUT_MS = 8_000;

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const readGuestProfile = (): Profile => ({
  id: guestUser.id,
  user_id: guestUser.id,
  email: null,
  ...guestStore.getProfile(),
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(() => guestStore.isActive());
  const [guestProfile, setGuestProfile] = useState<Profile>(readGuestProfile);

  const fetchProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      console.error("Error fetching profile:", error);
      return null;
    }
    return data as Profile | null;
  };

  const refreshProfile = async () => {
    if (user) {
      const profileData = await fetchProfile(user.id);
      setProfile(profileData);
    }
  };

  useEffect(() => {
    const applySession = (session: Session | null) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        // A real account replaces the demo.
        guestStore.end();
        setIsGuest(false);
      }
    };

    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        applySession(session);

        // Defer profile fetch with setTimeout to prevent deadlock
        if (session?.user) {
          setTimeout(() => {
            fetchProfile(session.user.id).then(setProfile);
          }, 0);
        } else {
          setProfile(null);
        }
      }
    );

    // THEN check for existing session
    const timer = setTimeout(() => setIsLoading(false), SESSION_TIMEOUT_MS);
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        applySession(session);
        if (session?.user) {
          fetchProfile(session.user.id).then(setProfile);
        }
      })
      .catch((error) => console.error("Could not read the session:", error))
      .finally(() => {
        clearTimeout(timer);
        setIsLoading(false);
      });

    return () => {
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);

  const startGuest = () => {
    guestStore.start();
    setGuestProfile(readGuestProfile());
    setIsGuest(true);
  };

  const signUp = async (email: string, password: string, details: SignUpDetails = {}) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        // The database copies these into the new profile.
        data: details,
      },
    });

    if (error) {
      return { error: error as Error, needsConfirmation: false };
    }

    // With email confirmation on, an existing address comes back as a user with no identities.
    if (data.user && data.user.identities?.length === 0) {
      return { error: new Error("User already registered"), needsConfirmation: false };
    }

    if (data.session && data.user) {
      const { error: profileError } = await supabase
        .from("profiles")
        .upsert({ user_id: data.user.id, email, ...details }, { onConflict: "user_id" });
      if (profileError) {
        console.error("Error saving profile details:", profileError);
      } else {
        setProfile(await fetchProfile(data.user.id));
      }
    }

    return { error: null, needsConfirmation: !data.session };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    if (isGuest && !user) {
      guestStore.end();
      setIsGuest(false);
      return;
    }

    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error("Sign out error:", error);
      }
    } catch (err) {
      console.error("Sign out exception:", err);
    } finally {
      // Always clear local state even if API fails
      setUser(null);
      setSession(null);
      setProfile(null);
    }
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (isGuest && !user) {
      guestStore.saveProfile(updates);
      setGuestProfile((current) => ({ ...current, ...updates }));
      return { error: null };
    }

    if (!user) return { error: new Error("Not authenticated") };

    // Use upsert to create profile if it doesn't exist
    const { error } = await supabase
      .from("profiles")
      .upsert({
        user_id: user.id,
        email: user.email,
        ...updates,
      }, {
        onConflict: 'user_id'
      });

    if (!error) {
      await refreshProfile();
    }

    return { error: error as Error | null };
  };

  const demo = isGuest && !user;

  return (
    <AuthContext.Provider value={{
      user: demo ? guestUser : user,
      session,
      profile: demo ? guestProfile : profile,
      isLoading: demo ? false : isLoading,
      isGuest: demo,
      startGuest,
      signUp,
      signIn,
      signOut,
      updateProfile,
      refreshProfile
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
