import Link from "next/link";

export function Pagination({ page, totalPages }: { page: number; totalPages: number }) {
  if (totalPages <= 1) return null;
  const href = (p: number) => (p === 1 ? "/" : `/?page=${p}`);
  return (
    <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Sidor">
      {page > 1 && <Link href={href(page - 1)} className="btn-outline">← Föregående</Link>}
      {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
        <Link
          key={p}
          href={href(p)}
          aria-current={p === page ? "page" : undefined}
          className={`grid h-9 w-9 place-items-center rounded-full text-sm font-semibold ${
            p === page ? "bg-ink text-white" : "hover:bg-line"
          }`}
        >
          {p}
        </Link>
      ))}
      {page < totalPages && <Link href={href(page + 1)} className="btn-outline">Nästa →</Link>}
    </nav>
  );
}
