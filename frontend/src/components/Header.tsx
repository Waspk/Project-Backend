import Link from "next/link";
import { CartLink } from "./CartLink";
import { AdminLink } from "./AdminLink";

export function Header({ children }: { children: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href="/" className="shrink-0 font-display text-lg tracking-tight uppercase sm:text-2xl">
          Freaky<span className="text-freaky">Fashion</span>
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <AdminLink />
          <CartLink />
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 pb-3 sm:px-6">{children}</div>
    </header>
  );
}
