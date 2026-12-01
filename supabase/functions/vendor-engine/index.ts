import { createClient } from 'npm:@supabase/supabase-js@2.39.3';
import { getAuthContext } from "../_shared/auth.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const log = (step: string, details?: any) => {
  console.log(`[VENDOR-ENGINE] ${step}${details ? ` - ${JSON.stringify(details)}` : ''}`);
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, ...params } = await req.json();
    log('Request', { action });

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { persistSession: false } }
    );

    // Helper: get authenticated user
    const getUser = async () => {
      const authHeader = req.headers.get('Authorization');
      if (!authHeader) throw new Error('No authorization header');
      const supabase = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_ANON_KEY') ?? '',
        { global: { headers: { Authorization: authHeader } } }
      );
      const token = authHeader.replace(/^Bearer\s+/i, '');
      const { data, error } = await supabase.auth.getUser(token);
      if (error || !data.user) throw new Error('Unauthorized');
      return { user: data.user, supabase };
    };

    // Helper: check admin role
    const requireAdmin = async () => {
      const { user, supabase } = await getUser();
      const { data: isAdmin, error } = await supabase.rpc('has_role', { _user_id: user.id, _role: 'admin' });
      if (error || !isAdmin) throw new Error('Admin access required');
      return user;
    };

    let result: any;

    switch (action) {
      // ─── VALIDATE VENDOR ───
      case 'validate_vendor': {
        const admin = await requireAdmin();
        const { vendorId, verificationType, status, notes } = params;
        if (!vendorId || !verificationType) throw new Error('Missing vendorId or verificationType');

        const { data: vendor, error: vErr } = await supabaseAdmin
          .from('vendor_profiles').select('*').eq('vendor_id', vendorId).single();
        if (vErr || !vendor) throw new Error('Vendor profile not found');

        const ts = new Date().toISOString();
        const updateData: Record<string, any> = {};

        const fieldMap: Record<string, string[]> = {
          general: ['is_verified', 'verification_completed_at'],
          ktp: ['ktp_verified'], npwp: ['npwp_verified'], siup: ['siup_verified'],
          niu: ['niu_verified'], skk: ['skk_verified'], siuk: ['siuk_verified'],
        };
        const fields = fieldMap[verificationType];
        if (!fields) throw new Error('Invalid verificationType');

        if (verificationType === 'general') {
          updateData.is_verified = status;
          updateData.verification_completed_at = status ? ts : null;
        } else {
          updateData[fields[0]] = status;
        }

        const { data, error } = await supabaseAdmin
          .from('vendor_profiles').update(updateData).eq('vendor_id', vendorId).select().single();
        if (error) throw error;

        // Log verification
        await supabaseAdmin.from('vendor_document_verifications').insert({
          vendor_id: vendorId, document_type: verificationType,
          verification_status: status ? 'verified' : 'rejected',
          verified_by: admin.id, verified_at: ts,
          verification_notes: notes || null,
        }).catch(e => log('Verification log failed', e));

        await supabaseAdmin.from('admin_activity_logs').insert({
          admin_id: admin.id, action_type: 'vendor_verification',
          action_details: { target_vendor_id: vendorId, verification_type: verificationType, status, notes },
        }).catch(e => log('Activity log failed', e));

        result = { data, message: `Vendor ${verificationType} ${status ? 'approved' : 'revoked'}` };
        break;
      }

      // ─── ENHANCED KYC ───
      case 'enhanced_kyc': {
        const { user } = await getUser();
        const { vendorId, documentType, documentNumber } = params;
        if (!vendorId || !documentType || !documentNumber) throw new Error('Missing required KYC fields');

        // Access check: vendors may only submit their own documents; only admins can approve.
        const { data: kycIsAdmin } = await supabaseAdmin.rpc('has_role', { _user_id: user.id, _role: 'admin' });
        if (vendorId !== user.id && !kycIsAdmin) throw new Error('Unauthorized: Cannot verify for this vendor');

        const patterns: Record<string, RegExp> = {
          ktp: /^[0-9]{16}$/, npwp: /^[0-9]{15}$/,
          siup: /^[0-9]{3}\/[0-9]{2}\.[0-9]{2}\/[A-Z]{2}\/[0-9]{4}$/,
          niu: /^[0-9]{13}$/,
          skk: /^SKK\/[0-9]{3}\/[A-Z]{2}\/[0-9]{4}$/,
          siuk: /^SIUK\/[0-9]{3}\/[A-Z]{2}\/[0-9]{4}$/,
        };
        const isValidFormat = patterns[documentType]?.test(documentNumber) ?? false;

        const authorities: Record<string, string> = {
          ktp: 'Dinas Kependudukan dan Pencatatan Sipil',
          npwp: 'Direktorat Jenderal Pajak',
          siup: 'Dinas Perindustrian dan Perdagangan',
          niu: 'Badan Koordinasi Penanaman Modal',
          skk: 'Kementerian Ketenagakerjaan',
          siuk: 'Dinas Tenaga Kerja',
        };

        // Simulate gov API check
        await new Promise(r => setTimeout(r, 500));
        // A format check alone never verifies a document: non-admin submissions await admin review.
        const isValid = !!kycIsAdmin && isValidFormat;
        const submittedStatus = kycIsAdmin ? (isValid ? 'verified' : 'failed') : (isValidFormat ? 'pending' : 'failed');

        const details = {
          verified_at: new Date().toISOString(),
          issuing_authority: authorities[documentType] || 'Unknown',
          status: isValid ? 'active' : isValidFormat ? 'not_found' : 'invalid_format',
          verification_method: 'government_api',
        };

        const { data: record, error: insertErr } = await supabaseAdmin
          .from('vendor_document_verifications').insert({
            vendor_id: vendorId, document_type: documentType, document_number: documentNumber,
            verification_status: submittedStatus,
            verification_details: details,
            verified_by: kycIsAdmin ? user.id : null, verified_at: kycIsAdmin ? details.verified_at : null,
          }).select().single();
        if (insertErr) throw insertErr;

        // Update business profile if valid
        if (isValid) {
          await supabaseAdmin.from('vendor_business_profiles')
            .update({ [`${documentType}_verified`]: true, updated_at: new Date().toISOString() })
            .eq('vendor_id', vendorId);
        }

        // Check compliance
        const { data: allVer } = kycIsAdmin
          ? await supabaseAdmin.from('vendor_document_verifications')
              .select('document_type').eq('vendor_id', vendorId).eq('verification_status', 'verified').not('verified_by', 'is', null)
          : { data: [] as { document_type: string }[] };
        const verified = allVer?.map(v => v.document_type) || [];
        const isCompliant = ['ktp', 'npwp', 'siup'].every(d => verified.includes(d));

        if (isCompliant) {
          await supabaseAdmin.from('vendor_business_profiles')
            .update({ is_verified: true, verification_completed_at: new Date().toISOString() })
            .eq('vendor_id', vendorId);
        }

        result = {
          verification: { id: record.id, documentType, status: submittedStatus, details, isCompliant },
          message: submittedStatus === 'verified' ? 'Document verified successfully' : submittedStatus === 'pending' ? 'Document submitted for admin review' : 'Document verification failed',
        };
        break;
      }

      // ─── MANAGE VENDOR SERVICES ───
      case 'manage_vendor_services': {
        const { user } = await getUser();
        const { operation, serviceId } = params;
        // Vendors may only set form fields; approval, rating, featured and booking stats stay server-controlled.
        const VENDOR_EDITABLE_SERVICE_FIELDS = [
          'service_name', 'service_description', 'service_category', 'price_range', 'availability', 'is_active',
          'category_id', 'business_profile_id', 'service_images', 'duration_minutes', 'location_type', 'requirements',
          'cancellation_policy', 'main_category_id', 'subcategory_id', 'duration_unit', 'duration_value',
          'service_location_types', 'delivery_options', 'holiday_schedule_id', 'currency', 'approved_service_name_id',
          'sub_category_id', 'service_location_state', 'service_location_city', 'service_location_area', 'category_ref',
          'category_hierarchy_id', 'service_capacity', 'pricing_rules', 'geofencing_areas', 'discount_percentage',
          'discount_start_date', 'discount_end_date', 'discount_description', 'is_discount_active',
        ];
        const serviceData = params.serviceData && typeof params.serviceData === 'object'
          ? Object.fromEntries(Object.entries(params.serviceData).filter(([k]) => VENDOR_EDITABLE_SERVICE_FIELDS.includes(k)))
          : null;

        switch (operation) {
          case 'list': {
            const { data, error } = await supabaseAdmin
              .from('vendor_services').select('*').eq('vendor_id', user.id).order('created_at', { ascending: false });
            if (error) throw error;
            result = { services: data };
            break;
          }
          case 'create': {
            if (!serviceData) throw new Error('Missing serviceData');
            const { data, error } = await supabaseAdmin
              .from('vendor_services').insert({ ...serviceData, vendor_id: user.id }).select().single();
            if (error) throw error;
            result = { service: data, message: 'Service created' };
            break;
          }
          case 'update': {
            if (!serviceId) throw new Error('Missing serviceId');
            const { data, error } = await supabaseAdmin
              .from('vendor_services').update({ ...serviceData, updated_at: new Date().toISOString() })
              .eq('id', serviceId).eq('vendor_id', user.id).select().single();
            if (error) throw error;
            result = { service: data, message: 'Service updated' };
            break;
          }
          case 'delete': {
            if (!serviceId) throw new Error('Missing serviceId');
            const { error } = await supabaseAdmin
              .from('vendor_services').delete().eq('id', serviceId).eq('vendor_id', user.id);
            if (error) throw error;
            result = { message: 'Service deleted' };
            break;
          }
          default:
            throw new Error(`Unknown operation: ${operation}`);
        }
        break;
      }

      // ─── GENERATE VENDOR FUNCTION (profile/analytics) ───
      case 'generate_vendor_function': {
        const { subAction, vendorId } = params;
        const auth = await getAuthContext(req);
        if (!auth.isAdmin && (!auth.userId || vendorId !== auth.userId)) {
          return new Response(JSON.stringify({ success: false, error: "Not authorized" }), {
            status: auth.userId ? 403 : 401,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        switch (subAction) {
          case 'profile_summary': {
            const { data: profile } = await supabaseAdmin
              .from('vendor_profiles').select('*').eq('vendor_id', vendorId).single();
            const { data: services } = await supabaseAdmin
              .from('vendor_services').select('*').eq('vendor_id', vendorId);
            const { data: reviews } = await supabaseAdmin
              .from('vendor_reviews').select('rating').eq('vendor_id', vendorId);

            const avgRating = reviews?.length
              ? (reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length).toFixed(1)
              : null;

            result = {
              profile, services: services || [], reviewCount: reviews?.length || 0,
              avgRating: avgRating ? parseFloat(avgRating) : null,
            };
            break;
          }
          case 'performance_stats': {
            const { data: bookings } = await supabaseAdmin
              .from('vendor_bookings').select('status, total_amount')
              .eq('vendor_id', vendorId);

            const completed = bookings?.filter(b => b.status === 'completed') || [];
            const totalRevenue = completed.reduce((s, b) => s + (b.total_amount || 0), 0);

            result = {
              totalBookings: bookings?.length || 0,
              completedBookings: completed.length,
              totalRevenue,
              completionRate: bookings?.length ? ((completed.length / bookings.length) * 100).toFixed(1) : '0',
            };
            break;
          }
          default:
            throw new Error(`Unknown subAction: ${subAction}`);
        }
        break;
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify({ success: true, ...result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    log('ERROR', { message: error.message });
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400,
    });
  }
});
