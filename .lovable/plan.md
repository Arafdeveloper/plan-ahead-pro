# Proposal Generator — Plan

A new "Agency Management → Proposal Generator" page where you enter client + service details, AI drafts a professional proposal, you export to PDF, and the client can e-sign via a shareable link.

## User Flow

1. **Create proposal** — Form: client name, company, service type (Meta Ads / Google Ads / SEO / Full-funnel / Custom), scope bullets, pricing (one-time or monthly), duration, currency, language (EN/BN).
2. **AI generates** — Structured proposal: Cover, Executive Summary, Scope of Work, Deliverables, Timeline, Pricing, Terms, Next Steps. Editable inline (rich text).
3. **Export PDF** — Branded PDF (AdliQ header + agency signature block) using client-side `html2pdf` (same pattern as Landing Page report).
4. **E-Signature** — "Send for signature" copies a public link `/proposal/sign/:token`. Recipient opens link, types name + draws signature on a canvas → saved as PNG data URL. Status flips to `signed` with timestamp + IP.
5. **Dashboard list** — Table of proposals with status (draft / sent / viewed / signed), value, created date, actions (view, edit, resend, download, delete).

## Data Model (new table)

`proposals`
- `id`, `workspace_id`, `created_by`
- `client_name`, `client_company`, `client_email`
- `service_type`, `scope` (jsonb: bullets), `pricing` (jsonb: {model, amount, currency, duration})
- `language` (en/bn)
- `content` (jsonb: sections) — AI output, editable
- `status` (draft | sent | viewed | signed)
- `share_token` (uuid, unique) — for public sign link
- `signed_name`, `signature_data_url`, `signed_at`, `signed_ip`
- `viewed_at`, `sent_at`
- `created_at`, `updated_at`

RLS: workspace members full CRUD. Public `SELECT` on rows where `share_token = <token>` for the sign page (via RPC `get_proposal_by_token`).

## Edge Function

`generate-proposal` (verify_jwt=true)
- Input: client + service + scope + pricing + language
- Uses Lovable AI Gateway (`google/gemini-3-flash-preview`) with `Output.object` schema to return sections {executive_summary, scope_of_work[], deliverables[], timeline[], pricing_note, terms[], next_steps}.
- Handles 429 / 402 with clear errors.

## UI

**Route:** `/admin/proposals` (sidebar: "Proposals" under Agency Management, `FileSignature` icon).

- `ProposalsList.tsx` — table + "New Proposal" button
- `ProposalEditor.tsx` — split view: left form (inputs + "Generate with AI"), right live preview (branded template). Toolbar: Save draft, Download PDF, Copy sign link.
- `SignaturePad.tsx` — canvas-based signature capture (mouse + touch), clear/save.
- `PublicSignPage.tsx` at `/proposal/sign/:token` — read-only proposal + signature pad + "Agree & Sign" button.

## Tech Details

- PDF: reuse `html2pdf.js` (already used in Landing Page export) — no new dep.
- Signature: plain `<canvas>` with pointer events (no lib needed).
- Public sign page: use anon Supabase client with token-scoped RLS policy; no auth required.
- Localization: honor existing EN/BN toggle for AI prompt + template labels.

## Out of Scope (v1)

- Email delivery (user copies link manually) — can add later via Resend.
- Multi-signer / countersign.
- Version history.

Ready to build once you approve.