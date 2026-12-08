export type DocumentTheme = {
  fontFamily: string;
  bodyFontSize: string;
  margins: "small" | "normal" | "large";
  headings: {
    h1: string;
    h2: string;
    h3: string;
  };
};

export type ProseMirrorDocument = Record<string, unknown>;

export type DocumentContent = {
  version: string;
  format: "prosemirror";
  content: ProseMirrorDocument;
  theme?: DocumentTheme;
};

export type DocumentImportStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed";

export type DocumentImportSourceType = "word" | "markdown";

export type DocumentImportJob = {
  id: string;
  document_id?: string | null;
  composition_id?: string | null;
  filename: string;
  status: DocumentImportStatus;
  source_type?: DocumentImportSourceType;
  error?: string | null;
  error_message?: string | null;
  error_code?: string | null;
  kind?: "document" | "composition";
  rasterize?: boolean;
  envelope?: DocumentContent | null;
};
