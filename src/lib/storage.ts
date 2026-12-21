"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthGate";
import { supabase } from "@/lib/supabase";
import { registerPending } from "@/lib/syncRegistry";

const SAVE_DELAY_MS = 600; // wait for typing to pause before saving

function readJSON<T>(storageKey: string): T | undefined {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as T) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * useState that is saved to Supabase (table user_data, one row per key) for the
 * signed-in user, with a per-user copy in localStorage so pages open instantly.
 *
 * - Saves after a short pause, and immediately when the tab is hidden or closed.
 * - Reloads the server copy when the tab becomes visible again (if nothing is
 *   waiting to be saved), so a tab left open doesn't overwrite newer changes
 *   made on another device.
 * - Data saved before Supabase was added lives under the bare key in localStorage.
 *   If the account has nothing on the server yet, it is uploaded once; either way
 *   it is then removed, so it can't end up in another account on this browser.
 */
export function useSyncedState<T>(key: string, initial: T) {
  const { user } = useAuth();
  const cacheKey = `${key}:${user.id}`;

  const [value, setValue] = useState<T>(
    () => readJSON<T>(cacheKey) ?? readJSON<T>(key) ?? initial,
  );
  const [loaded, setLoaded] = useState(false);

  const serverJson = useRef<string | null>(null); // what we know the server has
  const dirty = useRef(false); // a change is waiting to be saved
  const latest = useRef(value); // newest value, to spot edits made while saving
  const pushRef = useRef<(() => Promise<void>) | null>(null); // saves the pending change now

  useEffect(() => {
    latest.current = value;
  }, [value]);

  // Leaving the page (e.g. Notes → To-Do): save a pending change right away
  useEffect(
    () => () => {
      if (dirty.current) pushRef.current?.();
    },
    [],
  );

  // Load the server copy now, and again whenever the tab comes back into view
  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let cancelled = false;

    async function pull() {
      const { data, error } = await client!
        .from("user_data")
        .select("value")
        .eq("key", key)
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        console.error(`Could not load "${key}" from Supabase:`, error.message);
        return;
      }
      if (dirty.current) return; // a local edit happened meanwhile: keep it
      if (data) {
        serverJson.current = JSON.stringify(data.value);
        setValue(data.value as T);
        localStorage.removeItem(key); // account already has data: drop old pre-login copy
      }
      setLoaded(true);
    }

    pull();
    const onVisible = () => {
      if (document.visibilityState === "visible" && !dirty.current) pull();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [key, user.id]);

  // Save: local copy right away, server copy after a pause (or when leaving)
  useEffect(() => {
    const json = JSON.stringify(value);
    localStorage.setItem(cacheKey, json);

    const client = supabase;
    if (!loaded || !client) return;
    if (json === serverJson.current) {
      dirty.current = false;
      return;
    }
    dirty.current = true;

    let sent: Promise<void> | null = null;
    const push = () => {
      sent ??= Promise.resolve(
        client
          .from("user_data")
          .upsert({ user_id: user.id, key, value, updated_at: new Date().toISOString() })
          .then(({ error }) => {
            if (error) {
              console.error(`Could not save "${key}" to Supabase:`, error.message);
              return;
            }
            serverJson.current = json;
            // only clear if no newer edit arrived while this was saving
            if (JSON.stringify(latest.current) === json) dirty.current = false;
            localStorage.removeItem(key); // old pre-login copy is now on the server
          }),
      );
      return sent;
    };

    pushRef.current = push;
    const timer = setTimeout(push, SAVE_DELAY_MS);
    const onHide = () => {
      if (document.visibilityState === "hidden") push();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", push);
    const unregister = registerPending(push);

    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", push);
      unregister();
    };
  }, [value, loaded, key, cacheKey, user.id]);

  return [value, setValue, loaded] as const;
}

export function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
