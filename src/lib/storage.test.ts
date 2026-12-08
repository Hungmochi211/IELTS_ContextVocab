import { describe, expect, it } from "vitest";
import {
  FileValidationError,
  MAX_AUDIO_BYTES,
  MAX_IMAGE_BYTES,
  validateUploadedFile,
} from "./storage";

describe("File Upload Validation (Security Rules)", () => {
  it("accepts valid images <= 10 MB", () => {
    const res = validateUploadedFile(
      { name: "cambridge-p1.webp", type: "image/webp", size: 2 * 1024 * 1024 },
      "image"
    );
    expect(res.ext).toBe(".webp");
    expect(res.mimeType).toBe("image/webp");
  });

  it("rejects images > 10 MB or disallowed formats", () => {
    expect(() =>
      validateUploadedFile(
        { name: "huge.png", type: "image/png", size: MAX_IMAGE_BYTES + 1 },
        "image"
      )
    ).toThrow(FileValidationError);

    expect(() =>
      validateUploadedFile(
        { name: "script.svg", type: "image/svg+xml", size: 1024 },
        "image"
      )
    ).toThrow(FileValidationError);
  });

  it("accepts valid audio <= 50 MB and rejects oversized/invalid audio", () => {
    const ok = validateUploadedFile(
      { name: "section3.mp3", type: "audio/mpeg", size: 12 * 1024 * 1024 },
      "audio"
    );
    expect(ok.ext).toBe(".mp3");

    expect(() =>
      validateUploadedFile(
        { name: "too-big.wav", type: "audio/wav", size: MAX_AUDIO_BYTES + 1 },
        "audio"
      )
    ).toThrow(FileValidationError);

    expect(() =>
      validateUploadedFile(
        { name: "malware.exe", type: "application/octet-stream", size: 500 },
        "audio"
      )
    ).toThrow(FileValidationError);
  });
});
