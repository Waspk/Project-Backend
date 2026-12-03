"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { CategoryAdmin } from "@/components/admin/CategoryAdmin";
import { ProductAdmin } from "@/components/admin/ProductAdmin";

type Tab = "products" | "categories";

export default function AdminPage() {
  const { token, ready, logout } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("products");

  // Only logged-in users (with a JWT) may use the admin page.
  useEffect(() => {
    if (ready && !token) router.replace("/login");
  }, [ready, token, router]);

  if (!ready || !token) return <p className="text-muted">Kontrollerar inloggning…</p>;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Administration</h1>
        <button className="btn-outline" onClick={() => { logout(); router.push("/"); }}>Logga ut</button>
      </div>

      <div className="mb-6 flex gap-2 border-b border-line" role="tablist">
        {(["products", "categories"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${
              tab === t ? "border-freaky text-ink" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t === "products" ? "Produkter" : "Kategorier"}
          </button>
        ))}
      </div>

      {tab === "products" ? <ProductAdmin /> : <CategoryAdmin />}
    </div>
  );
}
