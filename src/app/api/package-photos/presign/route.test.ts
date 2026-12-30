import { describe, expect, it } from "vitest";
import { POST } from "./route";

describe("POST /api/package-photos/presign", () => {
  it("disables direct presigned uploads that bypass magic-byte validation", async () => {
    const response = await POST();

    expect(response.status).toBe(410);
    expect(await response.json()).toMatchObject({
      success: false,
      error: { code: "PRESIGN_UPLOAD_DISABLED" },
    });
  });
});
