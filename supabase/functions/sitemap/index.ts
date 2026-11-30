import { PUBLIC_ROUTES } from "../../../src/lib/sitemapGenerator.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.10";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const SITE_URL = "https://astravilla.com";

// Public routes that should be indexed (exclude admin, protected, and redirect-only routes)
const staticRoutes = PUBLIC_ROUTES;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !supabaseKey) throw new Error("Sitemap configuration unavailable");
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch published properties
    const { data: properties, error: propertyError } = await supabase
      .from("properties")
      .select("id, slug, updated_at, city")
      .in("status", ["active", "published"])
      // Only listings an admin approved; pending/rejected/offline never go in.
      .eq("approval_status", "approved")
      // Demo/sample listings are noindex and never go in the sitemap.
      .eq("is_demo", false)
      .order("updated_at", { ascending: false })
      .limit(5000);

    if (propertyError) throw propertyError;

    // Location pages are only listed when they have enough real inventory
    // to be useful (avoids thin, near-empty pages).
    const MIN_LISTINGS_FOR_LOCATION_PAGE = 5;
    const cityCounts = new Map<string, number>();
    for (const p of properties || []) {
      const city = String(p.city || "")
        .replace(/^\s*(kabupaten|kab\.|kota adm\.|kota)\s+/i, "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      if (city) cityCounts.set(city, (cityCounts.get(city) || 0) + 1);
    }

    // Fetch investment hotspot cities for /invest/:citySlug pages
    const { data: hotspots } = await supabase
      .from("investment_hotspots")
      .select("city_slug")
      .limit(100);

    // Build XML
    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
`;

    // Static routes
    for (const route of staticRoutes) {
      xml += `  <url>
    <loc>${SITE_URL}${route.path}</loc>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>
`;
    }

    // Dynamic property pages
    if (properties?.length) {
      for (const prop of properties) {
        if (!prop.slug) continue;
        const lastmod = prop.updated_at
          ? new Date(prop.updated_at).toISOString().split("T")[0]
          : null;
        xml += `  <url>
    <loc>${SITE_URL}${`/properties/${encodeURIComponent(prop.slug)}`}</loc>
${lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ""}    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
`;
      }
    }

    // Location landing pages that pass the inventory threshold
    for (const [city, count] of cityCounts) {
      if (count < MIN_LISTINGS_FOR_LOCATION_PAGE) continue;
      xml += `  <url>
    <loc>${SITE_URL}/location/${city}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
`;
    }

    // Dynamic city investment pages
    if (hotspots?.length) {
      for (const hs of hotspots) {
        if (hs.city_slug && (cityCounts.get(hs.city_slug) ?? 0) >= MIN_LISTINGS_FOR_LOCATION_PAGE) {
          xml += `  <url>
    <loc>${SITE_URL}/invest/${encodeURIComponent(hs.city_slug)}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
`;
        }
      }
    }

    xml += `</urlset>`;

    return new Response(xml, {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600, s-maxage=3600",
      },
    });
  } catch (error) {
    console.error("Sitemap generation error:", error);
    return new Response("Internal Server Error", {
      status: 500,
      headers: corsHeaders,
    });
  }
});
