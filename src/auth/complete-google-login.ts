import { googleLogin } from "@/api/auth";
import { establishCustomerSession } from "@/auth/establishSession";
import { sanitizeInternalRedirect } from "@/lib/security/redirects";

type AuthRouter = {
  push: (href: string) => void;
  replace: (href: string) => void;
};

export async function completeGoogleLogin(
  credential: string,
  router: AuthRouter,
  redirectTo = "/dashboard",
  onAuthSuccess?: () => void,
) {
  const response = await googleLogin({ credential });
  establishCustomerSession(response.data, response.data.user);
  onAuthSuccess?.();
  router.replace(sanitizeInternalRedirect(redirectTo, "/dashboard"));
}
