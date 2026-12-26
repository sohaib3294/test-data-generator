// Node tests for logic.js — run with: node --test logic.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("./logic.js");

const ALL_FIELDS = L.FIELDS.map((f) => f.key);

test("same seed produces the exact same dataset (reproducible)", () => {
  const a = L.generateRecords({ count: 20, seed: 42, fields: ALL_FIELDS });
  const b = L.generateRecords({ count: 20, seed: 42, fields: ALL_FIELDS });
  assert.deepEqual(a, b);
});

test("different seed produces different data", () => {
  const a = L.generateRecords({ count: 20, seed: 42, fields: ALL_FIELDS });
  const b = L.generateRecords({ count: 20, seed: 7, fields: ALL_FIELDS });
  assert.notDeepEqual(a, b);
});

test("emails and usernames are unique even at max rows", () => {
  const rows = L.generateRecords({ count: L.MAX_ROWS, seed: 123, fields: ALL_FIELDS });
  assert.equal(new Set(rows.map((r) => r.email)).size, L.MAX_ROWS);
  assert.equal(new Set(rows.map((r) => r.username)).size, L.MAX_ROWS);
});

test("only selected fields are generated, in canonical order", () => {
  const rows = L.generateRecords({ count: 3, seed: 1, fields: ["email", "id"] });
  assert.deepEqual(Object.keys(rows[0]), ["id", "email"]);
});

test("generated values match expected formats", () => {
  const rows = L.generateRecords({ count: 100, seed: 99, fields: ALL_FIELDS });
  for (const r of rows) {
    assert.match(r.email, /^[a-z]+\.[a-z]+\d*@[a-z]+\.[a-z]+$/);
    assert.match(r.phone, /^03\d{2}-\d{7}$/);
    assert.match(r.dateOfBirth, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(r.age >= 18 && r.age <= 60);
    assert.equal(r.salaryPkr % 1000, 0);
  }
});

test("validateOptions rejects bad counts, seeds and empty fields", () => {
  assert.equal(L.validateOptions({ count: 0, seed: 1, fields: ["id"] }).ok, false);
  assert.equal(L.validateOptions({ count: 501, seed: 1, fields: ["id"] }).ok, false);
  assert.equal(L.validateOptions({ count: 2.5, seed: 1, fields: ["id"] }).ok, false);
  assert.equal(L.validateOptions({ count: 10, seed: -1, fields: ["id"] }).ok, false);
  assert.equal(L.validateOptions({ count: 10, seed: 1, fields: [] }).ok, false);
  assert.equal(L.validateOptions({ count: 10, seed: 1, fields: ["nope"] }).ok, false);
  assert.equal(L.validateOptions({ count: 10, seed: 1, fields: ["id"] }).ok, true);
});

test("edgeCases covers the classic bug-hunting inputs", () => {
  const cases = L.edgeCases();
  const labels = cases.map((c) => c.label);
  assert.ok(labels.includes("Empty string"));
  assert.ok(labels.includes("SQL injection attempt"));
  assert.ok(labels.includes("XSS attempt"));
  assert.ok(cases.every((c) => typeof c.value === "string" && c.hunts.length > 0));
  assert.equal(cases.find((c) => c.label.startsWith("Very long")).value.length, 300);
});

test("toCsv escapes commas, quotes and newlines", () => {
  const csv = L.toCsv(
    [{ name: 'Khan, Ahmed', note: 'said "hi"\nbye' }],
    ["name", "note"]
  );
  assert.equal(csv, 'name,note\n"Khan, Ahmed","said ""hi""\nbye"');
});

test("toCsv round-trips generated data shape", () => {
  const rows = L.generateRecords({ count: 5, seed: 3, fields: ["id", "email"] });
  const lines = L.toCsv(rows, ["id", "email"]).split("\n");
  assert.equal(lines.length, 6);
  assert.equal(lines[0], "id,email");
});

test("toJson produces parseable JSON", () => {
  const rows = L.generateRecords({ count: 2, seed: 3, fields: ["id"] });
  assert.deepEqual(JSON.parse(L.toJson(rows)), rows);
});
