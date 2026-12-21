import Link from "next/link";
import { CareerNovaLogo } from "@/components/careernova-logo";

export default async function InvitePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const safe = /^[a-f0-9]{20}$/i.test(code);

  return (
    <main className="invite-page">
      <div
        style={{
          width: "min(100%, 520px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <Link className="brand" href="/" aria-label="CareerNova AI Home">
          <CareerNovaLogo size={30} />
        </Link>
        <Link href="/" className="home-back-btn" aria-label="Home">
          <span aria-hidden="true">🏠</span>
          <span>Home</span>
        </Link>
      </div>
      <section className="invite-card">
        <div className="tool-icon">✳</div>
        <div className="eyebrow">CAREERNOVA AI QUEST INVITE</div>
        <h1>Unlock your Career Journey Map.</h1>
        <p>🎯 Instant Career Score · 🗺️ 5-Stage Roadmap · 🎬 Auto-Picked Courses &amp; Projects</p>
        <Link className="button button-primary button-large" href={safe ? `/sign-up?ref=${code}` : "/sign-up"}>
          ▶ Start Free Quest <span>→</span>
        </Link>
        <small>Private workspace · 0 spam · Supports Google &amp; Email</small>
      </section>
    </main>
  );
}
