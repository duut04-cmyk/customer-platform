import { NextResponse } from "next/server";

/**
 * Direct browser-to-R2 presigned PUT uploads cannot be content-inspected for
 * image magic bytes before storage. Package photos must go through the
 * authenticated server upload route (/api/package-photos/upload), which
 * validates size, declared MIME type, and magic bytes.
 */
export async function POST() {
  return NextResponse.json(
    {
      success: false,
      error: {
        code: "PRESIGN_UPLOAD_DISABLED",
        message:
          "Direct presigned photo uploads are disabled. Upload photos through the authenticated upload endpoint.",
      },
    },
    { status: 410 },
  );
}
