import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductGrid, ProductGridSkeleton } from "@/components/ProductCard";
import { getCategoryBySlug } from "@/lib/api";

export default function CategoryPage({ params }: PageProps<"/categories/[slug]">) {
  return (
    <Suspense fallback={<ProductGridSkeleton />}>
      <CategoryDetails params={params} />
    </Suspense>
  );
}

async function CategoryDetails({ params }: { params: PageProps<"/categories/[slug]">["params"] }) {
  const { slug } = await params;
  // GET /api/categories?slug=… returns a list with 0 or 1 categories, including their products.
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  return (
    <>
      <h1 className="mb-6 font-display text-3xl uppercase sm:text-4xl">{category.name}</h1>
      <ProductGrid products={category.products} />
    </>
  );
}
