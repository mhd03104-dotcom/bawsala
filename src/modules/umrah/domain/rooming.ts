/**
 * Rooming and bus seating rules (pure functions, no database).
 * - A family (same family code) shares rooms when its members paid the same room size,
 *   split into as many rooms of that size as needed.
 * - Everyone else is grouped by sex and by the room size they paid for: men never share with women.
 * - Rooms that end up partly empty stay partly empty: we never put someone in a smaller room than they paid for.
 */
export type RoomGuest = {
  id: string;
  name: string;
  sex: "M" | "F";
  family: string | null;
  roomSize: number;
};

export type Room = {
  number: number;
  size: number;
  kind: "family" | "men" | "women";
  family: string | null;
  guests: RoomGuest[];
};

const byName = (a: RoomGuest, b: RoomGuest) => a.name.localeCompare(b.name);

export function buildRooms(guests: RoomGuest[]): Room[] {
  const rooms: Omit<Room, "number">[] = [];
  const singles: RoomGuest[] = [];

  // 1. Families: one family + one room size → rooms of that size, filled in order.
  const families = new Map<string, RoomGuest[]>();
  for (const g of guests) {
    if (g.family) families.set(g.family, [...(families.get(g.family) ?? []), g]);
    else singles.push(g);
  }
  for (const [family, members] of [...families].sort(([a], [b]) => a.localeCompare(b))) {
    if (members.length === 1) {
      singles.push(members[0]);
      continue;
    }
    const bySize = new Map<number, RoomGuest[]>();
    for (const m of members) bySize.set(m.roomSize, [...(bySize.get(m.roomSize) ?? []), m]);
    for (const [size, list] of [...bySize].sort(([a], [b]) => b - a)) {
      const sorted = [...list].sort(byName);
      for (let i = 0; i < sorted.length; i += size) {
        const chunk = sorted.slice(i, i + size);
        // A lone family member left over in a shared-room size joins the singles of their sex.
        if (chunk.length === 1 && size > 1) singles.push(chunk[0]);
        else rooms.push({ size, kind: "family", family, guests: chunk });
      }
    }
  }

  // 2. Everyone else: by sex, then by paid room size.
  for (const sex of ["M", "F"] as const) {
    for (const size of [4, 3, 2, 1, 5, 6]) {
      const list = singles.filter((g) => g.sex === sex && g.roomSize === size).sort(byName);
      for (let i = 0; i < list.length; i += size) {
        rooms.push({ size, kind: sex === "M" ? "men" : "women", family: null, guests: list.slice(i, i + size) });
      }
    }
  }

  return rooms.map((r, i) => ({ ...r, number: i + 1 }));
}

export function roomStats(rooms: Room[]) {
  const bySize = new Map<number, number>();
  for (const r of rooms) bySize.set(r.size, (bySize.get(r.size) ?? 0) + 1);
  return {
    rooms: rooms.length,
    beds: rooms.reduce((s, r) => s + r.size, 0),
    guests: rooms.reduce((s, r) => s + r.guests.length, 0),
    bySize: [...bySize].sort(([a], [b]) => b - a),
  };
}

export type Seat = { number: number; guest: RoomGuest | null; staff?: string };

/**
 * Seats the group in buses. Seat 1 of each bus is kept for the guide.
 * Families sit next to each other; women are seated before men so they tend to sit together at the front.
 */
export function buildBuses(guests: RoomGuest[], opts: { seatsPerBus?: number; guide?: string | null } = {}): Seat[][] {
  const perBus = Math.max(5, Math.min(70, opts.seatsPerBus ?? 49));
  const fams = new Map<string, RoomGuest[]>();
  const loose: RoomGuest[] = [];
  for (const g of guests) {
    if (g.family) fams.set(g.family, [...(fams.get(g.family) ?? []), g]);
    else loose.push(g);
  }
  const blocks: RoomGuest[][] = [
    ...[...fams].sort(([a], [b]) => a.localeCompare(b)).map(([, m]) => [...m].sort(byName)),
    ...loose.filter((g) => g.sex === "F").sort(byName).map((g) => [g]),
    ...loose.filter((g) => g.sex === "M").sort(byName).map((g) => [g]),
  ];

  const buses: Seat[][] = [];
  let bus: Seat[] = [];
  const newBus = () => {
    bus = [{ number: 1, guest: null, staff: opts.guide || "Guide" }];
    buses.push(bus);
  };
  newBus();
  for (const block of blocks) {
    // Keep a family on one bus when it fits on an empty bus.
    if (bus.length + block.length > perBus && block.length <= perBus - 1) newBus();
    for (const g of block) {
      if (bus.length >= perBus) newBus();
      bus.push({ number: bus.length + 1, guest: g });
    }
  }
  return guests.length ? buses : [];
}
