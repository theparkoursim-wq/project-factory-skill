import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { the, tools } from "../docs/tools.mjs";

const world = JSON.parse(readFileSync(new URL("../docs/world.json", import.meta.url)));
const near = (a, b, tolerance) => Math.abs(a / b - 1) <= tolerance;

for (const t of tools) {
  test(`${t.id}: worked example`, () => {
    const blank = { name: "X", cur: "XXX" };
    const r = t.run(t.check.amount, { ...blank, ...t.check.a }, { ...blank, ...t.check.b });
    assert.ok(near(r.value, t.check.value, 1e-12), `${r.value} is not ${t.check.value}`);
  });
  test(`${t.id}: every pair of countries gives a clean answer`, () => {
    for (const a of world) for (const b of world) {
      const r = t.run(t.amount?.start, a, b);
      assert.ok(Number.isFinite(r.value) && r.value > 0, `${a.id} ${b.id}`);
      assert.doesNotMatch([r.say, ...r.steps].join(" "), /NaN|undefined|Infinity|\b0 [A-Z]/, `${a.id} ${b.id}`);
    }
  });
  test(`${t.id}: starting countries exist`, () => {
    for (const k of ["a", "b"]) assert.ok(world.some(c => c.id === t[k].start));
  });
}

test("data: 150 or more countries, no duplicates, valid currency codes", () => {
  assert.ok(world.length >= 150, `${world.length}`);
  assert.equal(new Set(world.map(c => c.id)).size, world.length);
  for (const c of world) assert.match(c.cur, /^[A-Z]{3}$/);
});

test("data: every country fits on the chart and has its own name in sentences", () => {
  assert.equal(new Set(world.map(the)).size, world.length);
  for (const c of world) {
    const level = (c.ppp / c.fx) * 100;
    assert.ok(level > 9 && level < 160 && c.perHead > 150 && c.perHead < 200000, c.name);
  }
});

// The World Bank publishes GDP per person at purchasing power separately. Getting there
// from the exchange rate and PPP rate checks both, and that they use the same unit.
test("data: purchasing power matches the published figure", () => {
  const off = world.filter(c => !near((c.perHead * c.fx) / c.ppp, c.perHeadPpp, 0.05)).map(c => c.name);
  assert.deepEqual(off, []);
});
