CREATE OR REPLACE FUNCTION private.guard_ai_writing_membership()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.role() = 'service_role' OR EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND is_active=true AND role IN ('admin','super_admin')
  ) THEN RETURN NEW; END IF;
  IF TG_OP='UPDATE' AND NEW.user_level_id IS DISTINCT FROM OLD.user_level_id THEN
    RAISE EXCEPTION 'Membership changes require authorized processing' USING ERRCODE='42501';
  END IF;
  IF TG_OP='INSERT' AND auth.role()='authenticated' AND NEW.user_level_id IS NOT NULL THEN
    RAISE EXCEPTION 'Membership assignment requires authorized processing' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.guard_ai_writing_membership() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guard_ai_writing_membership BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION private.guard_ai_writing_membership();