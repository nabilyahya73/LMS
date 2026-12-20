import React, { useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ExternalLink,
  Lightbulb,
  MessageSquare,
  Send,
} from "lucide-react";
import { interviewApi } from "../../services/interviewApi";
import type {
  AnsweredQuestionTurn,
  JobAnalysisResult,
} from "../../types/interview.types";

interface Phase1BehavioralProps {
  analysis: JobAnalysisResult;
  questions: AnsweredQuestionTurn[];
  onUpdateQuestion: (updated: AnsweredQuestionTurn) => void;
  onCompletePhase: () => void;
}

export const Phase1Behavioral: React.FC<Phase1BehavioralProps> = ({
  analysis,
  questions,
  onUpdateQuestion,
  onCompletePhase,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [draftAnswer, setDraftAnswer] = useState(questions[0]?.answer ?? "");
  const [submitting, setSubmitting] = useState(false);

  const currentQuestion = questions[activeIndex];
  const allEvaluated = questions.every((q) => Boolean(q.evaluation));

  const handleSelectQuestion = (idx: number) => {
    setActiveIndex(idx);
    setDraftAnswer(questions[idx]?.answer ?? "");
  };

  const handleEvaluate = async () => {
    if (!currentQuestion || !draftAnswer.trim()) return;
    setSubmitting(true);
    try {
      const evaluation = await interviewApi.submitTurn({
        question: currentQuestion,
        answer: draftAnswer.trim(),
        analysis,
      });
      onUpdateQuestion({
        ...currentQuestion,
        answer: draftAnswer.trim(),
        evaluation,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!currentQuestion) return null;

  return (
    <div className="d-flex flex-column flex-lg-row gap-4">
      {/* Left Sidebar */}
      <div
        className="d-flex flex-column gap-3 flex-shrink-0"
        style={{ width: "100%", maxWidth: "320px" }}
      >
        <div className="card border-0 shadow-sm rounded-4">
          <div className="card-body p-3">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <span className="text-uppercase fw-bold text-primary small">
                Phase 1 • HR & Behavioral
              </span>
              <span className="badge rounded-pill bg-secondary-subtle text-dark">
                {questions.filter((q) => q.evaluation).length}/
                {questions.length}
              </span>
            </div>

            <div className="d-flex flex-column gap-2">
              {questions.map((q, idx) => {
                const isSelected = idx === activeIndex;
                const isDone = Boolean(q.evaluation);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => handleSelectQuestion(idx)}
                    className={`btn text-start small d-flex align-items-center justify-content-between rounded-3 p-2.5 ${
                      isSelected
                        ? "btn-primary fw-semibold"
                        : "btn-outline-secondary text-dark border-light-subtle bg-light"
                    }`}
                  >
                    <span className="text-truncate pe-2">
                      {idx + 1}. {q.topic}
                    </span>
                    {isDone ? (
                      <span className="badge bg-success text-white">
                        {q.evaluation?.score}%
                      </span>
                    ) : (
                      <span
                        className="rounded-circle bg-secondary d-inline-block"
                        style={{ width: "8px", height: "8px" }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="card border-warning-subtle bg-warning-subtle rounded-4">
          <div className="card-body p-3">
            <div className="d-flex align-items-center gap-2 fw-bold text-warning-emphasis small mb-2">
              <Award size={16} />
              <span>STAR Response Checklist</span>
            </div>
            <ul className="list-unstyled small text-dark mb-0 d-flex flex-column gap-1">
              <li>
                • <strong>Situation:</strong> Context & team constraints
              </li>
              <li>
                • <strong>Task:</strong> Your direct responsibility
              </li>
              <li>
                • <strong>Action:</strong> Concrete steps & decisions you led
              </li>
              <li>
                • <strong>Result:</strong> Quantified outcome & lessons
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="card border-0 shadow-sm rounded-4 flex-fill">
        <div className="card-body p-4 d-flex flex-column gap-4">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 border-bottom pb-3">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="badge rounded-pill bg-primary-subtle text-primary px-3 py-2 d-inline-flex align-items-center gap-1">
                <MessageSquare size={14} />
                <span>{currentQuestion.topic}</span>
              </span>
              {currentQuestion.sourceCompany && (
                <span className="text-muted small">
                  Reported at <strong>{currentQuestion.sourceCompany}</strong>
                </span>
              )}
            </div>

            {currentQuestion.sourceQuestionUrl && (
              <a
                href={currentQuestion.sourceQuestionUrl}
                target="_blank"
                rel="noreferrer"
                className="small fw-semibold text-decoration-none d-inline-flex align-items-center gap-1"
              >
                <span>Source Report</span>
                <ExternalLink size={13} />
              </a>
            )}
          </div>

          <h3 className="h5 fw-bold text-dark mb-0">
            {currentQuestion.prompt}
          </h3>

          <div className="alert alert-light border rounded-3 d-flex align-items-start gap-2 small text-muted mb-0">
            <Lightbulb
              size={18}
              className="text-warning flex-shrink-0 mt-0.5"
            />
            <span>{currentQuestion.contextHint}</span>
          </div>

          <div>
            <label className="form-label fw-semibold text-uppercase text-muted small">
              Your Behavioral Response
            </label>
            <textarea
              rows={6}
              className="form-control rounded-3"
              value={draftAnswer}
              onChange={(e) => setDraftAnswer(e.target.value)}
              placeholder="Structure your answer using Situation, Task, Action, and measurable Result..."
            />
          </div>

          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <button
              type="button"
              disabled={submitting || !draftAnswer.trim()}
              onClick={handleEvaluate}
              className="btn btn-primary rounded-3 fw-semibold d-inline-flex align-items-center gap-2 px-4"
            >
              {submitting ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm"
                    role="status"
                    aria-hidden="true"
                  />
                  <span>Evaluating with DeepSeek...</span>
                </>
              ) : (
                <>
                  <Send size={15} />
                  <span>
                    {currentQuestion.evaluation
                      ? "Re-Evaluate Answer"
                      : "Submit & Evaluate"}
                  </span>
                </>
              )}
            </button>

            {activeIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => handleSelectQuestion(activeIndex + 1)}
                className="btn btn-outline-secondary rounded-3 fw-semibold d-inline-flex align-items-center gap-1 px-3"
              >
                <span>Next Question</span>
                <ArrowRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                onClick={onCompletePhase}
                className="btn btn-success rounded-3 fw-semibold d-inline-flex align-items-center gap-2 px-4"
              >
                <CheckCircle2 size={16} />
                <span>
                  {allEvaluated
                    ? "Proceed to Phase 2 (Technical & Coding)"
                    : "Continue to Phase 2"}
                </span>
              </button>
            )}
          </div>

          {currentQuestion.evaluation && (
            <div className="card border-primary-subtle bg-primary-subtle rounded-4 mt-2">
              <div className="card-body p-3 d-flex flex-column gap-2">
                <div className="d-flex align-items-center justify-content-between">
                  <span className="fw-bold text-dark small">
                    AI Interviewer Feedback
                  </span>
                  <span className="badge bg-primary px-2.5 py-1">
                    Score: {currentQuestion.evaluation.score} / 100
                  </span>
                </div>
                <p className="small text-dark mb-1">
                  {currentQuestion.evaluation.feedback}
                </p>
                <div className="bg-white rounded-3 p-3 small border">
                  <div className="fw-bold text-dark mb-1">
                    Stronger Model Answer:
                  </div>
                  <p className="text-muted mb-0">
                    {currentQuestion.evaluation.improvedAnswer}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
