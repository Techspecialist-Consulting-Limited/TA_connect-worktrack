import { eq } from "drizzle-orm";
import { LogOut } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signOutAction } from "@/app/login/actions";
import { PageHeader, Panel } from "@/components/ui/Page";
import { ProgrammeChip } from "@/components/ui/ProgrammeChip";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { currentViewer } from "@/lib/auth/session";
import { getProgrammes } from "@/lib/data/records";
import { db, schema } from "@/lib/db";
import { programmeColours } from "@/lib/programme-colours";
import { PasswordForm, PhotoField } from "./ProfileForms";
import "./profile.css";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ password?: string }> }) {
  const viewer = await currentViewer();
  if (!viewer) redirect("/login");
  const [assigned, programmes] = await Promise.all([
    db.select({ id: schema.userProgrammes.programmeId }).from(schema.userProgrammes).where(eq(schema.userProgrammes.userId, viewer.id)),
    getProgrammes(),
  ]);
  const mine = programmes.filter((p) => assigned.some((a) => a.id === p.id));
  const colours = programmeColours(programmes);
  const details: [string, string][] = [
    ["Staff ID", viewer.staffCode],
    ["Job title", viewer.jobTitle],
    ["Department", viewer.department ?? "Not assigned"],
    ["Email", viewer.email],
    ["Role", ROLE_LABELS[viewer.role]],
  ];
  return (
    <div className="page page-narrow">
      <PageHeader
        title="Profile"
        context="Personal details and sign-in"
        actions={
          <form action={signOutAction}>
            <button type="submit" className="btn"><LogOut size={16} aria-hidden="true" /> Sign Out</button>
          </form>
        }
      />
      <Panel>
        <PhotoField name={viewer.fullName} detail={viewer.jobTitle} url={viewer.avatarUrl} />
        <dl className="details">
          {details.map(([label, value]) => (<div key={label}><dt>{label}</dt><dd>{value}</dd></div>))}
        </dl>
      </Panel>
      {viewer.role === "staff" ? (
        <Panel title="Assigned Programmes">
          <div className="panel-body">
            {mine.length ? (
              <ul className="chip-list">{mine.map((p) => <li key={p.id}><ProgrammeChip name={p.name} colour={colours[p.id]} /></li>)}</ul>
            ) : <p className="muted">None assigned</p>}
          </div>
        </Panel>
      ) : null}
      <Panel title="Password" note="Changing it signs out all other sessions">
        <div className="panel-body"><PasswordForm changed={(await searchParams).password === "changed"} /></div>
      </Panel>
    </div>
  );
}
