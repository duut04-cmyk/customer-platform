"use client";

import type { ReactNode } from "react";
import Button from "@/common/components/Button";
import { ArrowRightIcon, LocationPinIcon, PlayIcon, ShieldCheckIcon } from "./icons";

function BoltIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const benefits = [
  { label: "Local pickup and delivery", Icon: LocationPinIcon },
  { label: "Transparent delivery quotes", Icon: ShieldCheckIcon },
  { label: "Automatic partner selection", Icon: BoltIcon },
] as const;

const secondaryLinkClassName =
  "inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-[12px] border border-border bg-white/80 px-5 text-small font-semibold text-foreground shadow-sm backdrop-blur-sm transition-colors duration-150 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/30 sm:w-auto md:h-[3.25rem] md:px-6 md:text-body";

type HeroProps = {
  onGetStarted?: () => void;
  isPostLaunch?: boolean;
  /** Immediate below-copy hero panel (the pre-launch launch card). */
  children?: ReactNode;
};

export default function Hero({
  onGetStarted,
  isPostLaunch = false,
  children,
}: HeroProps) {
  return (
    <section id="home" className="relative scroll-mt-20 overflow-x-hidden bg-[#FFF9F3]">
      {/* Ambient hero atmosphere */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#FFFFFF_0%,rgba(255,249,243,0.92)_42%,rgba(255,246,237,0.7)_100%)]" />
        <div className="home-glow absolute -left-28 -top-32 h-[24rem] w-[24rem] rounded-full bg-[radial-gradient(circle,rgba(255,107,10,0.22)_0%,rgba(255,107,10,0)_68%)] blur-2xl" />
        <div className="home-glow home-glow-delayed absolute -right-24 top-16 h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,rgba(255,107,10,0.18)_0%,rgba(255,107,10,0)_68%)] blur-2xl" />
        <div className="absolute inset-0 bg-[radial-gradient(rgba(23,23,23,0.055)_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_top,rgba(0,0,0,0.65),transparent_72%)]" />
        <svg
          className="absolute inset-x-0 top-0 h-full w-full opacity-[0.16]"
          viewBox="0 0 1440 620"
          preserveAspectRatio="none"
        >
          <path
            className="home-route-path"
            d="M-40 220 C 220 80, 390 240, 630 150 S 1020 50, 1280 180 S 1510 240, 1540 90"
            fill="none"
            stroke="#FF6B0A"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="630" cy="150" r="6" fill="#FF6B0A" opacity="0.6" />
          <circle cx="1280" cy="180" r="6" fill="#FF6B0A" opacity="0.6" />
        </svg>
      </div>

      <div className="site-content relative z-10 flex flex-col items-center pb-8 pt-3 sm:pt-6 md:pb-12 md:pt-7 lg:pb-14 lg:pt-9">
        <div className="mx-auto w-full max-w-4xl text-center">
          <p className="home-enter inline-flex items-center gap-2 rounded-full border border-accent/20 bg-white/80 px-3 py-1 text-[0.5625rem] font-bold uppercase leading-none tracking-[0.18em] text-accent shadow-[0_8px_24px_-16px_rgba(255,107,10,0.7)] backdrop-blur-sm sm:text-[0.6875rem]">
            <span
              className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_0_3px_rgba(255,107,10,0.16)]"
              aria-hidden="true"
            />
            Local delivery, simplified
          </p>

          <h1 className="home-enter home-enter-delay-1 mx-auto mt-1.5 max-w-4xl text-[1.65rem] font-bold leading-[1.03] tracking-[-0.04em] text-foreground min-[360px]:text-[1.9rem] sm:mt-3 sm:text-[2.4rem] md:text-[2.85rem] lg:text-[3.25rem] xl:text-[3.5rem]">
            Your city. Your deliveries.
            <span className="mt-0.5 block">
              One{" "}
              <span className="relative inline-block text-accent">
                simpler way.
                <span
                  className="absolute -bottom-1 left-0 h-1 w-full rounded-full bg-accent/25"
                  aria-hidden="true"
                />
              </span>
            </span>
          </h1>

          <p className="home-enter home-enter-delay-2 mx-auto mt-1.5 max-w-xl text-[0.77rem] font-medium leading-relaxed text-muted-foreground min-[360px]:text-[0.8125rem] sm:mt-3 sm:text-small md:text-body">
            Send anything locally. Get a clear quote, book in minutes, and track every
            delivery.
          </p>
        </div>

        {children ? (
          <div className="home-card-enter mt-2.5 w-full sm:mt-5 lg:mt-6">
            {children}
          </div>
        ) : null}

        {isPostLaunch ? (
          <div className="home-enter home-enter-delay-2 mt-6 flex w-full max-w-md flex-col items-center justify-center gap-3 sm:mt-8 sm:w-auto sm:max-w-none sm:flex-row">
            <Button
              className="h-12 w-full gap-2 px-8 text-body font-bold shadow-[0_10px_26px_-8px_rgba(255,107,10,0.55)] sm:w-auto md:h-[3.25rem]"
              onClick={onGetStarted}
            >
              Get started
              <ArrowRightIcon />
            </Button>
            <a href="#how-it-works" className={secondaryLinkClassName}>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-accent text-accent">
                <PlayIcon className="h-2.5 w-2.5 translate-x-px" />
              </span>
              How it works
            </a>
          </div>
        ) : null}

        <ul
          className={`mx-auto mt-5 w-full max-w-3xl grid-cols-1 gap-2.5 text-left sm:mt-7 sm:grid-cols-3 sm:gap-3 ${
            isPostLaunch ? "grid" : "hidden sm:grid"
          }`}
        >
          {benefits.map(({ label, Icon }) => (
            <li
              key={label}
              className="flex items-center justify-center gap-2.5 rounded-[14px] border border-border/70 bg-white/75 px-3 py-2.5 text-caption font-semibold text-foreground/80 shadow-[0_8px_24px_-18px_rgba(23,23,23,0.35)] backdrop-blur-sm sm:text-small"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-surface-accent text-accent ring-1 ring-accent/10">
                <Icon className="h-4 w-4" />
              </span>
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
