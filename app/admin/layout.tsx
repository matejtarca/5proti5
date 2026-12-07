import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "5 proti 5 · Admin",
};

export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-slate-100 font-sans font-normal text-slate-900">
      <header className="bg-slate-900 text-white">
        <div className="mx-auto flex max-w-5xl items-center gap-6 px-6 py-3">
          <Link href="/admin" className="text-lg font-semibold">
            5 proti 5 <span className="text-orange-400">Admin</span>
          </Link>
          <Link href="/" className="text-sm text-slate-300 hover:text-white">
            Show home page
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  );
}
