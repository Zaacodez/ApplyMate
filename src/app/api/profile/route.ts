import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { requireAuthenticatedUser } from '@/lib/supabase/server';

const profileUpdateSchema = z.object({
  full_name: z.string().min(1).max(120).optional(),
  headline: z.string().max(180).optional(),
  target_role: z.string().max(120).optional(),
  experience_level: z
    .enum(['student', 'fresh_graduate', 'junior', 'mid', 'senior', 'lead', 'career_switcher'])
    .optional(),
  location: z.string().max(120).optional(),
  language: z.enum(['en', 'id']).optional(),
  email_notifications: z.boolean().optional(),
  default_match_weights: z
    .object({
      technicalSkills: z.number().int().min(0).max(100),
      experience: z.number().int().min(0).max(100),
      education: z.number().int().min(0).max(100),
      projects: z.number().int().min(0).max(100),
      certifications: z.number().int().min(0).max(100)
    })
    .refine(
      (w) =>
        w.technicalSkills + w.experience + w.education + w.projects + w.certifications === 100,
      'Match weights must sum to 100.'
    )
    .optional()
});

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [{ data: profile }, { data: preferences }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    supabase.from('user_preferences').select('*').eq('user_id', user.id).maybeSingle()
  ]);

  let avatarUrl: string | null = null;
  if (profile?.avatar_path) {
    const { data: signed } = await supabase.storage
      .from('avatars')
      .createSignedUrl(profile.avatar_path, 300);
    avatarUrl = signed?.signedUrl ?? null;
  }

  return NextResponse.json({ profile, preferences, avatarUrl, email: user.email });
}

export async function PATCH(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.issues },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const profilePatch: Record<string, unknown> = {};
  if (data.full_name !== undefined) profilePatch.full_name = data.full_name;
  if (data.headline !== undefined) profilePatch.headline = data.headline;
  if (data.target_role !== undefined) profilePatch.target_role = data.target_role;
  if (data.experience_level !== undefined) profilePatch.experience_level = data.experience_level;
  if (data.location !== undefined) profilePatch.location = data.location;

  if (Object.keys(profilePatch).length > 0) {
    const { error: upErr } = await supabase
      .from('profiles')
      .update(profilePatch)
      .eq('id', user.id);
    if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });
  }

  const prefPatch: Record<string, unknown> = {};
  if (data.language !== undefined) prefPatch.language = data.language;
  if (data.email_notifications !== undefined)
    prefPatch.email_notifications = data.email_notifications;
  if (data.default_match_weights !== undefined)
    prefPatch.default_match_weights = data.default_match_weights;

  if (Object.keys(prefPatch).length > 0) {
    const { error: prefErr } = await supabase
      .from('user_preferences')
      .upsert({ user_id: user.id, ...prefPatch }, { onConflict: 'user_id' });
    if (prefErr) return NextResponse.json({ error: prefErr.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
