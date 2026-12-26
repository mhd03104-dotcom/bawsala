import { AppShell } from "@/shared/ui/AppShell";
import { signOut } from "@/modules/accounts/actions/auth";
import { getSeasonOverview } from "./season-overview";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const o = await getSeasonOverview();
  const initials = o.session.agency.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  return (
    <AppShell
      initials={initials}
      groups={o.trips.filter((t) => t.departure_date >= o.today).slice(0, 8).map((t) => ({ id: t.id, name: t.name }))}
      badges={{ pilgrims: o.notReady }}
      alerts={o.alerts.length}
      reports={o.session.agency.country === "DZ"}
      signOut={signOut}
    >
      {children}
    </AppShell>
  );
}
