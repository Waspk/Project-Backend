"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { ApiError } from "@/lib/api";
import { useAuth } from "../AuthProvider";

/**
 * Runs an API call that needs the JWT. Shows API error messages and sends the
 * user back to the login page if the token is missing or has expired (401).
 */
export function useAdminAction() {
  const { token, logout } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = useCallback(
    async (action: (token: string) => Promise<void>): Promise<boolean> => {
      if (!token) {
        router.push("/login");
        return false;
      }
      setBusy(true);
      setError(null);
      try {
        await action(token);
        return true;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          logout();
          router.push("/login");
        }
        setError(err instanceof Error ? err.message : "Något gick fel.");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [token, logout, router],
  );

  return { run, error, setError, busy };
}
