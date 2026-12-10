import { redirect } from "next/navigation";
import { LandingView } from "@/components/landing-view";
import { resolveSignedInDestination } from "@/lib/post-auth";

export const dynamic = "force-dynamic";

export default async function Home() {
  const destination = await resolveSignedInDestination();
  if (destination) redirect(destination);

  return <LandingView />;
}
