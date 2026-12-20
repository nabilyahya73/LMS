import axios from "axios";
import mysql, { type Pool, type RowDataPacket } from "mysql2/promise";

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

interface CompanyDbRow extends RowDataPacket {
  id: string;
  company: string;
  slug: string;
  url: string | null;
  questions_count: number;
  last_reported: string | Date | null;
  loop_summary: string | null;
  rounds: string | CompanyRound[] | null;
}

interface QuestionDbRow extends RowDataPacket {
  id: string;
  company_id: string | null;
  company: string;
  company_slug: string;
  question: string;
  url: string | null;
  type: string;
  round: string;
  frequency: string | null;
  last_asked: string | Date | null;
}

interface CourseDbRow extends RowDataPacket {
  id: string;
  title: string;
  slug: string;
  description: string;
}

interface DeepSeekPreparePayload {
  matchedCompanySlug?: string | null;
  requiredSkills?: string[];
  languages?: string[];
  frameworksAndTechnologies?: string[];
  responsibilities?: string[];
  softSkills?: string[];
  engineeringRequirements?: string[];
  whiteboardPrompt?: string;
  whiteboardChecklist?: string[];
  questions?: Array<{
    phase: 1 | 2 | 3;
    topic: string;
    prompt: string;
    contextHint: string;
    sourceQuestionId?: string | null;
    sourceCompany?: string | null;
  }>;
}

let sharedPool: Pool | null = null;

function getDbPool(): Pool {
  if (!sharedPool) {
    sharedPool = mysql.createPool({
      host: process.env.DB_HOST || "127.0.0.1",
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME || "lms",
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
  }
  return sharedPool;
}

function formatDateField(value: string | Date | null): string | null {
  if (!value) return null;
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
  return match?.[1] ?? null;
}

function parseRoundsField(
  value: string | CompanyRound[] | null,
): CompanyRound[] {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as CompanyRound[]) : [];
  } catch {
    return [];
  }
}

function mapCompanyRow(row: CompanyDbRow): InterviewCompanyRecord {
  return {
    id: row.id,
    company: row.company,
    slug: row.slug,
    url: row.url,
    questionsCount: Number(row.questions_count) || 0,
    lastReported: formatDateField(row.last_reported),
    loopSummary: row.loop_summary,
    rounds: parseRoundsField(row.rounds),
  };
}

function mapQuestionRow(row: QuestionDbRow): InterviewQuestionRecord {
  return {
    id: row.id,
    companyId: row.company_id,
    company: row.company,
    companySlug: row.company_slug,
    question: row.question,
    url: row.url,
    type: row.type,
    round: row.round,
    frequency: row.frequency,
    lastAsked: formatDateField(row.last_asked),
  };
}

function getPhaseLabel(phase: InterviewPhase): string {
  if (phase === 1) return "Phase 1 • HR & Behavioral";
  if (phase === 2) return "Phase 2 • Technical & Coding";
  return "Phase 3 • System Design & Whiteboard";
}

export class InterviewService {
  private readonly pool: Pool;

  constructor(pool?: Pool) {
    this.pool = pool ?? getDbPool();
  }

  public async getCompanies(
    search?: string,
  ): Promise<InterviewCompanyRecord[]> {
    if (search && search.trim()) {
      const needle = `%${search.trim()}%`;
      const [rows] = await this.pool.execute<CompanyDbRow[]>(
        `
        SELECT
          id, company, slug, url, questions_count, last_reported, loop_summary, rounds
        FROM interview_companies
        WHERE company LIKE ? OR slug LIKE ?
        ORDER BY questions_count DESC, company ASC
        `,
        [needle, needle],
      );
      return rows.map(mapCompanyRow);
    }

    const [rows] = await this.pool.execute<CompanyDbRow[]>(
      `
      SELECT
        id, company, slug, url, questions_count, last_reported, loop_summary, rounds
      FROM interview_companies
      ORDER BY questions_count DESC, company ASC
      `,
    );

    return rows.map(mapCompanyRow);
  }

  public async getCompanyBySlug(
    slug: string,
  ): Promise<InterviewCompanyRecord | null> {
    const [rows] = await this.pool.execute<CompanyDbRow[]>(
      `
      SELECT
        id, company, slug, url, questions_count, last_reported, loop_summary, rounds
      FROM interview_companies
      WHERE slug = ?
      LIMIT 1
      `,
      [slug.trim().toLowerCase()],
    );

    const row = rows[0];
    return row ? mapCompanyRow(row) : null;
  }

  public async getQuestions(filters?: {
    company?: string | undefined;
    type?: string | undefined;
    round?: string | undefined;
    search?: string | undefined;
    limit?: number | undefined;
    offset?: number | undefined;
  }): Promise<{ questions: InterviewQuestionRecord[]; total: number }> {
    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (filters?.company?.trim()) {
      const companyNeedle = filters.company.trim().toLowerCase();
      conditions.push("(LOWER(company_slug) = ? OR LOWER(company) = ?)");
      params.push(companyNeedle, companyNeedle);
    }

    if (filters?.type?.trim()) {
      conditions.push("LOWER(type) = ?");
      params.push(filters.type.trim().toLowerCase());
    }

    if (filters?.round?.trim()) {
      conditions.push("LOWER(round) = ?");
      params.push(filters.round.trim().toLowerCase());
    }

    if (filters?.search?.trim()) {
      const likeNeedle = `%${filters.search.trim()}%`;
      conditions.push("(question LIKE ? OR company LIKE ? OR type LIKE ?)");
      params.push(likeNeedle, likeNeedle, likeNeedle);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [countRows] = await this.pool.execute<
      Array<RowDataPacket & { total: number }>
    >(
      `SELECT COUNT(*) AS total FROM interview_questions ${whereClause}`,
      params,
    );
    const total = Number(countRows[0]?.total ?? 0);

    const safeLimit =
      typeof filters?.limit === "number" && filters.limit > 0
        ? Math.min(Math.floor(filters.limit), 2500)
        : 2500;
    const safeOffset =
      typeof filters?.offset === "number" && filters.offset >= 0
        ? Math.floor(filters.offset)
        : 0;

    const [rows] = await this.pool.query<QuestionDbRow[]>(
      `
      SELECT
        id, company_id, company, company_slug, question, url, type, round, frequency, last_asked
      FROM interview_questions
      ${whereClause}
      ORDER BY last_asked DESC, company ASC
      LIMIT ? OFFSET ?
      `,
      [...params, safeLimit, safeOffset],
    );

    return {
      questions: rows.map(mapQuestionRow),
      total,
    };
  }

  private findMatchedCompanyFromList(
    allCompanies: InterviewCompanyRecord[],
    companyName?: string,
    companySlug?: string,
    jobDescription?: string,
    jobTitle?: string,
  ): InterviewCompanyRecord | null {
    if (companySlug?.trim()) {
      const slugNeedle = companySlug.trim().toLowerCase();
      const bySlug = allCompanies.find(
        (c) => c.slug.toLowerCase() === slugNeedle,
      );
      if (bySlug) return bySlug;
    }

    if (companyName?.trim()) {
      const nameNeedle = companyName.trim().toLowerCase();
      const exact = allCompanies.find(
        (c) =>
          c.company.toLowerCase() === nameNeedle ||
          c.slug.toLowerCase() === nameNeedle,
      );
      if (exact) return exact;

      const partial = allCompanies.find(
        (c) =>
          c.company.toLowerCase().includes(nameNeedle) ||
          nameNeedle.includes(c.company.toLowerCase()),
      );
      if (partial) return partial;
    }

    const combinedText =
      `${jobTitle ?? ""}\n${jobDescription ?? ""}`.toLowerCase();
    if (combinedText.trim()) {
      const mentioned = allCompanies.find((c) => {
        const escaped = c.company
          .toLowerCase()
          .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp(`\\b${escaped}\\b`).test(combinedText);
      });
      if (mentioned) return mentioned;
    }

    return null;
  }

  private extractKeywords(jobTitle: string, jobDescription: string): string[] {
    const rawTokens = `${jobTitle} ${jobDescription}`
      .toLowerCase()
      .replace(/[^a-z0-9+#.\s-]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 3);

    const stopWords = new Set([
      "the",
      "and",
      "for",
      "with",
      "you",
      "will",
      "are",
      "our",
      "your",
      "that",
      "this",
      "from",
      "have",
      "has",
      "role",
      "team",
      "work",
      "working",
      "experience",
      "years",
      "skills",
      "strong",
      "ability",
      "build",
      "design",
      "develop",
      "engineer",
      "engineering",
      "software",
      "developer",
      "position",
      "looking",
      "required",
      "preferred",
    ]);

    return Array.from(
      new Set(rawTokens.filter((token) => !stopWords.has(token))),
    ).slice(0, 20);
  }

  private selectCandidateQuestionsForDeepSeek(
    allQuestions: InterviewQuestionRecord[],
    matchedCompany: InterviewCompanyRecord | null,
    keywords: string[],
  ): InterviewQuestionRecord[] {
    const scored = allQuestions.map((q) => {
      let score = 0;
      const qLower = q.question.toLowerCase();
      const typeLower = q.type.toLowerCase();

      if (
        matchedCompany &&
        q.companySlug.toLowerCase() === matchedCompany.slug.toLowerCase()
      ) {
        score += 30;
      }

      if (q.frequency === "Very high") score += 8;
      else if (q.frequency === "High") score += 6;
      else if (q.frequency === "Medium") score += 4;

      for (const kw of keywords) {
        if (qLower.includes(kw)) {
          score += 5;
        }
      }

      if (
        typeLower.includes("behavioral") ||
        typeLower.includes("coding") ||
        typeLower.includes("design")
      ) {
        score += 2;
      }

      return { q, score };
    });

    scored.sort((a, b) => b.score - a.score);

    const behavioral = scored
      .filter((s) => s.q.type.toLowerCase().includes("behavioral"))
      .slice(0, 25)
      .map((s) => s.q);

    const coding = scored
      .filter(
        (s) =>
          s.q.type.toLowerCase().includes("coding") ||
          s.q.type.toLowerCase().includes("oo design"),
      )
      .slice(0, 45)
      .map((s) => s.q);

    const design = scored
      .filter((s) => s.q.type.toLowerCase().includes("design"))
      .slice(0, 45)
      .map((s) => s.q);

    const mergedMap = new Map<string, InterviewQuestionRecord>();
    for (const item of [...behavioral, ...coding, ...design]) {
      mergedMap.set(item.id, item);
    }

    return Array.from(mergedMap.values()).slice(0, 110);
  }

  private extractStackFallback(
    jobTitle: string,
    jobDescription: string,
    experienceLevel: ExperienceLevel,
  ) {
    const text = `${jobTitle}\n${jobDescription}`.toLowerCase();

    const languageCatalog = [
      "JavaScript",
      "TypeScript",
      "Python",
      "Java",
      "C#",
      "C++",
      "Go",
      "PHP",
      "SQL",
      "Dart",
      "Rust",
      "Swift",
      "Kotlin",
    ];
    const techCatalog = [
      "Node.js",
      "Express",
      "NestJS",
      "React",
      "Next.js",
      "Flutter",
      "MySQL",
      "PostgreSQL",
      "MongoDB",
      "Redis",
      "Docker",
      "Kubernetes",
      "AWS",
      "GCP",
      "Azure",
      "REST API",
      "GraphQL",
      "JWT",
      "Microservices",
      "Kafka",
      "PyTorch",
      "TensorFlow",
      "LLM",
      "RAG",
      "Git",
    ];

    const languages = languageCatalog.filter((lang) => {
      const escaped = lang.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").toLowerCase();
      return new RegExp(`\\b${escaped}\\b`).test(text);
    });

    const frameworksAndTechnologies = techCatalog.filter((tech) =>
      text.includes(tech.toLowerCase()),
    );

    const requiredSkills = Array.from(
      new Set([
        ...languages,
        ...frameworksAndTechnologies,
        "Data Structures & Algorithms",
        "System Design",
        "Production Debugging",
      ]),
    ).slice(0, 10);

    const lines = jobDescription
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-•*\d.)\s]+/, "").trim())
      .filter((l) => l.length >= 24 && l.length <= 190);

    const responsibilities =
      lines.slice(0, 4).length > 0
        ? lines.slice(0, 4)
        : [
            `Design, implement, and maintain core systems for ${jobTitle.trim()}.`,
            "Collaborate across engineering and product teams to ship reliable features.",
            "Optimize performance, reliability, and edge-case handling in production.",
          ];

    const softSkills = [
      "Structured Communication",
      "Ownership & Accountability",
      "Cross-Functional Collaboration",
      "Trade-off Reasoning",
    ];

    const engineeringRequirements = [
      "Scalability, latency & throughput optimization",
      "Clean modular architecture & error handling",
      "Data consistency, security & observability",
    ];

    const experienceBenchmark =
      experienceLevel === "Junior"
        ? "0–2 years • Core CS fundamentals, clean coding, and structured problem-solving"
        : experienceLevel === "Mid-Level"
          ? "2–5 years • End-to-end feature ownership, system trade-offs, and debugging"
          : "5+ years • Large-scale architecture, reliability, and technical leadership";

    return {
      languages: languages.length > 0 ? languages : ["Core Stack Language"],
      frameworksAndTechnologies:
        frameworksAndTechnologies.length > 0
          ? frameworksAndTechnologies
          : ["Production Engineering Stack"],
      requiredSkills,
      responsibilities,
      softSkills,
      engineeringRequirements,
      experienceBenchmark,
    };
  }

  private async callDeepSeekJson<T>(
    systemPrompt: string,
    userPrompt: string,
  ): Promise<T | null> {
    const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
    if (!apiKey) return null;

    const baseUrl = (
      process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com"
    ).replace(/\/+$/, "");
    const model = process.env.DEEPSEEK_MODEL?.trim() || "deepseek-chat";

    try {
      const res = await axios.post(
        `${baseUrl}/chat/completions`,
        {
          model,
          temperature: 0.3,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          timeout: 45000,
        },
      );

      const content: string | undefined =
        res.data?.choices?.[0]?.message?.content;
      if (!content) return null;

      return JSON.parse(content) as T;
    } catch {
      return null;
    }
  }

  /**
   * Main Workflow:
   * 1. Receives jobTitle & jobDescription from frontend.
   * 2. Loads all companies & questions from MySQL.
   * 3. Sends database context + user request to DeepSeek to analyze the role,
   *    match relevant DB questions, and return all questions for Phase 1, Phase 2, and Phase 3.
   */
  public async prepareInterviewFromDatabase(
    input: PrepareInterviewInput,
  ): Promise<PrepareInterviewResult> {
    const jobTitle = input.jobTitle.trim();
    const jobDescription = input.jobDescription.trim();
    const experienceLevel: ExperienceLevel =
      input.experienceLevel ?? "Mid-Level";
    const difficulty: DifficultyLevel = input.difficulty ?? "Medium";

    // 1. Load all companies and questions from MySQL
    const [allCompanies, allQuestionsResult] = await Promise.all([
      this.getCompanies(),
      this.getQuestions({ limit: 2500 }),
    ]);
    const allQuestions = allQuestionsResult.questions;

    // 2. Pre-match company & rank relevant DB questions for DeepSeek context window
    const initialMatchedCompany = this.findMatchedCompanyFromList(
      allCompanies,
      input.company,
      input.companySlug,
      jobDescription,
      jobTitle,
    );

    const keywords = this.extractKeywords(jobTitle, jobDescription);
    const candidateDbQuestions = this.selectCandidateQuestionsForDeepSeek(
      allQuestions,
      initialMatchedCompany,
      keywords,
    );

    const questionById = new Map<string, InterviewQuestionRecord>();
    for (const q of allQuestions) {
      questionById.set(q.id, q);
    }

    // 3. DeepSeek analyzes frontend request against all DB companies & relevant DB questions
    const systemPrompt = `
You are a Principal Technical Recruiter & Staff Engineering Interviewer.
You are given:
1. A candidate's target Job Title, Job Description, Experience Level, and Difficulty.
2. The complete list of companies from our interview database (with interview loop summaries and round structures).
3. Relevant real interview questions retrieved from our database (each with id, company, type, round, frequency, and question).

Your task:
1. Analyze the job title and job description thoroughly (extract requiredSkills, languages, frameworksAndTechnologies, responsibilities, softSkills, engineeringRequirements, whiteboardPrompt, whiteboardChecklist).
2. Identify if the target company matches one of the database companies (set matchedCompanySlug to its slug, or null if none matches).
3. Search through the provided database questions and select/tailor a complete, realistic 3-phase interview set:
   - Phase 1 (phase: 1): 2 HR & Behavioral questions grounded in behavioral database questions and role ownership/collaboration.
   - Phase 2 (phase: 2): 3 Technical & Coding questions grounded in coding/OO-design database questions and the job's exact tech stack.
   - Phase 3 (phase: 3): 2 System Design & Whiteboard Architecture questions grounded in system-design/AI-design database questions and the job's scale requirements.
4. Whenever a question is inspired by or selected from a database question, include its exact "sourceQuestionId" and "sourceCompany".

Return STRICT JSON ONLY matching this exact schema:
{
  "matchedCompanySlug": "string | null",
  "requiredSkills": ["string"],
  "languages": ["string"],
  "frameworksAndTechnologies": ["string"],
  "responsibilities": ["string"],
  "softSkills": ["string"],
  "engineeringRequirements": ["string"],
  "whiteboardPrompt": "string",
  "whiteboardChecklist": ["string"],
  "questions": [
    {
      "phase": 1 | 2 | 3,
      "topic": "string",
      "prompt": "string",
      "contextHint": "string",
      "sourceQuestionId": "string | null",
      "sourceCompany": "string | null"
    }
  ]
}`.trim();

    const userPrompt = JSON.stringify({
      request: {
        jobTitle,
        company: input.company?.trim() || null,
        companySlug: input.companySlug?.trim() || null,
        experienceLevel,
        difficulty,
        jobDescription,
      },
      databaseCompanies: allCompanies.map((c) => ({
        company: c.company,
        slug: c.slug,
        questionsCount: c.questionsCount,
        loopSummary: c.loopSummary,
        rounds: c.rounds.filter((r) => r.name !== "Unconfirmed"),
      })),
      databaseRelevantQuestions: candidateDbQuestions.map((q) => ({
        id: q.id,
        company: q.company,
        companySlug: q.companySlug,
        type: q.type,
        round: q.round,
        frequency: q.frequency,
        question: q.question,
      })),
    });

    const aiData = await this.callDeepSeekJson<DeepSeekPreparePayload>(
      systemPrompt,
      userPrompt,
    );

    const resolvedCompany =
      (aiData?.matchedCompanySlug
        ? allCompanies.find(
            (c) =>
              c.slug.toLowerCase() ===
              aiData.matchedCompanySlug!.trim().toLowerCase(),
          )
        : null) ?? initialMatchedCompany;

    const fallbackStack = this.extractStackFallback(
      jobTitle,
      jobDescription,
      experienceLevel,
    );

    const defaultDesignQuestion =
      candidateDbQuestions.find((q) => q.type.toLowerCase().includes("design"))
        ?.question ??
      `Design a scalable, fault-tolerant architecture for ${jobTitle}, covering API contracts, data storage, caching, and failure recovery.`;

    const analysis: JobAnalysisResult = {
      jobTitle,
      company:
        input.company?.trim() ||
        resolvedCompany?.company ||
        "Target Engineering Team",
      matchedCompanySlug: resolvedCompany?.slug ?? null,
      loopSummary: resolvedCompany?.loopSummary ?? null,
      rounds: (resolvedCompany?.rounds ?? []).filter(
        (r) => r.name !== "Unconfirmed",
      ),
      experienceLevel,
      difficulty,
      requiredSkills:
        Array.isArray(aiData?.requiredSkills) &&
        aiData.requiredSkills.length > 0
          ? aiData.requiredSkills.slice(0, 12)
          : fallbackStack.requiredSkills,
      languages:
        Array.isArray(aiData?.languages) && aiData.languages.length > 0
          ? aiData.languages.slice(0, 8)
          : fallbackStack.languages,
      frameworksAndTechnologies:
        Array.isArray(aiData?.frameworksAndTechnologies) &&
        aiData.frameworksAndTechnologies.length > 0
          ? aiData.frameworksAndTechnologies.slice(0, 12)
          : fallbackStack.frameworksAndTechnologies,
      experienceBenchmark: fallbackStack.experienceBenchmark,
      responsibilities:
        Array.isArray(aiData?.responsibilities) &&
        aiData.responsibilities.length > 0
          ? aiData.responsibilities.slice(0, 5)
          : fallbackStack.responsibilities,
      softSkills:
        Array.isArray(aiData?.softSkills) && aiData.softSkills.length > 0
          ? aiData.softSkills.slice(0, 5)
          : fallbackStack.softSkills,
      engineeringRequirements:
        Array.isArray(aiData?.engineeringRequirements) &&
        aiData.engineeringRequirements.length > 0
          ? aiData.engineeringRequirements.slice(0, 5)
          : fallbackStack.engineeringRequirements,
      whiteboardPrompt:
        typeof aiData?.whiteboardPrompt === "string" &&
        aiData.whiteboardPrompt.trim()
          ? aiData.whiteboardPrompt.trim()
          : defaultDesignQuestion,
      whiteboardChecklist:
        Array.isArray(aiData?.whiteboardChecklist) &&
        aiData.whiteboardChecklist.length > 0
          ? aiData.whiteboardChecklist.slice(0, 4)
          : [
              "Core components, client/API/service/storage layers, and data flow",
              "Concurrency control, idempotency, and data consistency",
              "Security boundaries, caching, and bottleneck mitigation under load",
            ],
      referenceQuestionsCount: allQuestionsResult.total,
    };

    let finalQuestions: GeneratedQuestionTurn[] = [];

    if (
      aiData?.questions &&
      Array.isArray(aiData.questions) &&
      aiData.questions.length > 0
    ) {
      finalQuestions = aiData.questions
        .filter(
          (item) =>
            item && typeof item.prompt === "string" && item.prompt.trim(),
        )
        .map((item, idx) => {
          const validPhase: InterviewPhase =
            item.phase === 1 || item.phase === 2 || item.phase === 3
              ? item.phase
              : 2;
          const dbRef = item.sourceQuestionId
            ? questionById.get(item.sourceQuestionId)
            : undefined;

          const turn: GeneratedQuestionTurn = {
            id: `q-p${validPhase}-${idx + 1}`,
            phase: validPhase,
            phaseLabel: getPhaseLabel(validPhase),
            topic: item.topic?.trim() || "Interview Assessment",
            prompt: item.prompt.trim(),
            contextHint:
              item.contextHint?.trim() ||
              "Structure your reasoning clearly with trade-offs and concrete examples.",
          };

          const resolvedSourceCompany =
            dbRef?.company ??
            (typeof item.sourceCompany === "string" && item.sourceCompany.trim()
              ? item.sourceCompany.trim()
              : resolvedCompany?.company);

          if (resolvedSourceCompany) {
            turn.sourceCompany = resolvedSourceCompany;
          }
          if (dbRef?.id) {
            turn.sourceQuestionId = dbRef.id;
          }
          if (dbRef?.url) {
            turn.sourceQuestionUrl = dbRef.url;
          }

          return turn;
        });
    }

    // Ensure all 3 phases always have questions even if DeepSeek API is unavailable
    const hasPhase1 = finalQuestions.some((q) => q.phase === 1);
    const hasPhase2 = finalQuestions.some((q) => q.phase === 2);
    const hasPhase3 = finalQuestions.some((q) => q.phase === 3);

    if (!hasPhase1) {
      const dbBeh = candidateDbQuestions.filter((q) =>
        q.type.toLowerCase().includes("behavioral"),
      );
      const b1 = dbBeh[0];
      finalQuestions.push(
        b1
          ? {
              id: `q-p1-1`,
              phase: 1,
              phaseLabel: getPhaseLabel(1),
              topic: `${b1.type} • Leadership & Ownership`,
              prompt: b1.question,
              contextHint: "Use STAR (Situation, Task, Action, Result).",
              sourceCompany: b1.company,
              sourceQuestionId: b1.id,
              sourceQuestionUrl: b1.url,
            }
          : {
              id: "q-p1-1",
              phase: 1,
              phaseLabel: getPhaseLabel(1),
              topic: "Ownership & Impact",
              prompt: `Tell me about a high-impact technical project or production incident you owned relevant to ${jobTitle}.`,
              contextHint: "Use STAR (Situation, Task, Action, Result).",
            },
        {
          id: "q-p1-2",
          phase: 1,
          phaseLabel: getPhaseLabel(1),
          topic: "Teamwork & Alignment",
          prompt: `Why are you interested in ${analysis.company} for this ${experienceLevel} ${jobTitle} role, and how do you resolve architectural disagreements?`,
          contextHint:
            "Highlight collaboration, clarity, and alignment with the JD.",
        },
      );
    }

    if (!hasPhase2) {
      const dbCode = candidateDbQuestions.filter(
        (q) =>
          q.type.toLowerCase().includes("coding") ||
          q.type.toLowerCase().includes("oo design"),
      );
      const c1 = dbCode[0];
      const c2 = dbCode[1];

      if (c1) {
        finalQuestions.push({
          id: "q-p2-1",
          phase: 2,
          phaseLabel: getPhaseLabel(2),
          topic: `${c1.type} • Problem Solving`,
          prompt: c1.question,
          contextHint: `Walk through edge cases and time/space complexity (${difficulty} bar).`,
          sourceCompany: c1.company,
          sourceQuestionId: c1.id,
          sourceQuestionUrl: c1.url,
        });
      }
      if (c2) {
        finalQuestions.push({
          id: "q-p2-2",
          phase: 2,
          phaseLabel: getPhaseLabel(2),
          topic: `${c2.type} • Algorithms & Data Structures`,
          prompt: c2.question,
          contextHint:
            "Explain data structure trade-offs and optimal complexity.",
          sourceCompany: c2.company,
          sourceQuestionId: c2.id,
          sourceQuestionUrl: c2.url,
        });
      }
      finalQuestions.push({
        id: "q-p2-3",
        phase: 2,
        phaseLabel: getPhaseLabel(2),
        topic: `${analysis.languages[0] ?? "Stack"} • Production Debugging`,
        prompt: `How would you diagnose and fix a memory leak or latency bottleneck in a ${jobTitle} service built with ${analysis.frameworksAndTechnologies.slice(0, 3).join(", ")}?`,
        contextHint:
          "Cover profiling, metrics, root-cause isolation, and prevention.",
      });
    }

    if (!hasPhase3) {
      const dbDesign = candidateDbQuestions.filter((q) =>
        q.type.toLowerCase().includes("design"),
      );
      const d1 = dbDesign[0];

      finalQuestions.push(
        d1
          ? {
              id: "q-p3-1",
              phase: 3,
              phaseLabel: getPhaseLabel(3),
              topic: `${d1.type} • Architecture & Whiteboard`,
              prompt: d1.question,
              contextHint:
                "Diagram components, APIs, storage, caching, and failure handling on the whiteboard.",
              sourceCompany: d1.company,
              sourceQuestionId: d1.id,
              sourceQuestionUrl: d1.url,
            }
          : {
              id: "q-p3-1",
              phase: 3,
              phaseLabel: getPhaseLabel(3),
              topic: "System Architecture & Whiteboard",
              prompt: analysis.whiteboardPrompt,
              contextHint:
                "Diagram components, data flow, bottlenecks, and scaling trade-offs.",
            },
      );
    }

    // Sort cleanly by Phase 1 -> Phase 2 -> Phase 3
    finalQuestions.sort((a, b) => a.phase - b.phase);

    const phase1 = finalQuestions.filter((q) => q.phase === 1);
    const phase2 = finalQuestions.filter((q) => q.phase === 2);
    const phase3 = finalQuestions.filter((q) => q.phase === 3);

    return {
      analysis,
      questions: finalQuestions,
      phases: {
        phase1,
        phase2,
        phase3,
      },
      databaseStats: {
        companiesLoaded: allCompanies.length,
        questionsAnalyzed: allQuestionsResult.total,
        matchedCompany: resolvedCompany?.company ?? null,
      },
    };
  }

  public async evaluateTurn(params: {
    question: GeneratedQuestionTurn;
    answer: string;
    analysis: JobAnalysisResult;
    whiteboardElements?: WhiteboardElementInput[] | undefined;
    whiteboardExplanation?: string | undefined;
  }): Promise<TurnEvaluationResult> {
    const {
      question,
      answer,
      analysis,
      whiteboardElements,
      whiteboardExplanation,
    } = params;

    const combinedText = [answer, whiteboardExplanation ?? ""]
      .join("\n")
      .trim();
    const wordCount = combinedText.split(/\s+/).filter(Boolean).length;

    const aiEval = await this.callDeepSeekJson<TurnEvaluationResult>(
      "You are a strict, constructive engineering interviewer. Evaluate the candidate's answer and return JSON with keys: score (0-100), feedback (string), correctAspects (string[]), missingOrIncorrect (string[]), improvedAnswer (string), followUpQuestion (optional string).",
      JSON.stringify({
        role: `${analysis.experienceLevel} ${analysis.jobTitle}`,
        company: analysis.company,
        difficulty: analysis.difficulty,
        phase: question.phase,
        topic: question.topic,
        questionPrompt: question.prompt,
        candidateAnswer: answer,
        whiteboardExplanation: whiteboardExplanation ?? "",
        whiteboardElementsCount: whiteboardElements?.length ?? 0,
        whiteboardLabels: (whiteboardElements ?? [])
          .map((e) => e.label)
          .filter(Boolean),
      }),
    );

    if (aiEval && typeof aiEval.score === "number") {
      const followUp =
        !question.isFollowUp &&
        typeof aiEval.followUpQuestion === "string" &&
        aiEval.followUpQuestion.trim()
          ? aiEval.followUpQuestion.trim()
          : undefined;

      const evaluatedResult: TurnEvaluationResult = {
        score: Math.min(100, Math.max(0, Math.round(aiEval.score))),
        feedback: aiEval.feedback || "Evaluated response.",
        correctAspects: Array.isArray(aiEval.correctAspects)
          ? aiEval.correctAspects
          : ["Addressed the prompt."],
        missingOrIncorrect: Array.isArray(aiEval.missingOrIncorrect)
          ? aiEval.missingOrIncorrect
          : ["Expand on edge cases and trade-offs."],
        improvedAnswer:
          aiEval.improvedAnswer ||
          "Structure your answer clearly with concrete examples and trade-offs.",
      };

      if (followUp) {
        evaluatedResult.followUpQuestion = followUp;
      }

      return evaluatedResult;
    }

    let score = 58;
    if (wordCount >= 25) score += 12;
    if (wordCount >= 60) score += 8;
    if (question.phase === 3 && (whiteboardElements?.length ?? 0) >= 3) {
      score += 10;
    }

    const fallbackResult: TurnEvaluationResult = {
      score: Math.min(95, score),
      feedback:
        score >= 75
          ? "Solid response with clear structure and relevant context."
          : "Good starting point; add more concrete trade-offs, edge cases, and examples.",
      correctAspects: [
        wordCount >= 20
          ? "Explained your thought process with enough detail to follow."
          : "Answered the core prompt directly.",
      ],
      missingOrIncorrect: [
        "Include specific edge cases, failure handling, and measurable outcomes or complexity analysis.",
      ],
      improvedAnswer:
        "State your high-level approach first, walk through key edge cases and data/system trade-offs, and conclude with verification or measurable impact.",
    };

    if (!question.isFollowUp && wordCount < 35 && question.phase !== 3) {
      fallbackResult.followUpQuestion =
        "Can you go one level deeper on edge cases, trade-offs, or how you would verify this in production?";
    }

    return fallbackResult;
  }

  private async fetchMatchingLmsCourses(
    analysis: JobAnalysisResult,
  ): Promise<CourseDbRow[]> {
    try {
      const keywords = [
        ...analysis.languages,
        ...analysis.frameworksAndTechnologies,
        analysis.jobTitle,
      ]
        .map((k) => k.trim())
        .filter((k) => k.length >= 2 && k !== "Core Stack Language");

      if (keywords.length > 0) {
        const likeClauses = keywords
          .slice(0, 5)
          .map(() => "(title LIKE ? OR description LIKE ?)")
          .join(" OR ");
        const params: string[] = [];
        for (const kw of keywords.slice(0, 5)) {
          params.push(`%${kw}%`, `%${kw}%`);
        }

        const [matched] = await this.pool.execute<CourseDbRow[]>(
          `
          SELECT id, title, slug, description
          FROM courses
          WHERE status = 'PUBLISHED' AND (${likeClauses})
          LIMIT 3
          `,
          params,
        );

        if (matched.length > 0) {
          return matched;
        }
      }

      const [fallback] = await this.pool.execute<CourseDbRow[]>(
        `
        SELECT id, title, slug, description
        FROM courses
        WHERE status = 'PUBLISHED'
        ORDER BY created_at DESC
        LIMIT 3
        `,
      );
      return fallback;
    } catch {
      return [];
    }
  }

  public async generateFinalReport(
    input: FinalReportInput,
  ): Promise<FinalInterviewReportResult> {
    const avgForPhase = (phase: InterviewPhase) => {
      const items = input.questions.filter(
        (q) => q.phase === phase && typeof q.evaluation?.score === "number",
      );
      if (items.length === 0) return 70;
      const sum = items.reduce((acc, q) => acc + (q.evaluation?.score ?? 0), 0);
      return Math.round(sum / items.length);
    };

    const hrScore = avgForPhase(1);
    const techScore = avgForPhase(2);
    const whiteboardScore = avgForPhase(3);
    const overallScore = Math.round(
      hrScore * 0.25 + techScore * 0.4 + whiteboardScore * 0.35,
    );

    const strengths = Array.from(
      new Set(
        input.questions.flatMap((q) => q.evaluation?.correctAspects ?? []),
      ),
    ).slice(0, 4);

    const weaknesses = Array.from(
      new Set(
        input.questions.flatMap((q) => q.evaluation?.missingOrIncorrect ?? []),
      ),
    ).slice(0, 4);

    const dbCourses = await this.fetchMatchingLmsCourses(input.analysis);
    const recommendedCourses =
      dbCourses.length > 0
        ? dbCourses.map((c) => ({
            id: c.id,
            title: c.title,
            slug: c.slug,
            reason: `Published in EduVortex LMS — strengthens ${input.analysis.jobTitle} skills highlighted during your interview.`,
          }))
        : [
            {
              id: "",
              title: `${input.analysis.frameworksAndTechnologies[0] || "Full-Stack"} Engineering Track`,
              reason:
                "Builds stronger practical implementation and debugging depth.",
            },
          ];

    return {
      overallScore,
      hrScore,
      techScore,
      whiteboardScore,
      summary: `Completed full 3-phase interview simulation for ${input.analysis.experienceLevel} ${input.analysis.jobTitle} (${input.analysis.company}).`,
      strengths:
        strengths.length > 0
          ? strengths
          : ["Engaged consistently across HR, technical, and design prompts."],
      weaknesses:
        weaknesses.length > 0
          ? weaknesses
          : [
              "Deepen trade-off justification and edge-case analysis under pressure.",
            ],
      whiteboardCritique: {
        architecture:
          (input.whiteboardElements?.length ?? 0) >= 4
            ? "Diagram includes multiple components and structural relationships."
            : "Add clearer component boundaries and flow connections on the whiteboard.",
        dataAndApi:
          "Specify data storage choices, validation boundaries, and failure/retry semantics.",
        securityAndScale:
          "Address authentication, rate limiting, caching, and bottlenecks under load.",
      },
      recommendedCourses,
    };
  }
}

export const interviewService = new InterviewService();
export default InterviewService;
