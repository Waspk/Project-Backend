"use client";

import { useCallback, useEffect, useState } from "react";
import {
  addProductToCategory,
  createCategory,
  deleteCategory,
  getAllProducts,
  getCategories,
  removeProductFromCategory,
  updateCategory,
} from "@/lib/api";
import { buildPatch } from "@/lib/patch";
import type { Category, Product } from "@/lib/types";
import { useAdminAction } from "./useAdminAction";

interface CategoryFormValues {
  name: string;
  image: string | null;
}

export function CategoryAdmin() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const { run, error, busy } = useAdminAction();

  const reload = useCallback(async () => {
    const [c, p] = await Promise.all([getCategories(), getAllProducts()]);
    setCategories(c);
    setProducts(p);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload().catch(() => {});
  }, [reload]);

  async function act(action: (token: string) => Promise<void>) {
    if (await run(action)) await reload();
  }

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-muted">{categories.length} kategorier</p>
        <button className="btn" onClick={() => setEditing("new")}>+ Ny kategori</button>
      </div>
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}

      {editing && (
        <CategoryForm
          key={editing === "new" ? "new" : editing.id}
          category={editing === "new" ? null : editing}
          onDone={async () => { setEditing(null); await reload(); }}
          onCancel={() => setEditing(null)}
        />
      )}

      <div className="space-y-4">
        {categories.map((category) => {
          const available = products.filter((p) => !category.products.some((cp) => cp.id === p.id));
          return (
            <article key={category.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-line">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-bold">{category.name}</h2>
                  <p className="font-mono text-xs text-muted">/{category.urlSlug}</p>
                </div>
                <div className="flex gap-2">
                  <button className="btn-outline px-3 py-1.5 text-xs" onClick={() => setEditing(category)}>Redigera</button>
                  <button
                    className="btn-danger"
                    disabled={busy}
                    onClick={() => confirm(`Radera kategorin "${category.name}"? Produkterna finns kvar.`) && act((t) => deleteCategory(category.id, t))}
                  >
                    Radera
                  </button>
                </div>
              </div>

              <ul className="mt-4 flex flex-wrap gap-2">
                {category.products.map((p) => (
                  <li key={p.id} className="flex items-center gap-1 rounded-full bg-paper py-1 pr-1 pl-3 text-sm ring-1 ring-line">
                    {p.name}
                    <button
                      className="grid h-6 w-6 place-items-center rounded-full text-muted hover:bg-red-600 hover:text-white"
                      aria-label={`Ta bort ${p.name} från ${category.name}`}
                      disabled={busy}
                      onClick={() => act((t) => removeProductFromCategory(category.id, p.id, t))}
                    >
                      ×
                    </button>
                  </li>
                ))}
                {category.products.length === 0 && <li className="text-sm text-muted">Inga produkter</li>}
              </ul>

              {available.length > 0 && (
                <select
                  className="input mt-3 w-full sm:w-64"
                  value=""
                  disabled={busy}
                  aria-label={`Lägg till produkt i ${category.name}`}
                  onChange={(e) => act((t) => addProductToCategory(category.id, Number(e.target.value), t))}
                >
                  <option value="" disabled>+ Lägg till produkt…</option>
                  {available.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function CategoryForm({
  category,
  onDone,
  onCancel,
}: {
  category: Category | null;
  onDone: () => Promise<void>;
  onCancel: () => void;
}) {
  const original: CategoryFormValues = category
    ? { name: category.name, image: category.image }
    : { name: "", image: "/images/" };
  const [values, setValues] = useState(original);
  const { run, error, busy } = useAdminAction();

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const ok = await run(async (token) => {
      if (category) {
        const operations = buildPatch(original, values);
        if (operations.length > 0) await updateCategory(category.id, operations, token);
      } else {
        await createCategory(values, token);
      }
    });
    if (ok) await onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="mb-6 grid gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-line sm:grid-cols-2">
      <h2 className="font-bold sm:col-span-2">{category ? `Redigera ${category.name}` : "Ny kategori"}</h2>
      <div>
        <label className="label" htmlFor="c-name">Namn</label>
        <input id="c-name" className="input" required maxLength={100} value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="c-image">Bild (sökväg)</label>
        <input id="c-image" className="input font-mono" value={values.image ?? ""} onChange={(e) => setValues({ ...values, image: e.target.value || null })} />
      </div>
      {error && <p className="text-sm text-red-700 sm:col-span-2" role="alert">{error}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <button className="btn" disabled={busy}>{busy ? "Sparar…" : "Spara"}</button>
        <button type="button" className="btn-outline" onClick={onCancel}>Avbryt</button>
      </div>
    </form>
  );
}
