import Link from 'next/link';

/**
 * Not found. Deliberately useful: a dead end that only apologises wastes the
 * one chance to keep someone on the site.
 */
export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-[52rem] flex-col items-start gap-5 px-4 py-24 sm:px-6">
      <p className="meta num">404</p>
      <h1 className="text-[length:var(--text-title)] font-bold tracking-[var(--tracking-display)]">
        Halaman tidak ditemukan
      </h1>
      <p className="max-w-[55ch] text-[var(--color-ink-soft)]">
        Halaman yang kamu cari sudah tidak ada. Mungkin produknya pindah, atau link-nya salah ketik.
      </p>
      <div className="flex gap-4">
        <Link href="/" className="border-b border-[var(--color-ink)] pb-0.5 font-medium">
          Kembali ke beranda
        </Link>
        <Link href="/shop" className="border-b border-[var(--color-ink)] pb-0.5 font-medium">
          Lihat semua produk
        </Link>
      </div>
    </div>
  );
}
