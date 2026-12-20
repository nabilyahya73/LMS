import React, { useRef, useEffect } from "react";

interface Lesson {
  id: string;
  title: string;
  description?: string;
  video_url: string;
  position: number;
}

interface CourseVideoPlayerProps {
  lesson: Lesson | null;
  totalLessons: number;
  currentIndex: number;
  isCompleted: boolean;
  updating: boolean;
  onToggleComplete: (lessonId: string) => void;
  onPrevLesson: () => void;
  onNextLesson: () => void;
  hasPrev: boolean;
  hasNext: boolean;
}

export const CourseVideoPlayer: React.FC<CourseVideoPlayerProps> = ({
  lesson,
  totalLessons,
  currentIndex,
  isCompleted,
  updating,
  onToggleComplete,
  onPrevLesson,
  onNextLesson,
  hasPrev,
  hasNext,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Auto-reload video source when lesson changes
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.load();
    }
  }, [lesson?.id]);

  if (!lesson) {
    return (
      <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white mb-4">
        <div className="ratio ratio-16x9 bg-dark d-flex flex-column justify-content-center align-items-center text-white">
          <i className="bi bi-camera-video-off display-4 mb-2 opacity-50"></i>
          <p className="small text-white-50">No lesson selected.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white mb-4">
      {/* Video Container with Ratio */}
      <div className="position-relative ratio ratio-16x9 bg-dark shadow-xs">
        <video
          ref={videoRef}
          key={lesson.id}
          src={lesson.video_url}
          controls
          controlsList="nodownload"
          onEnded={() => {
            if (!isCompleted) {
              onToggleComplete(lesson.id);
            }
          }}
          className="w-100 h-100 object-fit-cover"
        />
      </div>

      {/* Video Footer Info & Actions */}
      <div className="card-body p-4">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3">
          <div>
            <div className="d-flex align-items-center gap-2 mb-2">
              <span className="badge bg-primary bg-opacity-10 text-primary fw-semibold px-3 py-1 rounded-pill">
                Lesson {lesson.position || currentIndex + 1} of {totalLessons}
              </span>
              {isCompleted && (
                <span className="badge bg-success bg-opacity-10 text-success fw-semibold px-3 py-1 rounded-pill d-flex align-items-center gap-1">
                  <i className="bi bi-check-circle-fill"></i> Completed
                </span>
              )}
            </div>
            <h3 className="fw-bold text-dark mb-0 fs-4">{lesson.title}</h3>
          </div>

          <button
            disabled={updating}
            onClick={() => onToggleComplete(lesson.id)}
            className={`btn rounded-pill px-4 py-2.5 fw-semibold d-flex align-items-center justify-content-center gap-2 flex-shrink-0 transition-all shadow-xs ${
              isCompleted
                ? "btn-success text-white"
                : "btn-outline-success hover-bg-success"
            }`}
          >
            <i
              className={`bi fs-5 ${
                isCompleted ? "bi-check-circle-fill" : "bi-circle"
              }`}
            ></i>
            <span>{isCompleted ? "Completed" : "Mark as Completed"}</span>
          </button>
        </div>

        <hr className="text-muted opacity-25 my-3" />

        <h6 className="fw-bold text-dark mb-2">Lesson Overview</h6>
        <p className="text-muted small mb-4" style={{ lineHeight: 1.6 }}>
          {lesson.description || "No description provided for this lesson."}
        </p>

        {/* Playlist Navigation Controls */}
        <div className="d-flex justify-content-between align-items-center pt-3 border-top">
          <button
            disabled={!hasPrev}
            onClick={onPrevLesson}
            className="btn btn-light btn-sm rounded-pill px-3.5 py-2 fw-semibold d-flex align-items-center gap-2 text-secondary shadow-xs"
          >
            <i className="bi bi-chevron-left"></i>
            <span>Previous Lesson</span>
          </button>

          <button
            disabled={!hasNext}
            onClick={onNextLesson}
            className="btn btn-primary btn-sm rounded-pill px-3.5 py-2 fw-semibold d-flex align-items-center gap-2 shadow-sm"
          >
            <span>Next Lesson</span>
            <i className="bi bi-chevron-right"></i>
          </button>
        </div>
      </div>
    </div>
  );
};
