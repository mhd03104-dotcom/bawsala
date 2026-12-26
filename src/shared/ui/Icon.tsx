const PATHS = {
  menu: "M3 6h18M3 12h18M3 18h18",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5",
  plus: "M12 5v14M5 12h14",
  sun: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  moon: "M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z",
  bell: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0",
  dashboard: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  calendar: "M4 5h16v16H4zM4 10h16M9 3v4M15 3v4",
  groups: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a7 7 0 0 1 14 0v1M16 3.5a4 4 0 0 1 0 7.5M22 21v-1a7 7 0 0 0-4-6.3",
  pilgrims: "M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM3 22a9 9 0 0 1 18 0",
  logistics: "M3 18V6M3 13h18v5M21 18v-5a3 3 0 0 0-3-3h-8v3M7 11a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3",
  payments: "M3 7h18v13H3zM3 7l3-4h12l3 4M16 13h2",
  agents: "M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1",
  docs: "M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h8",
  returns: "M3 12l18-8-6 18-3-8z",
  reports: "M4 21h16M6 17v-6M12 17V5M18 17v-9",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12h2M3 12h2M12 3v2M12 19v2M17 7l1.5-1.5M5.5 18.5L7 17M17 17l1.5 1.5M5.5 5.5L7 7",
  help: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7v.5M12 17h.01",
  support: "M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z",
  chev: "M6 9l6 6 6-6",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "i" }: { name: IconName; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Placeholder mark until the Higgsfield logo is final: open compass ring as ب, gold needle, dot below. */
export function Logo({ ring = "#FCF1D0", hole = "#010736" }: { ring?: string; hole?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path d="M77.6,32.3 A30,30 0 1 1 61.7,16.4" fill="none" stroke={ring} strokeWidth="9" />
      <polygon points="72.2,21.8 52.8,46.8 47.2,41.2" fill="#D9A441" />
      <polygon points="41.1,52.9 52.8,46.8 47.2,41.2" fill={ring} />
      <circle cx="50" cy="44" r="5" fill={ring} stroke={hole} strokeWidth="2.5" />
      <circle cx="50" cy="90" r="5.6" fill={ring} />
    </svg>
  );
}
