import { NextResponse, after, type NextRequest } from 'next/server';
import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { AIServiceError, generateStructuredJSON } from '@/lib/ai/client';
import {
  buildInterviewReportPrompt,
  buildInterviewStartPrompt,
  buildInterviewTurnPrompt
} from '@/lib/ai/prompts';
import {
  interviewReportOutputSchema,
  interviewStartOutputSchema,
  interviewTurnOutputSchema
} from '@/lib/ai/schemas';
import { dispatchAutomationEvent } from '@/services/automation.service';

const startSchema = z.object({
  action: z.literal('start'),
  jobPosition: z.string().min(2).max(160),
  interviewType: z.enum(['hr', 'technical', 'behavioral', 'situational', 'general']),
  difficulty: z.enum(['entry', 'mid', 'senior', 'lead']),
  language: z.enum(['en', 'id']).default('en'),
  targetQuestionCount: z.number().int().min(3).max(10).default(5),
  resumeVersionId: z.string().uuid().optional().nullable()
});

const answerSchema = z.object({
  action: z.literal('answer'),
  sessionId: z.string().uuid(),
  questionId: z.string().uuid(),
  answerText: z.string().min(5).max(5000)
});

const finishSchema = z.object({
  action: z.literal('finish'),
  sessionId: z.string().uuid()
});

const requestSchema = z.discriminatedUnion('action', [startSchema, answerSchema, finishSchema]);

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ sessions: [] });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const sessionId = request.nextUrl.searchParams.get('sessionId');
  if (sessionId) {
    const [{ data: session }, { data: questions }, { data: answers }, { data: report }] =
      await Promise.all([
        supabase
          .from('interview_sessions')
          .select('*')
          .eq('id', sessionId)
          .eq('user_id', user.id)
          .single(),
        supabase
          .from('interview_questions')
          .select('*')
          .eq('session_id', sessionId)
          .eq('user_id', user.id)
          .order('sequence_no', { ascending: true }),
        supabase
          .from('interview_answers')
          .select('*')
          .eq('session_id', sessionId)
          .eq('user_id', user.id)
          .order('answered_at', { ascending: true }),
        supabase
          .from('interview_reports')
          .select('*')
          .eq('session_id', sessionId)
          .eq('user_id', user.id)
          .maybeSingle()
      ]);

    if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    return NextResponse.json({
      session,
      questions: questions ?? [],
      answers: answers ?? [],
      report: report ?? null
    });
  }

  const { data: sessions } = await supabase
    .from('interview_sessions')
    .select('*, interview_reports(overall_score)')
    .eq('user_id', user.id)
    .order('started_at', { ascending: false })
    .limit(20);

  return NextResponse.json({ sessions: sessions ?? [] });
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }
  const { supabase, user, error } = await requireAuthenticatedUser();
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid interview request.', details: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    if (parsed.data.action === 'start') {
      let resumeSummary: string | undefined;
      if (parsed.data.resumeVersionId) {
        const { data: ver } = await supabase
          .from('resume_versions')
          .select('raw_text')
          .eq('id', parsed.data.resumeVersionId)
          .eq('user_id', user.id)
          .maybeSingle();
        resumeSummary = ver?.raw_text?.slice(0, 2500);
      }

      const startAi = await generateStructuredJSON({
        supabase,
        userId: user.id,
        module: 'interview_start',
        prompt: buildInterviewStartPrompt({
          jobPosition: parsed.data.jobPosition,
          interviewType: parsed.data.interviewType,
          difficulty: parsed.data.difficulty,
          language: parsed.data.language,
          resumeSummary
        }),
        schema: interviewStartOutputSchema,
        temperature: 0.4
      });

      const { data: session, error: sessErr } = await supabase
        .from('interview_sessions')
        .insert({
          user_id: user.id,
          resume_version_id: parsed.data.resumeVersionId ?? null,
          job_position: parsed.data.jobPosition,
          interview_type: parsed.data.interviewType,
          difficulty: parsed.data.difficulty,
          language: parsed.data.language,
          target_question_count: parsed.data.targetQuestionCount,
          current_question_index: 1,
          introduction: startAi.introduction,
          status: 'in_progress'
        })
        .select('*')
        .single();

      if (sessErr || !session) {
        return NextResponse.json({ error: sessErr?.message ?? 'Could not create session.' }, { status: 500 });
      }

      const { data: question } = await supabase
        .from('interview_questions')
        .insert({
          session_id: session.id,
          user_id: user.id,
          sequence_no: 1,
          question_text: startAi.firstQuestion,
          question_category: startAi.questionCategory,
          is_followup: false
        })
        .select('*')
        .single();

      return NextResponse.json(
        { session, questions: question ? [question] : [], answers: [], report: null },
        { status: 201 }
      );
    }

    if (parsed.data.action === 'answer') {
      const { sessionId, questionId, answerText } = parsed.data;
      const [{ data: session }, { data: questions }, { data: existingAnswers }] =
        await Promise.all([
          supabase
            .from('interview_sessions')
            .select('*')
            .eq('id', sessionId)
            .eq('user_id', user.id)
            .single(),
          supabase
            .from('interview_questions')
            .select('*')
            .eq('session_id', sessionId)
            .eq('user_id', user.id)
            .order('sequence_no', { ascending: true }),
          supabase
            .from('interview_answers')
            .select('*')
            .eq('session_id', sessionId)
            .eq('user_id', user.id)
        ]);

      if (!session) return NextResponse.json({ error: 'Session not found.' }, { status: 404 });
      const currentQ = (questions ?? []).find((q) => q.id === questionId);
      if (!currentQ) return NextResponse.json({ error: 'Question not found.' }, { status: 404 });

      const answerMap = new Map((existingAnswers ?? []).map((a) => [a.question_id, a.answer_text]));
      const transcript = (questions ?? [])
        .filter((q) => answerMap.has(q.id))
        .map((q) => ({ question: q.question_text, answer: answerMap.get(q.id) ?? '' }));

      const evalAi = await generateStructuredJSON({
        supabase,
        userId: user.id,
        module: 'interview_turn',
        prompt: buildInterviewTurnPrompt({
          jobPosition: session.job_position,
          interviewType: session.interview_type,
          difficulty: session.difficulty,
          language: session.language,
          currentIndex: currentQ.sequence_no,
          targetCount: session.target_question_count,
          transcript,
          latestQuestion: currentQ.question_text,
          latestAnswer: answerText
        }),
        schema: interviewTurnOutputSchema,
        temperature: 0.3
      });

      const { data: savedAnswer, error: ansErr } = await supabase
        .from('interview_answers')
        .insert({
          question_id: currentQ.id,
          session_id: session.id,
          user_id: user.id,
          answer_text: answerText,
          scores: evalAi.scores,
          feedback: evalAi.feedback,
          strengths: evalAi.strengths,
          improvements: evalAi.improvements,
          suggested_answer: evalAi.suggestedAnswer
        })
        .select('*')
        .single();

      if (ansErr) {
        return NextResponse.json({ error: ansErr.message }, { status: 500 });
      }

      let nextQuestionRow = null;
      const hasMore = currentQ.sequence_no < session.target_question_count && evalAi.nextQuestion;

      if (hasMore && evalAi.nextQuestion) {
        const nextSeq = currentQ.sequence_no + 1;
        const { data: nq } = await supabase
          .from('interview_questions')
          .insert({
            session_id: session.id,
            user_id: user.id,
            sequence_no: nextSeq,
            question_text: evalAi.nextQuestion,
            question_category: evalAi.nextQuestionCategory,
            is_followup: evalAi.isFollowup
          })
          .select('*')
          .single();
        nextQuestionRow = nq;

        await supabase
          .from('interview_sessions')
          .update({ current_question_index: nextSeq })
          .eq('id', session.id)
          .eq('user_id', user.id);
      }

      return NextResponse.json({
        answer: savedAnswer,
        nextQuestion: nextQuestionRow,
        readyToFinish: !hasMore
      });
    }

    // action === 'finish'
    const { sessionId } = parsed.data;
    const [{ data: session }, { data: questions }, { data: answers }] = await Promise.all([
      supabase
        .from('interview_sessions')
        .select('*')
        .eq('id', sessionId)
        .eq('user_id', user.id)
        .single(),
      supabase
        .from('interview_questions')
        .select('*')
        .eq('session_id', sessionId)
        .eq('user_id', user.id)
        .order('sequence_no', { ascending: true }),
      supabase
        .from('interview_answers')
        .select('*')
        .eq('session_id', sessionId)
        .eq('user_id', user.id)
    ]);

    if (!session) return NextResponse.json({ error: 'Session not found.' }, { status: 404 });
    if (!answers || answers.length === 0) {
      return NextResponse.json({ error: 'Answer at least one question before finishing.' }, { status: 400 });
    }

    const answerByQ = new Map(answers.map((a) => [a.question_id, a]));
    const qaHistory = (questions ?? [])
      .filter((q) => answerByQ.has(q.id))
      .map((q) => {
        const ans = answerByQ.get(q.id)!;
        return {
          question: q.question_text,
          answer: ans.answer_text,
          scores: ans.scores as Record<string, number>
        };
      });

    const reportAi = await generateStructuredJSON({
      supabase,
      userId: user.id,
      module: 'interview_report',
      prompt: buildInterviewReportPrompt({
        jobPosition: session.job_position,
        interviewType: session.interview_type,
        difficulty: session.difficulty,
        language: session.language,
        qaHistory
      }),
      schema: interviewReportOutputSchema
    });

    const { data: reportRow, error: repErr } = await supabase
      .from('interview_reports')
      .upsert(
        {
          session_id: session.id,
          user_id: user.id,
          overall_score: reportAi.overallScore,
          criteria_scores: reportAi.criteriaScores,
          summary: reportAi.summary,
          strengths: reportAi.strengths,
          weaknesses: reportAi.weaknesses,
          study_topics: reportAi.studyTopics
        },
        { onConflict: 'session_id' }
      )
      .select('*')
      .single();

    if (repErr || !reportRow) {
      return NextResponse.json({ error: repErr?.message ?? 'Report save failed.' }, { status: 500 });
    }

    await supabase
      .from('interview_sessions')
      .update({ status: 'completed', completed_at: new Date().toISOString() })
      .eq('id', session.id)
      .eq('user_id', user.id);

    after(async () => {
      await dispatchAutomationEvent({
        supabase,
        userId: user.id,
        triggerEvent: 'interview.completed',
        actionType: 'offer_interview_report',
        entityId: session.id,
        language: session.language
      });
    });

    return NextResponse.json({ report: reportRow });
  } catch (err) {
    if (err instanceof AIServiceError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    const msg = err instanceof Error ? err.message : 'Interview request failed.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
