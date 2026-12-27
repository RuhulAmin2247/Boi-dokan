import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "রোজা বই ডটকম ",
  description: "রাজশাহীর অনলাইন বইয়ের দোকান",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <body>
        <header className="bg-emerald-800 text-white">
          <nav className="mx-auto flex max-w-6xl items-center justify-between p-4">
            <Link href="/" className="text-xl font-bold">রোজা বই ডটকম</Link>
            <Link href="/basap">বাসাপ প্রকাশনী</Link>
            <Link href="/cart">Cart</Link>
          </nav>
        </header>
        {children}
        <footer className="p-6 text-center text-sm text-gray-500">রাজশাহী · হোম ডেলিভারি</footer>
      </body>
    </html>
  );
}