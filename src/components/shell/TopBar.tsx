"use client";

import { ChevronDown, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HOME, NAVIGATION, ROLE_LABELS, type Role } from "@/lib/auth/roles";
import { Avatar } from "../Avatar";
import { Brand } from "../Brand";
import { usePopover } from "../ui/Popover";
import "./shell.css";

export function TopBar({ viewer, signOutAction }: {
  viewer: { fullName: string; jobTitle: string; role: Role; avatarUrl: string | null };
  signOutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const menu = usePopover({ align: "end" });
  return (
    <header className="topbar">
      <Link href={HOME[viewer.role]} className="topbar-brand" aria-label="WorkTrack home">
        <Brand />
      </Link>
      {NAVIGATION[viewer.role].length ? (
        <nav aria-label="Main">
          {NAVIGATION[viewer.role].map((item) => (
            <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>
      ) : null}
      <button type="button" {...menu.trigger} className="topbar-user" aria-label={`Account: ${viewer.fullName}`}>
        <Avatar name={viewer.fullName} url={viewer.avatarUrl} size={34} />
        <span className="topbar-name">{viewer.fullName}</span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      <div {...menu.panel} className="popover account">
        <div>
          <div className="account-head">
            <strong>{viewer.fullName}</strong>
            <span>{viewer.jobTitle}</span>
            <span>{ROLE_LABELS[viewer.role]}</span>
          </div>
          <Link href="/profile" onClick={menu.close}>
            <UserRound size={17} aria-hidden="true" /> Profile
          </Link>
          <form action={signOutAction}>
            <button type="submit">
              <LogOut size={17} aria-hidden="true" /> Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
