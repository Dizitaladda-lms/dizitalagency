import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { recordAudit } from "@/lib/audit";
import { getClientIp } from "@/lib/request-info";
import { uploadToImgBB } from "@/lib/imgbb";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidRequestOrigin } from "@/lib/origin-check";

const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024;

const hasValidImageSignature = (buffer, type) => {
  if (type === "image/jpeg") return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (type === "image/png") return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (type === "image/webp") return buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
  return false;
};

export async function POST(request) {
  try {
    const session = await requireAdmin(request);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!hasValidRequestOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }
    const ip = await getClientIp(request);
    if (!rateLimit({ key: `admin-upload:${ip}`, limit: 10, windowMs: 60_000 })) {
      return NextResponse.json({ error: "Too many uploads. Please try again shortly." }, { status: 429 });
    }

    const apiKey = process.env.IMGBB_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Image hosting is not configured" }, { status: 500 });
    }

    const formData = await request.formData();
    const file = formData.get("image") || formData.get("file");

    if (!file) {
      return NextResponse.json({ error: "Image file is required" }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json({ error: "Images must be 4 MB or smaller" }, { status: 400 });
    }

    const originalName = file.name || "upload.bin";
    const extension = originalName.includes(".") ? `.${originalName.split(".").pop()}`.toLowerCase() : "";
    const allowedTypes = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
    if (!extension || !allowedTypes[extension] || file.type !== allowedTypes[extension]) {
      return NextResponse.json({ error: "Only JPEG, PNG, or WebP images are allowed" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (!hasValidImageSignature(buffer, file.type)) {
      return NextResponse.json({ error: "The uploaded file is not a valid JPEG, PNG, or WebP image" }, { status: 400 });
    }
    const base64Image = buffer.toString("base64");

    const sanitizedName = originalName.replace(/[^a-z0-9.\-]/gi, "_") || "upload";

    const payload = await uploadToImgBB({
      apiKey,
      base64Image,
      fileName: sanitizedName,
    });

    await recordAudit("upload.image", {
      actor: session.email || "admin",
      entity: "Upload",
      entityId: payload.id,
      ip,
      metadata: {
        originalName,
        size: file.size,
        type: file.type,
        hostedUrl: payload.url,
      },
    });

    return NextResponse.json({
      url: payload.url,
      deleteUrl: payload.deleteUrl,
      id: payload.id,
    });
  } catch (error) {
    console.error("POST /api/upload failed", error);
    return NextResponse.json({ error: "Unable to upload image" }, { status: 500 });
  }
}
