-- Run through the migration tool. All fixture writes roll back inside a subtransaction.
DO $$
DECLARE
  owner_user uuid; renter_user uuid; listing uuid:=gen_random_uuid();
  first_booking uuid:=gen_random_uuid(); competing_booking uuid:=gen_random_uuid();
  adjacent_booking uuid:=gen_random_uuid(); yearly_booking uuid:=gen_random_uuid();
  before_claims text:=current_setting('request.jwt.claims',true);
BEGIN
  SELECT p.id INTO owner_user FROM public.profiles p JOIN public.user_roles r ON r.user_id=p.id
    WHERE r.is_active=true AND r.role IN ('property_owner','agent','developer','admin','super_admin') LIMIT 1;
  SELECT id INTO renter_user FROM public.profiles WHERE id<>owner_user LIMIT 1;
  IF owner_user IS NULL OR renter_user IS NULL THEN RAISE EXCEPTION 'Rental regression requires two profile fixtures'; END IF;
  BEGIN
    PERFORM set_config('request.jwt.claims',json_build_object('role','service_role')::text,true);
    INSERT INTO public.properties(id,title,listing_type,price,price_idr,owner_id,approval_status,status,is_demo,rental_periods,minimum_rental_days)
      VALUES(listing,'Rental availability regression fixture','rent',3000000,3000000,owner_user,'approved','published',false,ARRAY['monthly','yearly'],1);
    PERFORM set_config('request.jwt.claims',json_build_object('role','authenticated','sub',renter_user)::text,true);
    INSERT INTO public.rental_bookings(id,property_id,customer_id,check_in_date,check_out_date,total_days,base_price,total_amount,rental_period,rental_duration,terms_accepted,booking_status,payment_status)
      VALUES(first_booking,listing,renter_user,'2032-01-31','2032-02-01',1,1,1,'monthly',1,true,'confirmed','paid');
    IF NOT EXISTS(SELECT 1 FROM public.rental_bookings WHERE id=first_booking AND check_out_date='2032-02-29' AND total_days=29 AND total_amount=3000000 AND booking_status='pending' AND payment_status='pending' AND confirmed_at IS NULL) THEN
      RAISE EXCEPTION 'Monthly end date/estimate or forged confirmation/payment regression';
    END IF;
    INSERT INTO public.rental_bookings(id,property_id,customer_id,check_in_date,check_out_date,total_days,base_price,total_amount,rental_period,rental_duration,terms_accepted)
      VALUES(competing_booking,listing,renter_user,'2032-02-01','2032-03-01',29,1,1,'monthly',1,true);
    IF NOT EXISTS(SELECT 1 FROM public.check_rental_availability(ARRAY[listing],'2032-02-01','2032-03-01') WHERE available=true) THEN RAISE EXCEPTION 'Pending requests must not block inventory'; END IF;
    BEGIN
      UPDATE public.rental_bookings SET booking_status='confirmed' WHERE id=first_booking;
      RAISE EXCEPTION 'Renter self-confirmation allowed';
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
    PERFORM set_config('request.jwt.claims',json_build_object('role','authenticated','sub',owner_user)::text,true);
    UPDATE public.rental_bookings SET booking_status='confirmed' WHERE id=first_booking;
    IF NOT EXISTS(SELECT 1 FROM public.rental_bookings WHERE id=first_booking AND confirmed_at IS NOT NULL AND booking_status='confirmed') THEN RAISE EXCEPTION 'Owner confirmation failed'; END IF;
    BEGIN
      UPDATE public.rental_bookings SET booking_status='confirmed' WHERE id=competing_booking;
      RAISE EXCEPTION 'Overlapping owner confirmation allowed';
    EXCEPTION WHEN exclusion_violation THEN NULL; END;
    IF NOT EXISTS(SELECT 1 FROM public.check_rental_availability(ARRAY[listing],'2032-02-01','2032-03-01') WHERE available=false) THEN RAISE EXCEPTION 'Confirmed stay missing from availability'; END IF;
    IF NOT EXISTS(SELECT 1 FROM public.check_rental_availability(ARRAY[listing],'2032-02-29','2032-03-29') WHERE available=true) THEN RAISE EXCEPTION 'Checkout-day arrival incorrectly blocked'; END IF;
    BEGIN
      UPDATE public.rental_bookings SET payment_status='paid' WHERE id=first_booking;
      RAISE EXCEPTION 'Owner self-payment allowed';
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
    PERFORM set_config('request.jwt.claims',json_build_object('role','authenticated','sub',renter_user)::text,true);
    INSERT INTO public.rental_bookings(id,property_id,customer_id,check_in_date,check_out_date,total_days,base_price,total_amount,rental_period,rental_duration,terms_accepted)
      VALUES(adjacent_booking,listing,renter_user,'2032-02-29','2032-03-01',1,1,1,'monthly',1,true);
    INSERT INTO public.rental_bookings(id,property_id,customer_id,check_in_date,check_out_date,total_days,base_price,total_amount,rental_period,rental_duration,terms_accepted)
      VALUES(yearly_booking,listing,renter_user,'2036-02-29','2036-03-01',1,1,1,'yearly',1,true);
    IF NOT EXISTS(SELECT 1 FROM public.rental_bookings WHERE id=yearly_booking AND check_out_date='2037-02-28' AND total_amount=36000000 AND total_days=365) THEN RAISE EXCEPTION 'Yearly leap-day date/estimate regression'; END IF;
    BEGIN
      INSERT INTO public.rental_bookings(property_id,customer_id,check_in_date,check_out_date,total_days,base_price,total_amount,rental_period,rental_duration,terms_accepted)
        VALUES(listing,renter_user,'2032-02-15','2032-03-15',29,1,1,'monthly',1,true);
      RAISE EXCEPTION 'Conflicting new request allowed';
    EXCEPTION WHEN exclusion_violation THEN NULL; END;
    PERFORM set_config('request.jwt.claims',json_build_object('role','authenticated','sub',owner_user)::text,true);
    UPDATE public.rental_bookings SET booking_status='cancelled' WHERE id=first_booking;
    IF NOT EXISTS(SELECT 1 FROM public.check_rental_availability(ARRAY[listing],'2032-02-01','2032-03-01') WHERE available=true) THEN RAISE EXCEPTION 'Cancellation did not release inventory'; END IF;
    UPDATE public.rental_bookings SET booking_status='confirmed' WHERE id=competing_booking;
    IF NOT EXISTS(SELECT 1 FROM public.rental_bookings WHERE id=competing_booking AND booking_status='confirmed' AND confirmed_at IS NOT NULL) THEN RAISE EXCEPTION 'Re-confirmation on freed dates failed'; END IF;
    IF NOT EXISTS(SELECT 1 FROM public.check_rental_availability(ARRAY[listing],'2032-02-01','2032-03-01') WHERE available=false) THEN RAISE EXCEPTION 'Re-confirmed stay missing from availability'; END IF;
    RAISE EXCEPTION 'rental_regression_rollback';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM<>'rental_regression_rollback' THEN RAISE; END IF;
  END;
  PERFORM set_config('request.jwt.claims',COALESCE(before_claims,''),true);
  IF EXISTS(SELECT 1 FROM public.properties WHERE id=listing) THEN RAISE EXCEPTION 'Fixture cleanup failed'; END IF;
END $$;