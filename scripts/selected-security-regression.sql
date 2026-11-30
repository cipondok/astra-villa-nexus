-- Regression fixtures are temporary: no customer or application records change.
CREATE TEMP TABLE affiliates (LIKE public.affiliates INCLUDING DEFAULTS) ON COMMIT DROP;
CREATE TEMP TABLE b2b_clients (LIKE public.b2b_clients INCLUDING DEFAULTS) ON COMMIT DROP;
CREATE TEMP TABLE kyc_verifications (LIKE public.kyc_verifications INCLUDING DEFAULTS) ON COMMIT DROP;
CREATE TEMP TABLE rental_bookings (LIKE public.rental_bookings INCLUDING DEFAULTS) ON COMMIT DROP;
CREATE TEMP TABLE profiles AS SELECT * FROM public.profiles WITH NO DATA;

CREATE TRIGGER regression_affiliate BEFORE INSERT OR UPDATE ON pg_temp.affiliates FOR EACH ROW EXECUTE FUNCTION private.guard_selected_account_fields();
CREATE TRIGGER regression_b2b BEFORE UPDATE ON pg_temp.b2b_clients FOR EACH ROW EXECUTE FUNCTION private.guard_selected_account_fields();
CREATE TRIGGER regression_kyc BEFORE INSERT OR UPDATE ON pg_temp.kyc_verifications FOR EACH ROW EXECUTE FUNCTION private.guard_selected_account_fields();
CREATE TRIGGER regression_rental BEFORE INSERT OR UPDATE ON pg_temp.rental_bookings FOR EACH ROW EXECUTE FUNCTION private.guard_selected_account_fields();
CREATE TRIGGER regression_membership BEFORE INSERT OR UPDATE ON pg_temp.profiles FOR EACH ROW EXECUTE FUNCTION private.guard_ai_writing_membership();

DO $$
DECLARE fixture_user uuid := gen_random_uuid(); old_claims text := current_setting('request.jwt.claims',true);
BEGIN
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',fixture_user,'role','authenticated')::text,true);
  INSERT INTO pg_temp.affiliates(user_id,status,total_earnings,approved_by) VALUES(fixture_user,'active',100000,fixture_user);
  IF EXISTS(SELECT 1 FROM pg_temp.affiliates WHERE status<>'pending' OR total_earnings<>0 OR approved_by IS NOT NULL) THEN RAISE EXCEPTION 'Affiliate insert bypass'; END IF;
  BEGIN UPDATE pg_temp.affiliates SET status='active'; RAISE EXCEPTION 'Affiliate self-approval allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  UPDATE pg_temp.affiliates SET bank_name='Regression Bank';

  INSERT INTO pg_temp.b2b_clients(user_id,company_name,client_type,contact_name,contact_email) VALUES(fixture_user,'Regression','agency','Regression','regression@example.invalid');
  BEGIN UPDATE pg_temp.b2b_clients SET credits_balance=100000; RAISE EXCEPTION 'Credit tampering allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN UPDATE pg_temp.b2b_clients SET tier='enterprise'; RAISE EXCEPTION 'Tier tampering allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  UPDATE pg_temp.b2b_clients SET contact_name='Updated';

  INSERT INTO pg_temp.kyc_verifications(user_id,verification_type,status,liveness_passed,reviewed_by) VALUES(fixture_user,'basic','verified',true,fixture_user);
  IF EXISTS(SELECT 1 FROM pg_temp.kyc_verifications WHERE status<>'pending' OR liveness_passed OR reviewed_by IS NOT NULL) THEN RAISE EXCEPTION 'Identity self-verification allowed'; END IF;
  BEGIN UPDATE pg_temp.kyc_verifications SET status='verified'; RAISE EXCEPTION 'Verification tampering allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;

  INSERT INTO pg_temp.rental_bookings(customer_id,agent_id,check_in_date,check_out_date,total_days,base_price,total_amount,payment_status) VALUES(fixture_user,fixture_user,CURRENT_DATE,CURRENT_DATE+1,1,100000,100000,'paid');
  IF EXISTS(SELECT 1 FROM pg_temp.rental_bookings WHERE payment_status<>'pending' OR agent_id IS NOT NULL) THEN RAISE EXCEPTION 'Forged paid booking allowed'; END IF;
  BEGIN UPDATE pg_temp.rental_bookings SET payment_status='paid'; RAISE EXCEPTION 'Self payout allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN UPDATE pg_temp.rental_bookings SET total_amount=100000000; RAISE EXCEPTION 'Booking amount tampering allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  UPDATE pg_temp.rental_bookings SET special_requests='Regression request';

  INSERT INTO pg_temp.profiles(id,user_level_id) VALUES(fixture_user,NULL);
  BEGIN UPDATE pg_temp.profiles SET user_level_id=gen_random_uuid(); RAISE EXCEPTION 'Membership tampering allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;

  PERFORM set_config('request.jwt.claims',jsonb_build_object('role','service_role')::text,true);
  UPDATE pg_temp.affiliates SET status='active';
  UPDATE pg_temp.b2b_clients SET credits_balance=50;
  UPDATE pg_temp.kyc_verifications SET status='verified';
  UPDATE pg_temp.rental_bookings SET payment_status='paid';
  IF NOT EXISTS(SELECT 1 FROM pg_temp.affiliates WHERE status='active') OR NOT EXISTS(SELECT 1 FROM pg_temp.b2b_clients WHERE credits_balance=50) THEN RAISE EXCEPTION 'Authorized server processing blocked'; END IF;
  PERFORM set_config('request.jwt.claims',coalesce(old_claims,''),true);

  IF has_function_privilege('anon','public.compute_price_predictions(integer)','EXECUTE') OR has_function_privilege('authenticated','public.compute_price_predictions(integer)','EXECUTE') THEN RAISE EXCEPTION 'Public valuation routine bypass'; END IF;
  IF has_function_privilege('anon','public.compute_portfolio_snapshots()','EXECUTE') OR has_function_privilege('authenticated','public.compute_portfolio_snapshots()','EXECUTE') THEN RAISE EXCEPTION 'Public portfolio routine bypass'; END IF;
  IF has_function_privilege('anon','public.generate_exit_advisories()','EXECUTE') OR has_function_privilege('authenticated','public.generate_exit_advisories()','EXECUTE') THEN RAISE EXCEPTION 'Public advisory routine bypass'; END IF;
END;
$$;
DROP TABLE pg_temp.profiles;