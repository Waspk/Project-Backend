import Link from "next/link";
import { getCategories } from "@/lib/api";

/** Server Component: fetches the categories from the API and lists them as links. */
export async function CategoryNav() {
  const categories = await getCategories().catch(() => []);
  return (
    <nav className="-mx-1 flex gap-1 overflow-x-auto text-sm">
      <Link href="/" className="shrink-0 rounded-full px-3 py-1.5 font-medium hover:bg-ink hover:text-white">
        Alla
      </Link>
      {categories.map((category) => (
        <Link
          key={category.id}
          href={`/categories/${category.urlSlug}`}
          className="shrink-0 rounded-full px-3 py-1.5 font-medium hover:bg-ink hover:text-white"
        >
          {category.name}
        </Link>
      ))}
    </nav>
  );
}
