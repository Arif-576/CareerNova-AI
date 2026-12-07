import { redirect } from "next/navigation";
import { ClerkProvider, SignUp } from "@clerk/nextjs";
import { AuthSetupNotice } from "@/components/auth-setup-notice";
import { AuthShell } from "@/components/auth-shell";
import { resolveSignedInDestination } from "@/lib/post-auth";

export const dynamic = "force-dynamic";

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string | string[] }>;
}) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim();
  const secretKey = process.env.CLERK_SECRET_KEY?.trim();
  if (!publishableKey || !secretKey) return <AuthSetupNotice />;

  const params = await searchParams;
  const raw = Array.isArray(params.ref) ? params.ref[0] : params.ref;

  const destination = await resolveSignedInDestination(raw);
  if (destination) redirect(destination);

  const referral = raw && /^[a-f0-9]{20}$/i.test(raw) ? `?ref=${raw}` : "";
  return (
    <ClerkProvider publishableKey={publishableKey}>
      <AuthShell mode="sign-up">
        <SignUp forceRedirectUrl={`/post-auth${referral}`} fallbackRedirectUrl={`/post-auth${referral}`} signInUrl="/sign-in" />
      </AuthShell>
    </ClerkProvider>
  );
}