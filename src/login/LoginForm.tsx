"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { login } from "@/api/auth";
import { authFormStackClassName } from "@/auth/auth-modal-layout";
import { getAuthErrorMessage } from "@/auth/auth-errors";
import AuthDivider from "@/auth/components/AuthDivider";
import ForgotPasswordModal from "@/auth/components/ForgotPasswordModal";
import GoogleButton from "@/auth/components/GoogleButton";
import { LoadingSpinner } from "@/auth/components/icons";
import PasswordInput from "@/auth/components/PasswordInput";
import { establishCustomerSession } from "@/auth/establishSession";
import { sanitizeInternalRedirect } from "@/lib/security/redirects";
import Button from "@/common/components/Button";
import Input from "@/common/components/Input";

type LoginFormProps = {
  onSwitchToSignup: () => void;
  onAuthSuccess?: () => void;
  redirectTo?: string;
  onBusyChange?: (busy: boolean) => void;
};

type FieldErrors = {
  email?: string;
  password?: string;
};

export default function LoginForm({
  onSwitchToSignup,
  onAuthSuccess,
  redirectTo = "/dashboard",
  onBusyChange,
}: LoginFormProps) {
  const router = useRouter();
  const emailId = useId();
  const passwordId = useId();
  const [loading, setLoading] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [forgotOpen, setForgotOpen] = useState(false);

  const authBusy = loading || googleBusy;

  useEffect(() => {
    onBusyChange?.(authBusy);
  }, [authBusy, onBusyChange]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "").trim();

    const nextErrors: FieldErrors = {};
    if (!email) nextErrors.email = "This field is required.";
    if (!password) nextErrors.password = "This field is required.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    try {
      const response = await login({ email, password });
      establishCustomerSession(response.data, response.data.user);
      onAuthSuccess?.();
      router.replace(sanitizeInternalRedirect(redirectTo, "/dashboard"));
      toast.success("Signed in successfully.");
    } catch (cause) {
      toast.error(getAuthErrorMessage(cause, "Unable to sign in."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className={authFormStackClassName}>
        <div className="space-y-1 text-center">
          <h2 className="text-subheading font-bold tracking-tight text-foreground">
            Welcome back
          </h2>
          <p className="text-small text-muted-foreground">
            Sign in to manage your deliveries.
          </p>
        </div>

        <GoogleButton
          disabled={loading}
          redirectTo={redirectTo}
          onAuthSuccess={onAuthSuccess}
          onBusyChange={setGoogleBusy}
        />

        <AuthDivider />

        <form className="space-y-4.5" onSubmit={handleSubmit} noValidate>
          <div>
            <label
              htmlFor={emailId}
              className="mb-1.5 block text-small font-medium text-foreground"
            >
              Email
            </label>
            <Input
              id={emailId}
              name="email"
              type="email"
              placeholder="Enter your email"
              error={!!errors.email}
              autoComplete="email"
              disabled={authBusy}
            />
            {errors.email && (
              <p className="mt-1.5 text-caption text-foreground" role="alert">
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={passwordId}
              className="mb-1.5 block text-small font-medium text-foreground"
            >
              Password
            </label>
            <PasswordInput
              id={passwordId}
              name="password"
              placeholder="Enter your password"
              error={!!errors.password}
              autoComplete="current-password"
            />
            {errors.password && (
              <p className="mt-1.5 text-caption text-foreground" role="alert">
                {errors.password}
              </p>
            )}
            <div className="mt-2 text-right">
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                disabled={authBusy}
                className="cursor-pointer text-caption font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/30 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Forgot password?
              </button>
            </div>
          </div>

          <Button
            type="submit"
            className="h-11 w-full gap-2 rounded-[6px] text-body font-semibold"
            disabled={authBusy}
            aria-busy={loading}
          >
            {loading ? (
              <>
                <LoadingSpinner />
                Signing in...
              </>
            ) : (
              "Login"
            )}
          </Button>
        </form>

        <p className="text-center text-small text-muted-foreground">
          Don&apos;t have an account?{" "}
          <button
            type="button"
            onClick={onSwitchToSignup}
            disabled={authBusy}
            className="cursor-pointer font-semibold text-foreground transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/30 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Create an account
          </button>
        </p>
      </div>

      <ForgotPasswordModal open={forgotOpen} onClose={() => setForgotOpen(false)} />
    </>
  );
}
