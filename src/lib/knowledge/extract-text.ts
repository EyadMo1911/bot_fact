
import mammoth from "mammoth";
import WordExtractor from "word-extractor";

const MAX_CHUNK_SIZE = 1500;
const CHUNK_OVERLAP = 200;

export async function extractText(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<string> {
  const extension = fileName.split(".").pop()?.toLowerCase();

  let text = "";

  if (extension === "pdf" || mimeType === "application/pdf") {
    const { PDFParse } = await import("pdf-parse");

    const parser = new PDFParse({ data: buffer });

    try {
      const result = await parser.getText();
      text = result.text;
    } finally {
      await parser.destroy();
    }
  } else if (extension === "docx") {
    const result = await mammoth.extractRawText({ buffer });
    text = result.value;
  } else if (extension === "doc") {
    const extractor = new WordExtractor();
    const document = await extractor.extract(buffer);
    text = document.getBody();
  } else if (
    ["txt", "md", "csv"].includes(extension || "") ||
    mimeType.startsWith("text/")
  ) {
    text = buffer.toString("utf-8");
  } else {
    throw new Error("Unsupported file format");
  }

  text = text
    .replace(/\u0000/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!text) {
    throw new Error("No readable text found in the file");
  }

  return text;
}

export function splitIntoChunks(text: string): string[] {
  const normalized = text.trim();

  if (!normalized) return [];

  const chunks: string[] = [];
  let start = 0;

  while (start < normalized.length) {
    let end = Math.min(start + MAX_CHUNK_SIZE, normalized.length);

    if (end < normalized.length) {
      const boundary = normalized.lastIndexOf(" ", end);

      if (boundary > start + MAX_CHUNK_SIZE * 0.6) {
        end = boundary;
      }
    }

    const chunk = normalized.slice(start, end).trim();

    if (chunk) {
      chunks.push(chunk);
    }

    if (end >= normalized.length) break;

    start = Math.max(end - CHUNK_OVERLAP, start + 1);
  }

  return chunks;
}
