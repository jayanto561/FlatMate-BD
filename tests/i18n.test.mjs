import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const load = async (name) =>
  JSON.parse(
    await readFile(
      new URL(`../client/src/i18n/${name}.json`, import.meta.url),
      "utf8",
    ),
  );

function keys(obj, prefix = "") {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === "object" ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

test("English and Bangla resources have the same keys", async () => {
  const en = keys(await load("en")).sort();
  const bn = keys(await load("bn")).sort();
  assert.deepEqual(bn, en);
});

test("no translation is empty", async () => {
  const bn = keys(await load("bn"));
  const flat = await load("bn");
  for (const k of bn) {
    const value = k.split(".").reduce((o, p) => o[p], flat);
    assert.ok(String(value).trim().length > 0, `empty translation for ${k}`);
  }
});
