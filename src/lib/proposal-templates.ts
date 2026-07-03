export type TemplateId = "modern" | "corporate" | "bold" | "minimal";

export interface ProposalTemplate {
  id: TemplateId;
  name: string;
  description: string;
  tone: string; // sent to AI
  styles: {
    root: string;
    header: string;
    title: string;
    accent: string; // used for section titles / dividers
    sectionTitle: string;
    investment: string;
  };
}

export const PROPOSAL_TEMPLATES: Record<TemplateId, ProposalTemplate> = {
  modern: {
    id: "modern",
    name: "Modern Agency",
    description: "Clean, confident, data-driven. Great default.",
    tone: "Confident, modern, data-forward. Short punchy sentences. Emphasize measurable outcomes.",
    styles: {
      root: "bg-white text-slate-800",
      header: "border-b border-slate-200 pb-4",
      title: "text-2xl font-semibold text-slate-900",
      accent: "text-slate-500",
      sectionTitle: "text-base font-semibold text-slate-900",
      investment: "rounded-md border border-slate-200 bg-slate-50/60 p-4",
    },
  },
  corporate: {
    id: "corporate",
    name: "Corporate Formal",
    description: "Serif, formal tone. For enterprise clients.",
    tone: "Formal, corporate, respectful. Long-form paragraphs. Emphasize compliance, process, and reliability.",
    styles: {
      root: "bg-white text-neutral-800 font-serif",
      header: "border-b border-neutral-300 pb-4",
      title: "text-3xl font-semibold tracking-tight text-neutral-900",
      accent: "text-neutral-500",
      sectionTitle: "text-lg font-semibold uppercase tracking-wide text-neutral-900",
      investment: "border border-neutral-300 bg-neutral-50 p-4",
    },
  },
  bold: {
    id: "bold",
    name: "Bold Creative",
    description: "High contrast, creative agencies and brand work.",
    tone: "Bold, creative, brand-forward. Provocative headlines. Emphasize distinctiveness, creative craft, and cultural impact.",
    styles: {
      root: "bg-white text-slate-900",
      header: "border-b border-slate-900 pb-4",
      title: "text-3xl font-bold uppercase tracking-tight",
      accent: "text-slate-600",
      sectionTitle: "text-base font-bold uppercase tracking-wider text-slate-900",
      investment: "rounded-md border border-slate-900 bg-white p-4",
    },
  },
  minimal: {
    id: "minimal",
    name: "Minimal Freelance",
    description: "Lightweight, personal tone for freelance/small retainers.",
    tone: "Personal, warm, concise. Freelance / small-team voice. Skip jargon.",
    styles: {
      root: "bg-white text-slate-700",
      header: "pb-3",
      title: "text-xl font-medium text-slate-900",
      accent: "text-slate-400",
      sectionTitle: "text-sm font-semibold uppercase tracking-wider text-slate-500",
      investment: "border-l-2 border-slate-300 pl-4 py-2",
    },
  },
};

export const TEMPLATE_LIST = Object.values(PROPOSAL_TEMPLATES);
export const DEFAULT_TEMPLATE: TemplateId = "modern";
