import { describe, expect, it } from 'vitest';
import {
  DocumentValidationError,
  MAX_RESUME_BYTES,
  detectDocumentMagicType,
  extractResumeText,
  validateResumeBuffer
} from '@/lib/documents/parser';
import { generateDocxBuffer, generatePdfBuffer } from '@/lib/documents/exporter';

describe('Document Validation, Export & Parsing Pipeline', () => {
  it('blocks spoofed PDF files whose magic bytes do not match %PDF', () => {
    const fakePdf = Buffer.from('This is plain text pretending to be a PDF file.');
    expect(detectDocumentMagicType(fakePdf)).toBeNull();
    expect(() => validateResumeBuffer(fakePdf, 'spoofed.pdf', 'application/pdf')).toThrow(
      DocumentValidationError
    );
  });

  it('rejects files exceeding 5 MB', () => {
    const huge = Buffer.alloc(MAX_RESUME_BYTES + 10, 0x25);
    expect(() => validateResumeBuffer(huge, 'big.pdf', 'application/pdf')).toThrow(/5 MB/);
  });

  it('generates valid PDF and DOCX buffers and round-trip extracts text cleanly', async () => {
    const sampleDoc = {
      title: 'Nadia Kusuma — Senior Frontend Engineer',
      subtitle: 'Jakarta, Indonesia | TypeScript, React, Next.js, PostgreSQL',
      sections: [
        {
          heading: 'Experience',
          paragraphs: [
            'Frontend Engineer at PayFlow ID (2022–Present). Built TypeScript and Next.js merchant checkout serving 180k users with Playwright automated tests.'
          ]
        }
      ]
    };

    const pdfBuf = await generatePdfBuffer(sampleDoc);
    expect(detectDocumentMagicType(pdfBuf)).toBe('pdf');
    const extractedPdf = await extractResumeText(pdfBuf, 'nadia.pdf', 'application/pdf');
    expect(extractedPdf.text).toContain('Nadia Kusuma');
    expect(extractedPdf.text).toContain('PayFlow ID');

    const docxBuf = await generateDocxBuffer(sampleDoc);
    expect(detectDocumentMagicType(docxBuf)).toBe('docx');
    const extractedDocx = await extractResumeText(
      docxBuf,
      'nadia.docx',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    expect(extractedDocx.text).toContain('Nadia Kusuma');
    expect(extractedDocx.text).toContain('Playwright');
  });
});
