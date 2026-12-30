import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyCustomerBearer } from "@/server/auth/verify-customer-bearer";
import {
  ALLOWED_PACKAGE_PHOTO_MIME_TYPES,
  PACKAGE_PHOTO_MAX_BYTES,
  type AllowedPackagePhotoMimeType,
} from "@/server/object-storage/constants";
import { formatPackagePhotoUploadError } from "@/server/object-storage/format-package-photo-upload-error";
import { detectImageMimeType } from "@/server/object-storage/image-magic-bytes";
import { putPackagePhotoToR2 } from "@/server/object-storage/put-package-photo";
import { isR2Configured } from "@/server/object-storage/r2-env";

const uploadBatchIdSchema = z.string().uuid();

function normalizeMimeType(raw: string): AllowedPackagePhotoMimeType | null {
  const mime = raw.split(";")[0]?.trim().toLowerCase() ?? "";
  if (mime === "image/jpg") return "image/jpeg";
  if ((ALLOWED_PACKAGE_PHOTO_MIME_TYPES as readonly string[]).includes(mime)) {
    return mime as AllowedPackagePhotoMimeType;
  }
  return null;
}

export async function POST(request: Request) {
  if (!isR2Configured()) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "OBJECT_STORAGE_NOT_CONFIGURED",
          message: "Package photo storage is not configured on the server.",
        },
      },
      { status: 503 },
    );
  }

  const customerId = await verifyCustomerBearer(request.headers.get("authorization"));
  if (!customerId) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "UNAUTHORIZED", message: "Authentication required." },
      },
      { status: 401 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid multipart body." },
      },
      { status: 400 },
    );
  }

  const uploadBatchIdRaw = formData.get("uploadBatchId");
  const fileEntry = formData.get("file");

  const batchParsed = uploadBatchIdSchema.safeParse(
    typeof uploadBatchIdRaw === "string" ? uploadBatchIdRaw : "",
  );
  if (!batchParsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid uploadBatchId." },
      },
      { status: 400 },
    );
  }

  if (!(fileEntry instanceof File)) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Missing package photo file." },
      },
      { status: 400 },
    );
  }

  const mimeType = normalizeMimeType(fileEntry.type);
  if (!mimeType) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Unsupported photo format. Use JPG, PNG, or WebP.",
        },
      },
      { status: 400 },
    );
  }

  if (fileEntry.size <= 0 || fileEntry.size > PACKAGE_PHOTO_MAX_BYTES) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Each package photo must be at most 5MB.",
        },
      },
      { status: 400 },
    );
  }

  const buffer = new Uint8Array(await fileEntry.arrayBuffer());
  if (buffer.byteLength <= 0 || buffer.byteLength > PACKAGE_PHOTO_MAX_BYTES) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Each package photo must be at most 5MB.",
        },
      },
      { status: 400 },
    );
  }

  const detectedMimeType = detectImageMimeType(buffer);
  if (!detectedMimeType) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Unsupported or corrupted photo file. Use JPG, PNG, or WebP.",
        },
      },
      { status: 400 },
    );
  }
  if (detectedMimeType !== mimeType) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Photo content does not match the declared file type.",
        },
      },
      { status: 400 },
    );
  }

  try {
    const data = await putPackagePhotoToR2({
      customerId,
      uploadBatchId: batchParsed.data,
      mimeType,
      body: buffer,
    });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    const formatted = formatPackagePhotoUploadError(error);
    console.error("[package-photos/upload]", formatted.log);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: formatted.code,
          message: formatted.message,
        },
      },
      { status: formatted.status },
    );
  }
}
