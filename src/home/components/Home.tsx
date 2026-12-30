"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import Footer from "@/footer";
import Header from "@/header";
import { AuthModal, type AuthMode } from "@/auth";
import { CREATE_DELIVERY_PATH } from "@/create-delivery/paths";
import { sanitizeInternalRedirect } from "@/lib/security/redirects";
import { useAuthStore } from "@/stores/auth.store";
import { useHomepageLaunchState } from "../launchState";
import AudienceSection from "./AudienceSection";
import CTA from "./CTA";
import Hero from "./Hero";
import HowItWorks from "./HowItWorks";
import LaunchAnnouncement from "./LaunchAnnouncement";

function resolveAuthMode(value: string | null): AuthMode | null {
  if (value === "login" || value === "signup") {
    return value;
  }
  return null;
}

export default function HomePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isPostLaunch, remainingMs } = useHomepageLaunchState();
  const requestedAuthMode = resolveAuthMode(searchParams.get("auth"));
  const urlAuth = isPostLaunch ? requestedAuthMode : null;
  const [manualMode, setManualMode] = useState<AuthMode | null>(null);
  const redirectTo = sanitizeInternalRedirect(
    searchParams.get("next"),
    CREATE_DELIVERY_PATH,
  );

  const authMode = isPostLaunch ? (manualMode ?? urlAuth) : null;
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isInitializing = useAuthStore((state) => state.isInitializing);

  const openLogin = () => setManualMode("login");
  const openSignup = () => setManualMode("signup");
  const closeAuth = useCallback(() => {
    setManualMode(null);
    if (urlAuth) {
      router.replace("/", { scroll: false });
    }
  }, [router, urlAuth]);

  useEffect(() => {
    if (!isPostLaunch || isInitializing || !isAuthenticated || authMode === null) {
      return;
    }
    const timer = window.setTimeout(() => {
      closeAuth();
      router.replace(redirectTo);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [
    authMode,
    closeAuth,
    isAuthenticated,
    isInitializing,
    isPostLaunch,
    redirectTo,
    router,
  ]);

  return (
    <>
      <Header
        onLogin={openLogin}
        onGetStarted={openSignup}
        showGuestActions={isPostLaunch}
      />
      <main className="overflow-x-hidden bg-hero-surface">
        <Hero onGetStarted={openSignup} isPostLaunch={isPostLaunch}>
          {!isPostLaunch ? <LaunchAnnouncement remainingMs={remainingMs} /> : null}
        </Hero>
        <HowItWorks />
        <AudienceSection onGetStarted={openSignup} isPostLaunch={isPostLaunch} />
        <CTA onGetStarted={openSignup} isPostLaunch={isPostLaunch} />
      </main>
      <Footer
        onLogin={openLogin}
        onGetStarted={openSignup}
        showAccountActions={isPostLaunch}
      />
      <AuthModal
        mode={authMode}
        onClose={closeAuth}
        onSwitchMode={setManualMode}
        redirectTo={redirectTo}
      />
    </>
  );
}
