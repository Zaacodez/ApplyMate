-- ApplyMate Auth Auto-Provisioning Trigger & Transactional Status RPC
-- Migration 0004: Safe user bootstrap and audited status transitions

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lang text := COALESCE(NEW.raw_user_meta_data ->> 'language', 'en');
BEGIN
  IF v_lang NOT IN ('en', 'id') THEN
    v_lang := 'en';
  END IF;

  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_preferences (user_id, language)
  VALUES (NEW.id, v_lang)
  ON CONFLICT (user_id) DO NOTHING;

  -- Provision the 6 default smart automation rules
  INSERT INTO public.automation_rules (user_id, trigger_event, action_type, is_enabled)
  VALUES
    (NEW.id, 'resume.uploaded', 'run_resume_analysis', true),
    (NEW.id, 'job_description.saved', 'offer_job_match', true),
    (NEW.id, 'application.created', 'init_application_history', true),
    (NEW.id, 'interview.scheduled', 'create_interview_reminder', true),
    (NEW.id, 'interview.completed', 'offer_interview_report', true),
    (NEW.id, 'application.rejected', 'offer_rejection_review', true)
  ON CONFLICT (user_id, trigger_event, action_type) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Transactional status transition helper for Job Application Tracker
CREATE OR REPLACE FUNCTION public.transition_application_status(
  p_application_id uuid,
  p_to_status text,
  p_note text DEFAULT '',
  p_position_order integer DEFAULT NULL
)
RETURNS public.job_applications
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_existing public.job_applications;
  v_updated public.job_applications;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO v_existing
  FROM public.job_applications
  WHERE id = p_application_id AND user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found';
  END IF;

  UPDATE public.job_applications
  SET
    status = p_to_status,
    position_order = COALESCE(p_position_order, position_order),
    applied_at = CASE
      WHEN p_to_status = 'applied' AND applied_at IS NULL THEN current_date
      ELSE applied_at
    END
  WHERE id = p_application_id AND user_id = v_uid
  RETURNING * INTO v_updated;

  IF v_existing.status IS DISTINCT FROM p_to_status THEN
    INSERT INTO public.application_status_history (
      application_id, user_id, from_status, to_status, note
    )
    VALUES (
      p_application_id, v_uid, v_existing.status, p_to_status, COALESCE(p_note, '')
    );
  END IF;

  RETURN v_updated;
END;
$$;
