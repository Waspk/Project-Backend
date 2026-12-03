"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";

export function AdminLink() {
  const { token, ready } = useAuth();
  if (!ready) return null;
  return (
    <Link href={token ? "/admin" : "/login"} className="btn-outline px-3 sm:px-4">
      {token ? "Admin" : "Logga in"}
    </Link>
  );
}
