import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { generateDocxBuffer, generatePdfBuffer } from '@/lib/documents/exporter';
import { sanitizeFilename } from '@/lib/utils';

const exportSchema = z.object({
  format: z.enum(['pdf', 'docx']),
  filename: z.string().min(1).max(120).default('applymate-document'),
  title: z.string().min(1).max(200),
  subtitle: z.string().max(240).optional(),
  sections: z
    .array(
      z.object({
        heading: z.string().max(120).optional(),
        paragraphs: z.array(z.string().max(8000)).min(1)
      })
    )
    .min(1)
});

export async function POST(request: NextRequest) {
  if (isSupabaseConfigured()) {
    const { user, error } = await requireAuthenticatedUser();
    if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = exportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid export payload.', details: parsed.error.issues },
      { status: 400 }
    );
  }

  const { format, filename, title, subtitle, sections } = parsed.data;
  const safeBase = sanitizeFilename(filename.replace(/\.(pdf|docx)$/i, ''));

  const buffer =
    format === 'pdf'
      ? await generatePdfBuffer({ title, subtitle, sections })
      : await generateDocxBuffer({ title, subtitle, sections });

  const contentType =
    format === 'pdf'
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `attachment; filename="${safeBase}.${format}"`,
      'Cache-Control': 'no-store'
    }
  });
}
