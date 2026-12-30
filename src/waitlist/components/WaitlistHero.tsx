import { ArrowRightIcon } from "@/home/components/icons";

export default function WaitlistHero() {
  return (
    <div className="space-y-3 text-center lg:text-left">
      <p className="home-enter inline-flex items-center gap-2 rounded-full border border-accent/20 bg-white/80 px-3 py-1 text-[0.5625rem] font-bold uppercase leading-none tracking-[0.18em] text-accent shadow-[0_8px_24px_-16px_rgba(255,107,10,0.7)] backdrop-blur-sm sm:text-[0.6875rem]">
        <span
          className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_0_3px_rgba(255,107,10,0.16)]"
          aria-hidden="true"
        />
        Early waitlist registration
      </p>

      <h1 className="home-enter home-enter-delay-1 text-[1.75rem] font-bold leading-[1.03] tracking-[-0.04em] text-foreground min-[360px]:text-[1.95rem] sm:text-[2.45rem] md:text-[2.85rem] lg:text-[3.05rem] xl:text-[3.25rem]">
        Be among the first to experience{" "}
        <span className="relative inline-block text-accent">
          Doot.
          <span
            className="absolute -bottom-1 left-0 h-1 w-full rounded-full bg-accent/25"
            aria-hidden="true"
          />
        </span>
      </h1>

      <p className="home-enter home-enter-delay-2 max-w-2xl text-[0.8125rem] font-medium leading-relaxed text-muted-foreground min-[360px]:text-small sm:text-body md:text-body-lg">
        Join the launch waitlist and get ready for a simpler way to send anything
        locally.
      </p>

      <div className="home-enter home-enter-delay-2 flex justify-center pt-1 lg:justify-start">
        <a
          href="#register"
          className="home-cta inline-flex h-11 w-full max-w-xs items-center justify-center gap-2 rounded-[12px] bg-accent px-6 text-small font-bold text-accent-foreground shadow-[0_10px_26px_-8px_rgba(255,107,10,0.55)] hover:bg-[var(--color-saffron-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:h-12 sm:w-auto sm:max-w-none sm:text-body"
        >
          Reserve your place
          <ArrowRightIcon />
        </a>
      </div>
    </div>
  );
}
