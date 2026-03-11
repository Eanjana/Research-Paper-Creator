export type PaperStatus = 'draft' | 'complete';

export interface Reference {
  id: string;
  authors: string;
  title: string;
  journal: string;
  year: number;
  url?: string;
  citationText: string;
}

export type PaperSectionKey =
  | 'title'
  | 'abstract'
  | 'introduction'
  | 'literatureReview'
  | 'methodology'
  | 'results'
  | 'conclusion'
  | 'references';

export interface PaperSection {
  key: PaperSectionKey;
  label: string;
  wordCount: number;
  minWords: number;
  maxWords: number;
}

export interface ResearchPaper {
  id: string;
  title: string;
  authors: string[];
  institution: string;
  abstract: string;
  introduction: string;
  literatureReview: string;
  methodology: string;
  results: string;
  conclusion: string;
  references: Reference[];
  createdAt: string;
  updatedAt: string;
  status: PaperStatus;
}

