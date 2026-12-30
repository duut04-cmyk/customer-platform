"use client";

import PublicPageShell from "@/common/components/PublicPageShell";
import { useHomepageLaunchState } from "@/home/launchState";
import WaitlistHero from "./components/WaitlistHero";
import WaitlistNextSteps from "./components/WaitlistNextSteps";
import WaitlistPromotionPanel from "./components/WaitlistPromotionPanel";
import WaitlistRegistrationForm from "./components/WaitlistRegistrationForm";

export default function WaitlistPage() {
  const { remainingMs, isPostLaunch } = useHomepageLaunchState();

  return (
    <PublicPageShell showGuestActions={isPostLaunch} showAccountActions={isPostLaunch}>
      <div className="overflow-x-hidden bg-[#FFF9F3]">
        <section className="relative overflow-hidden">
          {/* Shared launch atmosphere matching the Phase 4C homepage */}
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden"
            aria-hidden="true"
          >
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#FFFFFF_0%,rgba(255,249,243,0.92)_45%,rgba(255,246,237,0.68)_100%)]" />
            <div className="home-glow absolute -left-28 -top-24 h-[22rem] w-[22rem] rounded-full bg-[radial-gradient(circle,rgba(255,107,10,0.2)_0%,rgba(255,107,10,0)_68%)] blur-2xl" />
            <div className="home-glow home-glow-delayed absolute -right-24 top-10 h-[24rem] w-[24rem] rounded-full bg-[radial-gradient(circle,rgba(255,107,10,0.16)_0%,rgba(255,107,10,0)_68%)] blur-2xl" />
            <div className="absolute inset-0 bg-[radial-gradient(rgba(23,23,23,0.05)_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_top,rgba(0,0,0,0.6),transparent_70%)]" />
            <svg
              className="absolute inset-x-0 top-0 h-[720px] w-full opacity-[0.14]"
              viewBox="0 0 1440 620"
              preserveAspectRatio="none"
            >
              <path
                className="home-route-path"
                d="M-40 200 C 220 60, 390 220, 630 140 S 1020 50, 1280 170 S 1510 220, 1540 80"
                fill="none"
                stroke="#FF6B0A"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="630" cy="140" r="6" fill="#FF6B0A" opacity="0.55" />
              <circle cx="1280" cy="170" r="6" fill="#FF6B0A" opacity="0.55" />
            </svg>
          </div>

          <div className="site-content relative z-10 pb-10 pt-5 sm:pt-7 lg:pb-14 lg:pt-9">
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] lg:gap-8 xl:gap-10">
              <div className="min-w-0 space-y-4 sm:space-y-5">
                <WaitlistHero />
                <div className="home-card-enter">
                  <WaitlistPromotionPanel remainingMs={remainingMs} />
                </div>
              </div>

              <div
                id="register"
                className="min-w-0 scroll-mt-24 space-y-4 sm:space-y-5"
              >
                <WaitlistRegistrationForm />
                <WaitlistNextSteps />
              </div>
            </div>
          </div>
        </section>
      </div>
    </PublicPageShell>
  );
}
