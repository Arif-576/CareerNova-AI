import { redirect } from "next/navigation";
import { resolveSignedInDestination } from "@/lib/post-auth";

export const dynamic = "force-dynamic";

export default async function PostAuthPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string | string[] }>;
}) {
  const params = await searchParams;
  const raw = Array.isArray(params.ref) ? params.ref[0] : params.ref;
  const destination = await resolveSignedInDestination(raw);
  redirect(destination || "/sign-in");
}
