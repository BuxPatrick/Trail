/** Neon can throw provider errors instead of returning result.error. */
export function authErrorMessage(
  error: unknown,
  action: "signup" | "signin",
): string {
  const details =
    error && typeof error === "object"
      ? (error as { code?: unknown; message?: unknown; status?: unknown })
      : {};
  const code =
    typeof details.code === "string" ? details.code.toLowerCase() : "";
  const message =
    typeof details.message === "string" ? details.message.toLowerCase() : "";
  if (
    code.includes("already_exists") ||
    code === "email_exists" ||
    /already (exists|registered|in use)/.test(message)
  ) {
    return "An account with this email already exists. Sign in using your existing account, or use a different email.";
  }
  if (
    code === "invalid_credentials" ||
    /invalid (email or password|credentials)|incorrect (email|password)/.test(
      message,
    )
  ) {
    return "Email or password is incorrect. Please try again.";
  }
  if (details.status === 429 || code.includes("rate_limit")) {
    return "Too many attempts. Please wait a moment before trying again.";
  }
  if (
    code === "weak_password" ||
    code === "password_too_short" ||
    code === "password_too_long"
  ) {
    return "Choose a stronger password with at least 12 characters.";
  }
  if (code === "email_address_invalid" || code === "invalid_email") {
    return "Enter a valid email address.";
  }
  if (code === "email_not_confirmed" || code === "email_not_verified") {
    return "Verify your email address before signing in.";
  }
  if (
    error instanceof TypeError ||
    /failed to fetch|network|load failed/.test(message)
  ) {
    return action === "signup"
      ? "Could not connect to account creation. Please try again in a moment."
      : "Could not connect to sign-in. Please try again in a moment.";
  }
  return action === "signup"
    ? "Could not create your account. Please try again in a moment."
    : "Could not sign in. Please try again in a moment.";
}
