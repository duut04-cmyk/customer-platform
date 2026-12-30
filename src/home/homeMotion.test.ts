import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const globalsCss = fs.readFileSync(
  path.resolve(process.cwd(), "src/app/globals.css"),
  "utf8",
);

describe("homepage motion CSS accessibility", () => {
  it("only enables homepage entrance, glow, route, and digit animations when reduced motion is not requested", () => {
    const noPreferenceStart = globalsCss.indexOf(
      "@media (prefers-reduced-motion: no-preference)",
    );
    const reduceStart = globalsCss.indexOf("@media (prefers-reduced-motion: reduce)");
    expect(noPreferenceStart).toBeGreaterThan(-1);
    expect(reduceStart).toBeGreaterThan(noPreferenceStart);

    const noPreferenceBlock = globalsCss.slice(noPreferenceStart, reduceStart);
    const reduceBlock = globalsCss.slice(reduceStart);

    for (const selector of [
      ".home-enter",
      ".home-card-enter",
      ".home-glow",
      ".home-route-path",
      ".home-countdown-digit",
    ]) {
      expect(noPreferenceBlock).toContain(selector);
    }

    expect(reduceBlock).toContain(".home-cta");
    expect(reduceBlock).toContain("transition: none");
    expect(reduceBlock).toContain("transform: none");

    // Base homepage content classes never hide content outside animation media blocks.
    expect(globalsCss).not.toMatch(/\.home-(enter|card-enter)[^{]*\{[^}]*opacity:\s*0/);
    expect(globalsCss).not.toMatch(
      /\.home-(enter|card-enter)[^{]*\{[^}]*visibility:\s*hidden/,
    );
  });
});
