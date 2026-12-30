import Link from "next/link";
import { WAITLIST_PATH } from "@/waitlist/paths";
import { WAITLIST_DISPLAY_COPY } from "@/waitlist/waitlistCopy";
import { ArrowRightIcon } from "./icons";
import LaunchCountdown from "./LaunchCountdown";

type LaunchAnnouncementProps = {
  remainingMs: number | null;
};

export default function LaunchAnnouncement({ remainingMs }: LaunchAnnouncementProps) {
  const copy = WAITLIST_DISPLAY_COPY;

  return (
    <section
      id="waitlist-launch"
      aria-labelledby="waitlist-launch-heading"
      className="relative mx-auto w-full max-w-5xl overflow-hidden rounded-[22px] border border-white/10 bg-[#111111] text-left text-white shadow-[0_30px_80px_-34px_rgba(23,23,23,0.7),0_0_0_1px_rgba(255,107,10,0.08)] sm:rounded-[26px]"
    >
      {/* Layered dark launch atmosphere */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_0%,rgba(255,107,10,0.26)_0%,rgba(255,107,10,0)_38%),radial-gradient(circle_at_92%_100%,rgba(255,107,10,0.2)_0%,rgba(255,107,10,0)_42%),linear-gradient(135deg,#191919_0%,#111111_52%,#1b130d_100%)]"
        aria-hidden="true"
      />
      <div
        className="home-glow pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,#FF6B0A_0%,transparent_68%)] opacity-25 blur-2xl"
        aria-hidden="true"
      />
      <div
        className="home-glow home-glow-delayed pointer-events-none absolute -bottom-28 -left-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,#FF6B0A_0%,transparent_70%)] opacity-15 blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] [background-size:34px_34px] [mask-image:radial-gradient(ellipse_at_center,rgba(0,0,0,0.7),transparent_78%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/70 to-transparent"
        aria-hidden="true"
      />
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.13]"
        viewBox="0 0 1040 420"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          className="home-route-path"
          d="M-30 330 C 170 190, 310 360, 510 250 S 840 130, 1080 250"
          fill="none"
          stroke="#FF6B0A"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="510" cy="250" r="7" fill="#FF6B0A" />
      </svg>

      <div className="relative z-10 grid gap-2.5 p-3 sm:gap-5 sm:p-5 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] lg:gap-x-7 lg:p-7 xl:gap-x-10 xl:p-8">
        <div className="min-w-0 text-center lg:flex lg:flex-col lg:justify-center lg:text-left">
          <div className="flex justify-center lg:justify-start">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-[0.55rem] font-bold uppercase leading-none tracking-[0.14em] text-accent sm:text-[0.625rem] sm:tracking-[0.18em]">
              <span
                className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_0_3px_rgba(255,107,10,0.16)]"
                aria-hidden="true"
              />
              DOOT — WAITLIST LAUNCH 2027
            </p>
          </div>

          <h2
            id="waitlist-launch-heading"
            className="mt-1.5 text-[1.55rem] font-bold leading-[1.04] tracking-[-0.035em] text-white min-[360px]:text-[1.72rem] sm:mt-2.5 sm:text-[2.05rem] lg:text-[2.35rem] xl:text-[2.6rem]"
          >
            Something better is arriving.
          </h2>
          <p className="mt-1 text-[0.78rem] font-semibold leading-snug tracking-tight text-white/80 min-[360px]:text-[0.82rem] sm:mt-1.5 sm:text-[0.95rem] lg:text-[1.05rem]">
            We&apos;re launching <span className="text-accent">{copy.launchDate}</span>.
          </p>
          <p className="mt-2 text-[0.69rem] leading-snug text-white/75 min-[360px]:text-[0.76rem] sm:mt-2.5 sm:text-small lg:max-w-md">
            Get a{" "}
            <span className="font-semibold text-white">
              {copy.promotionFeePercent}% platform fee
            </span>{" "}
            on eligible bookings — not a discount on the entire booking amount.
          </p>
        </div>

        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[0.55rem] font-bold uppercase leading-none tracking-[0.17em] text-white/50 sm:text-[0.625rem]">
              Launch countdown
            </p>
            <span className="hidden items-center gap-1.5 text-[0.6rem] font-semibold uppercase leading-none tracking-[0.14em] text-emerald-300/80 sm:inline-flex">
              <span
                className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.12)]"
                aria-hidden="true"
              />
              Waitlist open
            </span>
          </div>

          <div className="mt-1.5 sm:mt-2">
            <LaunchCountdown remainingMs={remainingMs} />
          </div>

          <dl className="mt-2 grid gap-1 text-left sm:mt-2.5 sm:gap-1.5">
            <div className="flex items-baseline gap-x-1.5 border-l-2 border-accent/50 pl-2">
              <dt className="shrink-0 text-[0.52rem] font-bold uppercase leading-none tracking-[0.06em] text-accent min-[360px]:text-[0.56rem] sm:text-[0.6rem] sm:tracking-[0.12em]">
                Promotion period
              </dt>
              <dd className="min-w-0 flex-1 text-[0.64rem] font-medium leading-snug text-white/80 min-[360px]:text-[0.67rem] sm:text-[0.72rem]">
                {copy.promotionPeriodIst}
              </dd>
            </div>
            <div className="flex items-baseline gap-x-1.5 border-l-2 border-white/15 pl-2">
              <dt className="shrink-0 text-[0.52rem] font-bold uppercase leading-none tracking-[0.06em] text-white/55 min-[360px]:text-[0.56rem] sm:text-[0.6rem] sm:tracking-[0.12em]">
                Registration cutoff
              </dt>
              <dd className="min-w-0 flex-1 text-[0.64rem] font-medium leading-snug text-white/80 min-[360px]:text-[0.67rem] sm:text-[0.72rem]">
                {copy.cutoffDateTimeIst}
              </dd>
            </div>
          </dl>

          <p className="mt-1.5 text-[0.58rem] leading-[1.35] text-white/55 min-[360px]:text-[0.62rem] sm:mt-2 sm:text-[0.68rem]">
            Joining the waitlist does not guarantee promotional eligibility. Doot&apos;s
            backend determines eligibility; complete registration by the published
            cutoff.
          </p>

          <Link
            href={WAITLIST_PATH}
            className="home-cta mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[12px] bg-accent px-5 text-small font-bold text-accent-foreground shadow-[0_10px_28px_-8px_rgba(255,107,10,0.65)] hover:bg-[var(--color-saffron-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:mt-3 sm:h-12 sm:text-body"
          >
            Join the Waitlist
            <ArrowRightIcon />
          </Link>
        </div>
      </div>
    </section>
  );
}
