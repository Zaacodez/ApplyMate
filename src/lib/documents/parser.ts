import { extractText } from 'unpdf';
import mammoth from 'mammoth';

export const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_RESUME_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]);

export type DetectedDocType = 'pdf' | 'docx';

export class DocumentValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DocumentValidationError';
  }
}

/**
 * Verifies file magic bytes in addition to declared MIME/extension to block spoofed uploads.
 */
export function detectDocumentMagicType(buffer: Buffer): DetectedDocType | null {
  if (buffer.length < 4) return null;
  // PDF signature: %PDF
  if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) {
    return 'pdf';
  }
  // DOCX (ZIP archive): PK\x03\x04
  if (buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04) {
    return 'docx';
  }
  return null;
}

export function validateResumeBuffer(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): DetectedDocType {
  if (buffer.length === 0) {
    throw new DocumentValidationError('Uploaded file is empty.');
  }
  if (buffer.length > MAX_RESUME_BYTES) {
    throw new DocumentValidationError('Resume file exceeds the 5 MB size limit.');
  }

  const lower = fileName.toLowerCase();
  const isPdfExt = lower.endsWith('.pdf');
  const isDocxExt = lower.endsWith('.docx');
  if (!isPdfExt && !isDocxExt) {
    throw new DocumentValidationError('Only .pdf and .docx resume files are supported.');
  }

  if (mimeType && !ALLOWED_RESUME_MIMES.has(mimeType) && mimeType !== 'application/octet-stream') {
    throw new DocumentValidationError('Unsupported file MIME type. Please upload a PDF or DOCX.');
  }

  const detected = detectDocumentMagicType(buffer);
  if (!detected) {
    throw new DocumentValidationError('File content does not match a valid PDF or DOCX document.');
  }
  if ((isPdfExt && detected !== 'pdf') || (isDocxExt && detected !== 'docx')) {
    throw new DocumentValidationError('File extension does not match the actual document format.');
  }

  return detected;
}

export interface ExtractedDocumentResult {
  text: string;
  fileType: DetectedDocType;
  characterCount: number;
  pageCount?: number;
}

export async function extractResumeText(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<ExtractedDocumentResult> {
  const fileType = validateResumeBuffer(buffer, fileName, mimeType);

  let rawText = '';
  let pageCount: number | undefined;

  if (fileType === 'pdf') {
    const result = await extractText(new Uint8Array(buffer), { mergePages: true });
    rawText = Array.isArray(result.text) ? result.text.join('\n') : String(result.text ?? '');
    pageCount = result.totalPages;
  } else {
    const result = await mammoth.extractRawText({ buffer });
    rawText = result.value ?? '';
  }

  const normalized = rawText
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (normalized.length < 60) {
    throw new DocumentValidationError(
      'Unable to extract enough readable text. If this PDF is a scanned image, please upload a text-based PDF or DOCX.'
    );
  }

  return {
    text: normalized,
    fileType,
    characterCount: normalized.length,
    pageCount
  };
}
