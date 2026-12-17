import axios from 'axios';
import type {
  QuestionResponse,
  QuestionCategory,
  AnalyzeRequest,
  AnalyzeResponse,
  GenerateSpeechRequest,
  SpeechVoicesResponse,
  GenerateCustomQuestionsRequest,
  GenerateCustomQuestionsResponse,
  CategoryInfo,
  ImproveAnswerResponse
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Health check
export const checkHealth = async () => {
  const response = await api.get('/health');
  return response.data;
};

// Questions API
/** `seed` picks this session's random set of questions; reuse it for every call in a session. */
export const fetchQuestions = async (
  category: QuestionCategory,
  lastId?: string,
  seed?: number
): Promise<QuestionResponse> => {
  const params = new URLSearchParams();
  params.append('category', category);
  if (lastId) params.append('lastId', lastId);
  if (seed !== undefined) params.append('seed', String(seed));
  
  const response = await api.get(`/questions?${params.toString()}`);
  return response.data;
};

export const fetchCategories = async (): Promise<{ categories: CategoryInfo[] }> => {
  const response = await api.get('/questions/categories');
  return response.data;
};

export const generateCustomQuestions = async (
  data: GenerateCustomQuestionsRequest
): Promise<GenerateCustomQuestionsResponse> => {
  const response = await api.post('/questions/custom', data);
  return response.data;
};

export const generateSpeechAudio = async (data: GenerateSpeechRequest): Promise<Blob> => {
  try {
    const response = await api.post('/speech', data, {
      responseType: 'blob'
    });

    return response.data as Blob;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
      const contentType = error.response.headers?.['content-type'];

      if (typeof contentType === 'string' && contentType.includes('application/json')) {
        const bodyText = await error.response.data.text();

        let message = 'Failed to generate speech audio.';
        try {
          message = (JSON.parse(bodyText) as { error?: string }).error || message;
        } catch {
          // Not JSON; keep the generic message.
        }
        throw new Error(message);
      }
    }

    throw error;
  }
};

export const fetchSpeechVoices = async (): Promise<SpeechVoicesResponse> => {
  const response = await api.get('/speech/voices');
  return response.data;
};

// Analysis API
export const analyzeAnswer = async (data: AnalyzeRequest): Promise<AnalyzeResponse> => {
  const response = await api.post('/analyze-answer', data);
  return response.data;
};

export default api;

/** Pulls the server's error message out of a failed request. */
export const apiErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError(error)) {
    const message = (error.response?.data as { error?: string } | undefined)?.error;
    if (message) return message;
  }
  return fallback;
};

export const improveAnswer = async (data: { question: string; answer: string }): Promise<ImproveAnswerResponse> => {
  const response = await api.post('/improve-answer', data);
  return response.data as ImproveAnswerResponse;
};

/** Server-side speech-to-text, for browsers without built-in speech recognition. */
export const transcribeAudio = async (audio: Blob): Promise<string> => {
  const response = await api.post('/transcribe', audio, {
    headers: { 'Content-Type': audio.type.split(';')[0] || 'audio/webm' }
  });
  return (response.data as { text: string }).text;
};
