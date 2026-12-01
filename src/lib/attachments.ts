/** File rules, shared by the form and the server. The server repeats every check. */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_FILES_PER_RECORD = 5;

export const FILE_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  csv: "text/csv",
  txt: "text/plain",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export const ACCEPT = Object.keys(FILE_TYPES).map((extension) => `.${extension}`).join(",");
export const extensionOf = (name: string) => (name.includes(".") ? name.split(".").pop()!.toLowerCase() : "");
/** Types a browser can safely show without downloading. */
export const canPreview = (mimeType: string) => mimeType === "application/pdf" || mimeType.startsWith("image/");

export function cleanFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const cleaned = base.replace(/[^\p{L}\p{N}.\-_() ]+/gu, "_").replace(/^\.+/, "").trim();
  if (cleaned.length <= 120) return cleaned || "file";
  const extension = extensionOf(cleaned);
  return `${cleaned.slice(0, 110)}.${extension}`;
}

/** A problem with the name or size, or null. */
export function fileProblem(name: string, size: number): string | null {
  if (!FILE_TYPES[extensionOf(name)]) return `${name}: use a PDF, Word, Excel, PowerPoint, CSV, text or image file.`;
  if (size <= 0) return `${name} is empty.`;
  if (size > MAX_FILE_BYTES) return `${name} is larger than 10 MB.`;
  return null;
}

const starts = (bytes: Uint8Array, signature: number[], offset = 0) => signature.every((byte, i) => bytes[offset + i] === byte);

/** Whether the contents are what the name says, so a program cannot pose as a document. */
export function contentMatches(extension: string, bytes: Uint8Array): boolean {
  switch (extension) {
    case "pdf":
      return starts(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]);
    case "png":
      return starts(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case "jpg":
    case "jpeg":
      return starts(bytes, [0xff, 0xd8, 0xff]);
    case "webp":
      return starts(bytes, [0x52, 0x49, 0x46, 0x46]) && starts(bytes, [0x57, 0x45, 0x42, 0x50], 8);
    case "docx":
    case "xlsx":
    case "pptx":
      return starts(bytes, [0x50, 0x4b, 0x03, 0x04]);
    case "doc":
    case "xls":
    case "ppt":
      return starts(bytes, [0xd0, 0xcf, 0x11, 0xe0]);
    case "csv":
    case "txt":
      return !starts(bytes, [0x4d, 0x5a]) && !bytes.subarray(0, 8192).includes(0);
    default:
      return false;
  }
}
