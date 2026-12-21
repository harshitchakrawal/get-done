// Unsaved changes waiting to go to Supabase, so they can be saved right away
// before signing out (otherwise the sign-out would drop them).

const pending = new Set<() => Promise<void>>();

export function registerPending(flush: () => Promise<void>) {
  pending.add(flush);
  return () => {
    pending.delete(flush);
  };
}

export async function flushAllPending() {
  await Promise.all([...pending].map((flush) => flush()));
}
