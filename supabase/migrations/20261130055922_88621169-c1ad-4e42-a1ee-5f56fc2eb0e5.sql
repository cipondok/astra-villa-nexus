CREATE OR REPLACE FUNCTION private.guard_selected_account_fields()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE allowed_fields text[];
BEGIN
  IF auth.role() = 'service_role' OR EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND is_active = true AND role IN ('admin','super_admin')
  ) THEN RETURN NEW; END IF;

  IF TG_TABLE_NAME = 'affiliates' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.status := 'pending'; NEW.commission_rate := 5.00;
      NEW.total_referrals := 0; NEW.total_earnings := 0; NEW.pending_earnings := 0; NEW.paid_earnings := 0;
      NEW.approved_at := NULL; NEW.approved_by := NULL;
      RETURN NEW;
    END IF;
    allowed_fields := ARRAY['bank_name','bank_account_number','bank_account_name','updated_at'];
  ELSIF TG_TABLE_NAME = 'b2b_clients' THEN
    allowed_fields := ARRAY['company_name','contact_name','contact_email','contact_phone','company_address','tax_id','website_url','logo_url','updated_at'];
  ELSIF TG_TABLE_NAME = 'kyc_verifications' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.status := 'pending'; NEW.provider := 'internal'; NEW.provider_reference_id := NULL; NEW.provider_response := '{}'::jsonb;
      NEW.reviewed_by := NULL; NEW.reviewed_at := NULL; NEW.rejection_reason := NULL;
      NEW.liveness_score := NULL; NEW.liveness_passed := false; NEW.face_match_score := NULL; NEW.face_match_passed := false;
      NEW.extracted_data := '{}'::jsonb;
      RETURN NEW;
    END IF;
    IF OLD.status <> 'pending' THEN RAISE EXCEPTION 'Verification decisions require authorized review' USING ERRCODE = '42501'; END IF;
    allowed_fields := ARRAY['document_type','document_number','document_expiry','document_image_url','selfie_image_url','updated_at'];
  ELSIF TG_TABLE_NAME = 'rental_bookings' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.payment_status := 'pending'; NEW.deposit_status := 'pending'; NEW.booking_status := 'pending';
      SELECT p.agent_id INTO NEW.agent_id FROM public.properties p WHERE p.id = NEW.property_id;
      RETURN NEW;
    END IF;
    IF NEW.booking_status IS DISTINCT FROM OLD.booking_status AND NEW.booking_status <> 'cancelled' THEN
      RAISE EXCEPTION 'Booking confirmation requires authorized processing' USING ERRCODE = '42501';
    END IF;
    allowed_fields := ARRAY['contact_method','contact_details','special_requests','booking_status','cancelled_at','cancellation_reason','cancellation_id','updated_at'];
  ELSE RAISE EXCEPTION 'Unsupported protected table'; END IF;

  IF (to_jsonb(NEW) - allowed_fields) IS DISTINCT FROM (to_jsonb(OLD) - allowed_fields) THEN
    RAISE EXCEPTION 'Protected fields require authorized processing' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.guard_selected_account_fields() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER guard_selected_affiliate_fields BEFORE INSERT OR UPDATE ON public.affiliates FOR EACH ROW EXECUTE FUNCTION private.guard_selected_account_fields();
CREATE TRIGGER guard_selected_b2b_fields BEFORE UPDATE ON public.b2b_clients FOR EACH ROW EXECUTE FUNCTION private.guard_selected_account_fields();
CREATE TRIGGER guard_selected_kyc_fields BEFORE INSERT OR UPDATE ON public.kyc_verifications FOR EACH ROW EXECUTE FUNCTION private.guard_selected_account_fields();
CREATE TRIGGER guard_selected_rental_fields BEFORE INSERT OR UPDATE ON public.rental_bookings FOR EACH ROW EXECUTE FUNCTION private.guard_selected_account_fields();

DROP POLICY "Service role can update verifications" ON public.kyc_verifications;
CREATE POLICY "Active administrators review verifications" ON public.kyc_verifications FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND is_active=true AND role IN ('admin','super_admin')))
WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND is_active=true AND role IN ('admin','super_admin')));

CREATE OR REPLACE FUNCTION public.can_access_survey_booking_details(booking_row public.property_survey_bookings)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE current_user_id uuid := auth.uid(); property_owner_id uuid; property_agent_id uuid;
BEGIN
  IF current_user_id IS NULL THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=current_user_id AND is_active=true AND role IN ('admin','super_admin','customer_service')) THEN RETURN true; END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id=current_user_id AND email=booking_row.customer_email) THEN RETURN true; END IF;
  SELECT owner_id,agent_id INTO property_owner_id,property_agent_id FROM public.properties WHERE id=booking_row.property_id;
  IF current_user_id=property_owner_id THEN RETURN true; END IF;
  RETURN current_user_id=property_agent_id AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=current_user_id AND role='agent' AND is_active=true);
END;
$$;
REVOKE ALL ON FUNCTION public.can_access_survey_booking_details(public.property_survey_bookings) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_access_survey_booking_details(public.property_survey_bookings) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.compute_price_predictions(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.compute_price_predictions(integer) TO service_role;
REVOKE EXECUTE ON FUNCTION public.compute_portfolio_snapshots() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.compute_portfolio_snapshots() TO service_role;
REVOKE EXECUTE ON FUNCTION public.generate_exit_advisories() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.generate_exit_advisories() TO service_role;