"use client";

import { useCallback, useEffect, useState } from "react";
import { createProduct, deleteProduct, getAllProducts, getCategories, updateProduct } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { buildPatch } from "@/lib/patch";
import type { Category, Product } from "@/lib/types";
import { useAdminAction } from "./useAdminAction";

interface ProductFormValues {
  name: string;
  description: string | null;
  price: number;
  image: string | null;
}

const emptyForm: ProductFormValues = { name: "", description: "", price: 0, image: "/images/" };

export function ProductAdmin() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const { run, error, busy } = useAdminAction();

  const reload = useCallback(async () => {
    const [p, c] = await Promise.all([getAllProducts(), getCategories()]);
    setProducts(p);
    setCategories(c);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload().catch(() => {});
  }, [reload]);

  async function handleDelete(product: Product) {
    if (!confirm(`Radera "${product.name}"?`)) return;
    if (await run((token) => deleteProduct(product.id, token))) await reload();
  }

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-muted">{products.length} produkter</p>
        <button className="btn" onClick={() => setEditing("new")}>+ Ny produkt</button>
      </div>
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}

      {editing && (
        <ProductForm
          key={editing === "new" ? "new" : editing.id}
          product={editing === "new" ? null : editing}
          categories={categories}
          onDone={async () => { setEditing(null); await reload(); }}
          onCancel={() => setEditing(null)}
        />
      )}

      <div className="overflow-x-auto rounded-xl ring-1 ring-line">
        <table className="w-full bg-white text-left text-sm">
          <thead className="bg-paper text-xs text-muted uppercase">
            <tr><th className="p-3">Namn</th><th className="p-3">Pris</th><th className="p-3">Slug</th><th className="p-3" /></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {products.map((product) => (
              <tr key={product.id}>
                <td className="p-3 font-medium">{product.name}</td>
                <td className="p-3 tabular-nums">{formatPrice(product.price)}</td>
                <td className="p-3 font-mono text-xs text-muted">{product.urlSlug}</td>
                <td className="p-3">
                  <div className="flex justify-end gap-2">
                    <button className="btn-outline px-3 py-1.5 text-xs" onClick={() => setEditing(product)}>Redigera</button>
                    <button className="btn-danger" disabled={busy} onClick={() => handleDelete(product)}>Radera</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ProductForm({
  product,
  categories,
  onDone,
  onCancel,
}: {
  product: Product | null;
  categories: Category[];
  onDone: () => Promise<void>;
  onCancel: () => void;
}) {
  const original: ProductFormValues = product
    ? { name: product.name, description: product.description, price: product.price, image: product.image }
    : emptyForm;
  const [values, setValues] = useState<ProductFormValues>(original);
  const [categoryIds, setCategoryIds] = useState<number[]>([]);
  const { run, error, busy } = useAdminAction();

  const set = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const ok = await run(async (token) => {
      if (product) {
        // PATCH only sends the fields that were changed.
        const operations = buildPatch(original, values);
        if (operations.length > 0) await updateProduct(product.id, operations, token);
      } else {
        await createProduct({ ...values, categories: categoryIds }, token);
      }
    });
    if (ok) await onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="mb-6 grid gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-line sm:grid-cols-2">
      <h2 className="font-bold sm:col-span-2">{product ? `Redigera ${product.name}` : "Ny produkt"}</h2>
      <div>
        <label className="label" htmlFor="p-name">Namn</label>
        <input id="p-name" className="input" required maxLength={100} value={values.name} onChange={(e) => set("name", e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="p-price">Pris (kr)</label>
        <input id="p-price" className="input" type="number" min={0} step="1" required value={values.price} onChange={(e) => set("price", Number(e.target.value))} />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="p-desc">Beskrivning</label>
        <textarea id="p-desc" className="input" rows={3} maxLength={2000} value={values.description ?? ""} onChange={(e) => set("description", e.target.value)} />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="p-image">Bild (sökväg)</label>
        <input id="p-image" className="input font-mono" value={values.image ?? ""} onChange={(e) => set("image", e.target.value || null)} />
      </div>
      {!product && categories.length > 0 && (
        <fieldset className="sm:col-span-2">
          <legend className="label">Kategorier</legend>
          <div className="flex flex-wrap gap-3">
            {categories.map((c) => (
              <label key={c.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={categoryIds.includes(c.id)}
                  onChange={(e) => setCategoryIds((ids) => (e.target.checked ? [...ids, c.id] : ids.filter((id) => id !== c.id)))}
                />
                {c.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {product && <p className="text-xs text-muted sm:col-span-2">Kategorier hanteras under fliken Kategorier.</p>}
      {error && <p className="text-sm text-red-700 sm:col-span-2" role="alert">{error}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <button className="btn" disabled={busy}>{busy ? "Sparar…" : "Spara"}</button>
        <button type="button" className="btn-outline" onClick={onCancel}>Avbryt</button>
      </div>
    </form>
  );
}
