import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  Database,
  Layers,
  MessageSquare,
  Sparkles,
  Target,
} from "lucide-react";
import { Link } from "react-router-dom";
import { interviewApi } from "../../services/interviewApi";
import type {
  AnsweredQuestionTurn,
  FinalInterviewReportResult,
  InterviewPhase,
  PrepareInterviewResponse,
  WhiteboardNode,
} from "../../types/interview.types";
import { FinalReportView } from "../../components/interview/FinalReportView";
import { JobSetupStep } from "../../components/interview/JobSetupStep";
import { Phase1Behavioral } from "../../components/interview/Phase1Behavioral";
import { Phase2Technical } from "../../components/interview/Phase2Technical";
import { Phase3Whiteboard } from "../../components/interview/Phase3Whiteboard";

export const StudentInterviewPage: React.FC = () => {
  const [sessionData, setSessionData] =
    useState<PrepareInterviewResponse | null>(null);
  const [questions, setQuestions] = useState<AnsweredQuestionTurn[]>([]);
  const [activePhase, setActivePhase] = useState<InterviewPhase>(1);
  const [whiteboardNodes, setWhiteboardNodes] = useState<WhiteboardNode[]>([]);
  const [whiteboardExplanation, setWhiteboardExplanation] = useState("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const [finalReport, setFinalReport] =
    useState<FinalInterviewReportResult | null>(null);
  const [showRoleInsights, setShowRoleInsights] = useState(false);

  useEffect(() => {
    if (!sessionData || finalReport) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sessionData, finalReport]);

  const handlePrepared = (data: PrepareInterviewResponse) => {
    setSessionData(data);
    setQuestions(data.questions);
    setActivePhase(1);
    setWhiteboardNodes([]);
    setWhiteboardExplanation("");
    setElapsedSeconds(0);
    setFinalReport(null);
    setShowRoleInsights(false);
  };

  const handleUpdateQuestion = (updated: AnsweredQuestionTurn) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === updated.id ? updated : q)),
    );
  };

  const handleFinishInterview = async () => {
    if (!sessionData) return;
    setFinishing(true);
    try {
      const report = await interviewApi.completeSession({
        analysis: sessionData.analysis,
        durationSeconds: elapsedSeconds,
        questions,
        whiteboardElements: whiteboardNodes,
        whiteboardExplanation,
      });
      setFinalReport(report);
    } finally {
      setFinishing(false);
    }
  };

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60)
      .toString()
      .padStart(2, "0");
    const secs = (sec % 60).toString().padStart(2, "0");
    return `${mins}:${secs}`;
  };

  const phase1Questions = questions.filter((q) => q.phase === 1);
  const phase2Questions = questions.filter((q) => q.phase === 2);
  const phase3Questions = questions.filter((q) => q.phase === 3);

  const totalAnswered = questions.filter((q) => Boolean(q.evaluation)).length;
  const progressPercent =
    questions.length > 0
      ? Math.round((totalAnswered / questions.length) * 100)
      : 0;

  return (
    <div className="min-vh-100 bg-body-tertiary pb-5">
      {/* Top Student Workspace Bar */}
      <header className="sticky-top bg-white border-bottom shadow-xs">
        <div className="container-xl py-3 d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3">
            <Link
              to="/student/dashboard"
              className="btn btn-outline-secondary btn-sm rounded-3 d-inline-flex align-items-center gap-1 fw-semibold"
            >
              <ArrowLeft size={14} />
              <span>Dashboard</span>
            </Link>

            <div className="vr d-none d-sm-inline-block" />

            <div className="d-flex align-items-center gap-2">
              <div
                className="d-flex align-items-center justify-content-center rounded-3 bg-primary text-white"
                style={{ width: "34px", height: "34px" }}
              >
                <Sparkles size={16} />
              </div>
              <div>
                <h1 className="h6 fw-bold text-dark mb-0">
                  Career Readiness • AI Mock Interview
                </h1>
                <p className="text-muted mb-0" style={{ fontSize: "11px" }}>
                  3-Phase Technical & System Design Assessment
                </p>
              </div>
            </div>
          </div>

          {sessionData && !finalReport && (
            <div className="d-flex flex-wrap align-items-center gap-2">
              <button
                type="button"
                onClick={() => setShowRoleInsights((prev) => !prev)}
                className="btn btn-outline-primary btn-sm rounded-3 fw-semibold d-inline-flex align-items-center gap-1"
              >
                <Target size={14} />
                <span>
                  {showRoleInsights
                    ? "Hide Role Brief"
                    : "View Role & Loop Brief"}
                </span>
              </button>

              <span className="badge bg-light text-dark border py-2 px-3 d-none d-md-inline-flex align-items-center gap-1">
                <CheckCircle2 size={14} className="text-success" />
                <span>
                  {totalAnswered}/{questions.length} Evaluated (
                  {progressPercent}%)
                </span>
              </span>

              <span className="badge bg-dark text-white font-monospace py-2 px-3 d-inline-flex align-items-center gap-1">
                <Clock size={14} className="text-success" />
                <span>{formatTimer(elapsedSeconds)}</span>
              </span>
            </div>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="container-xl pt-4">
        {/* Step 1: Setup */}
        {!sessionData && (
          <div className="d-flex flex-column gap-4">
            <div
              className="mx-auto w-100 rounded-4 bg-primary text-white p-4 shadow-sm d-flex flex-wrap align-items-center justify-content-between gap-3"
              style={{ maxWidth: "920px" }}
            >
              <div style={{ maxWidth: "560px" }}>
                <span className="badge rounded-pill bg-white text-primary px-3 py-1 mb-2 d-inline-flex align-items-center gap-1">
                  <Database size={13} />
                  <span>Real Company Question Bank + DeepSeek AI</span>
                </span>
                <h2 className="h4 fw-bold mb-1">
                  Practice Real Engineering Interviews Before You Apply
                </h2>
                <p className="small text-white-50 mb-0">
                  Paste any job description and target position. Our AI searches
                  our database of 52 tech companies and 2,369 verified interview
                  questions to build a tailored 3-phase interview loop.
                </p>
              </div>

              <div className="d-flex gap-2 small">
                <div className="rounded-3 bg-white bg-opacity-10 px-3 py-2">
                  <div className="fw-bold">Phase 1</div>
                  <div className="text-white-50">HR & STAR</div>
                </div>
                <div className="rounded-3 bg-white bg-opacity-10 px-3 py-2">
                  <div className="fw-bold">Phase 2</div>
                  <div className="text-white-50">Coding & Stack</div>
                </div>
                <div className="rounded-3 bg-white bg-opacity-10 px-3 py-2">
                  <div className="fw-bold">Phase 3</div>
                  <div className="text-white-50">Whiteboard</div>
                </div>
              </div>
            </div>

            <JobSetupStep onPrepared={handlePrepared} />
          </div>
        )}

        {/* Step 2: Active 3-Phase Interview Session */}
        {sessionData && !finalReport && (
          <div className="d-flex flex-column gap-4">
            {/* Collapsible Role Brief */}
            {showRoleInsights && (
              <div className="card border-primary-subtle shadow-sm rounded-4">
                <div className="card-body p-4 d-flex flex-column flex-lg-row gap-4">
                  <div className="flex-fill">
                    <div className="d-flex align-items-center gap-2 text-uppercase fw-bold text-primary small">
                      <Building2 size={16} />
                      <span>
                        Target Loop: {sessionData.analysis.company} (
                        {sessionData.databaseStats.questionsAnalyzed} DB
                        questions indexed)
                      </span>
                    </div>
                    <p className="small text-muted mt-2 mb-2">
                      {sessionData.analysis.loopSummary ||
                        sessionData.analysis.experienceBenchmark}
                    </p>
                    {sessionData.analysis.rounds.length > 0 && (
                      <div className="d-flex flex-wrap gap-2">
                        {sessionData.analysis.rounds.map((r, idx) => (
                          <span
                            key={idx}
                            className="badge bg-light text-dark border fw-normal py-1 px-2"
                          >
                            {r.name}
                            {r.minutes ? ` (${r.minutes}m)` : ""}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex-fill">
                    <div className="d-flex align-items-center gap-2 text-uppercase fw-bold text-info-emphasis small">
                      <Cpu size={16} />
                      <span>Extracted Required Skills</span>
                    </div>
                    <div className="d-flex flex-wrap gap-1 mt-2">
                      {sessionData.analysis.requiredSkills.map((skill) => (
                        <span
                          key={skill}
                          className="badge bg-info-subtle text-info-emphasis fw-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Phase Navigation Bar */}
            <div className="card border-0 shadow-sm rounded-4">
              <div className="card-body p-3 px-4 d-flex flex-wrap align-items-center justify-content-between gap-3">
                <div>
                  <div className="text-muted fw-semibold small">
                    {sessionData.analysis.company} •{" "}
                    {sessionData.analysis.experienceLevel} •{" "}
                    {sessionData.analysis.difficulty} Bar
                  </div>
                  <h2 className="h6 fw-bold text-dark mb-0">
                    {sessionData.analysis.jobTitle}
                  </h2>
                </div>

                <div className="d-flex flex-wrap align-items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActivePhase(1)}
                    className={`btn btn-sm rounded-3 fw-semibold d-inline-flex align-items-center gap-2 px-3 py-2 ${
                      activePhase === 1 ? "btn-primary" : "btn-light text-dark"
                    }`}
                  >
                    <MessageSquare size={14} />
                    <span>
                      Phase 1: HR (
                      {phase1Questions.filter((q) => q.evaluation).length}/
                      {phase1Questions.length})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActivePhase(2)}
                    className={`btn btn-sm rounded-3 fw-semibold d-inline-flex align-items-center gap-2 px-3 py-2 ${
                      activePhase === 2
                        ? "btn-info text-white"
                        : "btn-light text-dark"
                    }`}
                  >
                    <Code2 size={14} />
                    <span>
                      Phase 2: Technical (
                      {phase2Questions.filter((q) => q.evaluation).length}/
                      {phase2Questions.length})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActivePhase(3)}
                    className={`btn btn-sm rounded-3 fw-semibold d-inline-flex align-items-center gap-2 px-3 py-2 ${
                      activePhase === 3
                        ? "btn-secondary"
                        : "btn-light text-dark"
                    }`}
                  >
                    <Layers size={14} />
                    <span>
                      Phase 3: System Design (
                      {phase3Questions.filter((q) => q.evaluation).length}/
                      {phase3Questions.length})
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Active Phase Component */}
            {activePhase === 1 && (
              <Phase1Behavioral
                analysis={sessionData.analysis}
                questions={phase1Questions}
                onUpdateQuestion={handleUpdateQuestion}
                onCompletePhase={() => setActivePhase(2)}
              />
            )}

            {activePhase === 2 && (
              <Phase2Technical
                analysis={sessionData.analysis}
                questions={phase2Questions}
                onUpdateQuestion={handleUpdateQuestion}
                onCompletePhase={() => setActivePhase(3)}
              />
            )}

            {activePhase === 3 && (
              <Phase3Whiteboard
                analysis={sessionData.analysis}
                questions={phase3Questions}
                nodes={whiteboardNodes}
                explanation={whiteboardExplanation}
                onChangeNodes={setWhiteboardNodes}
                onChangeExplanation={setWhiteboardExplanation}
                onUpdateQuestion={handleUpdateQuestion}
                onFinishInterview={handleFinishInterview}
                finishing={finishing}
              />
            )}
          </div>
        )}

        {/* Step 3: Final Report */}
        {sessionData && finalReport && (
          <FinalReportView
            analysis={sessionData.analysis}
            report={finalReport}
            durationSeconds={elapsedSeconds}
            onRestart={() => {
              setSessionData(null);
              setFinalReport(null);
            }}
          />
        )}
      </main>
    </div>
  );
};

export default StudentInterviewPage;
