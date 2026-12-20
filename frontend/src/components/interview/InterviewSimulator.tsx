import React, { useEffect, useState } from "react";
import { Clock, Code2, Layers, MessageSquare } from "lucide-react";
import { interviewApi } from "../../services/interviewApi";
import type {
  AnsweredQuestionTurn,
  FinalInterviewReportResult,
  InterviewPhase,
  PrepareInterviewResponse,
  WhiteboardNode,
} from "../../types/interview.types";
import { FinalReportView } from "./FinalReportView";
import { JobSetupStep } from "./JobSetupStep";
import { Phase1Behavioral } from "./Phase1Behavioral";
import { Phase2Technical } from "./Phase2Technical";
import { Phase3Whiteboard } from "./Phase3Whiteboard";

export const InterviewSimulator: React.FC = () => {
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
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  if (!sessionData) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-8">
        <JobSetupStep onPrepared={handlePrepared} />
      </div>
    );
  }

  if (finalReport) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-8">
        <FinalReportView
          analysis={sessionData.analysis}
          report={finalReport}
          durationSeconds={elapsedSeconds}
          onRestart={() => {
            setSessionData(null);
            setFinalReport(null);
          }}
        />
      </div>
    );
  }

  const phase1Questions = questions.filter((q) => q.phase === 1);
  const phase2Questions = questions.filter((q) => q.phase === 2);
  const phase3Questions = questions.filter((q) => q.phase === 3);

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        {/* Top Phase Stepper Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <div>
            <div className="text-xs font-semibold text-slate-500">
              {sessionData.analysis.company} •{" "}
              {sessionData.analysis.experienceLevel} (
              {sessionData.analysis.difficulty})
            </div>
            <h1 className="text-base font-bold text-slate-900">
              {sessionData.analysis.jobTitle}
            </h1>
          </div>

          {/* Phase Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActivePhase(1)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                activePhase === 1
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Phase 1: HR ({phase1Questions.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActivePhase(2)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                activePhase === 2
                  ? "bg-sky-600 text-white shadow-xs"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Phase 2: Technical ({phase2Questions.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActivePhase(3)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                activePhase === 3
                  ? "bg-purple-600 text-white shadow-xs"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Phase 3: System Design ({phase3Questions.length})</span>
            </button>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 font-mono text-xs font-semibold text-white">
            <Clock className="h-3.5 w-3.5 text-emerald-400" />
            <span>{formatTimer(elapsedSeconds)}</span>
          </div>
        </div>

        {/* Separated Phase Components */}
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
    </div>
  );
};
