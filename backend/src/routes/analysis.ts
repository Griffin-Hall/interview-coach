import { Router, Request, Response } from 'express';
import { InterviewType, AnalyzeRequest, AnalyzeResponse } from '../types';
import { analyzeAnswerWithAI } from '../services/aiAnalysis';

const router = Router();
const MAX_QUESTION_CHARS = 600;
const MAX_ANSWER_CHARS = 4000;

// POST /api/analyze-answer - Analyze a candidate's interview answer
router.post('/', async (req: Request, res: Response) => {
  try {
    const { question, answer, interviewType } = req.body as AnalyzeRequest;
    
    // Validate required fields
    if (!question || typeof question !== 'string') {
      res.status(400).json({ error: 'Question is required and must be a string' });
      return;
    }
    
    if (!answer || typeof answer !== 'string') {
      res.status(400).json({ error: 'Answer is required and must be a string' });
      return;
    }
    
    if (!interviewType || typeof interviewType !== 'string') {
      res.status(400).json({ error: 'Interview type is required' });
      return;
    }
    
    // Validate interview type
    const validTypes: InterviewType[] = ['cs_ops', 'tech_support', 'behavioral', 'custom'];
    if (!validTypes.includes(interviewType as InterviewType)) {
      res.status(400).json({ 
        error: 'Invalid interview type. Must be one of: cs_ops, tech_support, behavioral, custom' 
      });
      return;
    }
    
    if (question.length > MAX_QUESTION_CHARS) {
      res.status(400).json({ error: `Question is too long (maximum ${MAX_QUESTION_CHARS} characters).` });
      return;
    }

    if (answer.length > MAX_ANSWER_CHARS) {
      res.status(400).json({
        error: `Answer is too long. Please keep it under ${MAX_ANSWER_CHARS} characters (about 3-4 minutes spoken).`
      });
      return;
    }

    // Check for minimum answer length
    if (answer.trim().length < 20) {
      res.status(400).json({ 
        error: 'Answer is too short. Please provide a more detailed response (at least 20 characters).' 
      });
      return;
    }
    
    // Call AI analysis service
    const analysis = await analyzeAnswerWithAI(question, answer, interviewType as InterviewType);
    
    const response: AnalyzeResponse = {
      strengths: analysis.strengths,
      gaps: analysis.gaps,
      followUp: analysis.followUp,
      scores: analysis.scores,
      overall: analysis.overall,
      meta: analysis.meta
    };
    
    res.json(response);
    
  } catch (error) {
    console.error('Error analyzing answer:', error);
    res.status(500).json({ 
      error: 'Failed to analyze answer. Please try again later.' 
    });
  }
});

export default router;
