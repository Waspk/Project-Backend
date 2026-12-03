import Link from "next/link";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";
import { ProductImage } from "./ProductImage";

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link href={`/products/${product.urlSlug}`} className="group block">
      <ProductImage
        src={product.image}
        alt={product.name}
        className="transition group-hover:ring-2 group-hover:ring-freaky"
      />
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <h3 className="font-semibold group-hover:text-freaky-dark">{product.name}</h3>
        <span className="shrink-0 text-sm tabular-nums">{formatPrice(product.price)}</span>
      </div>
    </Link>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  if (products.length === 0) return <p className="text-muted">Inga produkter här ännu.</p>;
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-square rounded-2xl bg-line" />
          <div className="mt-3 h-4 w-2/3 rounded bg-line" />
        </div>
      ))}
    </div>
  );
}
