"use client";

import Link from "next/link";
import { useCart } from "./CartProvider";

export function CartLink() {
  const { cart } = useCart();
  const count = cart?.itemCount ?? 0;
  return (
    <Link href="/cart" className="btn px-3 sm:px-5" aria-label={`Varukorg, ${count} varor`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 sm:hidden" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M6 7h12l-1 13H7L6 7Z" />
        <path d="M9 7a3 3 0 0 1 6 0" />
      </svg>
      <span className="hidden sm:inline">Varukorg</span>
      <span className="grid h-5 min-w-5 place-items-center rounded-full bg-freaky px-1 text-xs">{count}</span>
    </Link>
  );
}
