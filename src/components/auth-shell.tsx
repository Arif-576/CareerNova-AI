import Link from "next/link";
import { Check, Compass, ShieldCheck, Target, TrendingUp } from "lucide-react";

const highlights = [
  {
    icon: Compass,
    title: "Evidence-backed role fit",
    text: "Compare real job descriptions against your verified experience and close the highest-leverage skill gaps.",
  },
  {
    icon: Target,
    title: "Connected search pipeline",
    text: "Keep applications, interview prep, career memory, and warm referrals linked in one calm workspace.",
  },
  {
    icon: TrendingUp,
    title: "Daily momentum & outcomes",
    text: "Turn long-term career goals into small daily actions and measure real interview-to-offer conversion.",
  },
];

export function AuthShell({
  mode,
  children,
}: {
  mode: "sign-in" | "sign-up" | "setup";
  children: React.ReactNode;
}) {
  const headline =
    mode === "sign-up"
      ? "Build a job search backed by real evidence."
      : mode === "setup"
        ? "Connect authentication to unlock your workspace."
        : "Pick up right where your search left off.";

  const lede =
    mode === "sign-up"
      ? "Start with one target role. CareerNova maps your skills, organizes outreach, and prepares tailored interview stories."
      : mode === "setup"
        ? "Add your Clerk keys to activate sign-in, private workspaces, and persistent career records."
        : "Your saved applications, daily missions, interview feedback, and referral contacts are waiting.";

  return (
    <main className="auth-layout">
      <section className="auth-showcase" aria-label="About CareerNova AI">
        <div className="auth-showcase-inner">
          <Link className="brand" href="/">
            <span className="brand-mark">c</span>careernova
            <span className="brand-ai">AI</span>
          </Link>

          <div className="auth-copy">
            <span className="auth-kicker">
              <ShieldCheck size={14} />
              PRIVATE CAREER OPERATING SYSTEM
            </span>
            <h1>{headline}</h1>
            <p>{lede}</p>
          </div>

          <div className="auth-highlights">
            {highlights.map((item) => (
              <div className="auth-highlight" key={item.title}>
                <span className="auth-highlight-icon">
                  <item.icon size={16} />
                </span>
                <div>
                  <h2>{item.title}</h2>
                  <p>{item.text}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="auth-trust">
            <Check size={14} />
            <span>Private to your account · Built for intentional career moves</span>
          </div>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-panel-mobile-brand">
          <Link className="brand" href="/">
            <span className="brand-mark">c</span>careernova
            <span className="brand-ai">AI</span>
          </Link>
        </div>
        <div className="auth-panel-card">{children}</div>
      </section>
    </main>
  );
}
