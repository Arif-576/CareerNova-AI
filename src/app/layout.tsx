import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { FirebaseProvider } from "@/components/firebase-provider";
import { LanguageProvider, AccountLanguageSync } from "@/components/language-provider";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "CareerNova AI — Your career, in motion",
  description: "A personal AI career mentor, recruiter, and success partner.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim();
  const secretKey = process.env.CLERK_SECRET_KEY?.trim();
  const clerkConfigured = Boolean(publishableKey && secretKey);
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <FirebaseProvider>
            {clerkConfigured ? (
              <ClerkProvider publishableKey={publishableKey}>
                <LanguageProvider>
                  <AccountLanguageSync />
                  {children}
                </LanguageProvider>
              </ClerkProvider>
            ) : (
              <LanguageProvider>{children}</LanguageProvider>
            )}
          </FirebaseProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
