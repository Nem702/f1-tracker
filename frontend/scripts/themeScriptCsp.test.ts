/**
 * index.html and car.html each carry a small inline script that picks the
 * boot screen's light or dark colors before the first paint. The site's
 * security policy only runs inline scripts whose hash is listed in
 * vercel.json, so editing the script without updating the hash blocks it on
 * the live site and nowhere else: the dev server doesn't send the policy.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

interface VercelConfig {
  headers: { source: string; headers: { key: string; value: string }[] }[];
}

/** The hashes script-src allows, quotes stripped. */
function allowedHashes(): string[] {
  const config = JSON.parse(read("vercel.json")) as VercelConfig;
  const policy = config.headers
    .find((h) => h.source === "/(.*)")
    ?.headers.find((h) => h.key === "Content-Security-Policy")?.value;
  assert.ok(policy, "no Content-Security-Policy for every page in vercel.json");
  const scriptSrc = policy.split(";").find((d) => d.trim().startsWith("script-src "));
  assert.ok(scriptSrc, "no script-src in the policy");
  return [...scriptSrc.matchAll(/'(sha256-[^']+)'/g)].map((m) => m[1]);
}

/** Hashes of a page's inline scripts, as the browser computes them. */
function inlineScriptHashes(file: string): string[] {
  // Browsers turn CRLF into LF while parsing, before they hash.
  const html = read(file).replace(/\r\n/g, "\n").replace(/<!--[\s\S]*?-->/g, "");
  return [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(
    (m) => `sha256-${createHash("sha256").update(m[1]).digest("base64")}`,
  );
}

for (const file of ["index.html", "car.html"]) {
  test(`${file}: the policy allows the theme script`, () => {
    const hashes = inlineScriptHashes(file);
    assert.equal(hashes.length, 1, `expected one inline script in ${file}`);
    assert.ok(
      allowedHashes().includes(hashes[0]),
      `vercel.json's script-src needs '${hashes[0]}' for the inline script in ${file}`,
    );
  });
}

test("every allowed hash belongs to a script that exists", () => {
  const used = new Set(["index.html", "car.html"].flatMap(inlineScriptHashes));
  assert.deepEqual(allowedHashes().filter((h) => !used.has(h)), []);
});

test("admin.html has no inline script to allow", () => {
  assert.deepEqual(inlineScriptHashes("admin.html"), []);
});
