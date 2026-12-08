import { ChartColumnBig, NotebookPen, TableProperties } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Brand } from "@/components/Brand";
import "@/components/shell/shell.css";
import { HOME } from "@/lib/auth/roles";
import { ORGANISATION } from "@/lib/organisation";
import { currentViewer } from "@/lib/auth/session";
import { ProductPreview } from "./ProductPreview";
import { SignIn, SignInButton } from "./SignIn";
import "./login.css";

export const metadata: Metadata = { title: { absolute: "WorkTrack" } };

const PARTS = [
  { Icon: NotebookPen, title: "Daily Reporting", text: "Capture daily work and staff contributions." },
  { Icon: TableProperties, title: "Automatic Timesheets", text: "Generate timesheets directly from work records." },
  { Icon: ChartColumnBig, title: "Operational Insights", text: "Understand team activities and make informed decisions." },
];

/** The public page and the way in. Nothing about staff or their work is shown before signing in. */
export default async function LandingPage({ searchParams }: { searchParams: Promise<{ signin?: string; error?: string }> }) {
  const viewer = await currentViewer();
  if (viewer) redirect(HOME[viewer.role]);
  const query = await searchParams;
  return (
    <SignIn startOpen={query.signin !== undefined || query.error !== undefined}>
      <div className="landing">
        <header className="landing-header">
          <Brand />
          <SignInButton className="btn" />
        </header>
        <main>
          <section className="hero">
            <div className="hero-copy">
              <h1><span>Work clearly.</span> <span>Decide confidently.</span></h1>
              <p className="hero-lead">Record daily work, automate timesheets and gain meaningful insights into how your organisation works.</p>
              <SignInButton className="btn btn-primary hero-cta" />
            </div>
            <ProductPreview />
          </section>
          <section className="parts" aria-label="What you can do">
            {PARTS.map(({ Icon, title, text }) => (
              <div key={title}>
                <Icon size={22} aria-hidden="true" />
                <h2>{title}</h2>
                <p>{text}</p>
              </div>
            ))}
          </section>
        </main>
        <footer className="landing-footer">
          {ORGANISATION.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ORGANISATION.logo} alt={ORGANISATION.name} height={28} />
          ) : <p>{ORGANISATION.name}</p>}
        </footer>
      </div>
    </SignIn>
  );
}
