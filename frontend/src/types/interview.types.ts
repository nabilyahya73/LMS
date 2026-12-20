export type ExperienceLevel = "Junior" | "Mid-Level" | "Senior";
export type DifficultyLevel = "Easy" | "Medium" | "Hard";
export type InterviewPhase = 1 | 2 | 3;

export interface CompanyRound {
  name: string;
  minutes: number | null;
  format: string | null;
}

export interface InterviewCompanyRecord {
  id: string;
  company: string;
  slug: string;
  url: string | null;
  questionsCount: number;
  lastReported: string | null;
  loopSummary: string | null;
  rounds: CompanyRound[];
}

export interface JobAnalysisResult {
  jobTitle: string;
  company: string;
  matchedCompanySlug: string | null;
  loopSummary: string | null;
  rounds: CompanyRound[];
  experienceLevel: ExperienceLevel;
  difficulty: DifficultyLevel;
  requiredSkills: string[];
  languages: string[];
  frameworksAndTechnologies: string[];
  experienceBenchmark: string;
  responsibilities: string[];
  softSkills: string[];
  engineeringRequirements: string[];
  whiteboardPrompt: string;
  whiteboardChecklist: string[];
  referenceQuestionsCount: number;
}

export interface GeneratedQuestionTurn {
  id: string;
  phase: InterviewPhase;
  phaseLabel: string;
  topic: string;
  prompt: string;
  codeSnippet?: string;
  contextHint: string;
  sourceCompany?: string;
  sourceQuestionId?: string;
  sourceQuestionUrl?: string | null;
  isFollowUp?: boolean;
}

export interface TurnEvaluationResult {
  score: number;
  feedback: string;
  correctAspects: string[];
  missingOrIncorrect: string[];
  improvedAnswer: string;
  followUpQuestion?: string;
}

export interface AnsweredQuestionTurn extends GeneratedQuestionTurn {
  answer?: string;
  codeAnswer?: string;
  codeLanguage?: string;
  evaluation?: TurnEvaluationResult;
}

export interface PrepareInterviewResponse {
  analysis: JobAnalysisResult;
  questions: GeneratedQuestionTurn[];
  phases: {
    phase1: GeneratedQuestionTurn[];
    phase2: GeneratedQuestionTurn[];
    phase3: GeneratedQuestionTurn[];
  };
  databaseStats: {
    companiesLoaded: number;
    questionsAnalyzed: number;
    matchedCompany: string | null;
  };
}

export interface WhiteboardNode {
  id: string;
  type:
    | "Client"
    | "API Gateway"
    | "Service"
    | "Database"
    | "Cache"
    | "Queue"
    | "Note";
  label: string;
  x: number;
  y: number;
}

export interface FinalInterviewReportResult {
  overallScore: number;
  hrScore: number;
  techScore: number;
  whiteboardScore: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  whiteboardCritique: {
    architecture: string;
    dataAndApi: string;
    securityAndScale: string;
  };
  recommendedCourses: Array<{
    id: string;
    title: string;
    slug?: string;
    reason: string;
  }>;
}
