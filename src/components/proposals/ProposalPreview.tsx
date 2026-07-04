import type { Proposal } from "@/hooks/useProposals";
import { format } from "date-fns";
import { PROPOSAL_TEMPLATES, DEFAULT_TEMPLATE, DEFAULT_INTENSITY, type TemplateId, type IntensityId } from "@/lib/proposal-templates";

interface Props {
  proposal: Proposal;
  agencyName?: string;
  showSignature?: boolean;
}

export function ProposalPreview({ proposal, agencyName = "AdliQ", showSignature = true }: Props) {
  const c = proposal.content || {};
  const p = proposal.pricing || {};
  const tpl = PROPOSAL_TEMPLATES[(c.template as TemplateId) || DEFAULT_TEMPLATE] || PROPOSAL_TEMPLATES[DEFAULT_TEMPLATE];
  const s = tpl.styles[(c.intensity as IntensityId) || DEFAULT_INTENSITY] || tpl.styles[DEFAULT_INTENSITY];
  const s = tpl.styles;
  return (
    <div id="proposal-print-root" className={`${s.root} rounded-lg border shadow-sm p-8 space-y-6 print:shadow-none print:border-0`}>
      {/* Header */}
      <div className={`flex items-start justify-between ${s.header}`}>
        <div>
          <div className={`text-xs uppercase tracking-widest ${s.accent}`}>Proposal</div>
          <h1 className={`${s.title} mt-1`}>{c.title || `${proposal.service_type} — ${proposal.client_name}`}</h1>
          <div className="text-sm opacity-80 mt-1">
            Prepared for <span className="font-medium">{proposal.client_name}</span>
            {proposal.client_company ? ` · ${proposal.client_company}` : ""}
          </div>
        </div>
        <div className="text-right text-sm text-slate-600">
          <div className="font-semibold text-slate-900">{agencyName}</div>
          <div>{format(new Date(proposal.created_at), "MMM d, yyyy")}</div>
        </div>
      </div>

      {c.executive_summary && (
        <Section title="Executive Summary">
          <p className="whitespace-pre-line leading-relaxed text-slate-700">{c.executive_summary}</p>
        </Section>
      )}

      {c.objectives?.length ? (
        <Section title="Objectives">
          <ul className="list-disc pl-5 space-y-1 text-slate-700">
            {c.objectives.map((o, i) => <li key={i}>{o}</li>)}
          </ul>
        </Section>
      ) : null}

      {c.scope_of_work?.length ? (
        <Section title="Scope of Work">
          <div className="space-y-3">
            {c.scope_of_work.map((s, i) => (
              <div key={i} className="border-l-2 border-primary/60 pl-3">
                <div className="font-semibold">{s.phase}</div>
                <ul className="list-disc pl-5 mt-1 text-slate-700 space-y-0.5">
                  {s.items?.map((it, j) => <li key={j}>{it}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {c.deliverables?.length ? (
        <Section title="Deliverables">
          <ul className="list-disc pl-5 space-y-1 text-slate-700">
            {c.deliverables.map((d, i) => <li key={i}>{d}</li>)}
          </ul>
        </Section>
      ) : null}

      {c.timeline?.length ? (
        <Section title="Timeline">
          <table className="w-full text-sm border">
            <tbody>
              {c.timeline.map((t, i) => (
                <tr key={i} className="border-t">
                  <td className="p-2 font-medium w-32 bg-slate-50">{t.week}</td>
                  <td className="p-2">{t.milestone}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      ) : null}

      <Section title="Investment">
        <div className={`${s.investment} flex items-center justify-between`}>
          <div>
            <div className={`text-xs uppercase ${s.accent}`}>{p.model || "Total"}</div>
            <div className="text-2xl font-bold">
              {p.currency || "$"}{Number(p.amount || 0).toLocaleString()}
              {p.model === "monthly" ? <span className="text-sm font-normal opacity-70"> /month</span> : null}
            </div>
            {p.duration ? <div className="text-sm opacity-70 mt-1">Duration: {p.duration}</div> : null}
          </div>
        </div>
        {c.pricing_note && <p className="text-sm opacity-70 mt-2">{c.pricing_note}</p>}
      </Section>

      {c.why_us?.length ? (
        <Section title={`Why ${agencyName}`}>
          <ul className="list-disc pl-5 space-y-1 text-slate-700">
            {c.why_us.map((r, i) => <li key={i}>{r}</li>)}
          </ul>
        </Section>
      ) : null}

      {c.terms?.length ? (
        <Section title="Terms">
          <ul className="list-disc pl-5 space-y-1 text-slate-700 text-sm">
            {c.terms.map((t, i) => <li key={i}>{t}</li>)}
          </ul>
        </Section>
      ) : null}

      {c.next_steps && (
        <Section title="Next Steps">
          <p className="text-slate-700 leading-relaxed">{c.next_steps}</p>
        </Section>
      )}

      {showSignature && (
        <div className="grid grid-cols-2 gap-8 pt-8 border-t mt-8">
          <div>
            <div className="text-xs uppercase tracking-wider text-slate-500 mb-2">For {agencyName}</div>
            <div className="h-16 border-b" />
            <div className="text-sm mt-1 text-slate-600">Authorized Signatory</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-slate-500 mb-2">For {proposal.client_name}</div>
            {proposal.signature_data_url ? (
              <>
                <img src={proposal.signature_data_url} alt="Signature" className="h-16 object-contain" />
                <div className="text-sm mt-1 text-slate-900 font-medium">{proposal.signed_name}</div>
                {proposal.signed_at && (
                  <div className="text-xs text-slate-500">Signed {format(new Date(proposal.signed_at), "PPpp")}</div>
                )}
              </>
            ) : (
              <>
                <div className="h-16 border-b" />
                <div className="text-sm mt-1 text-slate-600">Signature</div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );

  function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
      <section>
        <h2 className={`${s.sectionTitle} mb-2`}>{title}</h2>
        {children}
      </section>
    );
  }
}
