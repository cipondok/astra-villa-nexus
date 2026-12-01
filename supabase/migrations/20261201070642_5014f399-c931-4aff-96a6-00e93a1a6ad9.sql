-- Survey bookings: match only the caller's confirmed sign-in email
CREATE OR REPLACE FUNCTION public.can_access_survey_booking_details(booking_row property_survey_bookings)
 RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE current_user_id uuid := auth.uid(); property_owner_id uuid; property_agent_id uuid;
BEGIN
  IF current_user_id IS NULL THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=current_user_id AND is_active=true AND role IN ('admin','super_admin','customer_service')) THEN RETURN true; END IF;
  IF booking_row.customer_email IS NOT NULL AND EXISTS (
    SELECT 1 FROM auth.users u WHERE u.id=current_user_id AND u.email_confirmed_at IS NOT NULL
      AND lower(u.email)=lower(booking_row.customer_email)) THEN RETURN true; END IF;
  SELECT owner_id,agent_id INTO property_owner_id,property_agent_id FROM public.properties WHERE id=booking_row.property_id;
  IF current_user_id=property_owner_id THEN RETURN true; END IF;
  RETURN current_user_id=property_agent_id AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=current_user_id AND role='agent' AND is_active=true);
END;
$function$;

-- Payout balance: only your own unless admin / server
CREATE OR REPLACE FUNCTION public.get_available_payout_balance(p_user_id uuid)
 RETURNS numeric LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE available_balance NUMERIC := 0;
BEGIN
  IF auth.role() <> 'service_role' AND (auth.uid() IS NULL OR (p_user_id <> auth.uid() AND NOT EXISTS (
       SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND is_active=true AND role IN ('admin','super_admin')))) THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;
  SELECT COALESCE(SUM(amount), 0) INTO available_balance FROM public.payout_transactions
  WHERE user_id = p_user_id AND status = 'earned';
  RETURN available_balance;
END;
$function$;

-- Verification rows: non-admin writes always land as pending, with no verifier
CREATE SCHEMA IF NOT EXISTS private;
CREATE OR REPLACE FUNCTION private.guard_self_verification()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
BEGIN
  IF auth.role() = 'service_role' OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND is_active=true AND role IN ('admin','super_admin')) THEN
    RETURN NEW;
  END IF;
  IF TG_TABLE_NAME = 'tenant_verifications' THEN
    NEW.status := 'pending';
  ELSE
    NEW.verification_status := 'pending';
  END IF;
  NEW.verified_at := NULL;
  NEW.verified_by := NULL;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION private.guard_self_verification() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_tenant_verification ON public.tenant_verifications;
CREATE TRIGGER guard_tenant_verification BEFORE INSERT OR UPDATE ON public.tenant_verifications
  FOR EACH ROW EXECUTE FUNCTION private.guard_self_verification();
DROP TRIGGER IF EXISTS guard_vendor_document_verification ON public.vendor_document_verifications;
CREATE TRIGGER guard_vendor_document_verification BEFORE INSERT OR UPDATE ON public.vendor_document_verifications
  FOR EACH ROW EXECUTE FUNCTION private.guard_self_verification();