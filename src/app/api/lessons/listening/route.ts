import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { uploadUserFile, validateUploadedFile } from "@/lib/storage";
import { createListeningLessonAsync } from "@/services/lesson.service";
import { handleRouteError } from "@/lib/http";

export async function POST(req: Request) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const formData = await req.formData();
    const audioEntry = formData.get("audio");

    if (!(audioEntry instanceof File)) {
      return NextResponse.json(
        { error: "An audio file (.mp3, .wav, .m4a, .ogg) is required." },
        { status: 400 }
      );
    }

    const { mimeType } = validateUploadedFile(
      { name: audioEntry.name, type: audioEntry.type, size: audioEntry.size },
      "audio"
    );

    const title =
      String(formData.get("title") || "").trim() ||
      audioEntry.name.replace(/\.[^.]+$/, "") ||
      "Untitled Listening Lesson";
    const topic = String(formData.get("topic") || "").trim() || undefined;
    const transcript =
      String(formData.get("transcript") || "").trim() || undefined;

    const audioBuffer = Buffer.from(await audioEntry.arrayBuffer());
    const stored = await uploadUserFile({
      userId: user.id,
      folder: "audio",
      file: audioEntry,
    });

    const lesson = await createListeningLessonAsync(user.id, {
      title,
      topic,
      audioUrl: stored.url,
      audioBuffer,
      mimeType,
      userTranscript: transcript,
    });

    return NextResponse.json(
      {
        lessonId: lesson.id,
        status: lesson.status,
        lesson,
      },
      { status: 202 }
    );
  } catch (err) {
    return handleRouteError(err);
  }
}
