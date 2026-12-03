import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthProvider } from "@/components/AuthProvider";
import { CartProvider } from "@/components/CartProvider";
import { CategoryNav } from "@/components/CategoryNav";
import { Header } from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Freaky Fashion", template: "%s | Freaky Fashion" },
  description: "Freaky Fashion – kläder för den modige.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="sv" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <AuthProvider>
          <CartProvider>
            <Header>
              <Suspense fallback={<div className="h-9" />}>
                <CategoryNav />
              </Suspense>
            </Header>
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
            <footer className="border-t border-line py-8 text-center text-xs text-muted">
              © 2026 Freaky Fashion
            </footer>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
