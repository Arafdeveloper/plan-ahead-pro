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
      root: "bg-white text-slate-900",
      header: "border-b pb-4",
      title: "text-2xl font-bold",
      accent: "text-primary",
      sectionTitle: "text-lg font-semibold text-slate-900",
      investment: "rounded-md border bg-slate-50 p-4",
    },
  },
  corporate: {
    id: "corporate",
    name: "Corporate Formal",
    description: "Serif, formal tone. For enterprise clients.",
    tone: "Formal, corporate, respectful. Long-form paragraphs. Emphasize compliance, process, and reliability.",
    styles: {
      root: "bg-white text-neutral-900 font-serif",
      header: "border-b-2 border-neutral-900 pb-4",
      title: "text-3xl font-bold tracking-tight",
      accent: "text-neutral-800",
      sectionTitle: "text-xl font-semibold uppercase tracking-wide text-neutral-900",
      investment: "border-2 border-neutral-900 p-4",
    },
  },
  bold: {
    id: "bold",
    name: "Bold Creative",
    description: "High contrast, creative agencies and brand work.",
    tone: "Bold, creative, brand-forward. Provocative headlines. Emphasize distinctiveness, creative craft, and cultural impact.",
    styles: {
      root: "bg-white text-slate-900",
      header: "bg-slate-900 text-white p-6 -m-8 mb-6 rounded-t-lg",
      title: "text-3xl font-black uppercase",
      accent: "text-fuchsia-600",
      sectionTitle: "text-lg font-black uppercase tracking-wider text-fuchsia-600",
      investment: "rounded-md border-2 border-fuchsia-600 bg-fuchsia-50 p-4",
    },
  },
  minimal: {
    id: "minimal",
    name: "Minimal Freelance",
    description: "Lightweight, personal tone for freelance/small retainers.",
    tone: "Personal, warm, concise. Freelance / small-team voice. Skip jargon.",
    styles: {
      root: "bg-white text-slate-800",
      header: "pb-3",
      title: "text-xl font-semibold",
      accent: "text-slate-600",
      sectionTitle: "text-base font-semibold text-slate-800",
      investment: "border-l-4 border-slate-900 pl-4 py-2",
    },
  },
};

export const TEMPLATE_LIST = Object.values(PROPOSAL_TEMPLATES);
export const DEFAULT_TEMPLATE: TemplateId = "modern";
