import { test } from "node:test";
import assert from "node:assert/strict";
import { buildReport, parsePeriod, seasonMonths, type ReportTrip } from "../src/modules/umrah/domain/report";
import { excelCsv } from "../src/shared/utils/csv";

const man = { sex: "M", returned: true, subagent: null } as const;
const trip = (id: string, departure: string, ret: string, pilgrims: ReportTrip["pilgrims"], x: Partial<ReportTrip> = {}): ReportTrip => ({
  id, departure, return: ret, makkah: null, madinah: null, guide: null, pilgrims, ...x,
});

test("report periods", () => {
  assert.deepEqual(parsePeriod("2027-02"), { id: "2027-02", kind: "month", from: "2027-02-01", to: "2027-02-28" });
  assert.equal(parsePeriod("2026-12")!.to, "2026-12-31");
  assert.equal(parsePeriod("1448")!.kind, "season");
  for (const bad of ["1447", "2026-13", "2026", "x", "2026-1"]) assert.equal(parsePeriod(bad), null);
  assert.deepEqual(seasonMonths("2026-08-02"), ["2026-08", "2026-07", "2026-06", "2026-05"]);
  assert.equal(seasonMonths("2027-09-01")[0], "2027-04");
});

test("counts departures of the period, and who is back", () => {
  const s = { id: "s", name: "Partner", city: null };
  const r = buildReport(
    [
      trip("a", "2026-12-01", "2026-12-15", [man, { sex: "F", returned: false, subagent: s }], { makkah: "Hilton" }),
      trip("b", "2026-12-20", "2026-12-26", [{ ...man, returned: false }], { makkah: "hilton " }),
      trip("later", "2026-12-30", "2027-01-10", [man]),
      trip("empty", "2026-12-02", "2026-12-10", []),
      trip("other month", "2026-11-30", "2026-12-10", [man]),
    ],
    parsePeriod("2026-12")!,
    "2026-12-26",
  );
  assert.deepEqual(r.totals, { trips: 2, pilgrims: 3, men: 2, women: 1, subcontracted: 1, returned: 1, travelling: 1, missing: 1 });
  assert.equal(r.planned, 1);
  assert.equal(r.provisional, true);
  assert.deepEqual(r.hotels, [{ city: "makkah", name: "Hilton", trips: 2, pilgrims: 3 }]);
  assert.deepEqual(r.partners, [{ name: "Partner", city: null, pilgrims: 1 }]);
});

test("Excel file: separators, quotes and formulas are neutralised", () => {
  assert.equal(excelCsv([["a;b", 'c"d', "=1+1", -5, null]]), "\uFEFF\"a;b\";\"c\"\"d\";'=1+1;-5;\r\n");
});
