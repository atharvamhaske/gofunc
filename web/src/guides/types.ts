export type CaptureRun = { g: number; start: number; end: number; m: number };
export type RunnableInterval = { g: number; start: number; end: number };
export type Capture = {
  lab: string;
  gomaxprocs: number;
  goVersion: string;
  durationNs: number;
  elapsedNs: number;
  processorsObserved: number[];
  processorCount: number;
  rows: { p: number; runs: CaptureRun[] }[];
  runnable: RunnableInterval[];
  goroutines: { id: number; name: string }[];
};

export type CaptureBundle = {
  goVersion: string;
  logicalCPUs: number;
  captured: string;
  machine: string;
  captures: Record<string, Record<string, Capture>>;
};

export type GuideLink = { href: string; label: string };
export type GuideFaq = { question: string; answer: string };
export type GuideTable = { caption: string; headers: string[]; rows: string[][] };
export type GuideBlock =
  | { type: 'p'; text: string }
  | { type: 'h3'; text: string; id: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'code'; lang: string; filename?: string; code: string }
  | { type: 'table'; table: GuideTable }
  | { type: 'note'; text: string };

export type GuideSection = {
  id: string;
  title: string;
  blocks: GuideBlock[];
};

export type Guide = {
  slug: string;
  path: string;
  primaryQuery: string;
  title: string;
  description: string;
  h1: string;
  answer: string;
  author: string;
  datePublished: string;
  dateModified: string;
  goVersionChecked: string;
  sections: GuideSection[];
  faq: GuideFaq[];
  sources: GuideLink[];
  related: GuideLink[];
};
