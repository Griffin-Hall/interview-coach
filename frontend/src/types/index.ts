export type InterviewType = 'cs_ops' | 'tech_support' | 'behavioral' | 'custom';
export type QuestionCategory = InterviewType;
export type CustomQuestionMode = 'job_description' | 'role_prompt';
export type SpeechVoice =
  | 'alloy'
  | 'ash'
  | 'ballad'
  | 'coral'
  | 'echo'
  | 'fable'
  | 'nova'
  | 'onyx'
  | 'sage'
  | 'shimmer'
  | 'verse';

export interface Question {
  id: string;
  category: QuestionCategory;
  text: string;
  tags?: string[];
}

export interface QuestionPagination {
  current: number;
  total: number;
  hasMore: boolean;
}

export interface QuestionResponse {
  question: Question;
  pagination: QuestionPagination;
}

export interface AnalyzeRequest {
  question: string;
  answer: string;
  interviewType: InterviewType;
}

export interface AnalyzeMeta {
  source: 'llm' | 'fallback';
  message?: string;
}

export type ScoreCriterion = 'structure' | 'specificity' | 'impact' | 'relevance';

/** Each criterion is scored 1-5. */
export type AnswerScores = Record<ScoreCriterion, number>;

export interface AnalyzeResponse {
  strengths: string[];
  gaps: string[];
  followUp: string;
  scores: AnswerScores;
  /** 0-100, computed by the server from the four criteria. */
  overall: number;
  meta?: AnalyzeMeta;
}

export interface GenerateCustomQuestionsRequest {
  mode: CustomQuestionMode;
  input: string;
  questionCount?: number;
}

export interface GenerateCustomQuestionsResponse {
  roleLabel: string;
  questions: Question[];
  meta: AnalyzeMeta;
}

export interface GenerateSpeechRequest {
  text: string;
  voice?: SpeechVoice;
}

export interface SpeechVoicesResponse {
  voices: SpeechVoice[];
  defaultVoice: SpeechVoice;
}

export interface QAExchange {
  questionId: string;
  questionText: string;
  userAnswer: string;
  aiStrengths: string[];
  aiGaps: string[];
  aiFollowUp: string;
  /** Missing on sessions saved before scoring existed. */
  scores?: AnswerScores;
  overall?: number;
  /** 2+ when the candidate retried the same question. */
  attempt?: number;
  /** Score of the previous attempt at this question, for before/after. */
  previousOverall?: number;
  previousScores?: AnswerScores;
  /** AI rewrite of this answer, if the candidate asked for one. */
  improvedAnswer?: string;
  delivery?: DeliveryStats;
}

/** Counted from the answer text and timing; no AI involved. */
export interface DeliveryStats {
  words: number;
  /** Seconds from first input to submit. */
  seconds: number;
  /** Words per minute, only for spoken answers. */
  wpm: number | null;
  spoken: boolean;
  fillerTotal: number;
  fillers: Record<string, number>;
}

export interface ImproveAnswerResponse {
  improvedAnswer: string;
  changes: string[];
}

export interface InterviewSession {
  id?: string;
  type: InterviewType;
  exchanges: QAExchange[];
  createdAt?: string;
  updatedAt?: string;
  durationSeconds?: number;
  questionsAsked?: number;
  answersAnalyzed?: number;
  reason?: 'completed' | 'ended_early';
  customRoleLabel?: string;
  customQuestionMode?: CustomQuestionMode;
}

export interface CategoryInfo {
  id: InterviewType;
  name: string;
  count: number;
}

export interface SessionRunStats {
  questionsAnswered: number;
  /** Average overall score (0-100) over scored answers; null if none were scored. */
  averageScore: number | null;
  /** Average per criterion (1-5); null if no answers were scored. */
  criteriaAverages: AnswerScores | null;
  /** Lowest-scoring criterion, the one to practise next. */
  weakestCriterion: ScoreCriterion | null;
  timeSpentSeconds: number;
}

export interface VisitStats {
  questionsAsked: number;
  answersAnalyzed: number;
  perType: Record<InterviewType, number>;
  startedAt: string;
}
