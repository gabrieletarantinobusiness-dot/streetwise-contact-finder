<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- New business discovery and details use authenticated TanStack functions with Nominatim and Overpass in osm.server.ts; bounded cached reads never fall back to Google or fictional results.
- Shared DTOs preserve legacy Google IDs and add namespaced OSM IDs; source-aware listing URLs retain CRM compatibility without new Google calls.
- A root auth provider owns session transitions; public search pages invoke protected searches only from signed-in actions.
- CRM leads are stored per user in the cloud `crm_leads` table (jsonb per lead, RLS own-rows) with localStorage as a cache; `src/lib/crm-store.ts` merges local-only leads up on sign-in so nothing is lost.
- Search snapshots remain browser-local, are saved after results or filters change, and survive sign-out; restore only the matching user's snapshot and validate radius before filtering to avoid empty results.
- Contact discovery uses an authenticated Firecrawl server function and a shared finder/CRM control; contact results and public sources are saved only in the existing CRM.
- Paid web lookups (Firecrawl) never run on their own: they start only from an explicit user action, are bounded by the lookup budgets in `src/lib/site-cache.ts`, and every result is cached so a business is looked up at most once.
- Outreach email is sent only from an explicit click, through the Brevo connector gateway inside an authenticated server function, and is bounded by the daily budget in `src/lib/email-quota.ts`.
- CRM one-click outreach payloads embed the selected lead’s self-contained site preview through a browser-safe shared helper so recipient and preview always refer to the same business.
- CRM cards/details share ExportZipButton; standalone exports strip demo activation and app-only controls to keep client sites independent.

- OpenStreetMap tags map to shared leads in osm-data.ts; absent reviews stay unavailable, OSM outreach never invents Google reputation, and Nominatim reads are cached and serialized per worker for low-volume personal use.
- Overpass reads try a list of free public instances in order (osm.server.ts); single instances time out often, and a paid provider is never a fallback.
- Site previews never show invented testimonials: social proof comes from real reviews or verifiable facts (site-engine.ts socialProof). Cal.com/Typebot are configured per client in ENGINE; empty means fall back to real contacts / rule-based answers, so nothing paid or fake runs by default.
- Free directory search reads PagineGialle result pages server-side (pg.server.ts, parser in pg-data.ts), a few pages per category, cached 24h; listings have no coordinates so leads sit at the geocoded town centre, and reviews are never invented.
- Site previews get AI-written services, menu/prices, story and FAQ (ai-content.server.ts, Lovable AI Gateway) generated once on the first explicit preview open from the CRM and cached on the lead (aiContent); without it the generic sector texts remain.
- WhatsApp-safe = number listed as WhatsApp by the directory (Lead.whatsapp, 'verificato') or an Italian mobile starting with 3; landlines never qualify (whatsappSafe in leads-data.ts, shared by search and CRM filters).
- Phone mockups are drawn client-side on a canvas (src/lib/mockup.ts) with bundled theme photos, so they cost nothing and avoid cross-origin image tainting.
- Lost-customer estimates come from estimateLocalDemand (site-preview.ts): town population table × per-category search rate, ~20 nearby competitors, 40% lost, 15% conversion; the pitch box sits mid-page (between story and services, never at the top) and is stripped from client ZIP exports.
- Instagram DM uses ig.me/m/<handle> parsed from Lead.instagram (src/lib/instagram.ts); the pitch is copied to the clipboard on click since Instagram links cannot prefill text.
- Province sweep (index.tsx runSweep) lists comuni via Overpass (listProvinceTowns), runs free PG + OSM searches per town sequentially and merges with mergeLeads (src/lib/sweep.ts: same phone or same name+town = duplicate); no paid source.
- Personal free-tier discovery never uses managed Firecrawl, Google Maps Platform, Brave or Lovable AI: CRM email lookup tries free sources, Hunter only for website domains, Exa, Serper, SerpApi, Tavily, anonymous Jina, personal ScraperAPI and personal Firecrawl with quota checks/fallback and sourced literal emails; explicit Apify Google Maps searches are capped at 100 places, cached 24h in worker/browser, and capped at 300 CRM email scans/day.
- The CRM sales coach (ClaudeCoach → claude.functions.ts → claude.server.ts) calls anthropic/claude-sonnet-5-5 via the Lovable AI Gateway only on an explicit Genera click, using only lead facts so nothing is invented.
- Preview Prenota opens Cal.com only when configured; otherwise it goes straight to WhatsApp/phone. Fallback sector photos come in pairs ordered by a name hash so similar businesses differ; mobile drops blur/tilt/ken-burns for speed.

- CRM outreach can send via Brevo or the connected Gmail account (provider field on sendOutreachEmail); both share the same lead-email check and daily cap in email_sends.
- Real listing photos: Apify Google Maps searches request up to 5 images (imageUrl/imageUrls → Lead.place.photos) and OSM image tags become photos; previews always prefer real photos over sector stock.
- Preview AI instructions are static; business facts travel as untrusted JSON, preventing them from modifying the creative brief. Optional headline/subheadline/steps preserve older cached content.
- Preview counters are service-only; a server-keyed daily network fingerprint deduplicates openings without storing addresses, and validated owners are excluded.
- Preview home hero is a full-screen muted looping sector video (framer-motion scroll zoom 1→1.2 + fade, content overlaps it); real listing photos replace the video. Videos are lovable-assets pointers, re-bundled to public/videos in ZIP exports. Scroll/pointer never set page-wide React state (60fps).
- Random /p/ links recheck saved access; CRM deletion revokes atomically. Embedded previews need sign-in; ZIPs stay independent.
- Preview hero videos use AlwaysOnVideo (anteprima.tsx): no controls/pointer events and it re-calls play() on pause, visibility or gestures, because the owner wants them never stoppable; scroll-driven service cards and hero zoom ignore prefers-reduced-motion by owner choice.
