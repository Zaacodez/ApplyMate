import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';

export interface ExportDocumentInput {
  title: string;
  subtitle?: string;
  sections: Array<{
    heading?: string;
    paragraphs: string[];
  }>;
}

function sanitizePdfText(text: string): string {
  // Standard WinAnsi fonts in pdf-lib cannot render certain Unicode punctuation/emojis cleanly.
  return text
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/•/g, '-')
    .replace(/→/g, '->')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, ' ');
}

function wrapLine(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!word) continue;
    if (current.length + word.length + 1 <= maxChars) {
      current = current ? `${current} ${word}` : word;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

export async function generatePdfBuffer(input: ExportDocumentInput): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const margin = 52;
  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const ensureSpace = (needed: number) => {
    if (y - needed < margin) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
  };

  // Title
  page.drawText(sanitizePdfText(input.title), {
    x: margin,
    y,
    size: 16,
    font: fontBold,
    color: rgb(0.06, 0.09, 0.16)
  });
  y -= 20;

  if (input.subtitle) {
    page.drawText(sanitizePdfText(input.subtitle), {
      x: margin,
      y,
      size: 10,
      font: fontRegular,
      color: rgb(0.39, 0.45, 0.55)
    });
    y -= 18;
  }

  // Divider line
  page.drawLine({
    start: { x: margin, y },
    end: { x: pageWidth - margin, y },
    thickness: 0.75,
    color: rgb(0.89, 0.91, 0.94)
  });
  y -= 18;

  for (const section of input.sections) {
    if (section.heading) {
      ensureSpace(26);
      page.drawText(sanitizePdfText(section.heading.toUpperCase()), {
        x: margin,
        y,
        size: 10,
        font: fontBold,
        color: rgb(0.15, 0.39, 0.92)
      });
      y -= 16;
    }

    for (const para of section.paragraphs) {
      const clean = sanitizePdfText(para);
      for (const rawLine of clean.split('\n')) {
        const wrapped = wrapLine(rawLine, 84);
        for (const line of wrapped) {
          ensureSpace(15);
          page.drawText(line, {
            x: margin,
            y,
            size: 10,
            font: fontRegular,
            color: rgb(0.12, 0.16, 0.23)
          });
          y -= 14;
        }
      }
      y -= 6;
    }
    y -= 6;
  }

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}

export async function generateDocxBuffer(input: ExportDocumentInput): Promise<Buffer> {
  const children: Paragraph[] = [
    new Paragraph({
      text: input.title,
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 80 }
    })
  ];

  if (input.subtitle) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: input.subtitle, color: '64748B', size: 20 })],
        spacing: { after: 200 }
      })
    );
  }

  for (const section of input.sections) {
    if (section.heading) {
      children.push(
        new Paragraph({
          text: section.heading,
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 200, after: 100 }
        })
      );
    }
    for (const para of section.paragraphs) {
      for (const line of para.split('\n')) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: line, size: 22 })],
            spacing: { after: 100 }
          })
        );
      }
    }
  }

  const doc = new Document({
    sections: [{ children }]
  });

  return Buffer.from(await Packer.toBuffer(doc));
}
