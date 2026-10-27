'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ShoppingBag, ArrowLeft } from 'lucide-react';
import { ChatIcon } from '@/components/icon/FeedIcons';
import { useAuth } from '@/hooks/useAuth';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';

interface AuthShellProps {
  title: string;
  subtitle: string;
  eyebrow?: string;
  backLink?: string;
  backLabel?: string;
  showGoogle?: boolean;
  children: React.ReactNode;
}

export function GoogleButton({ onClick }: { onClick?: () => void }) {
  const { googleLogin } = useAuth();
  const handleClick = () => {
    if (onClick) onClick();
    else googleLogin('google');
  };

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={handleClick}
        className="w-full py-3 px-4 rounded-[10px] bg-white text-black font-semibold text-[13px] flex items-center justify-center gap-3 border border-gray-200 hover:bg-gray-100 active:scale-[0.99] transition cursor-pointer shadow-xs"
      >
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M21.6 12.2c0-.7-.1-1.5-.2-2.2H12v4.2h5.4a4.6 4.6 0 0 1-2 3v2.6h3.4c2-1.8 2.8-4.5 2.8-7.6Z"
          />
          <path
            fill="#34A853"
            d="M12 22c2.7 0 5-.9 6.8-2.5l-3.4-2.6c-.9.6-2 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1H2.9v2.7A10.2 10.2 0 0 0 12 22Z"
          />
          <path fill="#FBBC05" d="M6.4 13.8a6 6 0 0 1 0-3.6V7.5H2.9a10 10 0 0 0 0 9l3.5-2.7Z" />
          <path
            fill="#EA4335"
            d="M12 6.1c1.5 0 2.8.5 3.8 1.5L19 4.5A10 10 0 0 0 2.9 7.5l3.5 2.7A6 6 0 0 1 12 6.1Z"
          />
        </svg>
        <span>Continue with Google</span>
      </button>

      <div className="flex items-center my-5 text-[11px] text-[var(--muted)] before:content-[''] before:flex-1 before:border-b before:border-[var(--line)] before:mr-3 after:content-[''] after:flex-1 after:border-b after:border-[var(--line)] after:ml-3 uppercase tracking-wider font-semibold">
        or continue with email
      </div>
    </div>
  );
}

export default function AuthShell({
  title,
  subtitle,
  eyebrow = 'YOUR MARTSPLAZA ACCOUNT',
  backLink = '/',
  backLabel = '← Keep exploring',
  showGoogle = false,
  children,
}: AuthShellProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      {/* Persistent Navigation Bar */}
      <PlatformHeader />

      <div className="flex-1 py-6 sm:py-12 px-4 sm:px-6 flex items-center justify-center transition-colors">
        <main className="w-full max-w-[1120px] bg-[var(--surface)] border border-[var(--line)] rounded-[24px] overflow-hidden shadow-sm grid grid-cols-1 md:grid-cols-2">
          {/* Left Side: Brand Story Panel */}
          <aside className="bg-[var(--story-bg)] p-8 lg:p-11 hidden md:flex flex-col justify-between border-r border-[var(--line)] transition-colors">
            <div>
              <span className="text-[10px] font-black tracking-widest uppercase text-[var(--orange)] block mb-3">
                YOUR MARKET. YOUR PEOPLE.
              </span>
              <h2 className="text-3xl lg:text-4xl font-black leading-[1.2] tracking-tight text-[var(--ink)] mb-4">
                A good find.
                <br />A better connection.
              </h2>
              <p className="text-xs lg:text-sm leading-relaxed text-[var(--story-text)]">
                Discover the things you need and the people who sell them. Your next good deal
                starts here.
              </p>

              <div className="relative mt-8 rounded-[16px] overflow-hidden shadow-md">
                <Image
                  src="/assets/fan.jpg"
                  alt="Standing fan in a welcoming home"
                  width={640}
                  height={420}
                  sizes="(max-width:1024px) 100vw, 420px"
                  className="w-full h-[260px] lg:h-[280px] object-cover"
                />
                <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2.5 bg-[var(--story-bubble-bg)] backdrop-blur-md rounded-[10px] p-3 text-[11px] font-bold text-[var(--ink)] border border-[var(--line)] shadow-sm">
                  <ChatIcon size={14} className="w-3.5 h-3.5 text-[var(--orange)] shrink-0" />
                  <span>A little conversation goes a long way.</span>
                </div>
              </div>
            </div>

            <p className="text-xs text-[var(--story-text)] mt-8 pt-4 border-t border-[var(--line)]">
              Shop across stores. Start a conversation. Build a store of your own.
            </p>
          </aside>

          {/* Right Side: Auth Form Panel */}
          <section className="p-6 sm:p-9 lg:p-11 min-w-0 flex flex-col justify-between">
            <div>
              <Link
                href={backLink}
                className="inline-flex items-center gap-1.5 text-xs text-[var(--orange)] font-bold mb-6 hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{backLabel.replace('← ', '')}</span>
              </Link>

              <span className="text-[10px] font-black tracking-widest uppercase text-[var(--orange)] block mb-2">
                {eyebrow}
              </span>

              <h1 className="text-2xl sm:text-3xl font-black leading-tight tracking-tight text-[var(--ink)] mb-2">
                {title}
              </h1>

              <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed mb-6">
                {subtitle}
              </p>

              {showGoogle && <GoogleButton />}

              {children}
            </div>

            <div className="flex items-center justify-center gap-2 text-[11px] text-[var(--muted)] mt-8 pt-4 border-t border-[var(--line)]">
              <ShoppingBag className="w-3.5 h-3.5 text-[var(--orange)]" />
              <span>Your browsing progress stays with you.</span>
            </div>
          </section>
        </main>
      </div>

      <PlatformFooter />
    </div>
  );
}
