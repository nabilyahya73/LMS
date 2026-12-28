import { type Pool } from "mysql2/promise";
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
export interface InterviewQuestionRecord {
    id: string;
    companyId: string | null;
    company: string;
    companySlug: string;
    question: string;
    url: string | null;
    type: string;
    round: string;
    frequency: string | null;
    lastAsked: string | null;
}
export interface PrepareInterviewInput {
    jobTitle: string;
    jobDescription: string;
    company?: string | undefined;
    companySlug?: string | undefined;
    experienceLevel?: ExperienceLevel | undefined;
    difficulty?: DifficultyLevel | undefined;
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
    codeSnippet?: string | undefined;
    contextHint: string;
    sourceCompany?: string | undefined;
    sourceQuestionId?: string | undefined;
    sourceQuestionUrl?: string | null | undefined;
    isFollowUp?: boolean | undefined;
}
export interface PrepareInterviewResult {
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
export interface TurnEvaluationResult {
    score: number;
    feedback: string;
    correctAspects: string[];
    missingOrIncorrect: string[];
    improvedAnswer: string;
    followUpQuestion?: string | undefined;
}
export interface WhiteboardElementInput {
    id: string;
    type: string;
    label?: string | undefined;
}
export interface FinalReportInput {
    analysis: JobAnalysisResult;
    durationSeconds: number;
    questions: Array<{
        id: string;
        phase: InterviewPhase;
        topic: string;
        prompt: string;
        answer?: string | undefined;
        evaluation?: TurnEvaluationResult | undefined;
    }>;
    whiteboardElements?: WhiteboardElementInput[] | undefined;
    whiteboardExplanation?: string | undefined;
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
        slug?: string | undefined;
        reason: string;
    }>;
}
export declare class InterviewService {
    private readonly pool;
    constructor(pool?: Pool);
    getCompanies(search?: string): Promise<InterviewCompanyRecord[]>;
    getCompanyBySlug(slug: string): Promise<InterviewCompanyRecord | null>;
    getQuestions(filters?: {
        company?: string | undefined;
        type?: string | undefined;
        round?: string | undefined;
        search?: string | undefined;
        limit?: number | undefined;
        offset?: number | undefined;
    }): Promise<{
        questions: InterviewQuestionRecord[];
        total: number;
    }>;
    private findMatchedCompanyFromList;
    private extractKeywords;
    private selectCandidateQuestionsForDeepSeek;
    private extractStackFallback;
    private callDeepSeekJson;
    /**
     * Main Workflow:
     * 1. Receives jobTitle & jobDescription from frontend.
     * 2. Loads all companies & questions from MySQL.
     * 3. Sends database context + user request to DeepSeek to analyze the role,
     *    match relevant DB questions, and return all questions for Phase 1, Phase 2, and Phase 3.
     */
    prepareInterviewFromDatabase(input: PrepareInterviewInput): Promise<PrepareInterviewResult>;
    evaluateTurn(params: {
        question: GeneratedQuestionTurn;
        answer: string;
        analysis: JobAnalysisResult;
        whiteboardElements?: WhiteboardElementInput[] | undefined;
        whiteboardExplanation?: string | undefined;
    }): Promise<TurnEvaluationResult>;
    private fetchMatchingLmsCourses;
    generateFinalReport(input: FinalReportInput): Promise<FinalInterviewReportResult>;
}
export declare const interviewService: InterviewService;
export default InterviewService;
//# sourceMappingURL=interview.service.d.ts.map