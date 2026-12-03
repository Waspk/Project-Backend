import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddToCartButton } from "@/components/AddToCartButton";
import { ProductImage } from "@/components/ProductImage";
import { getProductBySlug } from "@/lib/api";
import { formatPrice } from "@/lib/format";

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<div className="aspect-[2/1] animate-pulse rounded-2xl bg-line" />}>
      <ProductDetails params={params} />
    </Suspense>
  );
}

async function ProductDetails({ params }: { params: PageProps<"/products/[slug]">["params"] }) {
  const { slug } = await params;
  // GET /api/products?slug=… returns a list with 0 or 1 products.
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  return (
    <article className="grid gap-8 md:grid-cols-2 md:gap-12">
      <ProductImage src={product.image} alt={product.name} />
      <div className="flex flex-col justify-center">
        <h1 className="font-display text-3xl uppercase sm:text-4xl">{product.name}</h1>
        <p className="mt-3 text-2xl tabular-nums">{formatPrice(product.price)}</p>
        {product.description && <p className="mt-6 leading-relaxed text-muted">{product.description}</p>}
        <div className="mt-8">
          <AddToCartButton productId={product.id} />
        </div>
      </div>
    </article>
  );
}
