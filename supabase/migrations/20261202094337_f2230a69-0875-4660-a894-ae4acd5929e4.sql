ALTER TABLE public.rental_bookings ADD COLUMN IF NOT EXISTS rental_period text, ADD COLUMN IF NOT EXISTS rental_duration integer, ADD COLUMN IF NOT EXISTS confirmed_at timestamptz;
CREATE INDEX IF NOT EXISTS rental_booking_availability_idx ON public.rental_bookings(property_id,check_in_date,check_out_date) WHERE booking_status IN ('confirmed','completed');
CREATE OR REPLACE FUNCTION private.can_manage_rental(_property_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$ SELECT EXISTS (SELECT 1 FROM public.properties p WHERE p.id=_property_id AND p.owner_id=auth.uid() AND public.has_listing_role(auth.uid())); $$;
REVOKE ALL ON FUNCTION private.can_manage_rental(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.can_manage_rental(uuid) TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.rental_bookings TO authenticated;
GRANT ALL ON public.rental_bookings TO service_role;
REVOKE DELETE ON public.rental_bookings FROM authenticated,anon;
CREATE POLICY rental_owners_read ON public.rental_bookings FOR SELECT TO authenticated USING (private.can_manage_rental(property_id));
CREATE POLICY rental_owners_update ON public.rental_bookings FOR UPDATE TO authenticated USING (private.can_manage_rental(property_id)) WITH CHECK (private.can_manage_rental(property_id));
CREATE OR REPLACE FUNCTION public.check_rental_availability(_property_ids uuid[],_start date,_end date) RETURNS TABLE(property_id uuid,available boolean) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF cardinality(_property_ids)>50 OR _start IS NULL OR _end IS NULL OR _end<=_start OR _start<CURRENT_DATE THEN RAISE EXCEPTION 'Invalid rental dates or batch size'; END IF;
 RETURN QUERY SELECT p.id, NOT EXISTS (SELECT 1 FROM public.rental_bookings b WHERE b.property_id=p.id AND b.booking_status IN ('confirmed','completed') AND b.check_in_date<_end AND b.check_out_date>_start) AND (_end-_start)>=COALESCE(p.minimum_rental_days,1)
 FROM public.properties p WHERE p.id=ANY(_property_ids) AND p.listing_type='rent' AND p.approval_status='approved' AND p.status IN ('active','published') AND p.is_demo=false AND p.owner_id IS NOT NULL;
END; $$;
REVOKE ALL ON FUNCTION public.check_rental_availability(uuid[],date,date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_rental_availability(uuid[],date,date) TO anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION private.guard_rental_booking() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE p public.properties%ROWTYPE; privileged boolean; owner_access boolean; months integer; allowed_fields text[];
BEGIN
 privileged := auth.role()='service_role' OR private.is_listing_admin();
 IF TG_OP='DELETE' THEN
  IF NOT privileged THEN RAISE EXCEPTION 'Cancel bookings instead of deleting them' USING ERRCODE='42501'; END IF;
  RETURN OLD;
 END IF;
 SELECT * INTO p FROM public.properties WHERE id=NEW.property_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Rental listing not found'; END IF;
 owner_access := p.owner_id=auth.uid() AND public.has_listing_role(auth.uid());
 IF TG_OP='INSERT' THEN
  IF NOT privileged AND (auth.uid() IS NULL OR NEW.customer_id IS DISTINCT FROM auth.uid() OR NEW.customer_id=p.owner_id) THEN RAISE EXCEPTION 'Sign in as the renter to request a booking' USING ERRCODE='42501'; END IF;
  IF NOT privileged THEN NEW.booking_status:='pending'; NEW.payment_status:='pending'; NEW.deposit_status:='pending'; NEW.confirmed_at:=NULL; END IF;
  NEW.agent_id:=p.agent_id;
 ELSE
  IF NOT privileged THEN
   IF NOT COALESCE(owner_access,false) AND NEW.customer_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'Not authorized for this booking' USING ERRCODE='42501'; END IF;
   allowed_fields:=ARRAY['contact_method','contact_details','special_requests','booking_status','cancelled_at','cancellation_reason','updated_at','confirmed_at'];
   IF (to_jsonb(NEW)-allowed_fields) IS DISTINCT FROM (to_jsonb(OLD)-allowed_fields) THEN RAISE EXCEPTION 'Booking dates, identity and payment records are protected' USING ERRCODE='42501'; END IF;
   IF NEW.confirmed_at IS DISTINCT FROM OLD.confirmed_at THEN RAISE EXCEPTION 'Confirmation time is set by the server' USING ERRCODE='42501'; END IF;
  END IF;
  IF NEW.booking_status IS DISTINCT FROM OLD.booking_status THEN
   IF NOT privileged AND NOT ((OLD.booking_status='pending' AND NEW.booking_status IN ('confirmed','cancelled')) OR (OLD.booking_status='confirmed' AND NEW.booking_status IN ('cancelled','completed'))) THEN RAISE EXCEPTION 'Invalid booking status transition'; END IF;
   IF NEW.booking_status IN ('confirmed','completed') AND NOT privileged AND NOT COALESCE(owner_access,false) THEN RAISE EXCEPTION 'Only the listing owner can confirm a booking' USING ERRCODE='42501'; END IF;
   IF NEW.booking_status='completed' AND NEW.check_out_date>CURRENT_DATE THEN RAISE EXCEPTION 'The rental has not ended'; END IF;
   IF NEW.booking_status='confirmed' THEN NEW.confirmed_at:=now(); END IF;
   IF NEW.booking_status='cancelled' THEN NEW.cancelled_at:=now(); END IF;
  END IF;
 END IF;
 IF TG_OP='INSERT' OR (NEW.booking_status='confirmed' AND OLD.booking_status IS DISTINCT FROM 'confirmed') THEN
  IF p.listing_type<>'rent' OR p.approval_status IS DISTINCT FROM 'approved' OR p.status NOT IN ('active','published') OR p.is_demo IS DISTINCT FROM false OR p.owner_id IS NULL THEN RAISE EXCEPTION 'Only live, approved, genuine rentals can be booked'; END IF;
  IF NEW.check_in_date<CURRENT_DATE THEN RAISE EXCEPTION 'Rental start cannot be in the past'; END IF;
 END IF;
 IF NEW.rental_period IS NOT NULL THEN
  IF NEW.rental_period NOT IN ('monthly','yearly') OR NEW.rental_duration IS NULL OR NEW.rental_duration<1 THEN RAISE EXCEPTION 'Enter a positive monthly or yearly duration'; END IF;
  months:=NEW.rental_duration * CASE WHEN NEW.rental_period='yearly' THEN 12 ELSE 1 END;
  IF TG_OP='INSERT' THEN
   NEW.check_out_date:=(NEW.check_in_date + make_interval(months=>months))::date;
   IF p.rental_periods IS NOT NULL AND cardinality(p.rental_periods)>0 AND NOT (NEW.rental_period=ANY(p.rental_periods)) THEN RAISE EXCEPTION 'This rental term is not offered by the owner'; END IF;
   NEW.base_price:=COALESCE(p.price,p.price_idr); NEW.total_amount:=NEW.base_price * months;
   NEW.deposit_amount:=0; NEW.additional_fees:='{}'::jsonb;
  END IF;
 END IF;
 IF NEW.check_out_date<=NEW.check_in_date THEN RAISE EXCEPTION 'Rental end must be after its start'; END IF;
 NEW.total_days:=NEW.check_out_date-NEW.check_in_date;
 IF TG_OP='INSERT' AND (NEW.total_days<COALESCE(p.minimum_rental_days,1) OR NEW.terms_accepted IS DISTINCT FROM true) THEN RAISE EXCEPTION 'Minimum rental duration and terms acceptance are required'; END IF;
 IF TG_OP='INSERT' OR NEW.booking_status IN ('confirmed','completed') THEN
  IF EXISTS(SELECT 1 FROM public.rental_bookings b WHERE b.property_id=NEW.property_id AND b.id<>NEW.id AND b.booking_status IN ('confirmed','completed') AND b.check_in_date<NEW.check_out_date AND b.check_out_date>NEW.check_in_date) THEN RAISE EXCEPTION 'Requested dates overlap an existing confirmed booking' USING ERRCODE='23P01'; END IF;
 END IF;
 NEW.updated_at:=now();
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION private.guard_rental_booking() FROM PUBLIC;
DROP TRIGGER IF EXISTS guard_selected_rental_fields ON public.rental_bookings;
CREATE TRIGGER guard_rental_booking BEFORE INSERT OR UPDATE OR DELETE ON public.rental_bookings FOR EACH ROW EXECUTE FUNCTION private.guard_rental_booking();