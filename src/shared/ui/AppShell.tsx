"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Icon, Logo, type IconName } from "./Icon";
import { LangSelect } from "./LangSelect";
import { ThemeToggle } from "./ThemeToggle";

export type ShellGroup = { id: string; name: string };
export type ShellProps = {
  children: ReactNode;
  initials: string;
  groups: ShellGroup[];
  badges: Partial<Record<"pilgrims" | "returns", number>>;
  alerts: number;
  /** ONPO reports: agencies in Algeria only. */
  reports: boolean;
  signOut: () => Promise<void>;
};

const MAIN: IconName[] = ["dashboard", "calendar", "groups", "pilgrims", "logistics", "payments", "agents", "docs", "returns", "reports"];
const UTIL: IconName[] = ["settings", "help", "support"];
const href = (k: string) => `/${k}`;

export function AppShell({ children, initials, groups, badges, alerts, reports, signOut }: ShellProps) {
  const t = useTranslations("nav");
  const path = usePathname();
  const router = useRouter();
  // The menu remembers which page it was opened on, so it closes by itself after navigating.
  const [menuOn, setMenuOn] = useState<string | null>(null);
  const menu = menuOn === path;
  const setMenu = (v: boolean | ((m: boolean) => boolean)) =>
    setMenuOn((cur) => ((typeof v === "function" ? v(cur === path) : v) ? path : null));
  const [groupsOpen, setGroupsOpen] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);

  // Off-canvas sidebar on phones: the body class drives the CSS; close on navigation and Escape.
  useEffect(() => {
    document.body.classList.toggle("menu", menu);
  }, [menu]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOn(null);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const active = (k: string) => path === href(k) || path.startsWith(href(k) + "/");

  return (
    <>
      <header className="nav">
        <button
          type="button"
          className="ib"
          aria-label={t("menu")}
          aria-expanded={menu}
          onClick={() => matchMedia("(max-width:900px)").matches && setMenu((m) => !m)}
        >
          <Icon name="menu" />
        </button>
        <Link className="brand" href="/dashboard">
          <Logo />
          <span className="brandname">Bawsala</span>
        </Link>
        <form
          role="search"
          className={`search${searchOpen ? " show" : ""}`}
          onSubmit={(e) => {
            e.preventDefault();
            const q = new FormData(e.currentTarget).get("q");
            router.push(`/pilgrims?q=${encodeURIComponent(String(q ?? ""))}`);
          }}
        >
          <Icon name="search" />
          <label className="sr" htmlFor="q">{t("search")}</label>
          <input id="q" name="q" type="search" placeholder={t("search")} />
        </form>
        <div className="right">
          <button type="button" className="ib sbtn" aria-label={t("search")} onClick={() => setSearchOpen((s) => !s)}>
            <Icon name="search" />
          </button>
          <Link className="btn pri" href="/pilgrims/new" aria-label={t("newPilgrim")}>
            <Icon name="plus" />
            <span className="ptxt">{t("newPilgrim")}</span>
          </Link>
          <LangSelect />
          <span className="themebtn"><ThemeToggle /></span>
          <Link className="ib" href="/dashboard" aria-label={t("notifications")}>
            <Icon name="bell" />
            {alerts > 0 && <span className="dot">{alerts}</span>}
          </Link>
          <span className="avatar" aria-hidden="true">{initials}</span>
          <form action={signOut}>
            <button className="logout" type="submit">{t("logout")}</button>
          </form>
        </div>
      </header>

      <nav className="side" aria-label="Bawsala">
        {MAIN.filter((k) => k !== "reports" || reports).map((k) =>
          k === "groups" ? (
            <div key={k}>
              <button
                type="button"
                className={`item${active("groups") ? " on" : ""}${groupsOpen ? " open" : ""}`}
                aria-expanded={groupsOpen}
                onClick={() => setGroupsOpen((o) => !o)}
              >
                <Icon name="groups" />
                <span>{t("groups")}</span>
                <Icon name="chev" className="i chev" />
              </button>
              {groupsOpen && (
                <div className="sub">
                  <Link href="/groups" className={path === "/groups" ? "on" : ""}>{t("allGroups")}</Link>
                  {groups.map((g) => (
                    <Link key={g.id} href={`/groups/${g.id}`} className={path === `/groups/${g.id}` ? "on" : ""}>
                      {g.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <Link key={k} href={href(k)} className={active(k) ? "on" : ""} aria-current={active(k) ? "page" : undefined}>
              <Icon name={k} />
              <span>{t(k)}</span>
              {(k === "pilgrims" || k === "returns") && badges[k] ? <span className="badge">{badges[k]}</span> : null}
            </Link>
          ),
        )}
        <div className="util">
          <div className="sep" />
          {UTIL.map((k) => (
            <Link key={k} href={href(k)} className={active(k) ? "on" : ""}>
              <Icon name={k} />
              <span>{t(k)}</span>
            </Link>
          ))}
          <div className="side-foot">
            <form action={signOut}>
              <button className="logout" type="submit">{t("logout")}</button>
            </form>
            <ThemeToggle />
          </div>
        </div>
      </nav>
      <div className="scrim" onClick={() => setMenu(false)} />
      <main className="app">
        <div className="wrap">{children}</div>
      </main>
    </>
  );
}
