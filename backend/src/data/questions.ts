export type QuestionCategory = 'cs_ops' | 'tech_support' | 'behavioral' | 'custom';

export interface Question {
  id: string;
  category: QuestionCategory;
  text: string;
  tags?: string[];
}

export const questionBank: Question[] = [
  // Customer Support Operations (cs_ops)
  {
    id: 'cs_ops_001',
    category: 'cs_ops',
    text: 'A customer is frustrated because they received the wrong order for the third time. How would you handle this situation?',
    tags: ['conflict', 'process', 'retention']
  },
  {
    id: 'cs_ops_002',
    category: 'cs_ops',
    text: 'Describe how you would prioritize support tickets when you have 50+ in the queue with varying urgency levels.',
    tags: ['process', 'time-management', 'prioritization']
  },
  {
    id: 'cs_ops_003',
    category: 'cs_ops',
    text: 'A VIP customer is demanding a feature that your product team has decided not to build. How do you communicate this?',
    tags: ['communication', 'expectation-setting', 'product']
  },
  {
    id: 'cs_ops_004',
    category: 'cs_ops',
    text: 'How would you identify and address a recurring customer pain point that isn\'t being tracked by your current metrics?',
    tags: ['metrics', 'proactive', 'process-improvement']
  },
  {
    id: 'cs_ops_005',
    category: 'cs_ops',
    text: 'Walk me through how you would onboard a new enterprise customer to ensure their long-term success.',
    tags: ['onboarding', 'enablement', 'relationship-building']
  },
  
  // Tech Support / SaaS (tech_support)
  {
    id: 'tech_001',
    category: 'tech_support',
    text: 'A customer reports that your SaaS application is loading slowly. What steps would you take to troubleshoot?',
    tags: ['troubleshooting', 'performance', 'technical']
  },
  {
    id: 'tech_002',
    category: 'tech_support',
    text: 'How would you explain a complex API integration issue to a non-technical customer?',
    tags: ['communication', 'technical', 'translation']
  },
  {
    id: 'tech_003',
    category: 'tech_support',
    text: 'A customer has broken their SSO configuration and can\'t access the platform. Describe your troubleshooting approach.',
    tags: ['troubleshooting', 'sso', 'security', 'urgent']
  },
  {
    id: 'tech_004',
    category: 'tech_support',
    text: 'What information would you gather before escalating a bug report to the engineering team?',
    tags: ['process', 'bug-reporting', 'documentation']
  },
  {
    id: 'tech_005',
    category: 'tech_support',
    text: 'A customer wants to export 5 years of historical data but encounters timeout errors. How would you help?',
    tags: ['technical', 'data', 'workarounds', 'problem-solving']
  },
  
  // Behavioral (STAR-style)
  {
    id: 'beh_001',
    category: 'behavioral',
    text: 'Tell me about a time when you had to deal with a very difficult customer or stakeholder. What was the situation and how did you handle it?',
    tags: ['conflict', 'communication', 'star-method']
  },
  {
    id: 'beh_002',
    category: 'behavioral',
    text: 'Describe a situation where you had to learn something completely new quickly to solve a problem.',
    tags: ['learning', 'adaptability', 'problem-solving', 'star-method']
  },
  {
    id: 'beh_003',
    category: 'behavioral',
    text: 'Give me an example of a time when you identified a process that needed improvement and took the initiative to fix it.',
    tags: ['initiative', 'process-improvement', 'ownership', 'star-method']
  },
  {
    id: 'beh_004',
    category: 'behavioral',
    text: 'Tell me about a time when you made a mistake at work. How did you handle it and what did you learn?',
    tags: ['accountability', 'growth-mindset', 'learning', 'star-method']
  },
  {
    id: 'beh_005',
    category: 'behavioral',
    text: 'Describe a situation where you had to work with a team member who wasn\'t pulling their weight. How did you address it?',
    tags: ['collaboration', 'conflict', 'teamwork', 'star-method']
  },
  {
    id: 'beh_006',
    category: 'behavioral',
    text: 'Tell me about a time when you had to meet a tight deadline with competing priorities. How did you manage your time?',
    tags: ['time-management', 'prioritization', 'pressure', 'star-method']
  },
  {
    id: 'cs_ops_006',
    category: 'cs_ops',
    text: "A customer threatens to post a negative review publicly unless they get a full refund that's outside policy. How do you respond?",
    tags: ['de-escalation', 'policy', 'retention']
  },
  {
    id: 'cs_ops_007',
    category: 'cs_ops',
    text: "Your team's CSAT dropped 10 points over the last month. How would you find out why and what would you do about it?",
    tags: ['metrics', 'root-cause', 'process-improvement']
  },
  {
    id: 'cs_ops_008',
    category: 'cs_ops',
    text: "A product outage is generating hundreds of tickets an hour. How do you organize the support response?",
    tags: ['incident', 'prioritization', 'communication']
  },
  {
    id: 'cs_ops_009',
    category: 'cs_ops',
    text: "How would you write a macro or canned response that still feels personal to the customer?",
    tags: ['writing', 'efficiency', 'empathy']
  },
  {
    id: 'cs_ops_010',
    category: 'cs_ops',
    text: "A long-time customer says they're cancelling because a competitor is cheaper. What do you do?",
    tags: ['retention', 'negotiation', 'value']
  },
  {
    id: 'cs_ops_011',
    category: 'cs_ops',
    text: "How do you decide when a customer issue should be escalated to a manager versus handled by you?",
    tags: ['judgment', 'escalation', 'ownership']
  },
  {
    id: 'cs_ops_012',
    category: 'cs_ops',
    text: "A customer is angry because a previous agent promised something that isn't possible. How do you handle it?",
    tags: ['expectation-setting', 'ownership', 'trust']
  },
  {
    id: 'cs_ops_013',
    category: 'cs_ops',
    text: "What metrics would you track to know whether a support team is doing a good job, and why?",
    tags: ['metrics', 'kpis', 'operations']
  },
  {
    id: 'cs_ops_014',
    category: 'cs_ops',
    text: "How would you go about reducing first response time without hurting quality?",
    tags: ['efficiency', 'process', 'quality']
  },
  {
    id: 'cs_ops_015',
    category: 'cs_ops',
    text: "A customer keeps contacting support about the same issue through chat, email and phone. How would you manage this?",
    tags: ['omnichannel', 'process', 'communication']
  },
  {
    id: 'cs_ops_016',
    category: 'cs_ops',
    text: "How would you collect customer feedback and turn it into something the product team acts on?",
    tags: ['voice-of-customer', 'collaboration', 'product']
  },
  {
    id: 'cs_ops_017',
    category: 'cs_ops',
    text: "Describe how you would build or improve a help center article for a common question.",
    tags: ['self-service', 'writing', 'deflection']
  },
  {
    id: 'cs_ops_018',
    category: 'cs_ops',
    text: "A customer is upset but the issue was caused by their own mistake. How do you handle the conversation?",
    tags: ['empathy', 'tact', 'communication']
  },
  {
    id: 'cs_ops_019',
    category: 'cs_ops',
    text: "How would you handle a customer who is abusive toward you or your team?",
    tags: ['boundaries', 'policy', 'composure']
  },
  {
    id: 'cs_ops_020',
    category: 'cs_ops',
    text: "If you were given ownership of the support queue on a holiday weekend with half the staff, how would you plan it?",
    tags: ['planning', 'staffing', 'prioritization']
  },
  {
    id: 'tech_006',
    category: 'tech_support',
    text: "A customer says they can't log in, but you can see their account is active. Walk me through how you'd troubleshoot it.",
    tags: ['authentication', 'troubleshooting', 'process']
  },
  {
    id: 'tech_007',
    category: 'tech_support',
    text: "Webhooks from your platform stopped reaching a customer's server. How would you investigate?",
    tags: ['integrations', 'api', 'debugging']
  },
  {
    id: 'tech_008',
    category: 'tech_support',
    text: "How do you reproduce a bug that only one customer is seeing?",
    tags: ['reproduction', 'debugging', 'environment']
  },
  {
    id: 'tech_009',
    category: 'tech_support',
    text: "A customer reports that data in a report doesn't match what they see in the dashboard. What would you check?",
    tags: ['data', 'analysis', 'troubleshooting']
  },
  {
    id: 'tech_010',
    category: 'tech_support',
    text: "Explain what an HTTP 401, 403, 404 and 500 error mean, and how each changes your next step.",
    tags: ['http', 'api', 'fundamentals']
  },
  {
    id: 'tech_011',
    category: 'tech_support',
    text: "A customer's API calls are failing with rate limit errors. How would you help them?",
    tags: ['api', 'rate-limits', 'guidance']
  },
  {
    id: 'tech_012',
    category: 'tech_support',
    text: "How would you use browser developer tools to diagnose a problem a customer is having in a web app?",
    tags: ['devtools', 'browser', 'debugging']
  },
  {
    id: 'tech_013',
    category: 'tech_support',
    text: "A release went out and several customers report a feature is broken. What do you do in the first 30 minutes?",
    tags: ['incident', 'escalation', 'communication']
  },
  {
    id: 'tech_014',
    category: 'tech_support',
    text: "How would you explain DNS, and why a recently changed DNS record might not work yet, to a customer?",
    tags: ['networking', 'dns', 'communication']
  },
  {
    id: 'tech_015',
    category: 'tech_support',
    text: "A customer asks for a workaround to a known bug that won't be fixed for months. How do you approach that?",
    tags: ['workarounds', 'expectation-setting', 'product']
  },
  {
    id: 'tech_016',
    category: 'tech_support',
    text: "What would you include in an internal knowledge base article after solving a tricky technical issue?",
    tags: ['documentation', 'knowledge-base', 'team-enablement']
  },
  {
    id: 'tech_017',
    category: 'tech_support',
    text: "A customer gives you a log file with thousands of lines. How do you find the relevant errors quickly?",
    tags: ['logs', 'analysis', 'efficiency']
  },
  {
    id: 'tech_018',
    category: 'tech_support',
    text: "How do you handle a ticket where you don't know the answer and nobody on your team does either?",
    tags: ['learning', 'resourcefulness', 'ownership']
  },
  {
    id: 'tech_019',
    category: 'tech_support',
    text: "A customer's integration works in testing but fails in production. What could cause that and how would you narrow it down?",
    tags: ['environments', 'configuration', 'debugging']
  },
  {
    id: 'tech_020',
    category: 'tech_support',
    text: "How would you prioritize between a bug affecting one large customer and a smaller issue affecting many small customers?",
    tags: ['prioritization', 'impact', 'judgment']
  },
  {
    id: 'beh_007',
    category: 'behavioral',
    text: "Tell me about a time you went above and beyond for a customer or colleague.",
    tags: ['ownership', 'service', 'star-method']
  },
  {
    id: 'beh_008',
    category: 'behavioral',
    text: "Describe a time you disagreed with your manager. What did you do?",
    tags: ['communication', 'conflict', 'star-method']
  },
  {
    id: 'beh_009',
    category: 'behavioral',
    text: "Tell me about a time you received critical feedback. How did you respond?",
    tags: ['growth', 'feedback', 'star-method']
  },
  {
    id: 'beh_010',
    category: 'behavioral',
    text: "Give an example of a goal you set and how you achieved it.",
    tags: ['goal-setting', 'initiative', 'star-method']
  },
  {
    id: 'beh_011',
    category: 'behavioral',
    text: "Tell me about a time you had to explain something complex to someone without your background.",
    tags: ['communication', 'clarity', 'star-method']
  },
  {
    id: 'beh_012',
    category: 'behavioral',
    text: "Describe a time you had to make a decision without all the information you wanted.",
    tags: ['judgment', 'ambiguity', 'star-method']
  },
  {
    id: 'beh_013',
    category: 'behavioral',
    text: "Tell me about a time you helped a teammate who was struggling.",
    tags: ['teamwork', 'mentoring', 'star-method']
  },
  {
    id: 'beh_014',
    category: 'behavioral',
    text: "Describe a time when a project or plan failed. What happened and what did you learn?",
    tags: ['failure', 'learning', 'star-method']
  },
  {
    id: 'beh_015',
    category: 'behavioral',
    text: "Tell me about a time you had to adapt to a big change at work.",
    tags: ['adaptability', 'change', 'star-method']
  },
  {
    id: 'beh_016',
    category: 'behavioral',
    text: "Give an example of when you had to persuade someone to see things your way.",
    tags: ['influence', 'persuasion', 'star-method']
  },
  {
    id: 'beh_017',
    category: 'behavioral',
    text: "Tell me about a time you handled several urgent requests at once.",
    tags: ['multitasking', 'prioritization', 'star-method']
  },
  {
    id: 'beh_018',
    category: 'behavioral',
    text: "Describe a time you took ownership of a problem that wasn't strictly your responsibility.",
    tags: ['ownership', 'initiative', 'star-method']
  },
  {
    id: 'beh_019',
    category: 'behavioral',
    text: "Tell me about your proudest accomplishment at work and why it matters to you.",
    tags: ['impact', 'motivation', 'star-method']
  },
  {
    id: 'beh_020',
    category: 'behavioral',
    text: "Describe a time you worked with someone whose style was very different from yours.",
    tags: ['collaboration', 'empathy', 'star-method']
  }
];

// Helper function to get questions by category
export function getQuestionsByCategory(category: QuestionCategory): Question[] {
  return questionBank.filter(q => q.category === category);
}

// Helper function to get a single question by ID
export function getQuestionById(id: string): Question | undefined {
  return questionBank.find(q => q.id === id);
}

/** Questions per practice session; each session draws a different random set. */
export const SESSION_LENGTH = 10;

/** Deterministic shuffle so a session's order is stable across requests with the same seed. */
function seededShuffle<T>(items: T[], seed: number): T[] {
  let state = seed >>> 0 || 1;
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Next question in a session. With a seed, the category is shuffled by that seed
 * and capped at SESSION_LENGTH; without one, questions come in bank order.
 */
export function getNextQuestion(
  category: QuestionCategory,
  lastId?: string,
  seed?: number
): { question: Question | null; hasMore: boolean; total: number; currentIndex: number } {
  const all = getQuestionsByCategory(category);
  const questions =
    seed === undefined ? all : seededShuffle(all, seed).slice(0, SESSION_LENGTH);

  if (questions.length === 0) {
    return { question: null, hasMore: false, total: 0, currentIndex: 0 };
  }

  let currentIndex = 0;
  if (lastId) {
    const lastIndex = questions.findIndex(q => q.id === lastId);
    if (lastIndex !== -1) {
      currentIndex = lastIndex + 1;
    }
  }

  const question = currentIndex < questions.length ? questions[currentIndex] : null;
  const hasMore = currentIndex < questions.length - 1;

  return {
    question,
    hasMore,
    total: questions.length,
    currentIndex: question ? currentIndex + 1 : 0
  };
}
