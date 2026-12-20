import React, { useEffect, useState } from "react";
import { Briefcase, Building2, Cpu, Database, Sparkles } from "lucide-react";
import { interviewApi } from "../../services/interviewApi";
import type {
  DifficultyLevel,
  ExperienceLevel,
  InterviewCompanyRecord,
  PrepareInterviewResponse,
} from "../../types/interview.types";

interface JobSetupStepProps {
  onPrepared: (data: PrepareInterviewResponse) => void;
}

export const JobSetupStep: React.FC<JobSetupStepProps> = ({ onPrepared }) => {
  const [companies, setCompanies] = useState<InterviewCompanyRecord[]>([]);
  const [jobTitle, setJobTitle] = useState("");
  const [companySlug, setCompanySlug] = useState("");
  const [customCompany, setCustomCompany] = useState("");
  const [experienceLevel, setExperienceLevel] =
    useState<ExperienceLevel>("Mid-Level");
  const [difficulty, setDifficulty] = useState<DifficultyLevel>("Medium");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    interviewApi
      .getCompanies()
      .then(setCompanies)
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle.trim() || !jobDescription.trim()) {
      setError("Please provide both the Job Position and Job Description.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const selectedCompanyObj = companies.find((c) => c.slug === companySlug);
      const data = await interviewApi.prepareInterview({
        jobTitle: jobTitle.trim(),
        jobDescription: jobDescription.trim(),
        company:
          selectedCompanyObj?.company || customCompany.trim() || undefined,
        companySlug: companySlug || undefined,
        experienceLevel,
        difficulty,
      });
      onPrepared(data);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to analyze job description and fetch interview questions.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto" style={{ maxWidth: "920px" }}>
      <div className="card border-0 shadow-sm rounded-4">
        <div className="card-body p-4 p-md-5">
          {/* Header */}
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 border-bottom pb-4 mb-4">
            <div className="d-flex align-items-center gap-3">
              <div
                className="d-flex align-items-center justify-content-center rounded-3 bg-primary text-white shadow-sm"
                style={{ width: "46px", height: "46px" }}
              >
                <Sparkles size={22} />
              </div>
              <div>
                <h2 className="h5 fw-bold text-dark mb-1">
                  AI Technical Interview Simulator
                </h2>
                <p className="text-muted small mb-0">
                  Powered by MySQL real-company question bank + DeepSeek role
                  analyzer
                </p>
              </div>
            </div>

            <span className="badge rounded-pill bg-primary-subtle text-primary px-3 py-2 d-inline-flex align-items-center gap-1">
              <Database size={14} />
              <span>{companies.length || 52} Companies • 2,369 Questions</span>
            </span>
          </div>

          <form onSubmit={handleSubmit} className="d-flex flex-column gap-4">
            {/* Row 1: Job Title & Target Company */}
            <div className="d-flex flex-column flex-md-row gap-3">
              <div className="flex-fill">
                <label className="form-label fw-semibold small text-dark d-flex align-items-center gap-1">
                  <Briefcase size={15} className="text-primary" />
                  <span>Job Position / Title *</span>
                </label>
                <input
                  type="text"
                  className="form-control rounded-3 py-2"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Full-Stack Software Engineer, Backend Node.js Developer"
                  required
                />
              </div>

              <div className="flex-fill">
                <label className="form-label fw-semibold small text-dark d-flex align-items-center gap-1">
                  <Building2 size={15} className="text-primary" />
                  <span>Target Company (Database Bank)</span>
                </label>
                <select
                  className="form-select rounded-3 py-2"
                  value={companySlug}
                  onChange={(e) => setCompanySlug(e.target.value)}
                >
                  <option value="">
                    Auto-detect from Job Description / General
                  </option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.company} ({c.questionsCount} questions)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {!companySlug && (
              <div>
                <label className="form-label fw-semibold text-uppercase text-muted small">
                  Or Custom Company Name (Optional)
                </label>
                <input
                  type="text"
                  className="form-control rounded-3"
                  value={customCompany}
                  onChange={(e) => setCustomCompany(e.target.value)}
                  placeholder="e.g. Stripe, Amazon, Startup Inc."
                />
              </div>
            )}

            {/* Row 2: Experience Level & Difficulty */}
            <div className="d-flex flex-column flex-md-row gap-3">
              <div className="flex-fill">
                <label className="form-label fw-semibold small text-dark">
                  Experience Level
                </label>
                <div className="d-flex gap-2">
                  {(["Junior", "Mid-Level", "Senior"] as ExperienceLevel[]).map(
                    (lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setExperienceLevel(lvl)}
                        className={`btn btn-sm flex-fill rounded-3 fw-semibold py-2 ${
                          experienceLevel === lvl
                            ? "btn-primary"
                            : "btn-outline-secondary"
                        }`}
                      >
                        {lvl}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div className="flex-fill">
                <label className="form-label fw-semibold small text-dark">
                  Interview Bar / Difficulty
                </label>
                <div className="d-flex gap-2">
                  {(["Easy", "Medium", "Hard"] as DifficultyLevel[]).map(
                    (diff) => (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => setDifficulty(diff)}
                        className={`btn btn-sm flex-fill rounded-3 fw-semibold py-2 ${
                          difficulty === diff
                            ? "btn-dark"
                            : "btn-outline-secondary"
                        }`}
                      >
                        {diff}
                      </button>
                    ),
                  )}
                </div>
              </div>
            </div>

            {/* Job Description */}
            <div>
              <label className="form-label fw-semibold small text-dark d-flex align-items-center gap-1">
                <Cpu size={15} className="text-primary" />
                <span>Job Description *</span>
              </label>
              <textarea
                rows={6}
                className="form-control rounded-3"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job responsibilities, required tech stack (e.g. TypeScript, React, Node.js, MySQL, AWS), and qualifications..."
                required
              />
            </div>

            {error && (
              <div className="alert alert-danger rounded-3 py-2 small mb-0">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary btn-lg rounded-3 fw-semibold fs-6 d-flex align-items-center justify-content-center gap-2 py-2.5"
            >
              {loading ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm"
                    role="status"
                    aria-hidden="true"
                  />
                  <span>
                    Searching Database & Generating 3-Phase Interview with
                    DeepSeek...
                  </span>
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  <span>Analyze Role & Start 3-Phase Interview</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
