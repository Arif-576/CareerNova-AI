import Link from "next/link";
import { ArrowLeft, KeyRound } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";

export function AuthSetupNotice() {
  return (
    <AuthShell mode="setup">
      <section className="auth-setup-card">
        <div className="auth-setup-icon">
          <KeyRound size={20} />
        </div>
        <div className="eyebrow">ONE QUICK SETUP STEP</div>
        <h1>Connect sign-in to open your career workspace.</h1>
        <p>
          Add <code>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and <code>CLERK_SECRET_KEY</code> to{" "}
          <code>.env.local</code>, then restart the app. Protected pages stay locked until authentication is configured.
        </p>
        <Link className="button button-primary button-large" href="/">
          <ArrowLeft size={15} /> Back to CareerNova
        </Link>
      </section>
    </AuthShell>
  );
}
