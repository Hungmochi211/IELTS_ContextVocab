import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { readStoredFile } from "@/lib/storage";

export async function GET(
  req: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  const { key: segments } = await context.params;
  if (!segments || segments.length < 3) {
    return NextResponse.json({ error: "Invalid file path." }, { status: 400 });
  }

  const safeUserId = user.id.replace(/[^a-zA-Z0-9_-]/g, "");
  if (segments[0] !== safeUserId) {
    return NextResponse.json(
      { error: "Forbidden: you cannot access another user's file." },
      { status: 403 }
    );
  }

  const fullKey = segments.join("/");
  const stored = await readStoredFile(fullKey);
  if (!stored) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  const total = stored.buffer.length;
  const rangeHeader = req.headers.get("range");

  if (rangeHeader) {
    const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
    if (match) {
      const start = match[1] ? parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;

      if (start >= total || start > end || Number.isNaN(start) || Number.isNaN(end)) {
        return new NextResponse(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${total}` },
        });
      }

      const chunk = stored.buffer.subarray(start, end + 1);
      return new NextResponse(new Uint8Array(chunk), {
        status: 206,
        headers: {
          "Content-Type": stored.mimeType,
          "Content-Length": String(chunk.length),
          "Content-Range": `bytes ${start}-${end}/${total}`,
          "Accept-Ranges": "bytes",
          "Cache-Control": "private, max-age=3600",
        },
      });
    }
  }

  return new NextResponse(new Uint8Array(stored.buffer), {
    status: 200,
    headers: {
      "Content-Type": stored.mimeType,
      "Content-Length": String(total),
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
