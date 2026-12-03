"use client";

import { useState } from "react";
import { useCart } from "./CartProvider";

export function AddToCartButton({ productId }: { productId: number }) {
  const { addToCart } = useCart();
  const [status, setStatus] = useState<"idle" | "adding" | "added" | "error">("idle");

  async function handleClick() {
    setStatus("adding");
    try {
      await addToCart(productId);
      setStatus("added");
      setTimeout(() => setStatus("idle"), 1500);
    } catch {
      setStatus("error");
    }
  }

  return (
    <div>
      <button className="btn w-full py-3 text-base sm:w-auto sm:px-10" onClick={handleClick} disabled={status === "adding"}>
        {status === "adding" ? "Lägger till…" : status === "added" ? "Tillagd ✓" : "Lägg i varukorg"}
      </button>
      {status === "error" && <p className="mt-2 text-sm text-red-700">Kunde inte lägga till produkten. Försök igen.</p>}
    </div>
  );
}
