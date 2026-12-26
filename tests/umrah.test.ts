import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRooms, buildBuses, type RoomGuest } from "../src/modules/umrah/domain/rooming";
import { visaWindow } from "../src/modules/umrah/domain/season";
import { blockingIssues } from "../src/modules/umrah/domain/readiness";
import { departureMessage, waLink, waNumber, nusukCsv } from "../src/modules/umrah/domain/messages";

const g = (id: string, sex: "M" | "F", roomSize: number, family: string | null = null): RoomGuest => ({ id, name: id, sex, roomSize, family });

test("families share rooms; men and women never mixed", () => {
  const rooms = buildRooms([
    g("Hamdi Rabah", "M", 2, "HAMDI"), g("Hamdi Zahia", "F", 2, "HAMDI"),
    g("Ali", "M", 4), g("Omar", "M", 4), g("Said", "M", 4), g("Karim", "M", 4), g("Nabil", "M", 4),
    g("Amina", "F", 4), g("Souad", "F", 4),
  ]);
  const fam = rooms.find((r) => r.kind === "family")!;
  assert.equal(fam.guests.length, 2);
  for (const r of rooms.filter((r) => r.kind !== "family")) {
    assert.ok(r.guests.every((x) => x.sex === r.guests[0].sex), "mixed room");
    assert.ok(r.guests.length <= r.size);
  }
  assert.equal(rooms.filter((r) => r.kind === "men").length, 2); // 5 men in quads → 4 + 1
  assert.equal(rooms.reduce((s, r) => s + r.guests.length, 0), 9);
});

test("family of 5 in quads: 4 together, the 5th joins singles of their sex", () => {
  const rooms = buildRooms([g("A1", "M", 4, "A"), g("A2", "F", 4, "A"), g("A3", "M", 4, "A"), g("A4", "F", 4, "A"), g("A5", "F", 4, "A")]);
  assert.equal(rooms.reduce((s, r) => s + r.guests.length, 0), 5);
  assert.equal(rooms.filter((r) => r.kind === "family").length, 1);
  assert.equal(rooms.find((r) => r.kind === "women")?.guests.length, 1);
});

test("buses: guide on seat 1, family kept on one bus", () => {
  const guests = [...Array.from({ length: 7 }, (_, i) => g(`M${i}`, "M", 4)), g("F1", "F", 4, "Z"), g("F2", "F", 4, "Z"), g("F3", "M", 4, "Z")];
  const buses = buildBuses(guests, { seatsPerBus: 6, guide: "Cheikh" });
  assert.equal(buses[0][0].staff, "Cheikh");
  const busOfZ = buses.filter((b) => b.some((s) => s.guest?.family === "Z"));
  assert.equal(busOfZ.length, 1);
  assert.equal(buses.flat().filter((s) => s.guest).length, 10);
  assert.ok(buses.every((b) => b.length <= 6));
});

test("visa windows and Saudi cut-offs", () => {
  assert.equal(visaWindow("2027-02-12", "2026-12-26").state, "future");
  assert.equal(visaWindow("2027-01-10", "2026-12-26").state, "open");
  assert.equal(visaWindow("2027-01-01", "2026-12-26").state, "late");
  assert.equal(visaWindow("2027-03-30", "2026-12-26").state, "impossible");
  assert.equal(visaWindow("2026-12-01", "2026-12-26").state, "done");
});

test("readiness: passport 6 months after departure", () => {
  const ok = { passport_no: "P1", passport_expiry: "2028-01-01", photo_ok: true, vaccine_ok: true };
  assert.deepEqual(blockingIssues(ok, "2027-02-12"), []);
  assert.deepEqual(blockingIssues({ ...ok, passport_expiry: "2027-05-01" }, "2027-02-12"), ["passport"]);
  assert.deepEqual(blockingIssues({ ...ok, vaccine_ok: false, photo_ok: false }, "2027-02-12"), ["vaccine", "photo"]);
});

test("WhatsApp links accept local Algerian and international numbers", () => {
  assert.match(waLink("0551 23 45 67", "hi")!, /^https:\/\/wa\.me\/213551234567\?/);
  assert.match(waLink("+974 6600 5286", "hi")!, /^https:\/\/wa\.me\/97466005286\?/);
  assert.equal(waLink("12", "hi"), null);
});

test("WhatsApp numbers: Gulf local formats get the agency's country code", () => {
  assert.equal(waNumber("6600 5286", "QA"), "97466005286");
  assert.equal(waNumber("050 123 4567", "AE"), "971501234567");
  assert.equal(waNumber("97466005286", "QA"), "97466005286");
  assert.equal(waNumber("00213551234567", "QA"), "213551234567");
  assert.equal(waNumber("+33 6 12 34 56 78", "DZ"), "33612345678");
  assert.equal(waNumber("05551", "DZ"), null);
});

test("departure message: each language has its own date", () => {
  const m = departureMessage({ agency: "A", trip: "T", departure: "20 janv. 2027", departureAr: "20 جانفي 2027", flight: null, makkah: null, madinah: null, guide: null });
  assert.ok(m.split("— — —")[1].includes("20 جانفي 2027"));
  assert.ok(!m.split("— — —")[1].includes("janv"));
});

test("Nusuk CSV escapes and flags missing references", () => {
  const csv = nusukCsv([{ last: "SAADI", first: "Ahmed, Jr", sex: "M", birth: null, nationality: "DZA", passport: "P1", expiry: "2028-01-01" }], { makkah: "BRN-1", madinah: null });
  assert.ok(csv.includes('"Ahmed, Jr"'));
  assert.ok(csv.includes("MISSING"));
});
