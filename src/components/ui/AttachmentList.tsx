import { Download, Eye, FileImage, FileSpreadsheet, FileText } from "lucide-react";
import { canPreview, extensionOf } from "@/lib/attachments";
import { fileSize } from "@/lib/format";
import type { Attachment } from "@/lib/work-log";

export function FileIcon({ name }: { name: string }) {
  const extension = extensionOf(name);
  const Icon = ["jpg", "jpeg", "png", "webp"].includes(extension) ? FileImage : ["csv", "xls", "xlsx"].includes(extension) ? FileSpreadsheet : FileText;
  return (
    <span className="file-icon" aria-hidden="true">
      <Icon size={17} />
    </span>
  );
}

/** Stored files with their real names and sizes. Only a type the browser can show offers a preview. */
export function AttachmentList({ files }: { files: Attachment[] }) {
  return (
    <ul className="attachments">
      {files.map((file) => (
        <li key={file.id}>
          <FileIcon name={file.fileName} />
          <span className="attachment-name">
            <strong>{file.fileName}</strong>
            <span>{extensionOf(file.fileName).toUpperCase()}, {fileSize(file.sizeBytes)}</span>
          </span>
          <span className="attachment-actions">
            {canPreview(file.mimeType) ? (
              <a className="btn btn-quiet btn-small" href={`/api/attachments/${file.id}`} target="_blank" rel="noopener" aria-label={`Preview ${file.fileName} in a new tab`}>
                <Eye size={14} aria-hidden="true" /> Preview
              </a>
            ) : null}
            <a className="btn btn-quiet btn-small" href={`/api/attachments/${file.id}?download`} aria-label={`Download ${file.fileName}`}>
              <Download size={14} aria-hidden="true" /> Download
            </a>
          </span>
        </li>
      ))}
    </ul>
  );
}
