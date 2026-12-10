import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About MartsPlaza',
  description:
    'MartsPlaza is a people-first digital marketplace built to bring the human experience of traditional markets into the online world.',
  alternates: { canonical: '/about' },
};

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16 space-y-10">
      <header className="space-y-4">
        <p className="text-xs font-bold uppercase tracking-widest text-[var(--orange)]">
          About MartsPlaza
        </p>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          The market, reimagined.
        </h1>
        <p className="text-lg font-medium text-[var(--muted)]">
          Discover products. Connect with real stores. Shop with confidence.
        </p>
        <p className="text-base leading-relaxed">
          MartsPlaza is a people-first digital marketplace built to bring the human experience of
          traditional markets into the online world. We connect shoppers, local merchants,
          entrepreneurs and businesses through meaningful product discovery, direct conversations,
          flexible pricing and commerce built around confidence.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">For the people who shop</h2>
        <p className="text-base leading-relaxed text-[var(--muted)]">
          Discover products from local businesses, explore stores, communicate directly with
          sellers, negotiate on eligible products and make more informed shopping decisions.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">For the people who sell</h2>
        <p className="text-base leading-relaxed text-[var(--muted)]">
          Bring your business online, reach new customers, create your own storefront, manage
          inventory, connect with buyers and grow your business on your terms.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Commerce built around people</h2>
        <p className="text-base leading-relaxed text-[var(--muted)]">
          We believe shopping should be more than scrolling through products, and selling should be
          more than listing them. MartsPlaza brings people, products and businesses together through
          a more connected commerce experience.
        </p>
      </section>

      <footer className="pt-4 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-4">
        <p className="font-bold text-[var(--orange)]">Good finds. Real connections.</p>
        <Link
          href="/"
          className="inline-flex items-center rounded-xl bg-[var(--action-bg)] px-4 py-2 text-sm font-bold text-[var(--action-text)]"
        >
          Explore MartsPlaza
        </Link>
      </footer>
    </main>
  );
}
