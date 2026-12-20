import {
  useState,
  useEffect,
  useRef,
  type FormEvent,
  type KeyboardEvent,
  type ClipboardEvent,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";
const DEFAULT_CODE_TTL_SECONDS = 180; // 3 minutes
const RESEND_COOLDOWN_SECONDS = 30;

type Step = "EMAIL" | "CODE" | "NEW_PASSWORD" | "DONE";

const extractErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const msg = (err.response?.data as { message?: string } | undefined)
      ?.message;
    if (msg) return msg;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
};

const formatTimer = (totalSeconds: number): string => {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

export function ForgotPasswordPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>("EMAIL");
  const [email, setEmail] = useState<string>("");
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [verifiedCode, setVerifiedCode] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);

  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [resendCooldown, setResendCooldown] = useState<number>(0);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [resending, setResending] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (step !== "CODE" || secondsLeft <= 0) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [step, secondsLeft]);

  useEffect(() => {
    if (resendCooldown <= 0) return;

    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const codeString = digits.join("");
  const isCodeExpired = step === "CODE" && secondsLeft === 0;

  const handleSendCode = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedEmail) {
      setError("Please enter your registered email address.");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setInfoMessage(null);

      const response = await axios.post(
        `${API_BASE_URL}/api/users/forgot-password`,
        { email: trimmedEmail },
        { withCredentials: true },
      );

      const ttl =
        Number(response.data?.data?.expiresInSeconds) ||
        DEFAULT_CODE_TTL_SECONDS;

      setEmail(trimmedEmail);
      setDigits(["", "", "", "", "", ""]);
      setSecondsLeft(ttl);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setInfoMessage(
        response.data?.message ||
          "A 6-digit verification code has been sent to your email.",
      );
      setStep("CODE");

      window.setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 80);
    } catch (err: unknown) {
      setError(
        extractErrorMessage(err, "Unable to send verification code right now."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    if (resending || resendCooldown > 0 || !email) return;

    try {
      setResending(true);
      setError(null);
      setInfoMessage(null);

      const response = await axios.post(
        `${API_BASE_URL}/api/users/resend-reset-code`,
        { email },
        { withCredentials: true },
      );

      const ttl =
        Number(response.data?.data?.expiresInSeconds) ||
        DEFAULT_CODE_TTL_SECONDS;

      setDigits(["", "", "", "", "", ""]);
      setSecondsLeft(ttl);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setInfoMessage(
        response.data?.message ||
          "A new 6-digit code has been sent. Valid for 3 minutes.",
      );

      window.setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 80);
    } catch (err: unknown) {
      setError(extractErrorMessage(err, "Failed to resend verification code."));
    } finally {
      setResending(false);
    }
  };

  const handleDigitChange = (index: number, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, "");
    if (!cleaned) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    const chars = cleaned.slice(0, 6 - index).split("");
    setDigits((prev) => {
      const next = [...prev];
      chars.forEach((ch, offset) => {
        next[index + offset] = ch;
      });
      return next;
    });

    const nextFocusIndex = Math.min(5, index + chars.length);
    inputRefs.current[nextFocusIndex]?.focus();
  };

  const handleDigitKeyDown = (
    index: number,
    e: KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleDigitPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);

    if (!pasted) return;

    const next = ["", "", "", "", "", ""];
    pasted.split("").forEach((ch, idx) => {
      next[idx] = ch;
    });
    setDigits(next);

    const targetIndex = Math.min(5, pasted.length - 1);
    inputRefs.current[targetIndex]?.focus();
  };

  const handleVerifyCode = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (isCodeExpired) {
      setError("Your verification code has expired. Please click Resend Code.");
      return;
    }

    if (codeString.length !== 6) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setInfoMessage(null);

      await axios.post(
        `${API_BASE_URL}/api/users/verify-reset-code`,
        {
          email,
          code: codeString,
        },
        { withCredentials: true },
      );

      setVerifiedCode(codeString);
      setStep("NEW_PASSWORD");
    } catch (err: unknown) {
      setError(
        extractErrorMessage(
          err,
          "Invalid or expired verification code. Please try again.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setInfoMessage(null);

      const response = await axios.post(
        `${API_BASE_URL}/api/users/reset-password`,
        {
          email,
          code: verifiedCode,
          newPassword,
        },
        { withCredentials: true },
      );

      setInfoMessage(response.data?.message || "Password reset successfully.");
      setStep("DONE");
    } catch (err: unknown) {
      const msg = extractErrorMessage(
        err,
        "Failed to reset password. Your code may have expired.",
      );
      setError(msg);
      if (msg.toLowerCase().includes("expired")) {
        setSecondsLeft(0);
        setStep("CODE");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="container-fluid min-vh-100 d-flex align-items-center justify-content-center bg-light py-5 px-3">
      <div
        className="card border-0 shadow-lg rounded-4 bg-white overflow-hidden"
        style={{ maxWidth: "460px", width: "100%" }}
      >
        <div
          className="bg-primary"
          style={{
            height: "5px",
            width: step === "EMAIL" ? "33%" : step === "CODE" ? "66%" : "100%",
            transition: "width 0.3s ease",
          }}
        ></div>

        <div className="p-4 p-sm-5">
          {step !== "DONE" && (
            <div className="d-flex align-items-center justify-content-between mb-4">
              <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-1 fw-semibold">
                {step === "EMAIL"
                  ? "Step 1 of 3"
                  : step === "CODE"
                    ? "Step 2 of 3"
                    : "Step 3 of 3"}
              </span>

              <Link
                to="/signin"
                className="small text-decoration-none text-secondary fw-medium"
              >
                <i className="bi bi-arrow-left me-1"></i>Back to Sign In
              </Link>
            </div>
          )}

          <div className="text-center mb-4">
            <div
              className={`d-inline-flex align-items-center justify-content-center rounded-circle mb-3 ${
                step === "DONE"
                  ? "bg-success-subtle text-success"
                  : "bg-primary-subtle text-primary"
              }`}
              style={{ width: "56px", height: "56px" }}
            >
              <i
                className={`bi fs-4 ${
                  step === "EMAIL"
                    ? "bi-envelope-paper"
                    : step === "CODE"
                      ? "bi-shield-lock"
                      : step === "NEW_PASSWORD"
                        ? "bi-key"
                        : "bi-check-circle-fill"
                }`}
              ></i>
            </div>

            <h3 className="fw-bold text-dark mb-1 h4">
              {step === "EMAIL" && "Forgot Password?"}
              {step === "CODE" && "Enter Verification Code"}
              {step === "NEW_PASSWORD" && "Create New Password"}
              {step === "DONE" && "Password Updated"}
            </h3>

            <p className="text-muted small mb-0">
              {step === "EMAIL" &&
                "Enter your account email and we'll send you a 6-digit verification code."}
              {step === "CODE" && (
                <>
                  We sent a 6-digit code to{" "}
                  <span className="fw-semibold text-dark">{email}</span>.
                </>
              )}
              {step === "NEW_PASSWORD" &&
                "Choose a strong password of at least 6 characters."}
              {step === "DONE" &&
                "Your password has been changed. You can now sign in with your new credentials."}
            </p>
          </div>

          {error && (
            <div
              className="alert alert-danger border-0 rounded-3 small py-2.5 px-3 mb-3"
              role="alert"
            >
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              {error}
            </div>
          )}

          {infoMessage && step !== "DONE" && (
            <div className="alert alert-info border-0 rounded-3 small py-2.5 px-3 mb-3">
              <i className="bi bi-info-circle-fill me-2"></i>
              {infoMessage}
            </div>
          )}

          {step === "EMAIL" && (
            <form
              onSubmit={handleSendCode}
              className="d-flex flex-column gap-3"
            >
              <div>
                <label className="form-label small fw-semibold text-dark">
                  Email Address
                </label>
                <input
                  type="email"
                  className="form-control bg-light border-0 py-2.5 px-3 rounded-3"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                  disabled={submitting}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary rounded-pill fw-semibold py-2.5 mt-1 shadow-sm"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      role="status"
                      aria-hidden="true"
                    ></span>
                    Sending Code...
                  </>
                ) : (
                  "Send Verification Code"
                )}
              </button>
            </form>
          )}

          {step === "CODE" && (
            <form
              onSubmit={handleVerifyCode}
              className="d-flex flex-column gap-3"
            >
              <div className="d-flex align-items-center justify-content-between bg-light rounded-3 px-3 py-2 border">
                <span className="small text-secondary fw-medium">
                  Code validity
                </span>

                {!isCodeExpired ? (
                  <span
                    className={`badge rounded-pill px-3 py-1.5 font-monospace ${
                      secondsLeft <= 30
                        ? "bg-warning-subtle text-warning border border-warning-subtle"
                        : "bg-primary-subtle text-primary border border-primary-subtle"
                    }`}
                  >
                    <i className="bi bi-clock me-1"></i>
                    Expires in {formatTimer(secondsLeft)}
                  </span>
                ) : (
                  <span className="badge bg-danger-subtle text-danger border border-danger-subtle rounded-pill px-3 py-1.5">
                    <i className="bi bi-x-circle me-1"></i>Code expired
                  </span>
                )}
              </div>

              {!isCodeExpired ? (
                <div>
                  <label className="form-label small fw-semibold text-dark">
                    6-Digit Code
                  </label>
                  <div className="d-flex justify-content-between gap-2">
                    {digits.map((digit, index) => (
                      <input
                        key={index}
                        ref={(el) => {
                          inputRefs.current[index] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={digit}
                        onChange={(e) =>
                          handleDigitChange(index, e.target.value)
                        }
                        onKeyDown={(e) => handleDigitKeyDown(index, e)}
                        onPaste={handleDigitPaste}
                        disabled={submitting}
                        aria-label={`Digit ${index + 1}`}
                        className="form-control text-center fw-bold fs-4 bg-light border rounded-3 px-0"
                        style={{ height: "52px" }}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center p-3 rounded-3 bg-danger-subtle text-danger small">
                  Your 3-minute verification code has disappeared because it
                  expired. Request a fresh code below to continue.
                </div>
              )}

              {!isCodeExpired && (
                <button
                  type="submit"
                  className="btn btn-primary rounded-pill fw-semibold py-2.5 shadow-sm"
                  disabled={submitting || codeString.length !== 6}
                >
                  {submitting ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                        aria-hidden="true"
                      ></span>
                      Verifying...
                    </>
                  ) : (
                    "Verify Code"
                  )}
                </button>
              )}

              <div className="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-2 pt-2 border-top">
                <button
                  type="button"
                  className="btn btn-link btn-sm text-decoration-none text-secondary p-0"
                  onClick={() => {
                    setStep("EMAIL");
                    setError(null);
                    setInfoMessage(null);
                  }}
                  disabled={submitting || resending}
                >
                  Change email
                </button>

                <button
                  type="button"
                  className={`btn btn-sm ${
                    isCodeExpired
                      ? "btn-primary rounded-pill px-3"
                      : "btn-link text-decoration-none p-0 fw-semibold"
                  }`}
                  onClick={handleResendCode}
                  disabled={resending || resendCooldown > 0 || submitting}
                >
                  {resending
                    ? "Resending..."
                    : resendCooldown > 0
                      ? `Resend code in ${resendCooldown}s`
                      : "Resend Code"}
                </button>
              </div>
            </form>
          )}

          {step === "NEW_PASSWORD" && (
            <form
              onSubmit={handleResetPassword}
              className="d-flex flex-column gap-3"
            >
              <div>
                <label className="form-label small fw-semibold text-dark">
                  New Password
                </label>
                <div className="input-group">
                  <input
                    type={showPassword ? "text" : "password"}
                    className="form-control bg-light border-0 py-2.5 px-3 rounded-start-3"
                    placeholder="At least 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={6}
                    required
                    autoFocus
                    disabled={submitting}
                  />
                  <button
                    type="button"
                    className="btn bg-light border-0 text-secondary rounded-end-3"
                    onClick={() => setShowPassword((prev) => !prev)}
                    tabIndex={-1}
                  >
                    <i
                      className={`bi ${
                        showPassword ? "bi-eye-slash" : "bi-eye"
                      }`}
                    ></i>
                  </button>
                </div>
              </div>

              <div>
                <label className="form-label small fw-semibold text-dark">
                  Confirm New Password
                </label>
                <input
                  type={showPassword ? "text" : "password"}
                  className="form-control bg-light border-0 py-2.5 px-3 rounded-3"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={6}
                  required
                  disabled={submitting}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary rounded-pill fw-semibold py-2.5 mt-1 shadow-sm"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      role="status"
                      aria-hidden="true"
                    ></span>
                    Updating Password...
                  </>
                ) : (
                  "Reset Password"
                )}
              </button>
            </form>
          )}

          {step === "DONE" && (
            <div className="d-grid mt-2">
              <button
                type="button"
                className="btn btn-primary rounded-pill fw-semibold py-2.5 shadow-sm"
                onClick={() => navigate("/signin")}
              >
                Continue to Sign In
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export default ForgotPasswordPage;
