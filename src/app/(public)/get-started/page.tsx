import { redirect } from "next/navigation";
import { sanitizeInternalRedirect } from "@/lib/security/redirects";

type GetStartedPageProps = {
  searchParams: Promise<{ mode?: string; next?: string }>;
};

export default async function GetStartedRoute({ searchParams }: GetStartedPageProps) {
  const params = await searchParams;
  const mode = params.mode === "login" ? "login" : "signup";
  const query = new URLSearchParams({ auth: mode });
  const next = sanitizeInternalRedirect(params.next, "");
  if (next) {
    query.set("next", next);
  }
  redirect(`/?${query.toString()}`);
}
