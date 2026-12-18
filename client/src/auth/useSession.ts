import { useCallback, useEffect, useState } from "react";
import { endpoints, type PublicUser } from "../api/endpoints.js";
import { clearAccessToken, refreshAccessToken } from "./neon.js";

/**
 * Bridges Neon Auth to Trail's own user record.
 *
 * Neon owns the credential; Trail owns the profile, workspace and membership.
 * Fetching /api/me is what provisions that Trail-side state on first sight, so
 * this hook is both "who am I" and "make sure I exist here".
 */
export function useSession() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async (requireSession = false) => {
    // Keep the submitted form mounted so failures remain visible to the user.
    try {
      const token = await refreshAccessToken();
      if (!token) {
        setUser(null);
        if (requireSession)
          throw new Error(
            "Could not start your session. Please try signing in again.",
          );
        return;
      }
      setUser(await endpoints.me());
    } catch (error) {
      clearAccessToken();
      setUser(null);
      // Startup may be signed out; explicit signup/login must report failures.
      if (requireSession) throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    const { neon } = await import("./neon.js");
    try {
      await neon.signOut();
    } catch {
      /* already gone; clear anyway */
    }
    clearAccessToken();
    setUser(null);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { user, loading, refresh, signOut };
}
