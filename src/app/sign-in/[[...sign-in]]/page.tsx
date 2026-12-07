import { redirect } from "next/navigation";
import { ClerkProvider, SignIn } from "@clerk/nextjs";
import { AuthSetupNotice } from "@/components/auth-setup-notice";
import { AuthShell } from "@/components/auth-shell";
import { resolveSignedInDestination } from "@/lib/post-auth";

export const dynamic = "force-dynamic";

export default async function SignInPage() {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim();
  const secretKey = process.env.CLERK_SECRET_KEY?.trim();
  if (!publishableKey || !secretKey) return <AuthSetupNotice />;

  const destination = await resolveSignedInDestination();
  if (destination) redirect(destination);

  return (
    <ClerkProvider publishableKey={publishableKey}>
      <AuthShell mode="sign-in">
        <SignIn forceRedirectUrl="/post-auth" fallbackRedirectUrl="/post-auth" signUpUrl="/sign-up" />
      </AuthShell>
    </ClerkProvider>
  );
}