import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import WaitlistNextSteps from "./WaitlistNextSteps";

describe("WaitlistNextSteps copy", () => {
  it("describes immediate direct confirmation delivery without stale queue messaging", () => {
    const html = renderToStaticMarkup(createElement(WaitlistNextSteps));
    expect(html).toContain("Confirmation email sent");
    expect(html).toContain("immediately request a confirmation email");
    expect(html).toContain(
      "If confirmation emails are enabled, our email provider sends your confirmation right away.",
    );
    expect(html).not.toContain("queued");
    expect(html).not.toContain("processing resumes");
    expect(html).not.toContain("There is no need to check your inbox until then.");
  });
});
