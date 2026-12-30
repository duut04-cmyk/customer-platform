import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mocks = vi.hoisted(() => ({
  verifyCustomerBearer: vi.fn(),
  putPackagePhotoToR2: vi.fn(),
}));

vi.mock("@/server/auth/verify-customer-bearer", () => ({
  verifyCustomerBearer: mocks.verifyCustomerBearer,
}));
vi.mock("@/server/object-storage/r2-env", () => ({
  isR2Configured: () => true,
}));
vi.mock("@/server/object-storage/put-package-photo", () => ({
  putPackagePhotoToR2: mocks.putPackagePhotoToR2,
}));

import { POST } from "./route";

const CUSTOMER_ID = "00000000-0000-4000-8000-000000000001";
const BATCH_ID = "11111111-2222-4333-8444-555555555555";
const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00,
]);

function makeUploadRequest(input: {
  bytes: Uint8Array;
  type: string;
  filename?: string;
  uploadBatchId?: string;
}) {
  const formData = new FormData();
  formData.append(
    "file",
    new File([input.bytes], input.filename ?? "photo", { type: input.type }),
  );
  formData.append("uploadBatchId", input.uploadBatchId ?? BATCH_ID);
  return new Request("http://localhost/api/package-photos/upload", {
    method: "POST",
    headers: { Authorization: "Bearer token" },
    body: formData,
  });
}

describe("POST /api/package-photos/upload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.verifyCustomerBearer.mockResolvedValue(CUSTOMER_ID);
    mocks.putPackagePhotoToR2.mockResolvedValue({
      objectKey: `staging/${CUSTOMER_ID}/${BATCH_ID}/photos/key.png`,
      storageProvider: "CLOUDFLARE_R2",
      mimeType: "image/png",
      fileSizeBytes: PNG_BYTES.byteLength,
    });
  });

  it("accepts a valid PNG and passes the verified MIME to storage", async () => {
    const response = await POST(
      makeUploadRequest({ bytes: PNG_BYTES, type: "image/png" }),
    );

    expect(response.status).toBe(200);
    expect(mocks.putPackagePhotoToR2).toHaveBeenCalledWith(
      expect.objectContaining({
        customerId: CUSTOMER_ID,
        uploadBatchId: BATCH_ID,
        mimeType: "image/png",
      }),
    );
  });

  it("accepts image/jpg alias for JPEG content", async () => {
    const response = await POST(
      makeUploadRequest({ bytes: JPEG_BYTES, type: "image/jpg" }),
    );
    expect(response.status).toBe(200);
    expect(mocks.putPackagePhotoToR2).toHaveBeenCalledWith(
      expect.objectContaining({ mimeType: "image/jpeg" }),
    );
  });

  it("rejects content whose magic bytes do not match the declared MIME", async () => {
    const response = await POST(
      makeUploadRequest({ bytes: JPEG_BYTES, type: "image/png" }),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      success: false,
      error: { code: "VALIDATION_ERROR" },
    });
    expect(mocks.putPackagePhotoToR2).not.toHaveBeenCalled();
  });

  it("rejects arbitrary non-image content even if declared image/jpeg", async () => {
    const response = await POST(
      makeUploadRequest({
        bytes: new TextEncoder().encode("<script>alert(1)</script>"),
        type: "image/jpeg",
      }),
    );

    expect(response.status).toBe(400);
    expect(mocks.putPackagePhotoToR2).not.toHaveBeenCalled();
  });

  it("rejects missing MIME type instead of defaulting to image/jpeg", async () => {
    const response = await POST(
      makeUploadRequest({ bytes: JPEG_BYTES, type: "" }),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      success: false,
      error: { message: "Unsupported photo format. Use JPG, PNG, or WebP." },
    });
    expect(mocks.putPackagePhotoToR2).not.toHaveBeenCalled();
  });

  it("rejects a non-UUID uploadBatchId", async () => {
    const response = await POST(
      makeUploadRequest({
        bytes: PNG_BYTES,
        type: "image/png",
        uploadBatchId: "../forged-batch",
      }),
    );

    expect(response.status).toBe(400);
    expect(mocks.putPackagePhotoToR2).not.toHaveBeenCalled();
  });
});
