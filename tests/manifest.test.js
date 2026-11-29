// @vitest-environment node
import { it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";

const manifest = JSON.parse(readFileSync(new URL("../manifest.json", import.meta.url), "utf8"));

it("001-R16: requests no permissions and runs only on claude.ai", () => {
  expect(manifest).not.toHaveProperty("permissions");
  expect(manifest).not.toHaveProperty("host_permissions");
  expect(manifest).not.toHaveProperty("optional_permissions");
  expect(manifest).not.toHaveProperty("background");
  expect(manifest.content_scripts).toHaveLength(1);
  expect(manifest.content_scripts[0].matches).toEqual(["https://claude.ai/*"]);
});

it("001-R16: every listed script exists", () => {
  for (const f of manifest.content_scripts[0].js) {
    expect(existsSync(new URL(`../${f}`, import.meta.url)), f).toBe(true);
  }
});
