import { SplitChart } from '@/components/commerce/SplitChart';
import { hasLiveStore } from '@/lib/env';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { listProducts } from '@/lib/shopify';
import { notFound } from 'next/navigation';

/**
 * Homepage.
 *
 * The split chart opens the page. No hero photograph — a runner who already
 * knows they want a 3-inch split short is served faster by a table of numbers
 * than by a picture of someone else running.
 *
 * The scroll-driven product sequence lands in phase 2, once there are frames
 * to run it on. It is not stubbed here; a placeholder animation would be worse
 * than its absence.
 */

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const { items } = await listProducts({ first: 24 });

  return (
    <div className="mx-auto max-w-[82rem] px-4 sm:px-6">
      <section className="py-12 sm:py-16">
        <h1 className="max-w-[18ch] text-[length:var(--text-display)] leading-[0.95] font-bold tracking-[var(--tracking-display)]">
          {locale === 'id' ? (
            <>
              Dibuat untuk jarak,
              <br />
              diukur per inci.
            </>
          ) : (
            <>
              Built for distance,
              <br />
              measured in inches.
            </>
          )}
        </h1>
        <p className="mt-5 max-w-[52ch] text-[length:var(--text-lead)] leading-relaxed text-[var(--color-ink-soft)]">
          {locale === 'id'
            ? 'Setiap potongan punya inseam dan tujuannya sendiri. Pilih dari angkanya, bukan dari fotonya.'
            : 'Every cut has an inseam and a purpose. Choose by the number, not the photograph.'}
        </p>
      </section>

      <section aria-labelledby="index-heading" className="pb-20">
        <div className="flex items-baseline justify-between gap-4 pb-3">
          <h2 id="index-heading" className="meta">
            {dict.home.indexHeading}
          </h2>
          <p className="meta num">{String(items.length).padStart(2, '0')}</p>
        </div>

        <SplitChart products={items} locale={locale} dict={dict} />

        {!hasLiveStore() && (
          <p className="meta mt-6 max-w-[60ch] tracking-normal normal-case">
            {locale === 'id'
              ? 'Data produk di atas masih placeholder sintetis. Akan tergantikan otomatis begitu Shopify store terhubung.'
              : 'The products above are synthetic placeholder data. They are replaced automatically once the Shopify store is connected.'}
          </p>
        )}
      </section>
    </div>
  );
}
