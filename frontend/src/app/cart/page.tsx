"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/CartProvider";
import { ProductImage } from "@/components/ProductImage";
import { formatPrice } from "@/lib/format";

export default function CartPage() {
  const { cart, loading, setQuantity, removeFromCart } = useCart();
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setError(null);
    try {
      await action();
    } catch {
      setError("Kunde inte uppdatera varukorgen.");
    }
  }

  if (loading) return <p className="text-muted">Laddar varukorg…</p>;

  if (!cart || cart.items.length === 0) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-bold">Varukorgen är tom</h1>
        <Link href="/" className="btn mt-6">Fortsätt handla</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
      <section>
        <h1 className="mb-6 text-2xl font-bold">Varukorg</h1>
        {error && <p className="mb-4 text-sm text-red-700">{error}</p>}
        <ul className="divide-y divide-line border-y border-line">
          {cart.items.map(({ product, quantity, lineTotal }) => (
            <li key={product.id} className="flex items-center gap-4 py-4">
              <Link href={`/products/${product.urlSlug}`} className="w-20 shrink-0 sm:w-24">
                <ProductImage src={product.image} alt={product.name} />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={`/products/${product.urlSlug}`} className="font-semibold hover:text-freaky-dark">
                  {product.name}
                </Link>
                <p className="text-sm text-muted">{formatPrice(product.price)} / st</p>
                <div className="mt-2 flex items-center gap-2">
                  <label className="sr-only" htmlFor={`qty-${product.id}`}>Antal</label>
                  <select
                    id={`qty-${product.id}`}
                    className="input w-20 py-1"
                    value={quantity}
                    onChange={(e) => run(() => setQuantity(product.id, Number(e.target.value)))}
                  >
                    {Array.from({ length: Math.max(10, quantity) }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                  <button className="text-sm whitespace-nowrap text-muted underline hover:text-red-700" onClick={() => run(() => removeFromCart(product.id))}>
                    Ta bort
                  </button>
                </div>
              </div>
              <p className="font-semibold tabular-nums">{formatPrice(lineTotal)}</p>
            </li>
          ))}
        </ul>
      </section>

      <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm ring-1 ring-line">
        <h2 className="font-bold">Summering</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><dt>Antal varor</dt><dd>{cart.itemCount}</dd></div>
          <div className="flex justify-between border-t border-line pt-2 text-base font-bold">
            <dt>Totalt</dt><dd className="tabular-nums">{formatPrice(cart.total)}</dd>
          </div>
        </dl>
        <button className="btn mt-6 w-full" disabled title="Betalning ingår inte i uppgiften">
          Till kassan
        </button>
      </aside>
    </div>
  );
}
