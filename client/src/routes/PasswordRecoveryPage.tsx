import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { AuthFrame } from "../components/Design.js";
import { neon } from "../auth/neon.js";

const emailSchema = z.string().trim().toLowerCase().email();
const SENT_MESSAGE =
  "If an account exists for this email, a reset code is on its way. Check your inbox and spam folder.";
function recoveryError(error: unknown): string {
  const detail =
    error && typeof error === "object"
      ? (error as { code?: unknown; message?: unknown; status?: unknown })
      : {};
  const code = typeof detail.code === "string" ? detail.code.toLowerCase() : "";
  const message =
    typeof detail.message === "string" ? detail.message.toLowerCase() : "";
  if (
    detail.status === 429 ||
    code.includes("rate_limit") ||
    code.includes("too_many") ||
    message.includes("too many")
  )
    return "Too many attempts. Please wait a moment, then request a new code.";
  if (code.includes("otp") || /code|otp|expired|verification/.test(message))
    return "That code is incorrect or has expired. Check the code or request a new one.";
  if (code.includes("password") || message.includes("password"))
    return "Choose a stronger password with at least 12 characters.";
  return "We couldn’t complete that request. Please try again in a moment.";
}
async function sendCode(email: string) {
  const result = await neon.forgetPassword.emailOtp({ email });
  if (result.error) throw result.error;
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    try {
      await sendCode(parsed.data);
      navigate("/reset-password", { state: { email: parsed.data } });
    } catch (error) {
      setError(recoveryError(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthFrame>
      <form className="auth-form" onSubmit={submit}>
        <span className="eyebrow">LET’S GET YOU BACK ON TRACK</span>
        <h1>Forgot your password?</h1>
        <p className="form-intro">
          Enter your account email. We’ll send a one-time code to help you
          choose a new password.
        </p>
        {error && <p role="alert">{error}</p>}
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy}
            required
          />
        </label>
        <button type="submit" disabled={busy}>
          {busy ? "Sending code…" : "Send reset code"}
        </button>
        <p>
          <Link to="/login">Back to sign in</Link>
        </p>
      </form>
    </AuthFrame>
  );
}

export function ResetPasswordPage({
  onReset,
}: {
  onReset: () => Promise<void>;
}) {
  const location = useLocation();
  const state = location.state as { email?: unknown } | null;
  const email =
    typeof state?.email === "string"
      ? emailSchema.safeParse(state.email)
      : null;
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [complete, setComplete] = useState(false);
  const [notice, setNotice] = useState(SENT_MESSAGE);
  const [cooldown, setCooldown] = useState(60);
  const resendAt = useRef(Date.now() + 60_000);
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(
      () =>
        setCooldown(
          Math.max(0, Math.ceil((resendAt.current - Date.now()) / 1000)),
        ),
      1000,
    );
    return () => clearTimeout(timer);
  }, [cooldown]);
  if (!email?.success) return <Navigate to="/forgot-password" replace />;
  const accountEmail = email.data;
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(otp.trim())) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    if (password.length < 12) {
      setError("Use at least 12 characters for your new password.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const result = await neon.emailOtp.resetPassword({
        email: accountEmail,
        otp: otp.trim(),
        password,
      });
      if (result.error) throw result.error;
      setPassword("");
      setConfirmPassword("");
      setOtp("");
      await onReset();
      setComplete(true);
    } catch (error) {
      setError(recoveryError(error));
    } finally {
      setBusy(false);
    }
  }
  async function resend() {
    if (cooldown > 0 || sending || busy) return;
    setSending(true);
    setError(null);
    setNotice("");
    try {
      await sendCode(accountEmail);
      resendAt.current = Date.now() + 60_000;
      setCooldown(60);
      setNotice(SENT_MESSAGE);
    } catch (error) {
      setError(recoveryError(error));
    } finally {
      setSending(false);
    }
  }
  if (complete)
    return (
      <AuthFrame>
        <section className="auth-form recovery-success">
          <span className="eyebrow">A FRESH START</span>
          <h1>Password updated</h1>
          <p role="status">
            Your new password is ready. Sign in to return to your workspace.
          </p>
          <Link className="primary-button" to="/login">
            Back to sign in
          </Link>
        </section>
      </AuthFrame>
    );
  return (
    <AuthFrame>
      <form className="auth-form" onSubmit={submit}>
        <span className="eyebrow">ONE SMALL STEP BACK IN</span>
        <h1>Set a new password</h1>
        <p className="form-intro">
          Enter the code sent to{" "}
          <strong className="recovery-email">{accountEmail}</strong>, then
          choose your new password.
        </p>
        {notice && (
          <p className="recovery-notice" role="status">
            {notice}
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        <label>
          Reset code
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            placeholder="6-digit code"
            disabled={busy || sending}
            required
          />
        </label>
        <label>
          New password
          <input
            type="password"
            autoComplete="new-password"
            minLength={12}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-describedby="reset-password-hint"
            disabled={busy || sending}
            required
          />
        </label>
        <label>
          Confirm new password
          <input
            type="password"
            autoComplete="new-password"
            minLength={12}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={busy || sending}
            required
          />
        </label>
        <p id="reset-password-hint" className="muted-tight">
          Use at least 12 characters. Choose a password you haven’t used before.
        </p>
        <button type="submit" disabled={busy || sending}>
          {busy ? "Updating password…" : "Reset password"}
        </button>
        <button
          className="text-button"
          type="button"
          onClick={() => void resend()}
          disabled={cooldown > 0 || sending || busy}
        >
          {sending
            ? "Sending code…"
            : cooldown > 0
              ? `Resend code in ${cooldown}s`
              : "Resend code"}
        </button>
        <p>
          <Link to="/forgot-password">Use a different email</Link> ·{" "}
          <Link to="/login">Back to sign in</Link>
        </p>
      </form>
    </AuthFrame>
  );
}
