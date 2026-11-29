import type { SupabaseClient } from '@supabase/supabase-js';
import { generateStructuredJSON } from '@/lib/ai/client';
import { buildResumeAnalysisPrompt } from '@/lib/ai/prompts';
import { resumeAnalysisOutputSchema } from '@/lib/ai/schemas';
import type { AppLanguage, ResumeAnalysisRow } from '@/types/database';

export async function analyzeResumeVersion(params: {
  supabase: SupabaseClient;
  userId: string;
  resumeVersionId: string;
  language: AppLanguage;
}): Promise<ResumeAnalysisRow> {
  const { supabase, userId, resumeVersionId, language } = params;

  const { data: version, error: verErr } = await supabase
    .from('resume_versions')
    .select('id, resume_id, raw_text')
    .eq('id', resumeVersionId)
    .eq('user_id', userId)
    .single();

  if (verErr || !version) {
    throw new Error('Resume version not found.');
  }
  if (!version.raw_text || version.raw_text.trim().length < 40) {
    throw new Error('Resume version has insufficient text to analyze.');
  }

  const aiResult = await generateStructuredJSON({
    supabase,
    userId,
    module: 'resume_analyzer',
    prompt: buildResumeAnalysisPrompt(version.raw_text, language),
    schema: resumeAnalysisOutputSchema
  });

  // Persist structured parsed_data onto resume_versions
  await supabase
    .from('resume_versions')
    .update({ parsed_data: aiResult.parsedResume })
    .eq('id', version.id)
    .eq('user_id', userId);

  // Sync normalized resume_skills (replace prior extracted skills for this version)
  await supabase
    .from('resume_skills')
    .delete()
    .eq('resume_version_id', version.id)
    .eq('user_id', userId);

  const skillRows = [
    ...aiResult.parsedResume.technicalSkills.map((s) => ({
      user_id: userId,
      resume_version_id: version.id,
      name: s.trim(),
      normalized_name: s.trim().toLowerCase(),
      category: 'technical' as const
    })),
    ...aiResult.parsedResume.softSkills.map((s) => ({
      user_id: userId,
      resume_version_id: version.id,
      name: s.trim(),
      normalized_name: s.trim().toLowerCase(),
      category: 'soft' as const
    })),
    ...aiResult.parsedResume.languages.map((s) => ({
      user_id: userId,
      resume_version_id: version.id,
      name: s.trim(),
      normalized_name: s.trim().toLowerCase(),
      category: 'language' as const
    }))
  ].filter((r) => r.name.length > 0);

  if (skillRows.length > 0) {
    await supabase.from('resume_skills').insert(skillRows);
  }

  const { data: savedAnalysis, error: saveErr } = await supabase
    .from('resume_analyses')
    .insert({
      user_id: userId,
      resume_version_id: version.id,
      language,
      overall_score: aiResult.overallScore,
      clarity_score: aiResult.clarityScore,
      structure_score: aiResult.structureScore,
      keyword_score: aiResult.keywordScore,
      section_assessments: aiResult.sectionAssessments,
      strengths: aiResult.strengths,
      weaknesses: aiResult.weaknesses,
      weak_bullets: aiResult.weakBullets,
      missing_info: aiResult.missingInfo,
      recommendations: aiResult.recommendations
    })
    .select('*')
    .single();

  if (saveErr || !savedAnalysis) {
    throw new Error(saveErr?.message ?? 'Failed to save resume analysis.');
  }

  return savedAnalysis as ResumeAnalysisRow;
}
