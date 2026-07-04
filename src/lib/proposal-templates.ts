export type TemplateId = "modern" | "corporate" | "bold" | "minimal";
export type IntensityId = "light" | "soft" | "strong";

export interface ProposalTemplate {
  id: TemplateId;
  name: string;
  description: string;
  tone: string;
  styles: Record<IntensityId, {
    root: string;
    header: string;
    title: string;
    accent: string;
    sectionTitle: string;
    investment: string;
  }>;
}

export const INTENSITY_LIST: { id: IntensityId; name: string; description: string }[] = [
  { id: "light", name: "Very Light", description: "Barely-there tints, maximum whitespace." },
  { id: "soft", name: "Soft", description: "Gentle contrast, balanced professional look." },
  { id: "strong", name: "Stronger", description: "Slightly deeper accents for more presence." },
];

export const DEFAULT_INTENSITY: IntensityId = "soft";

export const PROPOSAL_TEMPLATES: Record<TemplateId, ProposalTemplate> = {
  modern: {
    id: "modern",
    name: "Modern Agency",
    description: "Clean, confident, data-driven. Great default.",
    tone: "Confident, modern, data-forward. Short punchy sentences. Emphasize measurable outcomes.",
    styles: {
      light: {
        root: "bg-white text-slate-700",
        header: "border-b border-slate-100 pb-4",
        title: "text-2xl font-semibold text-slate-800",
        accent: "text-slate-400",
        sectionTitle: "text-base font-semibold text-slate-800",
        investment: "rounded-md border border-slate-100 bg-slate-50/40 p-4",
      },
      soft: {
        root: "bg-white text-slate-800",
        header: "border-b border-slate-200 pb-4",
        title: "text-2xl font-semibold text-slate-900",
        accent: "text-slate-500",
        sectionTitle: "text-base font-semibold text-slate-900",
        investment: "rounded-md border border-slate-200 bg-slate-50/60 p-4",
      },
      strong: {
        root: "bg-white text-slate-900",
        header: "border-b-2 border-slate-300 pb-4",
        title: "text-2xl font-semibold text-slate-950",
        accent: "text-slate-600",
        sectionTitle: "text-base font-semibold text-slate-950",
        investment: "rounded-md border border-slate-300 bg-slate-100 p-4",
      },
    },
  },
  corporate: {
    id: "corporate",
    name: "Corporate Formal",
    description: "Serif, formal tone. For enterprise clients.",
    tone: "Formal, corporate, respectful. Long-form paragraphs. Emphasize compliance, process, and reliability.",
    styles: {
      light: {
        root: "bg-white text-neutral-700 font-serif",
        header: "border-b border-neutral-200 pb-4",
        title: "text-3xl font-semibold tracking-tight text-neutral-800",
        accent: "text-neutral-400",
        sectionTitle: "text-lg font-semibold uppercase tracking-wide text-neutral-800",
        investment: "border border-neutral-200 bg-neutral-50/40 p-4",
      },
      soft: {
        root: "bg-white text-neutral-800 font-serif",
        header: "border-b border-neutral-300 pb-4",
        title: "text-3xl font-semibold tracking-tight text-neutral-900",
        accent: "text-neutral-500",
        sectionTitle: "text-lg font-semibold uppercase tracking-wide text-neutral-900",
        investment: "border border-neutral-300 bg-neutral-50 p-4",
      },
      strong: {
        root: "bg-white text-neutral-900 font-serif",
        header: "border-b-2 border-neutral-400 pb-4",
        title: "text-3xl font-semibold tracking-tight text-neutral-950",
        accent: "text-neutral-600",
        sectionTitle: "text-lg font-semibold uppercase tracking-wide text-neutral-950",
        investment: "border border-neutral-400 bg-neutral-100 p-4",
      },
    },
  },
  bold: {
    id: "bold",
    name: "Bold Creative",
    description: "High contrast, creative agencies and brand work.",
    tone: "Bold, creative, brand-forward. Provocative headlines. Emphasize distinctiveness, creative craft, and cultural impact.",
    styles: {
      light: {
        root: "bg-white text-slate-800",
        header: "border-b border-slate-300 pb-4",
        title: "text-3xl font-bold uppercase tracking-tight",
        accent: "text-slate-500",
        sectionTitle: "text-base font-bold uppercase tracking-wider text-slate-800",
        investment: "rounded-md border border-slate-300 bg-white p-4",
      },
      soft: {
        root: "bg-white text-slate-900",
        header: "border-b border-slate-900 pb-4",
        title: "text-3xl font-bold uppercase tracking-tight",
        accent: "text-slate-600",
        sectionTitle: "text-base font-bold uppercase tracking-wider text-slate-900",
        investment: "rounded-md border border-slate-900 bg-white p-4",
      },
      strong: {
        root: "bg-white text-slate-950",
        header: "border-b-2 border-slate-950 pb-4",
        title: "text-3xl font-bold uppercase tracking-tight",
        accent: "text-slate-700",
        sectionTitle: "text-base font-bold uppercase tracking-wider text-slate-950",
        investment: "rounded-md border-2 border-slate-950 bg-slate-50 p-4",
      },
    },
  },
  minimal: {
    id: "minimal",
    name: "Minimal Freelance",
    description: "Lightweight, personal tone for freelance/small retainers.",
    tone: "Personal, warm, concise. Freelance / small-team voice. Skip jargon.",
    styles: {
      light: {
        root: "bg-white text-slate-600",
        header: "pb-3",
        title: "text-xl font-medium text-slate-800",
        accent: "text-slate-300",
        sectionTitle: "text-sm font-semibold uppercase tracking-wider text-slate-400",
        investment: "border-l-2 border-slate-200 pl-4 py-2",
      },
      soft: {
        root: "bg-white text-slate-700",
        header: "pb-3",
        title: "text-xl font-medium text-slate-900",
        accent: "text-slate-400",
        sectionTitle: "text-sm font-semibold uppercase tracking-wider text-slate-500",
        investment: "border-l-2 border-slate-300 pl-4 py-2",
      },
      strong: {
        root: "bg-white text-slate-800",
        header: "pb-3 border-b border-slate-200",
        title: "text-xl font-medium text-slate-950",
        accent: "text-slate-500",
        sectionTitle: "text-sm font-semibold uppercase tracking-wider text-slate-700",
        investment: "border-l-4 border-slate-400 pl-4 py-2 bg-slate-50/60",
      },
    },
  },
};

export const TEMPLATE_LIST = Object.values(PROPOSAL_TEMPLATES);
export const DEFAULT_TEMPLATE: TemplateId = "modern";
