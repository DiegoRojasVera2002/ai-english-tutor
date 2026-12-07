export interface Correction {
  original: string;
  fixed: string;
  explanation: string;
}

export interface TutorResponse {
  transcript: string;
  corrected: string;
  corrections: Correction[];
  tip: string;
  fluency_score: number;
  duration_ms: number;
}

export interface Message {
  id: string;
  type: "user" | "tutor";
  timestamp: Date;
  // user message
  transcript?: string;
  corrected?: string;
  corrections?: Correction[];
  tip?: string;
  fluency_score?: number;
  // tutor message
  text?: string;
}
