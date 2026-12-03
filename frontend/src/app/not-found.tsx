import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <h1 className="font-display text-5xl uppercase">404</h1>
      <p className="mt-3 text-muted">Sidan eller produkten finns inte.</p>
      <Link href="/" className="btn mt-6">Till startsidan</Link>
    </div>
  );
}
