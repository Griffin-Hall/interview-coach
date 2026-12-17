# Product
<!-- impeccable:product-schema 1 -->

## Platform
web

## Users
- **Primary:** job seekers preparing for customer support, technical support/SaaS and behavioral interviews. They practise alone at a desk, often in the evening before an interview, wanting honest and specific feedback rather than generic tips.
- **Secondary:** recruiters and hiring managers who reach the site through the owner's résumé link. They arrive cold, decide within seconds whether it is a real, working product, and may try one question.

## Product Purpose
A free practice tool that asks realistic interview questions, takes typed or spoken answers, and returns a score with specific strengths, gaps and a follow-up question. Success means a user leaves knowing exactly what to improve next, and a recruiter sees a polished, working product within one minute.

## Positioning
Answers are scored on a visible rubric (structure, specifics, impact, relevance, each 1-5), and the server, not the model, computes the overall score out of 100. Questions can also be generated from a pasted job description. When the AI is unavailable or the daily limit is reached, built-in coaching still scores and reviews the answer.

## Operating Context
- One sitting, usually 10-30 minutes: pick a track (or paste a job description), answer up to 10 questions, read the feedback, optionally answer the follow-up, then review the session summary.
- Voice input uses the browser's speech recognition; read-aloud uses OpenAI text-to-speech.
- History is saved in the visitor's own browser; there are no accounts.
- The backend runs on Render's free tier and can take about 50 seconds to wake.

## Capabilities and Constraints
- Tracks: Customer Support Operations, Technical Support / SaaS, Behavioral (STAR), each 20 questions; a session draws a random 10. Custom interviews generate 5-8 questions from a job description or role description.
- Limits: answers up to 4,000 characters; job descriptions up to 8,000; per-visitor rate limits and daily AI caps.
- Stack is fixed: React 19 + Vite frontend on GitHub Pages under `/interview-coach/`, Express backend on Render. No routing library; views switch in `App.tsx`.
- Copy-as-Markdown export of a session summary.

## Brand Commitments
- Name: AI Interview Coach.
- Personality (confirmed): calm and confident, like a good coach: focused, encouraging, precise.
- The first screen is a short introduction above the practice tool (confirmed), because recruiters arrive cold.

## Evidence on Hand
- Real behaviour to show: live scoring examples (a strong answer scored 80-90, a vague answer 20 in testing).
- No testimonials, user counts, logos or press exist. Do not invent any.

## Product Principles
1. Feedback must be specific enough to act on in the next answer.
2. Show the product working, not claims about it.
3. The practice flow stays fast and distraction-free; the intro never gets in the way of starting.
4. Honest about limits: say when built-in coaching replaced the AI, and that history stays in this browser.

## Accessibility & Inclusion
No specific requirement stated (assumed target: WCAG 2.2 AA). Voice input must never be the only way to answer, and motion must respect reduced-motion settings.
