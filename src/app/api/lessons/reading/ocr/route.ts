import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { uploadUserFile, validateUploadedFile } from "@/lib/storage";
import { extractReadingMarkdownFromImages, isAiConfigured } from "@/lib/ai";
import { createReadingTextLesson } from "@/services/lesson.service";
import { handleRouteError } from "@/lib/http";

export async function POST(req: Request) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const formData = await req.formData();
    const rawFiles = formData.getAll("images");
    const files = rawFiles.filter((f): f is File => f instanceof File);

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Please upload at least one passage image (.jpg, .png, .webp)." },
        { status: 400 }
      );
    }

    if (files.length > 8) {
      return NextResponse.json(
        { error: "Maximum 8 images per OCR extraction." },
        { status: 422 }
      );
    }

    const saveImmediately = formData.get("saveLesson") === "true";
    const titleInput = String(formData.get("title") || "").trim();
    const topicInput = String(formData.get("topic") || "").trim();

    // Validate every file strictly before reading buffers or uploading
    const imagePayloads: Array<{ buffer: Buffer; mimeType: string; url: string }> = [];
    for (const file of files) {
      const { mimeType } = validateUploadedFile(
        { name: file.name, type: file.type, size: file.size },
        "image"
      );
      const buffer = Buffer.from(await file.arrayBuffer());
      const stored = await uploadUserFile({
        userId: user.id,
        folder: "images",
        file,
      });
      imagePayloads.push({ buffer, mimeType, url: stored.url });
    }

    if (!isAiConfigured()) {
      return NextResponse.json(
        {
          error:
            "OPENROUTER_API_KEY is not configured. Add OPENROUTER_API_KEY to .env to run Vision OCR on uploaded passage photos.",
          imageUrls: imagePayloads.map((i) => i.url),
        },
        { status: 503 }
      );
    }

    const ocr = await extractReadingMarkdownFromImages(
      imagePayloads.map((p) => ({ buffer: p.buffer, mimeType: p.mimeType }))
    );

    if (!ocr.markdown.trim()) {
      return NextResponse.json(
        {
          error:
            "No readable text was detected in the uploaded image(s). Please upload a clearer photo of an IELTS passage.",
        },
        { status: 422 }
      );
    }

    const imageUrls = imagePayloads.map((i) => i.url);

    if (saveImmediately) {
      const lesson = await createReadingTextLesson(user.id, {
        title:
          titleInput || ocr.suggestedTitle || "Imported Reading Passage (OCR)",
        content: ocr.markdown,
        topic: topicInput || undefined,
        imageUrls,
      });
      return NextResponse.json(
        {
          lesson,
          markdown: ocr.markdown,
          detectedColumns: ocr.detectedColumns ?? 1,
          imageUrls,
        },
        { status: 201 }
      );
    }

    return NextResponse.json({
      markdown: ocr.markdown,
      suggestedTitle: ocr.suggestedTitle ?? titleInput ?? "OCR Reading Passage",
      detectedColumns: ocr.detectedColumns ?? 1,
      imageUrls,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
