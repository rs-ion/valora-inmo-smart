import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-[#0F172A] text-slate-300">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-base font-bold text-white">
            Valora Inmo <span className="text-[#F59E0B]">Smart</span>
          </p>
          <p className="mt-1 max-w-md text-xs text-slate-400">
            El mercado inmobiliario en Chile, con números claros. Tasación
            paramétrica en UF/CLP y pre-matching C2C sin mandato de exclusividad.
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-xs">
          <Link href="/tasador" className="hover:text-white">
            Tasador Gratis
          </Link>
          <Link href="/compradores" className="hover:text-white">
            Simulador Compradores
          </Link>
          <Link href="/admin" className="hover:text-white">
            Panel Corredora
          </Link>
        </div>
      </div>
    </footer>
  );
}
