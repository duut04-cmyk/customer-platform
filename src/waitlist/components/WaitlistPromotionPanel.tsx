import LaunchCountdown from "@/home/components/LaunchCountdown";
import { WAITLIST_DISPLAY_COPY } from "../waitlistCopy";

type WaitlistPromotionPanelProps = {
  remainingMs: number | null;
};

export default function WaitlistPromotionPanel({
  remainingMs,
}: WaitlistPromotionPanelProps) {
  const copy = WAITLIST_DISPLAY_COPY;

  return (
    <section
      id="launch-promotion"
      aria-labelledby="waitlist-promotion-heading"
      className="relative overflow-hidden rounded-[22px] border border-white/10 bg-[#111111] p-4 text-left text-white shadow-[0_28px_70px_-32px_rgba(23,23,23,0.65),0_0_0_1px_rgba(255,107,10,0.08)] sm:rounded-[24px] sm:p-5 md:p-6 lg:p-5 xl:p-6"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_0%,rgba(255,107,10,0.25)_0%,rgba(255,107,10,0)_40%),radial-gradient(circle_at_92%_100%,rgba(255,107,10,0.18)_0%,rgba(255,107,10,0)_42%),linear-gradient(135deg,#191919_0%,#111111_54%,#1b130d_100%)]"
        aria-hidden="true"
      />
      <div
        className="home-glow pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,#FF6B0A_0%,transparent_68%)] opacity-25 blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] [background-size:32px_32px] [mask-image:radial-gradient(ellipse_at_center,rgba(0,0,0,0.7),transparent_78%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/70 to-transparent"
        aria-hidden="true"
      />

      <div className="relative z-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-[0.55rem] font-bold uppercase leading-none tracking-[0.15em] text-accent sm:text-[0.625rem]">
            <span
              className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_0_3px_rgba(255,107,10,0.16)]"
              aria-hidden="true"
            />
            A launch exclusive
          </p>
          <span className="inline-flex items-center gap-1.5 text-[0.58rem] font-semibold uppercase leading-none tracking-[0.12em] text-emerald-300/80">
            <span
              className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.12)]"
              aria-hidden="true"
            />
            Waitlist open
          </span>
        </div>

        <h2
          id="waitlist-promotion-heading"
          className="mt-2.5 text-[1.55rem] font-bold leading-[1.06] tracking-[-0.03em] text-white sm:text-[1.85rem] lg:text-[2rem]"
        >
          <span className="text-accent">{copy.promotionFeePercent}% platform fee</span>{" "}
          on eligible bookings
        </h2>
        <p className="mt-1.5 text-[0.8rem] leading-snug text-white/80 sm:text-small">
          Eligible waitlist members receive a {copy.promotionFeePercent}% platform fee
          during the promotion period. This is a platform fee — not a discount on the
          entire booking amount.
        </p>

        <div className="mt-3.5 sm:mt-4">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <p className="text-[0.55rem] font-bold uppercase leading-none tracking-[0.17em] text-white/50 sm:text-[0.625rem]">
              Launch countdown
            </p>
            <p className="text-[0.6rem] font-semibold text-white/70 sm:text-caption">
              Launching <span className="text-accent">{copy.launchDate}</span>
            </p>
          </div>
          <div className="mt-1.5 sm:mt-2">
            <LaunchCountdown remainingMs={remainingMs} />
          </div>
        </div>

        <dl className="mt-3 grid gap-1.5 text-left">
          <div className="flex items-baseline gap-x-2 border-l-2 border-accent/50 pl-2">
            <dt className="shrink-0 text-[0.52rem] font-bold uppercase leading-none tracking-[0.06em] text-accent min-[360px]:text-[0.56rem] sm:text-[0.6rem] sm:tracking-[0.12em]">
              Promotion period
            </dt>
            <dd className="min-w-0 flex-1 text-[0.64rem] font-medium leading-snug text-white/80 min-[360px]:text-[0.67rem] sm:text-[0.72rem]">
              {copy.promotionPeriodIst}
            </dd>
          </div>
          <div className="flex items-baseline gap-x-2 border-l-2 border-white/15 pl-2">
            <dt className="shrink-0 text-[0.52rem] font-bold uppercase leading-none tracking-[0.06em] text-white/55 min-[360px]:text-[0.56rem] sm:text-[0.6rem] sm:tracking-[0.12em]">
              Registration cutoff
            </dt>
            <dd className="min-w-0 flex-1 text-[0.64rem] font-medium leading-snug text-white/80 min-[360px]:text-[0.67rem] sm:text-[0.72rem]">
              {copy.cutoffDateTimeIst}
            </dd>
          </div>
        </dl>

        <p className="mt-2.5 text-[0.6rem] leading-[1.45] text-white/55 sm:text-[0.68rem]">
          Joining the waitlist does not automatically guarantee the promotion.
          Eligibility is determined by Doot and requires registration by the published
          cutoff. Otherwise the {copy.regularFeeDescription} applies. Taxes:{" "}
          {copy.gstDescription}.
        </p>
      </div>
    </section>
  );
}
