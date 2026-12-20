import React from "react";
import {
  Award,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import type {
  FinalInterviewReportResult,
  JobAnalysisResult,
} from "../../types/interview.types";

interface FinalReportViewProps {
  analysis: JobAnalysisResult;
  report: FinalInterviewReportResult;
  durationSeconds: number;
  onRestart: () => void;
}

export const FinalReportView: React.FC<FinalReportViewProps> = ({
  analysis,
  report,
  durationSeconds,
  onRestart,
}) => {
  const mins = Math.max(1, Math.round(durationSeconds / 60));

  return (
    <div className="mx-auto" style={{ maxWidth: "920px" }}>
      <div className="card border-0 shadow-sm rounded-4">
        <div className="card-body p-4 p-md-5 d-flex flex-column gap-4">
          {/* Header */}
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 border-bottom pb-4">
            <div>
              <span className="text-uppercase fw-bold text-success small">
                Interview Evaluation Complete • {mins} min
              </span>
              <h2 className="h4 fw-bold text-dark mt-1 mb-1">
                {analysis.experienceLevel} {analysis.jobTitle} —{" "}
                {analysis.company}
              </h2>
              <p className="text-muted small mb-0">{report.summary}</p>
            </div>

            <div
              className="d-flex flex-column align-items-center justify-content-center rounded-4 bg-primary text-white shadow-sm"
              style={{ width: "84px", height: "84px" }}
            >
              <span className="fs-3 fw-bold lh-1">{report.overallScore}</span>
              <span
                className="text-uppercase opacity-75 mt-1"
                style={{ fontSize: "10px" }}
              >
                Overall
              </span>
            </div>
          </div>

          {/* Phase Scores */}
          <div className="d-flex flex-column flex-sm-row gap-3">
            <div className="flex-fill border rounded-3 bg-light p-3">
              <div className="text-muted fw-semibold small">
                Phase 1 • HR & Behavioral
              </div>
              <div className="fs-4 fw-bold text-primary mt-1">
                {report.hrScore}%
              </div>
            </div>
            <div className="flex-fill border rounded-3 bg-light p-3">
              <div className="text-muted fw-semibold small">
                Phase 2 • Technical & Coding
              </div>
              <div className="fs-4 fw-bold text-info mt-1">
                {report.techScore}%
              </div>
            </div>
            <div className="flex-fill border rounded-3 bg-light p-3">
              <div className="text-muted fw-semibold small">
                Phase 3 • System Design
              </div>
              <div className="fs-4 fw-bold text-secondary mt-1">
                {report.whiteboardScore}%
              </div>
            </div>
          </div>

          {/* Strengths & Weaknesses */}
          <div className="d-flex flex-column flex-md-row gap-3">
            <div className="flex-fill border border-success-subtle bg-success-subtle rounded-4 p-3">
              <div className="d-flex align-items-center gap-2 fw-bold text-success-emphasis small mb-2">
                <CheckCircle2 size={16} />
                <span>Key Strengths</span>
              </div>
              <ul className="list-unstyled small text-dark mb-0 d-flex flex-column gap-1">
                {report.strengths.map((s, idx) => (
                  <li key={idx}>• {s}</li>
                ))}
              </ul>
            </div>

            <div className="flex-fill border border-warning-subtle bg-warning-subtle rounded-4 p-3">
              <div className="d-flex align-items-center gap-2 fw-bold text-warning-emphasis small mb-2">
                <ShieldAlert size={16} />
                <span>Areas to Strengthen</span>
              </div>
              <ul className="list-unstyled small text-dark mb-0 d-flex flex-column gap-1">
                {report.weaknesses.map((w, idx) => (
                  <li key={idx}>• {w}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Recommended Courses */}
          {report.recommendedCourses.length > 0 && (
            <div className="border border-primary-subtle bg-primary-subtle rounded-4 p-4">
              <div className="d-flex align-items-center gap-2 fw-bold text-dark small mb-3">
                <BookOpen size={16} className="text-primary" />
                <span>Recommended Courses to Level Up</span>
              </div>
              <div className="d-flex flex-column gap-2">
                {report.recommendedCourses.map((course, idx) => (
                  <div
                    key={course.id || idx}
                    className="d-flex align-items-start justify-content-between gap-3 bg-white border rounded-3 p-3"
                  >
                    <div>
                      <div className="fw-bold text-dark small">
                        {course.title}
                      </div>
                      <p className="text-muted small mb-0 mt-1">
                        {course.reason}
                      </p>
                    </div>
                    <Award size={20} className="text-primary flex-shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="d-flex justify-content-end">
            <button
              type="button"
              onClick={onRestart}
              className="btn btn-dark rounded-3 fw-semibold d-inline-flex align-items-center gap-2 px-4 py-2"
            >
              <RotateCcw size={16} />
              <span>Start Another Mock Interview</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
