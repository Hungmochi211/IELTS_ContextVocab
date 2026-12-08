import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { PutObjectCommand, GetObjectCommand, S3Client } from "@aws-sdk/client-s3";

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_AUDIO_BYTES = 50 * 1024 * 1024; // 50 MB

export const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export const ALLOWED_IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

export const ALLOWED_AUDIO_MIMES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/ogg",
  "application/ogg",
]);

export const ALLOWED_AUDIO_EXTS = new Set([".mp3", ".wav", ".m4a", ".ogg"]);

export class FileValidationError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "FileValidationError";
    this.statusCode = statusCode;
  }
}

export function validateUploadedFile(
  file: { name: string; type: string; size: number },
  kind: "image" | "audio"
): { ext: string; mimeType: string } {
  const ext = path.extname(file.name || "").toLowerCase();
  const mime = (file.type || "").toLowerCase().trim();

  if (file.size <= 0) {
    throw new FileValidationError("Uploaded file is empty.", 400);
  }

  if (kind === "image") {
    if (file.size > MAX_IMAGE_BYTES) {
      throw new FileValidationError(
        "Image exceeds the maximum allowed size of 10 MB.",
        422
      );
    }
    const validExt = ALLOWED_IMAGE_EXTS.has(ext);
    const validMime = mime ? ALLOWED_IMAGE_MIMES.has(mime) : validExt;
    if (!validExt || !validMime) {
      throw new FileValidationError(
        "Unsupported image format. Allowed formats: .jpg, .jpeg, .png, .webp.",
        422
      );
    }
    return {
      ext,
      mimeType: mime || (ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg"),
    };
  }

  if (file.size > MAX_AUDIO_BYTES) {
    throw new FileValidationError(
      "Audio file exceeds the maximum allowed size of 50 MB.",
      422
    );
  }
  const validExt = ALLOWED_AUDIO_EXTS.has(ext);
  const validMime = mime ? ALLOWED_AUDIO_MIMES.has(mime) : validExt;
  if (!validExt || !validMime) {
    throw new FileValidationError(
      "Unsupported audio format. Allowed formats: .mp3, .wav, .m4a, .ogg.",
      422
    );
  }

  const normalizedMime =
    mime ||
    (ext === ".wav"
      ? "audio/wav"
      : ext === ".m4a"
        ? "audio/mp4"
        : ext === ".ogg"
          ? "audio/ogg"
          : "audio/mpeg");

  return { ext, mimeType: normalizedMime };
}

function getS3Config() {
  const bucket = process.env.S3_BUCKET?.trim();
  const accessKeyId = process.env.S3_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY?.trim();
  if (!bucket || !accessKeyId || !secretAccessKey) return null;

  return {
    bucket,
    endpoint: process.env.S3_ENDPOINT?.trim() || undefined,
    region: process.env.S3_REGION?.trim() || "auto",
    accessKeyId,
    secretAccessKey,
    publicBaseUrl: process.env.S3_PUBLIC_BASE_URL?.trim() || undefined,
  };
}

let s3ClientCache: S3Client | null | undefined;
function getS3Client(): S3Client | null {
  if (s3ClientCache !== undefined) return s3ClientCache;
  const cfg = getS3Config();
  if (!cfg) {
    s3ClientCache = null;
    return null;
  }
  s3ClientCache = new S3Client({
    region: cfg.region,
    endpoint: cfg.endpoint,
    forcePathStyle: Boolean(cfg.endpoint),
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
  });
  return s3ClientCache;
}

const LOCAL_UPLOAD_ROOT = path.resolve(process.cwd(), "uploads");

export interface StoredFileResult {
  key: string;
  url: string;
  mimeType: string;
  size: number;
}

export async function uploadUserFile(params: {
  userId: string;
  folder: "images" | "audio";
  file: File;
}): Promise<StoredFileResult> {
  const kind = params.folder === "images" ? "image" : "audio";
  const { ext, mimeType } = validateUploadedFile(
    { name: params.file.name, type: params.file.type, size: params.file.size },
    kind
  );

  const safeUserId = params.userId.replace(/[^a-zA-Z0-9_-]/g, "");
  const key = `${safeUserId}/${params.folder}/${crypto.randomUUID()}${ext}`;
  const buffer = Buffer.from(await params.file.arrayBuffer());

  const s3Config = getS3Config();
  const s3 = getS3Client();

  if (s3 && s3Config) {
    await s3.send(
      new PutObjectCommand({
        Bucket: s3Config.bucket,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
      })
    );
    const url = s3Config.publicBaseUrl
      ? `${s3Config.publicBaseUrl.replace(/\/$/, "")}/${key}`
      : `/api/files/${key}`;
    return { key, url, mimeType, size: buffer.length };
  }

  const destPath = path.resolve(LOCAL_UPLOAD_ROOT, key);
  if (!destPath.startsWith(LOCAL_UPLOAD_ROOT)) {
    throw new FileValidationError("Invalid storage key.", 400);
  }
  await fs.mkdir(path.dirname(destPath), { recursive: true });
  await fs.writeFile(destPath, buffer);

  return {
    key,
    url: `/api/files/${key}`,
    mimeType,
    size: buffer.length,
  };
}

export async function readStoredFile(
  key: string
): Promise<{ buffer: Buffer; mimeType: string } | null> {
  const cleanKey = key.replace(/^\/+/, "");
  if (cleanKey.includes("..")) return null;

  const s3Config = getS3Config();
  const s3 = getS3Client();

  if (s3 && s3Config) {
    try {
      const res = await s3.send(
        new GetObjectCommand({ Bucket: s3Config.bucket, Key: cleanKey })
      );
      if (!res.Body) return null;
      const bytes = await res.Body.transformToByteArray();
      return {
        buffer: Buffer.from(bytes),
        mimeType: res.ContentType || guessMimeFromKey(cleanKey),
      };
    } catch {
      return null;
    }
  }

  const filePath = path.resolve(LOCAL_UPLOAD_ROOT, cleanKey);
  if (!filePath.startsWith(LOCAL_UPLOAD_ROOT)) return null;
  try {
    const buffer = await fs.readFile(filePath);
    return { buffer, mimeType: guessMimeFromKey(cleanKey) };
  } catch {
    return null;
  }
}

export function guessMimeFromKey(key: string): string {
  const ext = path.extname(key).toLowerCase();
  switch (ext) {
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".mp3":
      return "audio/mpeg";
    case ".wav":
      return "audio/wav";
    case ".m4a":
      return "audio/mp4";
    case ".ogg":
      return "audio/ogg";
    default:
      return "application/octet-stream";
  }
}
