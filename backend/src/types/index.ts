import { QuestionCategory } from '../data/questions';

export type InterviewType = QuestionCategory;

export interface AnalyzeRequest {
  question: string;
  answer: string;
  interviewType: InterviewType;
}

export interface AnalyzeMeta {
  source: 'llm' | 'fallback';
  message?: string;
}

/** Each criterion is 1-5. */
export interface AnswerScores {
  structure: number;
  specificity: number;
  impact: number;
  relevance: number;
}

export interface AnalyzeResponse {
  strengths: string[];
  gaps: string[];
  followUp: string;
  scores: AnswerScores;
  /** 0-100, computed from scores. */
  overall: number;
  meta?: AnalyzeMeta;
}

export type CustomQuestionMode = 'job_description' | 'role_prompt';

export interface GeneratedCustomQuestion {
  id: string;
  category: 'custom';
  text: string;
  tags?: string[];
}

export interface GenerateCustomQuestionsRequest {
  mode: CustomQuestionMode;
  input: string;
  questionCount?: number;
}

export interface GenerateCustomQuestionsResponse {
  roleLabel: string;
  questions: GeneratedCustomQuestion[];
  meta: {
    source: 'llm' | 'fallback';
    message?: string;
  };
}
