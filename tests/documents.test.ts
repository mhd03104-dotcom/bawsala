import { test } from "node:test";
import assert from "node:assert/strict";
import { checkFile, isFileKind, MAX_FILE_BYTES } from "../src/modules/documents/domain/file";

const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2]);
const pdf = new TextEncoder().encode("%PDF-1.7 ...");

test("a file's type comes from its content", () => {
  assert.deepEqual(checkFile("passport", jpg), { ok: true, mime: "image/jpeg" });
  assert.deepEqual(checkFile("passport", pdf), { ok: true, mime: "application/pdf" });
  assert.deepEqual(checkFile("passport", new TextEncoder().encode("<html>")), { ok: false, error: "type" });
  assert.deepEqual(checkFile("passport", new Uint8Array()), { ok: false, error: "type" });
});

test("the ID photo must be a picture, and files stay under the limit", () => {
  assert.deepEqual(checkFile("photo", pdf), { ok: false, error: "type" });
  const big = new Uint8Array(MAX_FILE_BYTES + 1);
  big.set(jpg);
  assert.deepEqual(checkFile("photo", big), { ok: false, error: "size" });
  assert.equal(isFileKind("../photo"), false);
});
