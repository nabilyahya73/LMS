import axios from "axios";
import type {
  DifficultyLevel,
  ExperienceLevel,
  FinalInterviewReportResult,
  GeneratedQuestionTurn,
  InterviewCompanyRecord,
  JobAnalysisResult,
  PrepareInterviewResponse,
  TurnEvaluationResult,
  WhiteboardNode,
} from "../types/interview.types";

const rawServerUrl = (
  import.meta.env.VITE_SERVER_URL || "http://localhost:3000"
).replace(/\/+$/, "");

const apiBaseUrl = rawServerUrl.endsWith("/api")
  ? rawServerUrl
  : `${rawServerUrl}/api`;

const apiClient = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 60000,
});

export const interviewApi = {
  async getCompanies(search?: string): Promise<InterviewCompanyRecord[]> {
    const res = await apiClient.get<{
      success: boolean;
      data: { companies: InterviewCompanyRecord[] };
    }>("/interview/companies", {
      params: search ? { search } : undefined,
    });
    return res.data.data.companies;
  },

  async prepareInterview(payload: {
    jobTitle: string;
    jobDescription: string;
    company?: string;
    companySlug?: string;
    experienceLevel: ExperienceLevel;
    difficulty: DifficultyLevel;
  }): Promise<PrepareInterviewResponse> {
    const res = await apiClient.post<{
      success: boolean;
      data: PrepareInterviewResponse;
    }>("/interview/prepare", payload);
    return res.data.data;
  },

  async submitTurn(payload: {
    question: GeneratedQuestionTurn;
    answer: string;
    analysis: JobAnalysisResult;
    whiteboardElements?: Array<{ id: string; type: string; label?: string }>;
    whiteboardExplanation?: string;
  }): Promise<TurnEvaluationResult> {
    const res = await apiClient.post<{
      success: boolean;
      data: { evaluation: TurnEvaluationResult };
    }>("/interview/turn", payload);
    return res.data.data.evaluation;
  },

  async completeSession(payload: {
    analysis: JobAnalysisResult;
    durationSeconds: number;
    questions: Array<{
      id: string;
      phase: 1 | 2 | 3;
      topic: string;
      prompt: string;
      answer?: string;
      evaluation?: TurnEvaluationResult;
    }>;
    whiteboardElements?: WhiteboardNode[];
    whiteboardExplanation?: string;
  }): Promise<FinalInterviewReportResult> {
    const res = await apiClient.post<{
      success: boolean;
      data: { report: FinalInterviewReportResult };
    }>("/interview/complete", payload);
    return res.data.data.report;
  },
};
