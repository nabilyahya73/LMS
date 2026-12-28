import { interviewService, } from "../service/interview.service.js";
export class InterviewController {
    async getCompanies(req, res) {
        try {
            const search = typeof req.query.search === "string" ? req.query.search : undefined;
            const companies = await interviewService.getCompanies(search);
            res.status(200).json({
                success: true,
                count: companies.length,
                data: { companies },
            });
        }
        catch (err) {
            const message = err instanceof Error
                ? err.message
                : "Failed to fetch companies from database";
            res.status(500).json({ success: false, message });
        }
    }
    async getCompanyBySlug(req, res) {
        try {
            const slug = typeof req.params.slug === "string" ? req.params.slug : "";
            if (!slug.trim()) {
                res.status(400).json({
                    success: false,
                    message: "Company slug is required.",
                });
                return;
            }
            const company = await interviewService.getCompanyBySlug(slug);
            if (!company) {
                res.status(404).json({
                    success: false,
                    message: `Company "${slug}" not found.`,
                });
                return;
            }
            res.status(200).json({
                success: true,
                data: { company },
            });
        }
        catch (err) {
            const message = err instanceof Error
                ? err.message
                : "Failed to fetch company details from database";
            res.status(500).json({ success: false, message });
        }
    }
    async getQuestions(req, res) {
        try {
            const company = typeof req.query.company === "string" ? req.query.company : undefined;
            const type = typeof req.query.type === "string" ? req.query.type : undefined;
            const round = typeof req.query.round === "string" ? req.query.round : undefined;
            const search = typeof req.query.search === "string" ? req.query.search : undefined;
            const limit = typeof req.query.limit === "string" && Number(req.query.limit) > 0
                ? Number(req.query.limit)
                : undefined;
            const offset = typeof req.query.offset === "string" && Number(req.query.offset) >= 0
                ? Number(req.query.offset)
                : undefined;
            const { questions, total } = await interviewService.getQuestions({
                company,
                type,
                round,
                search,
                limit,
                offset,
            });
            res.status(200).json({
                success: true,
                count: questions.length,
                total,
                data: { questions },
            });
        }
        catch (err) {
            const message = err instanceof Error
                ? err.message
                : "Failed to fetch questions from database";
            res.status(500).json({ success: false, message });
        }
    }
    /**
     * Primary workflow endpoint:
     * Frontend sends { jobTitle (or jobPosition), jobDescription, company?, companySlug?, experienceLevel?, difficulty? }
     * Loads all companies & questions from MySQL -> DeepSeek analyzes & returns
     * job analysis + all questions grouped across Phase 1, Phase 2, and Phase 3.
     */
    async prepareInterview(req, res) {
        try {
            const body = req.body ?? {};
            const jobTitle = typeof body.jobTitle === "string"
                ? body.jobTitle
                : typeof body.jobPosition === "string"
                    ? body.jobPosition
                    : "";
            const jobDescription = typeof body.jobDescription === "string" ? body.jobDescription : "";
            if (!jobTitle.trim() || !jobDescription.trim()) {
                res.status(400).json({
                    success: false,
                    message: "jobTitle (or jobPosition) and jobDescription are required.",
                });
                return;
            }
            const validLevels = ["Junior", "Mid-Level", "Senior"];
            const validDifficulties = ["Easy", "Medium", "Hard"];
            const experienceLevel = validLevels.includes(body.experienceLevel)
                ? body.experienceLevel
                : "Mid-Level";
            const difficulty = validDifficulties.includes(body.difficulty)
                ? body.difficulty
                : "Medium";
            const result = await interviewService.prepareInterviewFromDatabase({
                jobTitle,
                jobDescription,
                company: typeof body.company === "string" ? body.company : undefined,
                companySlug: typeof body.companySlug === "string" ? body.companySlug : undefined,
                experienceLevel,
                difficulty,
            });
            res.status(200).json({
                success: true,
                data: result,
            });
        }
        catch (err) {
            const message = err instanceof Error
                ? err.message
                : "Failed to analyze job and prepare interview questions";
            res.status(500).json({ success: false, message });
        }
    }
    async submitTurn(req, res) {
        try {
            const { question, answer, analysis, whiteboardElements, whiteboardExplanation, } = req.body ?? {};
            if (!question || !analysis || typeof answer !== "string") {
                res.status(400).json({
                    success: false,
                    message: "question, analysis, and answer are required.",
                });
                return;
            }
            const evaluation = await interviewService.evaluateTurn({
                question,
                answer,
                analysis,
                whiteboardElements,
                whiteboardExplanation,
            });
            res.status(200).json({
                success: true,
                data: { evaluation },
            });
        }
        catch (err) {
            const message = err instanceof Error
                ? err.message
                : "Failed to evaluate interview turn";
            res.status(500).json({ success: false, message });
        }
    }
    async completeSession(req, res) {
        try {
            const { analysis, durationSeconds, questions, whiteboardElements, whiteboardExplanation, } = req.body ?? {};
            if (!analysis || !Array.isArray(questions)) {
                res.status(400).json({
                    success: false,
                    message: "analysis and questions array are required.",
                });
                return;
            }
            const report = await interviewService.generateFinalReport({
                analysis,
                durationSeconds: Number(durationSeconds) || 0,
                questions,
                whiteboardElements,
                whiteboardExplanation,
            });
            res.status(200).json({
                success: true,
                data: { report },
            });
        }
        catch (err) {
            const message = err instanceof Error
                ? err.message
                : "Failed to generate final interview report";
            res.status(500).json({ success: false, message });
        }
    }
}
export const interviewController = new InterviewController();
export default InterviewController;
//# sourceMappingURL=interview.controller.js.map