import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  Handle,
  Position,
  MarkerType,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  CheckCircle2,
  Database,
  Eraser,
  Globe,
  Layers,
  MessageSquarePlus,
  MousePointer,
  PenTool,
  Send,
  Server,
  ShieldCheck,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import { interviewApi } from "../../services/interviewApi";
import type {
  AnsweredQuestionTurn,
  JobAnalysisResult,
  WhiteboardNode,
} from "../../types/interview.types";

type ArchShapeType =
  | "Client"
  | "API Gateway"
  | "Service"
  | "Database"
  | "Cache"
  | "Queue"
  | "Note";

interface Phase3WhiteboardProps {
  analysis: JobAnalysisResult;
  questions: AnsweredQuestionTurn[];
  nodes: WhiteboardNode[];
  explanation: string;
  onChangeNodes: (nodes: WhiteboardNode[]) => void;
  onChangeExplanation: (text: string) => void;
  onUpdateQuestion: (updated: AnsweredQuestionTurn) => void;
  onFinishInterview: () => void;
  finishing: boolean;
}

type ArchNodeData = {
  shapeType: ArchShapeType;
  label: string;
  onRename: (id: string, nextLabel: string) => void;
};

type ArchFlowNode = Node<ArchNodeData, "archShape">;

const SHAPE_META: Record<
  ArchShapeType,
  { badgeClass: string; borderClass: string; bgClass: string }
> = {
  Client: {
    badgeClass: "bg-info text-dark",
    borderClass: "border-info",
    bgClass: "bg-white",
  },
  "API Gateway": {
    badgeClass: "bg-primary text-white",
    borderClass: "border-primary",
    bgClass: "bg-white",
  },
  Service: {
    badgeClass: "bg-dark text-white",
    borderClass: "border-dark",
    bgClass: "bg-white",
  },
  Database: {
    badgeClass: "bg-success text-white",
    borderClass: "border-success",
    bgClass: "bg-white",
  },
  Cache: {
    badgeClass: "bg-danger text-white",
    borderClass: "border-danger",
    bgClass: "bg-white",
  },
  Queue: {
    badgeClass: "bg-warning text-dark",
    borderClass: "border-warning",
    bgClass: "bg-white",
  },
  Note: {
    badgeClass: "bg-warning-subtle text-warning-emphasis",
    borderClass: "border-warning",
    bgClass: "bg-warning-subtle",
  },
};

const ArchitectureShapeNode: React.FC<NodeProps<ArchFlowNode>> = ({
  id,
  data,
  selected,
}) => {
  const [editing, setEditing] = useState(false);
  const [tempLabel, setTempLabel] = useState(data.label);
  const meta = SHAPE_META[data.shapeType] ?? SHAPE_META.Service;

  const commitRename = () => {
    setEditing(false);
    const cleaned = tempLabel.trim();
    if (cleaned && cleaned !== data.label) {
      data.onRename(id, cleaned);
    } else {
      setTempLabel(data.label);
    }
  };

  return (
    <div
      onDoubleClick={() => {
        setTempLabel(data.label);
        setEditing(true);
      }}
      className={`rounded-3 border-2 px-3 py-2 shadow-sm ${meta.borderClass} ${meta.bgClass} ${
        selected ? "border-primary shadow" : ""
      }`}
      style={{ minWidth: "165px", maxWidth: "240px" }}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="bg-primary"
        style={{ width: "9px", height: "9px" }}
      />
      <Handle
        type="target"
        position={Position.Top}
        id="top"
        className="bg-primary"
        style={{ width: "9px", height: "9px" }}
      />

      <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
        <span
          className={`badge ${meta.badgeClass} text-uppercase`}
          style={{ fontSize: "9px" }}
        >
          {data.shapeType}
        </span>
        <span className="text-muted" style={{ fontSize: "9px" }}>
          2x-click edit
        </span>
      </div>

      {editing ? (
        <input
          autoFocus
          type="text"
          value={tempLabel}
          onChange={(e) => setTempLabel(e.target.value)}
          onBlur={commitRename}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitRename();
            if (e.key === "Escape") {
              setTempLabel(data.label);
              setEditing(false);
            }
          }}
          className="form-control form-control-sm py-0 px-1 small fw-semibold"
        />
      ) : (
        <div className="fw-bold text-dark small text-break">{data.label}</div>
      )}

      <Handle
        type="source"
        position={Position.Right}
        className="bg-success"
        style={{ width: "9px", height: "9px" }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom"
        className="bg-success"
        style={{ width: "9px", height: "9px" }}
      />
    </div>
  );
};

const nodeTypes = {
  archShape: ArchitectureShapeNode,
};

export const Phase3Whiteboard: React.FC<Phase3WhiteboardProps> = ({
  analysis,
  questions,
  nodes,
  explanation,
  onChangeNodes,
  onChangeExplanation,
  onUpdateQuestion,
  onFinishInterview,
  finishing,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Freehand drawing overlay state
  const [drawMode, setDrawMode] = useState(false);
  const [penColor, setPenColor] = useState("#2563eb");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState<ArchFlowNode>(
    [],
  );
  const [flowEdges, setFlowEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const handleRenameNode = useCallback(
    (nodeId: string, nextLabel: string) => {
      setFlowNodes((nds) =>
        nds.map((n) =>
          n.id === nodeId ? { ...n, data: { ...n.data, label: nextLabel } } : n,
        ),
      );
    },
    [setFlowNodes],
  );

  // Hydrate initial nodes from props once on mount
  const hydratedRef = useRef(false);
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;

    if (nodes.length > 0) {
      setFlowNodes(
        nodes.map((n) => ({
          id: n.id,
          type: "archShape",
          position: { x: n.x, y: n.y },
          data: {
            shapeType: n.type as ArchShapeType,
            label: n.label,
            onRename: handleRenameNode,
          },
        })),
      );
    }
  }, [nodes, setFlowNodes, handleRenameNode]);

  // Keep latest onChangeNodes callback in a ref safely inside useEffect
  const onChangeNodesRef = useRef(onChangeNodes);
  useEffect(() => {
    onChangeNodesRef.current = onChangeNodes;
  }, [onChangeNodes]);

  useEffect(() => {
    const mapped: WhiteboardNode[] = flowNodes.map((fn) => ({
      id: fn.id,
      type: (fn.data.shapeType === "Note"
        ? "Service"
        : fn.data.shapeType) as WhiteboardNode["type"],
      label: fn.data.label,
      x: Math.round(fn.position.x),
      y: Math.round(fn.position.y),
    }));
    onChangeNodesRef.current(mapped);
  }, [flowNodes]);

  const onConnect = useCallback(
    (connection: Connection) => {
      setFlowEdges((eds) =>
        addEdge(
          {
            ...connection,
            animated: true,
            style: { strokeWidth: 2, stroke: "#0d6efd" },
            markerEnd: { type: MarkerType.ArrowClosed, color: "#0d6efd" },
          },
          eds,
        ),
      );
    },
    [setFlowEdges],
  );

  const addShapeToCanvas = (
    shapeType: ArchShapeType,
    defaultLabel?: string,
  ) => {
    const count = flowNodes.length;
    const newNode: ArchFlowNode = {
      id: `shape-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: "archShape",
      position: {
        x: 70 + (count % 4) * 210,
        y: 60 + Math.floor(count / 4) * 130,
      },
      data: {
        shapeType,
        label: defaultLabel || `${shapeType} ${count + 1}`,
        onRename: handleRenameNode,
      },
    };
    setFlowNodes((nds) => [...nds, newNode]);
    setDrawMode(false);
  };

  const loadStarterTemplate = () => {
    const n1: ArchFlowNode = {
      id: "tpl-client",
      type: "archShape",
      position: { x: 40, y: 180 },
      data: {
        shapeType: "Client",
        label: "Web / Mobile Client",
        onRename: handleRenameNode,
      },
    };
    const n2: ArchFlowNode = {
      id: "tpl-gw",
      type: "archShape",
      position: { x: 270, y: 180 },
      data: {
        shapeType: "API Gateway",
        label: "API Gateway + Rate Limiter",
        onRename: handleRenameNode,
      },
    };
    const n3: ArchFlowNode = {
      id: "tpl-svc",
      type: "archShape",
      position: { x: 530, y: 180 },
      data: {
        shapeType: "Service",
        label: `${analysis.jobTitle} Core Service`,
        onRename: handleRenameNode,
      },
    };
    const n4: ArchFlowNode = {
      id: "tpl-cache",
      type: "archShape",
      position: { x: 800, y: 80 },
      data: {
        shapeType: "Cache",
        label: "Redis Distributed Cache",
        onRename: handleRenameNode,
      },
    };
    const n5: ArchFlowNode = {
      id: "tpl-db",
      type: "archShape",
      position: { x: 800, y: 270 },
      data: {
        shapeType: "Database",
        label: "Primary Relational DB",
        onRename: handleRenameNode,
      },
    };

    const initialEdges: Edge[] = [
      {
        id: "e-1-2",
        source: "tpl-client",
        target: "tpl-gw",
        animated: true,
        style: { strokeWidth: 2, stroke: "#0d6efd" },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#0d6efd" },
      },
      {
        id: "e-2-3",
        source: "tpl-gw",
        target: "tpl-svc",
        animated: true,
        style: { strokeWidth: 2, stroke: "#0d6efd" },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#0d6efd" },
      },
      {
        id: "e-3-4",
        source: "tpl-svc",
        target: "tpl-cache",
        animated: true,
        style: { strokeWidth: 2, stroke: "#dc3545" },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#dc3545" },
      },
      {
        id: "e-3-5",
        source: "tpl-svc",
        target: "tpl-db",
        animated: true,
        style: { strokeWidth: 2, stroke: "#198754" },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#198754" },
      },
    ];

    setFlowNodes([n1, n2, n3, n4, n5]);
    setFlowEdges(initialEdges);
  };

  // Freehand Canvas Handlers
  const startFreehand = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawMode || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    if (canvas.width !== rect.width || canvas.height !== rect.height) {
      canvas.width = rect.width;
      canvas.height = rect.height;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    isDrawingRef.current = true;
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };

  const moveFreehand = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawMode || !isDrawingRef.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const endFreehand = () => {
    isDrawingRef.current = false;
  };

  const clearFreehand = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const clearAllBoard = () => {
    setFlowNodes([]);
    setFlowEdges([]);
    clearFreehand();
  };

  const currentQuestion = questions[activeIndex];

  const handleEvaluateDesign = async () => {
    if (!currentQuestion || !explanation.trim()) return;
    setSubmitting(true);
    try {
      const connectionSummary = flowEdges
        .map((edge) => {
          const src = flowNodes.find((n) => n.id === edge.source)?.data.label;
          const tgt = flowNodes.find((n) => n.id === edge.target)?.data.label;
          return src && tgt ? `${src} -> ${tgt}` : null;
        })
        .filter(Boolean)
        .join("; ");

      const fullNarrative = connectionSummary
        ? `${explanation.trim()}\n\nDiagram Connections: ${connectionSummary}`
        : explanation.trim();

      const evaluation = await interviewApi.submitTurn({
        question: currentQuestion,
        answer: fullNarrative,
        analysis,
        whiteboardElements: flowNodes.map((n) => ({
          id: n.id,
          type: n.data.shapeType,
          label: n.data.label,
        })),
        whiteboardExplanation: fullNarrative,
      });

      onUpdateQuestion({
        ...currentQuestion,
        answer: explanation.trim(),
        evaluation,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!currentQuestion) return null;

  return (
    <div className="d-flex flex-column gap-4">
      {/* Top Question & Rubric Bar */}
      <div className="card border-0 shadow-sm rounded-4">
        <div className="card-body p-4 d-flex flex-column flex-lg-row justify-content-between gap-4">
          <div className="flex-fill">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span className="badge rounded-pill bg-secondary-subtle text-dark px-3 py-2 d-inline-flex align-items-center gap-1">
                <Layers size={14} />
                <span>{currentQuestion.topic}</span>
              </span>

              {questions.map((q, idx) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`btn btn-sm rounded-pill fw-semibold ${
                    idx === activeIndex ? "btn-dark" : "btn-outline-secondary"
                  }`}
                >
                  Design Q{idx + 1}
                  {q.evaluation ? ` (${q.evaluation.score}%)` : ""}
                </button>
              ))}
            </div>

            <h3 className="h5 fw-bold text-dark mb-0">
              {currentQuestion.prompt}
            </h3>
          </div>

          <div
            className="bg-light border rounded-3 p-3 flex-shrink-0"
            style={{ maxWidth: "380px" }}
          >
            <div className="d-flex align-items-center gap-2 fw-bold text-dark small mb-1">
              <ShieldCheck size={15} className="text-primary" />
              <span>Architecture Rubric</span>
            </div>
            <ul
              className="list-unstyled text-muted mb-0 d-flex flex-column gap-1"
              style={{ fontSize: "12px" }}
            >
              {analysis.whiteboardChecklist.map((item, idx) => (
                <li key={idx}>• {item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Professional Interactive Whiteboard Studio */}
      <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
        {/* Shape & Drawing Toolbar */}
        <div className="bg-dark text-white px-3 py-2.5 d-flex flex-wrap align-items-center justify-content-between gap-2">
          {/* Shape Palette */}
          <div className="d-flex flex-wrap align-items-center gap-1">
            <span className="small fw-semibold text-white-50 me-1">
              Add Shape:
            </span>
            <button
              type="button"
              onClick={() => addShapeToCanvas("Client", "Web / Mobile Client")}
              className="btn btn-sm btn-outline-info d-inline-flex align-items-center gap-1"
            >
              <Globe size={13} />
              <span>Client</span>
            </button>
            <button
              type="button"
              onClick={() =>
                addShapeToCanvas("API Gateway", "API Gateway / LB")
              }
              className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
            >
              <ShieldCheck size={13} />
              <span>Gateway</span>
            </button>
            <button
              type="button"
              onClick={() => addShapeToCanvas("Service", "Backend Service")}
              className="btn btn-sm btn-outline-light d-inline-flex align-items-center gap-1"
            >
              <Server size={13} />
              <span>Service</span>
            </button>
            <button
              type="button"
              onClick={() => addShapeToCanvas("Database", "SQL / NoSQL DB")}
              className="btn btn-sm btn-outline-success d-inline-flex align-items-center gap-1"
            >
              <Database size={13} />
              <span>Database</span>
            </button>
            <button
              type="button"
              onClick={() => addShapeToCanvas("Cache", "Redis Cache")}
              className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
            >
              <Zap size={13} />
              <span>Cache</span>
            </button>
            <button
              type="button"
              onClick={() => addShapeToCanvas("Queue", "Kafka / Worker Queue")}
              className="btn btn-sm btn-outline-warning d-inline-flex align-items-center gap-1"
            >
              <Layers size={13} />
              <span>Queue</span>
            </button>
            <button
              type="button"
              onClick={() => addShapeToCanvas("Note", "Annotation / Note")}
              className="btn btn-sm btn-secondary d-inline-flex align-items-center gap-1"
            >
              <MessageSquarePlus size={13} />
              <span>Text Note</span>
            </button>
          </div>

          {/* Drawing & Canvas Actions */}
          <div className="d-flex flex-wrap align-items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawMode((prev) => !prev)}
              className={`btn btn-sm d-inline-flex align-items-center gap-1 fw-semibold ${
                drawMode ? "btn-warning text-dark" : "btn-outline-light"
              }`}
            >
              {drawMode ? (
                <>
                  <MousePointer size={13} />
                  <span>Exit Draw Pen</span>
                </>
              ) : (
                <>
                  <PenTool size={13} />
                  <span>Freehand Draw</span>
                </>
              )}
            </button>

            {drawMode && (
              <>
                <input
                  type="color"
                  value={penColor}
                  onChange={(e) => setPenColor(e.target.value)}
                  className="form-control form-control-color form-control-sm border-0 p-0"
                  title="Pen color"
                  style={{ width: "28px", height: "28px" }}
                />
                <button
                  type="button"
                  onClick={clearFreehand}
                  className="btn btn-sm btn-outline-secondary text-white d-inline-flex align-items-center gap-1"
                >
                  <Eraser size={13} />
                  <span>Erase Ink</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={loadStarterTemplate}
              className="btn btn-sm btn-info text-dark fw-semibold d-inline-flex align-items-center gap-1"
            >
              <Sparkles size={13} />
              <span>Starter Architecture</span>
            </button>

            <button
              type="button"
              onClick={clearAllBoard}
              className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
            >
              <Trash2 size={13} />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* Helper Hint Strip */}
        <div className="bg-light border-bottom px-3 py-1 d-flex flex-wrap justify-content-between align-items-center small text-muted">
          <span>
            • Drag shapes to arrange • Drag from a dot handle to another shape
            to connect arrows • Double-click any shape to rename • Select &
            press Backspace to delete
          </span>
          <span className="fw-semibold text-dark">
            {flowNodes.length} Shapes • {flowEdges.length} Connections
          </span>
        </div>

        {/* Large Interactive React Flow Canvas + Freehand Overlay */}
        <div
          className="position-relative w-100 bg-white"
          style={{ height: "540px" }}
        >
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            fitView
            deleteKeyCode={["Backspace", "Delete"]}
          >
            <Background gap={18} size={1} color="#cbd5e1" />
            <Controls />
            <MiniMap zoomable pannable />
          </ReactFlow>

          {/* Transparent Freehand Sketch Canvas */}
          <canvas
            ref={canvasRef}
            onPointerDown={startFreehand}
            onPointerMove={moveFreehand}
            onPointerUp={endFreehand}
            onPointerLeave={endFreehand}
            className="position-absolute top-0 start-0 w-100 h-100"
            style={{
              pointerEvents: drawMode ? "auto" : "none",
              cursor: drawMode ? "crosshair" : "default",
              zIndex: 10,
            }}
          />
        </div>

        {/* Bottom Narrative & Evaluation Section */}
        <div className="card-body p-4 border-top d-flex flex-column gap-3">
          <div>
            <label className="form-label fw-semibold text-uppercase text-muted small">
              Architecture Walkthrough (Data Flow, Scaling, Caching & Security)
            </label>
            <textarea
              rows={4}
              value={explanation}
              onChange={(e) => onChangeExplanation(e.target.value)}
              placeholder="Walk through request lifecycle, database schema/indexing, caching strategy, rate limiting, and failure recovery..."
              className="form-control rounded-3"
            />
          </div>

          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <button
              type="button"
              disabled={submitting || !explanation.trim()}
              onClick={handleEvaluateDesign}
              className="btn btn-primary rounded-3 fw-semibold d-inline-flex align-items-center gap-2 px-4 py-2"
            >
              {submitting ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm"
                    role="status"
                    aria-hidden="true"
                  />
                  <span>Evaluating Architecture with DeepSeek...</span>
                </>
              ) : (
                <>
                  <Send size={15} />
                  <span>
                    {currentQuestion.evaluation
                      ? "Re-Evaluate Whiteboard"
                      : "Evaluate Whiteboard & Design"}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={finishing}
              onClick={onFinishInterview}
              className="btn btn-success rounded-3 fw-semibold d-inline-flex align-items-center gap-2 px-4 py-2"
            >
              {finishing ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm"
                    role="status"
                    aria-hidden="true"
                  />
                  <span>Generating Final Report...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  <span>Complete Interview & View Final Report</span>
                </>
              )}
            </button>
          </div>

          {currentQuestion.evaluation && (
            <div className="card border-primary-subtle bg-primary-subtle rounded-4 mt-1">
              <div className="card-body p-3 d-flex flex-column gap-2">
                <div className="d-flex align-items-center justify-content-between">
                  <span className="fw-bold text-dark small">
                    System Design Evaluation
                  </span>
                  <span className="badge bg-primary px-2 py-1">
                    Score: {currentQuestion.evaluation.score} / 100
                  </span>
                </div>
                <p className="small text-dark mb-0">
                  {currentQuestion.evaluation.feedback}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
