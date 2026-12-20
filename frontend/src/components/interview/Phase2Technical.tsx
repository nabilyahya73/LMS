import React, { useState } from "react";
import Editor from "@monaco-editor/react";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  ExternalLink,
  Lightbulb,
  Maximize2,
  Minimize2,
  RotateCcw,
  Send,
  Terminal,
} from "lucide-react";
import { interviewApi } from "../../services/interviewApi";
import type {
  AnsweredQuestionTurn,
  JobAnalysisResult,
} from "../../types/interview.types";

interface Phase2TechnicalProps {
  analysis: JobAnalysisResult;
  questions: AnsweredQuestionTurn[];
  onUpdateQuestion: (updated: AnsweredQuestionTurn) => void;
  onCompletePhase: () => void;
}

const LANGUAGE_TEMPLATES: Record<string, { label: string; starter: string }> = {
  typescript: {
    label: "TypeScript",
    starter: `// TypeScript Solution\nexport function solve(input: unknown): unknown {\n  // 1. Validate inputs & handle edge cases\n  // 2. Implement optimal algorithm\n  return null;\n}\n`,
  },
  javascript: {
    label: "JavaScript",
    starter: `// JavaScript (ES2024) Solution\nfunction solve(input) {\n  // 1. Validate inputs & handle edge cases\n  // 2. Implement optimal algorithm\n  return null;\n}\n`,
  },
  python: {
    label: "Python 3",
    starter: `# Python 3 Solution\ndef solve(data):\n    # 1. Validate inputs & handle edge cases\n    # 2. Implement optimal algorithm\n    pass\n`,
  },
  java: {
    label: "Java 21",
    starter: `// Java Solution\nimport java.util.*;\n\npublic class Solution {\n    public Object solve(Object input) {\n        // Implement optimal algorithm\n        return null;\n    }\n}\n`,
  },
  csharp: {
    label: "C#",
    starter: `// C# Solution\nusing System;\nusing System.Collections.Generic;\n\npublic class Solution {\n    public object Solve(object input) {\n        return null;\n    }\n}\n`,
  },
  cpp: {
    label: "C++",
    starter: `// C++20 Solution\n#include <bits/stdc++.h>\nusing namespace std;\n\nclass Solution {\npublic:\n    void solve() {\n        // Optimal implementation\n    }\n};\n`,
  },
  go: {
    label: "Go",
    starter: `// Go Solution\npackage main\n\nfunc solve(input any) any {\n\t// Optimal implementation\n\treturn nil\n}\n`,
  },
  sql: {
    label: "SQL (MySQL / PostgreSQL)",
    starter: `-- Write your optimized SQL query or schema design here\nSELECT *\nFROM table_name\nWHERE 1 = 1;\n`,
  },
};

function detectDefaultLanguage(analysis: JobAnalysisResult): string {
  const stack = [...analysis.languages, ...analysis.frameworksAndTechnologies]
    .join(" ")
    .toLowerCase();
  if (stack.includes("python")) return "python";
  if (stack.includes("java") && !stack.includes("javascript")) return "java";
  if (stack.includes("c#") || stack.includes("dotnet")) return "csharp";
  if (stack.includes("c++")) return "cpp";
  if (stack.includes("go")) return "go";
  if (
    stack.includes("sql") &&
    !stack.includes("node") &&
    !stack.includes("react")
  )
    return "sql";
  if (stack.includes("javascript") && !stack.includes("typescript"))
    return "javascript";
  return "typescript";
}

export const Phase2Technical: React.FC<Phase2TechnicalProps> = ({
  analysis,
  questions,
  onUpdateQuestion,
  onCompletePhase,
}) => {
  const defaultLang = detectDefaultLanguage(analysis);
  const [activeIndex, setActiveIndex] = useState(0);
  const [language, setLanguage] = useState<string>(
    questions[0]?.codeLanguage || defaultLang,
  );
  const [explanation, setExplanation] = useState(questions[0]?.answer ?? "");
  const [codeSnippet, setCodeSnippet] = useState(
    questions[0]?.codeAnswer ??
      LANGUAGE_TEMPLATES[questions[0]?.codeLanguage || defaultLang]?.starter ??
      "",
  );
  const [expandedEditor, setExpandedEditor] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const currentQuestion = questions[activeIndex];

  const handleSelectQuestion = (idx: number) => {
    setActiveIndex(idx);
    const target = questions[idx];
    const targetLang = target?.codeLanguage || defaultLang;
    setLanguage(targetLang);
    setExplanation(target?.answer ?? "");
    setCodeSnippet(
      target?.codeAnswer ?? LANGUAGE_TEMPLATES[targetLang]?.starter ?? "",
    );
  };

  const handleLanguageChange = (nextLang: string) => {
    setLanguage(nextLang);
    const currentTemplate = LANGUAGE_TEMPLATES[language]?.starter.trim();
    if (!codeSnippet.trim() || codeSnippet.trim() === currentTemplate) {
      setCodeSnippet(LANGUAGE_TEMPLATES[nextLang]?.starter ?? "");
    }
  };

  const handleResetCode = () => {
    setCodeSnippet(LANGUAGE_TEMPLATES[language]?.starter ?? "");
  };

  const handleEvaluate = async () => {
    if (!currentQuestion || (!explanation.trim() && !codeSnippet.trim())) {
      return;
    }
    setSubmitting(true);
    try {
      const combinedAnswer = [
        explanation.trim()
          ? `Approach & Complexity Analysis:\n${explanation.trim()}`
          : "",
        codeSnippet.trim()
          ? `Code Solution (${LANGUAGE_TEMPLATES[language]?.label || language}):\n${codeSnippet.trim()}`
          : "",
      ]
        .filter(Boolean)
        .join("\n\n");

      const evaluation = await interviewApi.submitTurn({
        question: currentQuestion,
        answer: combinedAnswer,
        analysis,
      });

      onUpdateQuestion({
        ...currentQuestion,
        answer: explanation.trim(),
        codeAnswer: codeSnippet,
        codeLanguage: language,
        evaluation,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!currentQuestion) return null;

  return (
    <div className="d-flex flex-column flex-lg-row gap-4">
      {/* Left Sidebar (Hidden when IDE is expanded) */}
      {!expandedEditor && (
        <div
          className="d-flex flex-column gap-3 flex-shrink-0"
          style={{ width: "100%", maxWidth: "300px" }}
        >
          <div className="card border-0 shadow-sm rounded-4">
            <div className="card-body p-3">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <span className="text-uppercase fw-bold text-info-emphasis small">
                  Phase 2 • Technical & Coding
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
                          ? "btn-info text-white fw-semibold"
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

          <div className="card border-0 bg-dark text-white rounded-4 shadow-sm">
            <div className="card-body p-3">
              <div className="d-flex align-items-center gap-2 fw-bold text-info small mb-2">
                <Terminal size={16} />
                <span>Target Stack Focus</span>
              </div>
              <div className="d-flex flex-wrap gap-1">
                {[...analysis.languages, ...analysis.frameworksAndTechnologies]
                  .slice(0, 8)
                  .map((tech) => (
                    <span
                      key={tech}
                      className="badge bg-secondary text-light fw-normal"
                    >
                      {tech}
                    </span>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Coding & Technical Workspace */}
      <div className="card border-0 shadow-sm rounded-4 flex-fill overflow-hidden">
        <div className="card-body p-4 d-flex flex-column gap-4">
          {/* Question Header */}
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 border-bottom pb-3">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="badge rounded-pill bg-info-subtle text-info-emphasis px-3 py-2 d-inline-flex align-items-center gap-1">
                <Code2 size={14} />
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

          {/* Professional Monaco Code Editor Container */}
          <div className="border rounded-4 overflow-hidden shadow-xs">
            {/* IDE Top Toolbar */}
            <div className="bg-dark text-white px-3 py-2 d-flex flex-wrap align-items-center justify-content-between gap-2 border-bottom border-secondary">
              <div className="d-flex align-items-center gap-2">
                <span
                  className="rounded-circle bg-danger d-inline-block"
                  style={{ width: "10px", height: "10px" }}
                />
                <span
                  className="rounded-circle bg-warning d-inline-block"
                  style={{ width: "10px", height: "10px" }}
                />
                <span
                  className="rounded-circle bg-success d-inline-block"
                  style={{ width: "10px", height: "10px" }}
                />
                <span className="ms-2 small font-monospace text-white-50">
                  solution.
                  {language === "python"
                    ? "py"
                    : language === "typescript"
                      ? "ts"
                      : language === "javascript"
                        ? "js"
                        : language === "csharp"
                          ? "cs"
                          : language}
                </span>
              </div>

              <div className="d-flex align-items-center gap-2">
                <select
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="form-select form-select-sm bg-secondary text-white border-0 rounded-2 fw-semibold"
                  style={{ width: "185px" }}
                >
                  {Object.entries(LANGUAGE_TEMPLATES).map(([key, cfg]) => (
                    <option key={key} value={key}>
                      {cfg.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleResetCode}
                  className="btn btn-sm btn-outline-light d-inline-flex align-items-center gap-1"
                  title="Reset starter template"
                >
                  <RotateCcw size={13} />
                  <span className="d-none d-sm-inline">Reset</span>
                </button>

                <button
                  type="button"
                  onClick={() => setExpandedEditor((prev) => !prev)}
                  className="btn btn-sm btn-outline-info d-inline-flex align-items-center gap-1"
                  title="Toggle wide editor view"
                >
                  {expandedEditor ? (
                    <>
                      <Minimize2 size={13} />
                      <span className="d-none d-sm-inline">Show Sidebar</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 size={13} />
                      <span className="d-none d-sm-inline">Expand IDE</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Monaco Editor Surface */}
            <Editor
              height={expandedEditor ? "560px" : "440px"}
              language={language}
              value={codeSnippet}
              theme="vs-dark"
              onChange={(val) => setCodeSnippet(val ?? "")}
              options={{
                fontSize: 14,
                fontFamily:
                  "'Fira Code', 'JetBrains Mono', Consolas, monospace",
                minimap: { enabled: true },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 2,
                wordWrap: "on",
                padding: { top: 14, bottom: 14 },
                bracketPairColorization: { enabled: true },
                smoothScrolling: true,
              }}
            />
          </div>

          {/* Complexity & Approach Walkthrough */}
          <div>
            <label className="form-label fw-semibold text-uppercase text-muted small">
              Approach, Edge Cases & Time / Space Complexity (Big-O)
            </label>
            <textarea
              rows={4}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Explain your algorithm choice, edge cases handled (empty inputs, duplicates, overflow, concurrency), and Time/Space Big-O complexity..."
              className="form-control rounded-3"
            />
          </div>

          {/* Action Footer */}
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <button
              type="button"
              disabled={
                submitting || (!explanation.trim() && !codeSnippet.trim())
              }
              onClick={handleEvaluate}
              className="btn btn-info text-white rounded-3 fw-semibold d-inline-flex align-items-center gap-2 px-4 py-2"
            >
              {submitting ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm"
                    role="status"
                    aria-hidden="true"
                  />
                  <span>Evaluating Solution with DeepSeek...</span>
                </>
              ) : (
                <>
                  <Send size={15} />
                  <span>
                    {currentQuestion.evaluation
                      ? "Re-Evaluate Solution"
                      : "Submit Code & Evaluate"}
                  </span>
                </>
              )}
            </button>

            {activeIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => handleSelectQuestion(activeIndex + 1)}
                className="btn btn-outline-secondary rounded-3 fw-semibold d-inline-flex align-items-center gap-1 px-3 py-2"
              >
                <span>Next Technical Question</span>
                <ArrowRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                onClick={onCompletePhase}
                className="btn btn-success rounded-3 fw-semibold d-inline-flex align-items-center gap-2 px-4 py-2"
              >
                <CheckCircle2 size={16} />
                <span>Proceed to Phase 3 (System Design Whiteboard)</span>
              </button>
            )}
          </div>

          {/* Evaluation Feedback Card */}
          {currentQuestion.evaluation && (
            <div className="card border-info-subtle bg-info-subtle rounded-4 mt-2">
              <div className="card-body p-3 d-flex flex-column gap-2">
                <div className="d-flex align-items-center justify-content-between">
                  <span className="fw-bold text-dark small">
                    Code & Technical Critique
                  </span>
                  <span className="badge bg-info text-dark px-2.5 py-1">
                    Score: {currentQuestion.evaluation.score} / 100
                  </span>
                </div>
                <p className="small text-dark mb-1">
                  {currentQuestion.evaluation.feedback}
                </p>
                <div className="d-flex flex-column flex-md-row gap-2">
                  <div className="flex-fill bg-white rounded-3 p-3 small border">
                    <div className="fw-bold text-success mb-1">Strengths</div>
                    <ul className="list-unstyled mb-0 text-muted">
                      {currentQuestion.evaluation.correctAspects.map(
                        (item, i) => (
                          <li key={i}>• {item}</li>
                        ),
                      )}
                    </ul>
                  </div>
                  <div className="flex-fill bg-white rounded-3 p-3 small border">
                    <div className="fw-bold text-warning-emphasis mb-1">
                      Missing / Edge Cases
                    </div>
                    <ul className="list-unstyled mb-0 text-muted">
                      {currentQuestion.evaluation.missingOrIncorrect.map(
                        (item, i) => (
                          <li key={i}>• {item}</li>
                        ),
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
