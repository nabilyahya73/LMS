import React, { useState, useRef, useEffect, useContext } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  type ChartOptions,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import { AuthContext } from "../../context/user/AuthContext";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
);

type RecommendationKind = "course" | "package";

interface RecommendedItem {
  id: string;
  title: string;
  price?: string;
  originalPrice?: string;
  discountLabel?: string;
  kind: RecommendationKind;
}

interface CourseDiscountInfo {
  course_id: string;
  course_title: string;
  original_price: string;
  discounted_price: string;
  discount_label: string;
  code: string | null;
}

interface StudyPlanPhase {
  phase: string;
  course: string;
  weeks: number;
  focus: string;
}

interface Message {
  id: string;
  sender: "user" | "bot";
  text: string;
  time: string;
  recommendedCourses?: RecommendedItem[];
  recommendedPackages?: RecommendedItem[];
  studyPlanChart?: StudyPlanPhase[];
}

const API_BASE_URL = (
  import.meta.env.VITE_SERVER_URL || "http://localhost:3000"
).replace(/\/+$/, "");

function stripAsterisks(input: string): string {
  return input.replace(/\*\*/g, "").replace(/`+/g, "");
}

function formatPriceLabel(price?: string): string | undefined {
  if (!price) return undefined;
  return price.startsWith("$") ? price : `$${price}`;
}

function parseMarkerList(
  rawText: string,
  markerName: "RECOMMENDED_COURSES" | "RECOMMENDED_PACKAGES",
  kind: RecommendationKind,
): {
  cleanText: string;
  items: RecommendedItem[];
} {
  const markerRegex = new RegExp(`\\[${markerName}:\\s*([^\\]]+)\\]`, "i");
  const match = rawText.match(markerRegex);

  if (!match || !match[1]) {
    return { cleanText: rawText.trim(), items: [] };
  }

  const items: RecommendedItem[] = match[1]
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const parts = entry.split("|").map((p) => p.trim());
      const id = parts[0] ?? "";
      const title = stripAsterisks(parts[1] || id);
      const price = parts[2] ? stripAsterisks(parts[2]) : undefined;
      const originalPrice = parts[3] ? stripAsterisks(parts[3]) : undefined;
      const discountLabel = parts[4] ? stripAsterisks(parts[4]) : undefined;

      const item: RecommendedItem = { id, title, kind };
      if (price) item.price = price;
      if (originalPrice && originalPrice !== price) {
        item.originalPrice = originalPrice;
      }
      if (discountLabel) item.discountLabel = discountLabel;
      return item;
    })
    .filter((item) => Boolean(item.id));

  const cleanText = rawText.replace(markerRegex, "").trim();
  return { cleanText, items };
}

function applyCourseDiscounts(
  courses: RecommendedItem[],
  discounts: CourseDiscountInfo[],
): RecommendedItem[] {
  if (!Array.isArray(discounts) || discounts.length === 0) return courses;

  const byId = new Map<string, CourseDiscountInfo>();
  const byTitle = new Map<string, CourseDiscountInfo>();

  for (const d of discounts) {
    if (d.course_id) byId.set(String(d.course_id).trim(), d);
    if (d.course_title) byTitle.set(d.course_title.trim().toLowerCase(), d);
  }

  return courses.map((course) => {
    const matched =
      byId.get(String(course.id).trim()) ||
      byTitle.get(course.title.trim().toLowerCase());

    if (!matched) return course;

    return {
      ...course,
      price: matched.discounted_price,
      originalPrice: matched.original_price,
      discountLabel: matched.discount_label,
    };
  });
}

function extractStudyPlanChart(rawText: string): {
  cleanText: string;
  chartPhases: StudyPlanPhase[];
} {
  const jsonBlockRegex = /```study-plan-json\s*([\s\S]*?)```/i;
  const match = rawText.match(jsonBlockRegex);

  if (match && match[1]) {
    try {
      const parsed = JSON.parse(match[1].trim());
      if (Array.isArray(parsed)) {
        const phases: StudyPlanPhase[] = parsed
          .map((item, idx) => ({
            phase: stripAsterisks(String(item?.phase || `Phase ${idx + 1}`)),
            course: stripAsterisks(String(item?.course || "Core Module")),
            weeks: Math.max(1, Number(item?.weeks) || 2),
            focus: stripAsterisks(String(item?.focus || "")),
          }))
          .filter((p) => Boolean(p.course));

        if (phases.length > 0) {
          return {
            cleanText: rawText.replace(jsonBlockRegex, "").trim(),
            chartPhases: phases,
          };
        }
      }
    } catch {
      // Fall through to line parsing
    }
  }

  const lines = rawText.split("\n");
  const inferred: StudyPlanPhase[] = [];

  for (const line of lines) {
    const cleanLine = stripAsterisks(line).trim();
    const weekMatch = cleanLine.match(
      /^(?:[-*•]|\d+[.)])\s*(?:Week\s*(\d+(?:\s*-\s*\d+)?)|Phase\s*(\d+))[:\-–]\s*(.+)$/i,
    );
    if (weekMatch) {
      const label = weekMatch[1]
        ? `Week ${weekMatch[1]}`
        : `Phase ${weekMatch[2] || inferred.length + 1}`;
      const rest = weekMatch[3] ?? "";
      const [coursePart, ...focusParts] = rest.split("—");
      const [courseAlt, ...focusAlt] =
        focusParts.length > 0 ? [coursePart, ...focusParts] : rest.split(":");

      const weekSpanMatch = (weekMatch[1] || "").match(/(\d+)\s*-\s*(\d+)/);
      const weeks = weekSpanMatch
        ? Math.max(1, Number(weekSpanMatch[2]) - Number(weekSpanMatch[1]) + 1)
        : 2;

      inferred.push({
        phase: label,
        course: (courseAlt || rest).trim(),
        weeks,
        focus: focusAlt.join(":").trim(),
      });
    }
  }

  return {
    cleanText: rawText.trim(),
    chartPhases: inferred.slice(0, 8),
  };
}

function StudyPlanChart({ phases }: { phases: StudyPlanPhase[] }) {
  if (phases.length === 0) return null;

  const palette = [
    "#0d6efd",
    "#198754",
    "#6f42c1",
    "#0dcaf0",
    "#fd7e14",
    "#20c997",
  ];

  const timelineRanges = phases.reduce<
    Array<{
      phaseItem: StudyPlanPhase;
      startWeek: number;
      endWeek: number;
      color: string;
    }>
  >((acc, phaseItem, idx) => {
    const startWeek = idx === 0 ? 0 : acc[idx - 1]!.endWeek;
    const endWeek = startWeek + phaseItem.weeks;
    const color = palette[idx % palette.length] || "#0d6efd";
    acc.push({ phaseItem, startWeek, endWeek, color });
    return acc;
  }, []);

  const totalWeeks =
    timelineRanges.length > 0
      ? timelineRanges[timelineRanges.length - 1]!.endWeek
      : 1;

  const labels = timelineRanges.map(
    (entry) => `${entry.phaseItem.phase}: ${entry.phaseItem.course}`,
  );

  const data = {
    labels,
    datasets: [
      {
        label: "Study Schedule (Weeks)",
        data: timelineRanges.map(
          (entry) => [entry.startWeek, entry.endWeek] as [number, number],
        ),
        backgroundColor: timelineRanges.map((entry) => entry.color),
        borderRadius: 6,
        borderSkipped: false as const,
      },
    ],
  };

  const options: ChartOptions<"bar"> = {
    indexAxis: "y",
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const entry = timelineRanges[ctx.dataIndex];
            if (!entry) return "";
            const focusSuffix = entry.phaseItem.focus
              ? ` — ${entry.phaseItem.focus}`
              : "";
            return `Weeks ${entry.startWeek + 1}–${entry.endWeek} (${entry.phaseItem.weeks} wk${entry.phaseItem.weeks === 1 ? "" : "s"})${focusSuffix}`;
          },
        },
      },
    },
    scales: {
      x: {
        min: 0,
        max: totalWeeks,
        ticks: {
          stepSize: 1,
          callback: (value) => `W${value}`,
        },
        title: {
          display: true,
          text: "Timeline (Weeks)",
        },
      },
      y: {
        ticks: { autoSkip: false },
      },
    },
  };

  const chartHeight = Math.max(180, phases.length * 52 + 56);

  return (
    <div className="mt-3 p-3 rounded-4 bg-light border">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <span className="fw-bold text-dark small">
          <i className="bi bi-bar-chart-steps text-primary me-1.5"></i>
          Study Plan Chart
        </span>
        <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-2.5 py-1">
          {totalWeeks} {totalWeeks === 1 ? "Week" : "Weeks"} Total
        </span>
      </div>

      <div
        className="w-100 bg-white rounded-3 p-2 border mb-2"
        style={{ height: `${chartHeight}px` }}
      >
        <Bar data={data} options={options} />
      </div>

      <div className="d-flex flex-column gap-1.5">
        {timelineRanges.map(
          ({ phaseItem: item, startWeek, endWeek, color }, idx) => (
            <div
              key={`legend-${idx}`}
              className="d-flex align-items-start justify-content-between gap-2 bg-white rounded-3 px-2.5 py-2 border border-light"
            >
              <div className="d-flex align-items-start gap-2">
                <span
                  className="rounded-circle flex-shrink-0 mt-1"
                  style={{
                    width: "10px",
                    height: "10px",
                    backgroundColor: color,
                  }}
                />
                <div>
                  <div className="fw-semibold text-dark small">
                    {item.phase}: {item.course} (W{startWeek + 1}–W{endWeek})
                  </div>
                  {item.focus && (
                    <div
                      className="text-secondary"
                      style={{ fontSize: "12px" }}
                    >
                      {item.focus}
                    </div>
                  )}
                </div>
              </div>
              <span className="badge bg-light text-dark border flex-shrink-0">
                {item.weeks} {item.weeks === 1 ? "wk" : "wks"}
              </span>
            </div>
          ),
        )}
      </div>
    </div>
  );
}

function FormattedBotMessage({ text }: { text: string }) {
  const cleanedFull = stripAsterisks(text);
  const lines = cleanedFull.split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = (lines[i] ?? "").trim();

    if (!line) {
      i += 1;
      continue;
    }

    if (line.startsWith("|") && line.endsWith("|")) {
      const tableRows: string[][] = [];
      while (i < lines.length) {
        const current = (lines[i] ?? "").trim();
        if (!current.startsWith("|") || !current.endsWith("|")) break;

        const cells = current
          .slice(1, -1)
          .split("|")
          .map((c) => stripAsterisks(c).trim());

        const isSeparator = cells.every((c) => /^:?-{2,}:?$/.test(c));
        if (!isSeparator) {
          tableRows.push(cells);
        }
        i += 1;
      }

      if (tableRows.length > 0) {
        const [header, ...body] = tableRows;
        blocks.push(
          <div
            key={`tbl-${i}`}
            className="table-responsive my-2 rounded-3 border bg-white"
          >
            <table className="table table-sm table-striped table-hover mb-0 align-middle">
              {header && (
                <thead className="table-primary">
                  <tr>
                    {header.map((cell, idx) => (
                      <th key={idx} className="fw-semibold small">
                        {cell}
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody>
                {body.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="small text-dark">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
      }
      continue;
    }

    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch && headingMatch[1]) {
      blocks.push(
        <h6 key={`h-${i}`} className="fw-bold text-primary mt-3 mb-1.5">
          {headingMatch[1].trim()}
        </h6>,
      );
      i += 1;
      continue;
    }

    if (/^[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length) {
        const cur = (lines[i] ?? "").trim();
        if (!/^[-*•]\s+/.test(cur)) break;
        items.push(cur.replace(/^[-*•]\s+/, "").trim());
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="ps-3 mb-2 d-flex flex-column gap-1">
          {items.map((item, idx) => (
            <li key={idx} className="small">
              {item}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length) {
        const cur = (lines[i] ?? "").trim();
        if (!/^\d+[.)]\s+/.test(cur)) break;
        items.push(cur.replace(/^\d+[.)]\s+/, "").trim());
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="ps-3 mb-2 d-flex flex-column gap-1">
          {items.map((item, idx) => (
            <li key={idx} className="small">
              {item}
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    blocks.push(
      <p key={`p-${i}`} className="mb-2 small">
        {line}
      </p>,
    );
    i += 1;
  }

  return <div>{blocks}</div>;
}

export function ChatbotWidget() {
  const auth = useContext(AuthContext);
  const user = auth?.user;

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      sender: "bot",
      text: "Hello! I'm your EduVortex AI Learning Advisor.\n\nShare your name, level of study, major, and what you want to learn. I will recommend matching courses or course packages, show active course discounts, list the skills you'll gain, and build a study plan chart.",
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [studyLevel, setStudyLevel] = useState("");
  const [major, setMajor] = useState("");
  const [wantToLearn, setWantToLearn] = useState("");

  const [enrollTarget, setEnrollTarget] = useState<RecommendedItem | null>(
    null,
  );
  const [fullName, setFullName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [enrolling, setEnrolling] = useState<boolean>(false);
  const [enrollMessage, setEnrollMessage] = useState<{
    success: boolean;
    text: string;
  } | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, enrollTarget]);

  const handleSelectEnrollItem = (item: RecommendedItem) => {
    setEnrollTarget(item);
    setEnrollMessage(null);
    setFullName((prev) => prev || user?.full_name?.trim() || "");
    setEmail((prev) => prev || user?.email?.trim() || "");
    setPassword("");
  };

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail || !password || !enrollTarget?.id) {
      setEnrollMessage({
        success: false,
        text: "Please enter your full name, email address, and password.",
      });
      return;
    }

    if (password.length < 6) {
      setEnrollMessage({
        success: false,
        text: "Password must be at least 6 characters long.",
      });
      return;
    }

    try {
      setEnrolling(true);
      setEnrollMessage(null);

      const targetPayload =
        enrollTarget.kind === "package"
          ? { package_id: enrollTarget.id }
          : { course_id: enrollTarget.id };

      const response = await axios.post(
        `${API_BASE_URL}/api/enrollment-requests`,
        {
          full_name: trimmedName,
          email: trimmedEmail,
          password,
          ...targetPayload,
        },
        { withCredentials: true },
      );

      setEnrollMessage({
        success: true,
        text:
          response.data?.message ||
          "Enrollment request submitted. An administrator will review your request shortly.",
      });
      setFullName("");
      setEmail("");
      setPassword("");
    } catch (err: unknown) {
      const apiMessage = axios.isAxiosError(err)
        ? err.response?.data?.message || err.message
        : "Failed to submit enrollment request. Please try again.";

      setEnrollMessage({
        success: false,
        text: apiMessage,
      });
    } finally {
      setEnrolling(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const userText = inputValue.trim();
    if (!userText || isTyping) return;

    const currentTime = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const newUserMessage: Message = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sender: "user",
      text: userText,
      time: currentTime,
    };

    const nextMessages = [...messages, newUserMessage];
    setMessages(nextMessages);
    setInputValue("");
    setIsTyping(true);

    try {
      const apiMessages = nextMessages.map((m) => ({
        role: m.sender === "user" ? ("user" as const) : ("assistant" as const),
        content: m.text,
      }));

      const studentInfo: Record<string, string> = {};
      if (user?.full_name?.trim()) studentInfo.name = user.full_name.trim();
      if (studyLevel.trim()) studentInfo.studyLevel = studyLevel.trim();
      if (major.trim()) studentInfo.major = major.trim();
      if (wantToLearn.trim()) studentInfo.wantToLearn = wantToLearn.trim();

      const response = await axios.post(
        `${API_BASE_URL}/api/chatbot/message`,
        {
          messages: apiMessages,
          ...(Object.keys(studentInfo).length > 0 ? { studentInfo } : {}),
        },
        {
          withCredentials: true,
          timeout: 35000,
        },
      );

      const rawReply: string =
        response.data?.data?.reply ||
        response.data?.reply ||
        "I couldn't generate a response right now. Please try again.";

      const discountsFromApi: CourseDiscountInfo[] =
        response.data?.data?.discounts || response.data?.discounts || [];

      const { cleanText: afterCourses, items: parsedCourses } = parseMarkerList(
        rawReply,
        "RECOMMENDED_COURSES",
        "course",
      );
      const courses = applyCourseDiscounts(parsedCourses, discountsFromApi);

      const { cleanText: afterPackages, items: packages } = parseMarkerList(
        afterCourses,
        "RECOMMENDED_PACKAGES",
        "package",
      );
      const { cleanText: finalText, chartPhases } =
        extractStudyPlanChart(afterPackages);

      const newBotMessage: Message = {
        id: `${Date.now() + 1}-${Math.random().toString(36).slice(2, 7)}`,
        sender: "bot",
        text: finalText,
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        ...(courses.length > 0 ? { recommendedCourses: courses } : {}),
        ...(packages.length > 0 ? { recommendedPackages: packages } : {}),
        ...(chartPhases.length > 0 ? { studyPlanChart: chartPhases } : {}),
      };

      setMessages((prev) => [...prev, newBotMessage]);
    } catch (err: unknown) {
      let errorText = "Something went wrong while contacting the AI assistant.";
      if (axios.isAxiosError(err)) {
        const serverMsg = (
          err.response?.data as { message?: string } | undefined
        )?.message;
        errorText =
          serverMsg ||
          (err.code === "ERR_NETWORK"
            ? `Cannot reach server at ${API_BASE_URL}. Check that the backend is running and CORS is enabled.`
            : err.message);
      } else if (err instanceof Error) {
        errorText = err.message;
      }

      const errorBotMessage: Message = {
        id: `${Date.now() + 1}-${Math.random().toString(36).slice(2, 7)}`,
        sender: "bot",
        text: `Sorry, I ran into an issue: ${errorText}`,
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setMessages((prev) => [...prev, errorBotMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="position-fixed top-0 start-0 w-100 h-100 bg-light d-flex flex-column"
            style={{ zIndex: 1090 }}
          >
            <header className="bg-white border-bottom px-3 px-md-5 py-3 d-flex align-items-center justify-content-between shadow-xs flex-shrink-0">
              <div className="d-flex align-items-center gap-3">
                <div
                  className="bg-primary text-white rounded-3 d-flex align-items-center justify-content-center shadow-sm"
                  style={{ width: "42px", height: "42px" }}
                >
                  <i className="bi bi-mortarboard-fill fs-5"></i>
                </div>
                <div>
                  <div className="d-flex align-items-center gap-2">
                    <h5 className="fw-bold text-dark mb-0">
                      EduVortex AI Learning Advisor
                    </h5>
                    <span className="badge bg-success bg-opacity-10 text-success rounded-pill px-2.5 py-1 small">
                      Online
                    </span>
                  </div>
                  <small className="text-secondary">
                    Personalized Course & Package Recommendations, Active
                    Discounts, Skills & Visual Study Plan
                  </small>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="btn btn-outline-secondary rounded-pill px-3 py-1.5 d-flex align-items-center gap-2 fw-semibold small"
              >
                <i className="bi bi-x-lg"></i>
                <span>Close Advisor</span>
              </button>
            </header>

            <div className="flex-grow-1 overflow-hidden container-fluid px-3 px-md-5 py-3">
              <div className="row g-4 h-100">
                <aside className="col-lg-4 d-flex flex-column gap-3 overflow-auto pb-2">
                  <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
                    <h6 className="fw-bold text-dark mb-1">
                      Your Academic Profile
                    </h6>
                    <p className="text-secondary small mb-3">
                      Optional: fill these in or mention them directly in chat.
                    </p>

                    <div className="d-flex flex-column gap-2.5">
                      <div>
                        <label className="form-label small fw-semibold text-dark mb-1">
                          Level of Study
                        </label>
                        <input
                          type="text"
                          className="form-control form-control-sm bg-light border-0 rounded-3 py-2 px-3"
                          placeholder="e.g. Bachelor Year 2, Graduate"
                          value={studyLevel}
                          onChange={(e) => setStudyLevel(e.target.value)}
                        />
                      </div>

                      <div>
                        <label className="form-label small fw-semibold text-dark mb-1">
                          Major
                        </label>
                        <input
                          type="text"
                          className="form-control form-control-sm bg-light border-0 rounded-3 py-2 px-3"
                          placeholder="e.g. Computer Science"
                          value={major}
                          onChange={(e) => setMajor(e.target.value)}
                        />
                      </div>

                      <div>
                        <label className="form-label small fw-semibold text-dark mb-1">
                          What Do You Want to Learn?
                        </label>
                        <textarea
                          rows={2}
                          className="form-control form-control-sm bg-light border-0 rounded-3 py-2 px-3"
                          placeholder="e.g. Networks, backend APIs, system design"
                          value={wantToLearn}
                          onChange={(e) => setWantToLearn(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  {enrollTarget && (
                    <div className="card border border-primary border-opacity-25 shadow-lg rounded-4 p-4 bg-white">
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <div>
                          <div className="d-flex flex-wrap align-items-center gap-1.5 mb-1">
                            <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-2.5 py-1 fw-semibold">
                              {enrollTarget.kind === "package"
                                ? "Package Enrollment"
                                : "Course Enrollment"}
                            </span>
                            {enrollTarget.price && (
                              <span className="badge bg-light text-dark border rounded-pill px-2 py-1 fw-semibold">
                                {formatPriceLabel(enrollTarget.price)}
                                {enrollTarget.originalPrice && (
                                  <span className="text-muted text-decoration-line-through ms-1 fw-normal">
                                    {formatPriceLabel(
                                      enrollTarget.originalPrice,
                                    )}
                                  </span>
                                )}
                              </span>
                            )}
                            {enrollTarget.discountLabel && (
                              <span className="badge bg-success text-white rounded-pill px-2 py-1">
                                {enrollTarget.discountLabel}
                              </span>
                            )}
                          </div>
                          <h4 className="fw-bold text-dark mb-1 h5">
                            {enrollTarget.title}
                          </h4>
                        </div>
                        <button
                          type="button"
                          className="btn-close"
                          onClick={() => {
                            setEnrollTarget(null);
                            setEnrollMessage(null);
                          }}
                          disabled={enrolling}
                        />
                      </div>

                      <p className="text-secondary small mb-3">
                        Submit your name, email, and password to request{" "}
                        {enrollTarget.kind === "package"
                          ? "access to this course package"
                          : "course enrollment"}
                        . Once an admin approves your request, your student
                        account and access are activated.
                      </p>

                      {enrollMessage && (
                        <div
                          className={`alert ${enrollMessage.success ? "alert-success" : "alert-danger"} border-0 rounded-3 small p-3 mb-3 shadow-xs`}
                          role="alert"
                        >
                          <i
                            className={`bi ${enrollMessage.success ? "bi-check-circle-fill" : "bi-exclamation-triangle-fill"} me-2`}
                          ></i>
                          {enrollMessage.text}
                        </div>
                      )}

                      <form
                        onSubmit={handleEnroll}
                        className="d-flex flex-column gap-3"
                      >
                        <div>
                          <label className="form-label small fw-semibold text-dark">
                            Full Name
                          </label>
                          <input
                            type="text"
                            className="form-control bg-light border-0 shadow-none py-2 px-3 rounded-3 small"
                            placeholder="e.g. Nabil Yahya"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            disabled={enrolling}
                            required
                          />
                        </div>

                        <div>
                          <label className="form-label small fw-semibold text-dark">
                            Email Address
                          </label>
                          <input
                            type="email"
                            className="form-control bg-light border-0 shadow-none py-2 px-3 rounded-3 small"
                            placeholder="e.g. student@eduvortex.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={enrolling}
                            required
                          />
                        </div>

                        <div>
                          <label className="form-label small fw-semibold text-dark">
                            Password
                          </label>
                          <input
                            type="password"
                            className="form-control bg-light border-0 shadow-none py-2 px-3 rounded-3 small"
                            placeholder="At least 6 characters"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            minLength={6}
                            disabled={enrolling}
                            required
                          />
                        </div>

                        <button
                          type="submit"
                          className="btn btn-primary rounded-pill fw-semibold shadow-sm w-100 mt-1 py-2.5 small"
                          disabled={enrolling}
                        >
                          {enrolling ? (
                            <>
                              <span
                                className="spinner-border spinner-border-sm me-2"
                                role="status"
                                aria-hidden="true"
                              ></span>
                              Submitting Request...
                            </>
                          ) : enrollTarget.kind === "package" ? (
                            "Request Package Enrollment"
                          ) : (
                            "Submit Enrollment Request"
                          )}
                        </button>
                      </form>
                    </div>
                  )}
                </aside>

                <section className="col-lg-8 d-flex flex-column h-100">
                  <div className="card border-0 shadow-sm rounded-4 bg-white flex-grow-1 d-flex flex-column overflow-hidden">
                    <div
                      className="card-body p-3 p-md-4 overflow-auto flex-grow-1 d-flex flex-column gap-3"
                      style={{ scrollbarWidth: "thin" }}
                    >
                      {messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`d-flex flex-column ${msg.sender === "user" ? "align-items-end" : "align-items-start"}`}
                        >
                          <div
                            className={`p-3 p-md-3.5 rounded-4 shadow-xs ${
                              msg.sender === "user"
                                ? "bg-primary text-white rounded-bottom-end-0"
                                : "bg-white text-dark rounded-bottom-start-0 border"
                            }`}
                            style={{
                              maxWidth: msg.sender === "bot" ? "92%" : "75%",
                              lineHeight: 1.55,
                            }}
                          >
                            {msg.sender === "user" ? (
                              <div
                                className="small"
                                style={{ whiteSpace: "pre-line" }}
                              >
                                {stripAsterisks(msg.text)}
                              </div>
                            ) : (
                              <>
                                <FormattedBotMessage text={msg.text} />

                                {msg.studyPlanChart &&
                                  msg.studyPlanChart.length > 0 && (
                                    <StudyPlanChart
                                      phases={msg.studyPlanChart}
                                    />
                                  )}

                                {msg.recommendedPackages &&
                                  msg.recommendedPackages.length > 0 && (
                                    <div className="mt-3 pt-3 border-top">
                                      <div className="d-flex align-items-center justify-content-between mb-2.5">
                                        <span className="fw-bold text-dark small d-flex align-items-center gap-1.5">
                                          <i className="bi bi-collection-fill text-primary"></i>
                                          Recommended Packages
                                        </span>
                                        <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-2.5 py-1">
                                          {msg.recommendedPackages.length}{" "}
                                          {msg.recommendedPackages.length === 1
                                            ? "Package"
                                            : "Packages"}
                                        </span>
                                      </div>

                                      <div className="row g-2.5">
                                        {msg.recommendedPackages.map((pkg) => {
                                          const isSelected =
                                            enrollTarget?.kind === "package" &&
                                            enrollTarget?.id === pkg.id;
                                          return (
                                            <div
                                              key={`pkg-${pkg.id}`}
                                              className="col-12 col-md-6"
                                            >
                                              <div
                                                className={`p-3 rounded-4 border bg-white d-flex flex-column justify-content-between gap-3 h-100 shadow-xs ${
                                                  isSelected
                                                    ? "border-primary border-2"
                                                    : "border-primary-subtle"
                                                }`}
                                              >
                                                <div className="d-flex align-items-start gap-2.5">
                                                  <div
                                                    className="bg-primary text-white rounded-3 d-flex align-items-center justify-content-center flex-shrink-0 shadow-2xs"
                                                    style={{
                                                      width: "36px",
                                                      height: "36px",
                                                    }}
                                                  >
                                                    <i className="bi bi-boxes fs-6"></i>
                                                  </div>
                                                  <div className="min-w-0">
                                                    <span
                                                      className="badge bg-primary-subtle text-primary-emphasis rounded-pill px-2 py-0.5 mb-1"
                                                      style={{
                                                        fontSize: "10px",
                                                      }}
                                                    >
                                                      BUNDLE
                                                    </span>
                                                    <div className="fw-bold text-dark small lh-sm">
                                                      {pkg.title}
                                                    </div>
                                                    {pkg.price && (
                                                      <div className="fw-semibold text-primary small mt-0.5">
                                                        {formatPriceLabel(
                                                          pkg.price,
                                                        )}
                                                      </div>
                                                    )}
                                                  </div>
                                                </div>

                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    handleSelectEnrollItem(pkg)
                                                  }
                                                  className={`btn btn-sm rounded-pill w-100 fw-semibold py-2 d-flex align-items-center justify-content-center gap-1.5 ${
                                                    isSelected
                                                      ? "btn-success"
                                                      : "btn-primary"
                                                  }`}
                                                >
                                                  <i
                                                    className={`bi ${
                                                      isSelected
                                                        ? "bi-check2-circle"
                                                        : "bi-person-plus-fill"
                                                    }`}
                                                  ></i>
                                                  <span>
                                                    {isSelected
                                                      ? "Enrollment Open"
                                                      : "Enroll Now"}
                                                  </span>
                                                </button>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}

                                {msg.recommendedCourses &&
                                  msg.recommendedCourses.length > 0 && (
                                    <div className="mt-3 pt-3 border-top">
                                      <div className="d-flex align-items-center justify-content-between mb-2.5">
                                        <span className="fw-bold text-dark small d-flex align-items-center gap-1.5">
                                          <i className="bi bi-stars text-primary"></i>
                                          Recommended Courses
                                        </span>
                                        <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-2.5 py-1">
                                          {msg.recommendedCourses.length}{" "}
                                          {msg.recommendedCourses.length === 1
                                            ? "Course"
                                            : "Courses"}
                                        </span>
                                      </div>

                                      <div className="row g-2.5">
                                        {msg.recommendedCourses.map(
                                          (course) => {
                                            const isSelected =
                                              enrollTarget?.kind === "course" &&
                                              enrollTarget?.id === course.id;
                                            return (
                                              <div
                                                key={`crs-${course.id}`}
                                                className="col-12 col-md-6"
                                              >
                                                <div
                                                  className={`p-3 rounded-4 border bg-white d-flex flex-column justify-content-between gap-3 h-100 shadow-xs ${
                                                    isSelected
                                                      ? "border-primary border-2"
                                                      : "border-light"
                                                  }`}
                                                >
                                                  <div className="d-flex align-items-start gap-2.5">
                                                    <div
                                                      className="bg-primary bg-opacity-10 text-primary rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                                                      style={{
                                                        width: "36px",
                                                        height: "36px",
                                                      }}
                                                    >
                                                      <i className="bi bi-journal-code fs-6"></i>
                                                    </div>
                                                    <div className="min-w-0">
                                                      <div className="fw-bold text-dark small lh-sm">
                                                        {course.title}
                                                      </div>
                                                      {course.price && (
                                                        <div className="d-flex flex-wrap align-items-center gap-1.5 mt-1">
                                                          <span className="fw-bold text-primary small">
                                                            {formatPriceLabel(
                                                              course.price,
                                                            )}
                                                          </span>
                                                          {course.originalPrice && (
                                                            <span className="text-muted text-decoration-line-through small">
                                                              {formatPriceLabel(
                                                                course.originalPrice,
                                                              )}
                                                            </span>
                                                          )}
                                                          {course.discountLabel && (
                                                            <span
                                                              className="badge bg-success bg-opacity-10 text-success border border-success-subtle rounded-pill px-2 py-0.5 fw-semibold"
                                                              style={{
                                                                fontSize:
                                                                  "10px",
                                                              }}
                                                            >
                                                              {
                                                                course.discountLabel
                                                              }
                                                            </span>
                                                          )}
                                                        </div>
                                                      )}
                                                    </div>
                                                  </div>

                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      handleSelectEnrollItem(
                                                        course,
                                                      )
                                                    }
                                                    className={`btn btn-sm rounded-pill w-100 fw-semibold py-2 d-flex align-items-center justify-content-center gap-1.5 ${
                                                      isSelected
                                                        ? "btn-success"
                                                        : "btn-primary"
                                                    }`}
                                                  >
                                                    <i
                                                      className={`bi ${
                                                        isSelected
                                                          ? "bi-check2-circle"
                                                          : "bi-person-plus-fill"
                                                      }`}
                                                    ></i>
                                                    <span>
                                                      {isSelected
                                                        ? "Enrollment Open"
                                                        : "Enroll Now"}
                                                    </span>
                                                  </button>
                                                </div>
                                              </div>
                                            );
                                          },
                                        )}
                                      </div>
                                    </div>
                                  )}
                              </>
                            )}
                          </div>
                          <span
                            className="text-muted mt-1 px-1"
                            style={{ fontSize: "11px" }}
                          >
                            {msg.time}
                          </span>
                        </div>
                      ))}

                      {isTyping && (
                        <div
                          className="d-flex align-items-center gap-2 text-muted bg-light px-3 py-2 rounded-4 align-self-start"
                          style={{ width: "fit-content" }}
                        >
                          <div
                            className="spinner-grow spinner-grow-sm text-primary"
                            role="status"
                          />
                          <span className="small">
                            Advisor is preparing your courses, packages,
                            discounts, skills & study plan...
                          </span>
                        </div>
                      )}
                      <div ref={messagesEndRef} />
                    </div>

                    <form
                      onSubmit={handleSendMessage}
                      className="p-3 bg-light border-top d-flex gap-2 align-items-center flex-shrink-0"
                    >
                      <input
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        placeholder="Share your name, level of study, major, and what you want to learn..."
                        disabled={isTyping}
                        className="form-control rounded-pill px-4 py-2.5 bg-white border-0 shadow-xs"
                      />
                      <button
                        type="submit"
                        disabled={!inputValue.trim() || isTyping}
                        className="btn btn-primary rounded-pill px-4 py-2.5 d-flex align-items-center gap-2 fw-semibold flex-shrink-0 shadow-sm"
                      >
                        <i className="bi bi-send-fill"></i>
                        <span className="d-none d-sm-inline">Send</span>
                      </button>
                    </form>
                  </div>
                </section>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!isOpen && (
        <div
          className="position-fixed bottom-0 end-0 p-3 p-md-4"
          style={{ zIndex: 1080 }}
        >
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsOpen(true)}
            className="btn btn-primary rounded-circle shadow-lg d-flex align-items-center justify-content-center position-relative"
            style={{ width: "60px", height: "60px" }}
            title="Open AI Learning Advisor"
          >
            <i className="bi bi-chat-dots-fill fs-4 text-white"></i>
            <span
              className="position-absolute top-0 start-100 translate-middle p-1 bg-danger border border-white rounded-circle shadow-sm"
              style={{ width: "14px", height: "14px" }}
            >
              <span className="visually-hidden">Open Advisor</span>
            </span>
          </motion.button>
        </div>
      )}
    </>
  );
}

export default ChatbotWidget;
