"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Building2, Menu, ShieldCheck, X } from "lucide-react";
import type { UfData } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/", label: "Inicio" },
  { href: "/tasador", label: "Tasar Propiedad" },
  { href: "/compradores", label: "Capacidad & Pool" },
  { href: "/admin", label: "Corredora" },
];

export function Navbar() {
  const pathname = usePathname();
  const [uf, setUf] = useState<UfData | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/uf")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: UfData | null) => {
        if (active && data?.valor) setUf(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#0F172A]/95 text-white backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0D9488] text-white shadow-sm">
              <Building2 className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <span className="block text-sm font-bold tracking-tight sm:text-base">
                Valora Inmo <span className="text-[#F59E0B]">Smart</span>
              </span>
              <span className="hidden text-[11px] text-slate-400 sm:block">
                Tasación UF + Pool C2C Chile
              </span>
            </div>
          </Link>

          {uf && (
            <span className="hidden items-center gap-1.5 rounded-full border border-teal-500/30 bg-teal-950/60 px-2.5 py-1 text-xs font-medium text-teal-200 md:inline-flex tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              UF hoy: ${new Intl.NumberFormat("es-CL").format(uf.valor)}
            </span>
          )}
        </div>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-slate-800 text-white"
                    : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
                }`}
              >
                {item.href === "/admin" && (
                  <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-[#F59E0B]" />
                )}
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/tasador"
            className="ml-2 rounded-lg bg-[#D97706] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600"
          >
            Tasar Gratis
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-300 hover:bg-slate-800 md:hidden"
          aria-label="Abrir menú"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-800 bg-[#0F172A] px-4 pb-4 pt-2 md:hidden">
          {uf && (
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-teal-500/30 bg-teal-950/60 px-2.5 py-1 text-xs text-teal-200 tabular-nums">
              UF hoy: ${new Intl.NumberFormat("es-CL").format(uf.valor)} ({uf.fecha})
            </div>
          )}
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                  pathname === item.href
                    ? "bg-slate-800 text-white"
                    : "text-slate-300 hover:bg-slate-800/60"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
