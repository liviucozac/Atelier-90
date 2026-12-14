import Link from "next/link";
import Logo from "./brand/Logo";

export default function Footer() {
  return (
    <footer className="bg-graphite text-lime/75 mt-24">
      <div className="mx-auto max-w-7xl px-5 md:px-8 py-14 grid gap-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-5 text-sm leading-relaxed max-w-sm">
            Amenajări interioare complete în București și Ilfov. De la primul plan desenat până la ultima priză montată —
            cu un singur om de contact.
          </p>
        </div>
        <div className="text-sm space-y-2">
          <p className="uppercase tracking-[0.2em] text-xs text-lime/45 mb-3">Navigare</p>
          <Link href="/servicii" className="block hover:text-brick transition-colors">Servicii</Link>
          <Link href="/proiecte" className="block hover:text-brick transition-colors">Proiecte</Link>
          <Link href="/studio" className="block hover:text-brick transition-colors">Studio 3D</Link>
          <Link href="/oferta" className="block hover:text-brick transition-colors">Cere ofertă</Link>
          <Link href="/contact" className="block hover:text-brick transition-colors">Contact</Link>
        </div>
        <div className="text-sm space-y-2">
          <p className="uppercase tracking-[0.2em] text-xs text-lime/45 mb-3">Contact</p>
          <p>București & Ilfov</p>
          <p>contact@sorinradu.ro</p>
          <p>+40 7XX XXX XXX</p>
          <p className="text-lime/50">Luni–Sâmbătă, 08:00–18:00</p>
        </div>
      </div>
      <div className="border-t border-lime/10">
        <div className="mx-auto max-w-7xl px-5 md:px-8 py-5 flex flex-col md:flex-row gap-2 justify-between text-xs text-lime/45">
          <p>© {new Date().getFullYear()} Sorin Radu · Amenajări interioare. Toate drepturile rezervate.</p>
          <p>
            Dezvoltat de <span className="text-lime/80">LCDev - Liviu Cozac Devs</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
