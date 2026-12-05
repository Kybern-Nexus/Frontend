'use client';

import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#faf8f5] text-[#1a1a1a] flex items-center justify-center p-6 font-sans antialiased">
        <div className="w-full max-w-md rounded-2xl border border-[#e8e4df] bg-white p-8 text-center shadow-sm space-y-5">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#fbf0e6] text-[#ad5000] flex items-center justify-center text-2xl font-bold">
            !
          </div>
          <div className="space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#ad5000]">
              MartsPlaza
            </p>
            <h1 className="text-xl font-extrabold text-[#1a1a1a]">
              We couldn’t load MartsPlaza right now.
            </h1>
            <p className="text-sm text-[#68645e] leading-relaxed">
              An unexpected error interrupted this page. Try reloading or return to the homepage.
            </p>
          </div>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={reset}
              className="px-4 py-2.5 rounded-xl bg-[#ad5000] text-white text-xs font-bold hover:bg-[#773b03] transition-colors cursor-pointer"
            >
              Reload page
            </button>
            <Link
              href="/"
              className="px-4 py-2.5 rounded-xl border border-[#e8e4df] text-xs font-bold text-[#1a1a1a] hover:border-[#ad5000] transition-colors"
            >
              Go home
            </Link>
          </div>
          {error.digest && (
            <p className="text-[11px] text-[#68645e] pt-2 border-t border-[#e8e4df]">
              Reference code: <code>{error.digest}</code>
            </p>
          )}
        </div>
      </body>
    </html>
  );
}
