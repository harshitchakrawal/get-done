"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { flushAllPending } from "@/lib/syncRegistry";

type AuthValue = { user: User; signOut: () => Promise<void> };

const AuthContext = createContext<AuthValue | null>(null);

/** The signed-in user. Only usable inside <AuthGate>, where a user always exists. */
export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthGate>");
  return ctx;
}

/** Same as useAuth, but returns null instead of throwing (for the nav bar). */
export function useOptionalAuth(): AuthValue | null {
  return useContext(AuthContext);
}

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setChecking(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!supabase) return <SetupNeeded />;
  if (checking) return <p className="py-32 text-center text-ink/50">Loading…</p>;
  if (!user) return <Login />;

  const signOut = async () => {
    // 1. save anything still waiting, 2. sign out, 3. remove this account's copy from the browser
    await flushAllPending();
    await supabase?.auth.signOut();
    for (const k of Object.keys(localStorage)) {
      if (k.endsWith(`:${user.id}`)) localStorage.removeItem(k);
    }
  };

  return <AuthContext.Provider value={{ user, signOut }}>{children}</AuthContext.Provider>;
}

function Login() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError("");
    setInfo("");
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        // confirmation link returns to this site (localhost or the live URL)
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) setError(error.message);
      else if (!data.session) {
        setInfo("Account created. Check your email and click the confirmation link, then sign in.");
        setMode("in");
      }
    }
    setBusy(false);
  }

  return (
    <main className="grid min-h-[80vh] place-items-center px-5 py-12 text-ink">
      <div className="w-full max-w-md">
        <p className="mb-4 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.25em] text-ink/70">
          <span className="h-[3px] w-8 rounded-full bg-amber" />
          {mode === "in" ? "Welcome back" : "New here"}
        </p>
        <h1 className="text-5xl leading-[0.98]">
          {mode === "in" ? "Sign in." : "Create your"}
          <br />
          {mode === "in" ? (
            <>
              Get it <span className="text-amber">done.</span>
            </>
          ) : (
            <span className="text-amber">account.</span>
          )}
        </h1>

        <div className="relative mt-10">
          <div className="absolute -left-3 -top-3 h-24 w-2/3 bg-ink" />
          <form
            onSubmit={submit}
            className="relative space-y-4 rounded-sm bg-card p-6 shadow-[0_18px_40px_-18px_rgba(15,59,50,0.35)]"
          >
            <label className="block">
              <span className="text-sm text-ink/60">Email</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-white/60 px-4 py-2.5 text-lg outline-none focus:border-ink"
              />
            </label>
            <label className="block">
              <span className="text-sm text-ink/60">Password</span>
              <input
                type="password"
                required
                minLength={6}
                autoComplete={mode === "in" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-white/60 px-4 py-2.5 text-lg outline-none focus:border-ink"
              />
            </label>

            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            {info && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{info}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full bg-amber py-3 text-lg text-ink shadow-sm hover:brightness-95 disabled:opacity-50"
            >
              {busy ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}
            </button>

            <p className="text-center text-sm text-ink/60">
              {mode === "in" ? "No account yet? " : "Already have an account? "}
              <button
                type="button"
                onClick={() => {
                  setMode(mode === "in" ? "up" : "in");
                  setError("");
                  setInfo("");
                }}
                className="text-ink underline decoration-amber decoration-2 underline-offset-4"
              >
                {mode === "in" ? "Create one" : "Sign in"}
              </button>
            </p>
          </form>
        </div>
      </div>
    </main>
  );
}

function SetupNeeded() {
  return (
    <main className="mx-auto max-w-xl px-5 py-20 text-ink">
      <h1 className="text-4xl">
        Connect <span className="text-amber">Supabase.</span>
      </h1>
      <ol className="mt-6 list-decimal space-y-2 pl-5 text-lg">
        <li>Copy <code>.env.local.example</code> to <code>.env.local</code>.</li>
        <li>Fill in your Supabase project URL and anon key.</li>
        <li>Run <code>supabase/schema.sql</code> in the Supabase SQL Editor.</li>
        <li>Restart <code>npm run dev</code>.</li>
      </ol>
    </main>
  );
}
