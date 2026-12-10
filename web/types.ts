export interface Workspace {
  id: string;
  title: string;
  objective: string;
  version: number;
}

export interface SourceSummary {
  id: string;
  workspaceId: string;
  title: string;
  canonicalUrl: string;
  type: string;
  status: string;
  version: string;
}

export interface Section {
  id: string;
  heading: string;
  anchor?: string;
  text: string;
  html: string;
  page?: { number: number; width: number; height: number };
}

export interface SourceFigure {
  id: string;
  sectionId: string;
  url: string;
  caption?: string;
  alt?: string;
}

export interface SourceLink {
  id: string;
  url: string;
  label: string;
  sectionId: string;
  context: string;
  type: string;
}

export interface Source extends SourceSummary {
  originalUrl: string;
  retrievedAt: string;
  author?: string;
  sections: Section[];
  links: SourceLink[];
  figures?: SourceFigure[];
  assetIds?: string[];
  message?: string;
}

export interface Evidence {
  workspaceId: string;
  workspaceTitle?: string;
  sourceId: string;
  title?: string;
  version: string;
  sectionId: string;
  passage: string;
  url?: string;
}

export interface Entry {
  id: string;
  kind: string;
  text: string;
  title?: string;
  nextQuestion?: string;
  conversationUrl?: string;
  evidence?: Evidence[];
  answer?: string;
  feedback?: string;
  createdAt: string;
}

export interface Reading {
  enabled: boolean;
  trackingId?: string;
  sourceId?: string;
  version?: string;
  sectionId?: string;
  position?: number;
  activeSeconds?: number;
}

export interface Edge {
  sourceId: string;
  version: string;
  linkId: string;
  targetId: string;
  url: string;
  type: string;
  context: string;
  sectionId: string;
}

export interface WorkspaceState {
  workspace: Workspace | null;
  openSourceId?: string;
  openView?: "interview" | "brief" | "reviews" | "studio";
  workspaces: Workspace[];
  sources: SourceSummary[];
  relationships: Edge[];
  entries: Entry[];
  reading: Reading | null;
  autoImport?: boolean;
  autoImportDefault?: boolean;
}

export interface Connection {
  kind: "suggestion" | "hypothesis";
  title: string;
  why: string;
  evidence: Evidence[];
  question: string;
}

export interface Passage {
  workspaceId: string;
  sourceId: string;
  version: string;
  originalUrl: string;
  canonicalUrl: string;
  sectionId: string;
  section: string;
  passage: string;
  surroundingContext: string;
  page?: number;
  figure?: SourceFigure;
}

export interface PreviewData {
  token: string;
  operation?: string;
  summary: string;
  changes: Record<string, unknown>;
  expiresAt: string;
  workspaceId?: string;
  workspaceTitle?: string;
}
