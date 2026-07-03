// Job Search edge function — aggregates results from multiple Apify job scrapers.
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const APIFY_TOKEN = Deno.env.get("APIFY_API_TOKEN");
const APIFY_SYNC_TIMEOUT_SECONDS = 295;
const APIFY_FETCH_TIMEOUT_MS = (APIFY_SYNC_TIMEOUT_SECONDS + 20) * 1000;

type Source =
  | "linkedin"
  | "indeed"
  | "remote"
  | "weworkremotely"
  | "upwork"
  | "bdjobs";

interface Job {
  id: string;
  source: Source;
  job_title: string;
  company: string;
  company_logo?: string | null;
  location?: string | null;
  salary?: string | null;
  job_url: string;
  job_type?: string | null;
  is_remote: boolean;
  experience_level?: string | null;
  skills: string[];
  description?: string | null;
  posted_at?: string | null;
}

// Free (open) Apify actors — no rental required.
// Set USE_FREE_ACTORS=false in edge function env to switch back to paid ones.
const USE_FREE_ACTORS =
  (Deno.env.get("USE_FREE_ACTORS") ?? "true").toLowerCase() !== "false";

const FREE_ACTORS: Record<Source, string> = {
  linkedin: "curious_coder~linkedin-jobs",
  indeed: "borderline~indeed-scraper",
  remote: "epctex~remote-co-scraper",
  weworkremotely: "epctex~weworkremotely-scraper",
  upwork: "curious_coder~upwork-jobs-scraper",
  bdjobs: "epctex~bdjobs-scraper",
};

const PAID_ACTORS: Record<Source, string> = {
  linkedin: "bebity~linkedin-jobs-scraper",
  indeed: "misceres~indeed-scraper",
  remote: "epctex~remote-co-scraper",
  weworkremotely: "epctex~weworkremotely-scraper",
  upwork: "curious_coder~upwork-jobs-scraper",
  bdjobs: "epctex~bdjobs-scraper",
};

const ACTORS: Record<Source, string> = USE_FREE_ACTORS ? FREE_ACTORS : PAID_ACTORS;

async function runActor(
  source: Source,
  input: unknown,
  timeoutMs = APIFY_FETCH_TIMEOUT_MS,
): Promise<any[]> {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `https://api.apify.com/v2/acts/${ACTORS[source]}/run-sync-get-dataset-items?token=${APIFY_TOKEN}&timeout=${APIFY_SYNC_TIMEOUT_SECONDS}&memory=1024`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal: controller.signal,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error(`[${source}] HTTP ${res.status}`, text.slice(0, 500));
      throw new Error(`${source} HTTP ${res.status}`);
    }
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } finally {
    clearTimeout(t);
  }
}

function normalize(source: Source, raw: any): Job | null {
  const title =
    raw.title || raw.jobTitle || raw.position || raw.name || null;
  const company =
    raw.companyName || raw.company || raw.employer || raw.brand || null;
  const url = raw.link || raw.url || raw.jobUrl || raw.applyUrl || null;
  if (!title || !company || !url) return null;

  const location =
    raw.location || raw.jobLocation || raw.city || raw.country || null;
  const salary =
    raw.salary || raw.salaryRange || raw.compensation || raw.pay || null;
  const jobType =
    raw.employmentType || raw.jobType || raw.type || raw.contractType || null;
  const posted =
    raw.postedAt || raw.postedDate || raw.publishedAt || raw.date || null;
  const skills: string[] =
    (Array.isArray(raw.skills) ? raw.skills : []) ||
    (Array.isArray(raw.tags) ? raw.tags : []) ||
    [];
  const isRemote =
    Boolean(raw.isRemote) ||
    /remote/i.test(String(location ?? "")) ||
    /remote/i.test(String(title ?? "")) ||
    source === "remote" ||
    source === "weworkremotely";

  return {
    id: `${source}:${url}`,
    source,
    job_title: String(title).trim(),
    company: String(company).trim(),
    company_logo: raw.companyLogo || raw.logo || raw.companyImage || null,
    location: location ? String(location) : null,
    salary: salary ? String(salary) : null,
    job_url: String(url),
    job_type: jobType ? String(jobType) : null,
    is_remote: isRemote,
    experience_level: raw.experienceLevel || raw.seniority || null,
    skills: skills.slice(0, 12).map(String),
    description: raw.description ? String(raw.description).slice(0, 2000) : null,
    posted_at: posted ? new Date(posted).toISOString() : null,
  };
}

const COUNTRY_MAP: Record<string, string> = {
  worldwide: "US",
  remote: "US",
  usa: "US",
  "united states": "US",
  europe: "GB",
  uk: "GB",
  "united kingdom": "GB",
  bangladesh: "BD",
  dubai: "AE",
  uae: "AE",
  qatar: "QA",
  canada: "CA",
  india: "IN",
};

function toCountry(loc: string): string {
  const key = loc.trim().toLowerCase();
  return COUNTRY_MAP[key] || "US";
}

function buildInput(source: Source, keyword: string, location: string) {
  if (USE_FREE_ACTORS) {
    switch (source) {
      case "linkedin":
        // curious_coder/linkedin-jobs
        return {
          searchQueries: [keyword],
          locationQueries: [location || "Worldwide"],
          count: 50,
        };
      case "indeed": {
        // borderline/indeed-scraper
        const country = toCountry(location).toLowerCase();
        return {
          queries: [keyword],
          country,
          location: /remote|worldwide/i.test(location) ? "Remote" : location || "",
          maxItems: 25,
        };
      }
    }
  }
  switch (source) {
    case "linkedin":
      return { title: keyword, location: location || "Worldwide", rows: 50 };
    case "indeed": {
      const country = toCountry(location);
      const isRemote = /remote|worldwide/i.test(location);
      return {
        position: keyword,
        country,
        location: isRemote ? "Remote" : location || "",
        maxItems: 25,
        parseCompanyDetails: false,
        saveOnlyUniqueItems: true,
        followApplyRedirects: false,
      };
    }
    case "remote":
    case "weworkremotely":
      return { search: keyword, maxItems: 50, startUrls: [] };
    case "upwork":
      return { search: keyword, limit: 50 };
    case "bdjobs":
      return { keyword, maxItems: 50 };
  }
}


Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response("ok", { headers: corsHeaders });

  try {
    if (!APIFY_TOKEN) {
      return new Response(
        JSON.stringify({ error: "APIFY_API_TOKEN not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // JWT check
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const supa = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: claims, error: authErr } = await supa.auth.getClaims(
      authHeader.replace("Bearer ", ""),
    );
    if (authErr || !claims?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const keyword: string = String(body.keyword || "").trim();
    const location: string = String(body.location || "").trim();
    const VALID: Source[] = ["linkedin", "indeed"];
    const requested: Source[] =
      Array.isArray(body.sources) && body.sources.length
        ? body.sources
        : VALID;
    const sources: Source[] = requested.filter((s) => VALID.includes(s));

    if (!keyword) {
      return new Response(JSON.stringify({ error: "keyword required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const results = await Promise.allSettled(
      sources.map((s) => runActor(s, buildInput(s, keyword, location))),
    );

    const counts: Record<string, number> = {};
    const errors: Record<string, string> = {};
    const allJobs: Job[] = [];

    results.forEach((r, i) => {
      const src = sources[i];
      if (r.status === "fulfilled") {
        const jobs = r.value
          .map((raw) => normalize(src, raw))
          .filter((j): j is Job => j !== null);
        counts[src] = jobs.length;
        allJobs.push(...jobs);
      } else {
        errors[src] = String(r.reason?.message || r.reason || "failed");
        counts[src] = 0;
      }
    });

    // Dedupe
    const seen = new Set<string>();
    const deduped = allJobs.filter((j) => {
      const k = `${j.job_title.toLowerCase()}::${j.company.toLowerCase()}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });

    // Sort by posted_at desc (nulls last)
    deduped.sort((a, b) => {
      if (!a.posted_at && !b.posted_at) return 0;
      if (!a.posted_at) return 1;
      if (!b.posted_at) return -1;
      return b.posted_at.localeCompare(a.posted_at);
    });

    return new Response(
      JSON.stringify({ jobs: deduped, counts, errors }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return new Response(
      JSON.stringify({ error: String((e as Error).message || e) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
