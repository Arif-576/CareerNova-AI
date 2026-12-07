import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Sparkles, Target, TrendingUp, Compass, Check, ChevronRight } from "lucide-react";
import { resolveSignedInDestination } from "@/lib/post-auth";

export const dynamic = "force-dynamic";

const features = [
  { icon: Compass, title: "Choose roles with evidence", text: "Compare each job description with the experience and skills you have actually shared." },
  { icon: Target, title: "Close the right gaps", text: "Turn missing requirements into focused learning, portfolio work, and interview practice." },
  { icon: TrendingUp, title: "Keep each search moving", text: "Track stages and next actions so follow-ups and role context stay connected." },
];

export default async function Home() {
  const destination = await resolveSignedInDestination();
  if (destination) redirect(destination);

  return (
    <main className="marketing">
      <nav className="marketing-nav">
        <Link className="brand" href="/">
          <span className="brand-mark">c</span>careernova<span className="brand-ai">AI</span>
        </Link>
        <div className="nav-links">
          <a href="#how">How it works</a>
          <a href="#features">What you get</a>
          <Link href="/sign-in">Sign in</Link>
          <Link className="button button-primary nav-cta" href="/sign-up">
            Get started <ArrowRight size={15} />
          </Link>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <Sparkles size={14} /> A CLEARER WAY TO RUN YOUR JOB SEARCH
          </div>
          <h1>
            Your job search needs
            <br />a <span>next step.</span>
          </h1>
          <p className="hero-lede">
            CareerNova connects every role to your real evidence, the gaps to close, and the next action that moves the application forward.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary button-large" href="/sign-up">
              Build my job search plan <ArrowRight size={17} />
            </Link>
            <a className="text-link" href="#how">
              See how it works <ChevronRight size={16} />
            </a>
          </div>
          <div className="hero-proof">
            <div className="proof-check">
              <Check size={15} />
            </div>
            <p>
              <b>Start with one target role.</b>
              <br />
              Your plan is built around your experience and next step.
            </p>
          </div>
        </div>

        <div className="hero-visual">
          <div className="visual-glow" />
          <div className="career-card">
            <div className="card-top">
              <span className="eyebrow-sm">EXAMPLE CAREER SNAPSHOT</span>
              <span className="more">···</span>
            </div>
            <div className="profile-row">
              <div className="profile-avatar">S</div>
              <div>
                <b>Example profile</b>
                <small>Your next step is closer than you think.</small>
              </div>
            </div>
            <div className="score-row">
              <div>
                <small>SAMPLE READINESS SCORE</small>
                <div className="score">
                  <strong>76</strong>
                  <span>/100</span>
                  <i>illustrative</i>
                </div>
              </div>
              <div className="score-ring">
                <span>76%</span>
              </div>
            </div>
            <div className="mini-divider" />
            <div className="next-label">
              <span>YOUR FOCUS THIS WEEK</span>
              <span>2 of 3 done</span>
            </div>
            <div className="task">
              <span className="task-check">
                <Check size={12} />
              </span>
              <span>Refresh your LinkedIn headline</span>
              <span className="task-done">Done</span>
            </div>
            <div className="task">
              <span className="task-check">
                <Check size={12} />
              </span>
              <span>Finish your portfolio case study</span>
              <span className="task-done">Done</span>
            </div>
            <div className="task muted">
              <span className="task-empty" />
              <span>Practice your product story</span>
              <span className="task-arrow">↗</span>
            </div>
            <div className="insight">
              <span className="insight-icon">
                <Sparkles size={15} />
              </span>
              <p>
                <b>A note from Nova</b>
                <br />
                You’re building the right momentum. One more project will make your portfolio stand out.
              </p>
            </div>
          </div>
          <div className="floating-match">
            <div className="match-icon">
              <TrendingUp size={17} />
            </div>
            <div>
              <small>EXAMPLE ROLE MATCH</small>
              <b>Product Designer</b>
            </div>
            <strong>92%</strong>
          </div>
          <div className="decor-dot d1" />
          <div className="decor-dot d2" />
        </div>
      </section>

      <div className="trust-strip">
        <span>MADE FOR WHERE YOU ARE</span>
        <div>
          <span>Students</span>
          <i /> <span>Career switchers</span>
          <i /> <span>Builders</span>
          <i /> <span>Big dreamers</span>
        </div>
      </div>

      <section className="feature-section" id="features">
        <div className="section-heading">
          <div className="eyebrow">ROLE BY ROLE, STEP BY STEP</div>
          <h2>
            From “what if” to <span>what’s next.</span>
          </h2>
          <p>Career growth isn’t a straight line. Your support shouldn’t be either.</p>
        </div>
        <div className="feature-grid">
          {features.map((f, i) => (
            <article className="feature-card" key={f.title}>
              <div className={`feature-icon icon-${i}`}>
                <f.icon size={20} />
              </div>
              <div className="feature-number">0{i + 1}</div>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
              <Link href="/sign-up">
                Explore <ArrowRight size={14} />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="bottom-cta" id="how">
        <div className="cta-spark">
          <Sparkles size={19} />
        </div>
        <h2>
          Start with one role.
          <br />
          Find <span>what's next.</span>
        </h2>
        <p>Start with a real opportunity and leave with a practical next step.</p>
        <Link className="button button-primary button-large" href="/sign-up">
          Build my job search plan <ArrowRight size={16} />
        </Link>
        <div className="cta-note">
          <Check size={14} /> A thoughtful start, at your own pace
        </div>
      </section>

      <footer className="footer">
        <Link className="brand" href="/">
          <span className="brand-mark">c</span>careernova<span className="brand-ai">AI</span>
        </Link>
        <span>Built for the career you actually want.</span>
        <span>© 2026 CareerNova AI</span>
      </footer>
    </main>
  );
}
