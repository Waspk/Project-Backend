import { Suspense } from "react";
import { Pagination } from "@/components/Pagination";
import { ProductGrid, ProductGridSkeleton } from "@/components/ProductCard";
import { getProducts } from "@/lib/api";

const PAGE_SIZE = 8;

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <section className="mb-10 overflow-hidden rounded-3xl bg-ink px-6 py-12 text-white sm:px-12 sm:py-16">
        <p className="text-sm font-semibold tracking-widest text-freaky uppercase">Ny kollektion</p>
        <h1 className="mt-2 max-w-xl font-display text-4xl leading-none uppercase sm:text-6xl">
          Klä dig <span className="text-freaky">freaky</span>.
        </h1>
        <p className="mt-4 max-w-md text-white/70">T-shirts, hoodies och accessoarer för dig som vågar sticka ut.</p>
      </section>

      <h2 className="mb-6 text-2xl font-bold">Alla produkter</h2>
      {/* The product list depends on ?page=…, so it is streamed in at request time. */}
      <Suspense fallback={<ProductGridSkeleton />}>
        <ProductList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ProductList({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  const result = await getProducts(page, PAGE_SIZE).catch(() => null);
  if (!result) return <ApiDownMessage />;

  return (
    <>
      <ProductGrid products={result.items} />
      <Pagination page={page} totalPages={Math.ceil(result.totalCount / PAGE_SIZE)} />
    </>
  );
}

function ApiDownMessage() {
  return (
    <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      Kunde inte hämta produkter. Kontrollera att API:et körs.
    </p>
  );
}
