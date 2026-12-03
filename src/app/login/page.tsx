import { ChartColumnBig, NotebookPen, TableProperties } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Brand } from "@/components/Brand";
import "@/components/shell/shell.css";
import { HOME } from "@/lib/auth/roles";
import { currentViewer } from "@/lib/auth/session";
import { ProductPreview } from "./ProductPreview";
import { SignIn, SignInButton } from "./SignIn";
import "./login.css";

export const metadata: Metadata = { title: { absolute: "WorkTrack for TA Connect" } };

const PARTS = [
  { Icon: NotebookPen, title: "Daily work reporting", text: "Log each work entry once, with its programme, time, status and evidence." },
  { Icon: TableProperties, title: "Automatic timesheets", text: "Each month’s timesheet is built from those records, ready for Excel or printing." },
  { Icon: ChartColumnBig, title: "Executive intelligence", text: "See who has reported today, read the work, and follow patterns across programmes." },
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
              <p className="hero-eyebrow">WorkTrack for TA Connect</p>
              <h1><span>Work clearly.</span> <span>Decide confidently.</span></h1>
              <p className="hero-lead">Record daily work, simplify timesheets and turn everyday activities into actionable operational insights.</p>
              <SignInButton className="btn btn-primary hero-cta" />
            </div>
            <ProductPreview />
          </section>
          <section className="parts" aria-label="What WorkTrack does">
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
          <Brand />
        </footer>
      </div>
    </SignIn>
  );
}
