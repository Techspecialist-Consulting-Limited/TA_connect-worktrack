import { redirect } from "next/navigation";
import { TopBar } from "@/components/shell/TopBar";
import { signOutAction } from "@/app/login/actions";
import { currentViewer } from "@/lib/auth/session";

/** Every signed-in page. Each page still checks the role itself. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await currentViewer();
  if (!viewer) redirect("/login");
  const { fullName, jobTitle, role, avatarUrl } = viewer;
  return (
    <>
      <TopBar viewer={{ fullName, jobTitle, role, avatarUrl }} signOutAction={signOutAction} />
      <main>{children}</main>
    </>
  );
}
