import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { useSession } from "./auth/useSession.js";
import { SignupPage } from "./routes/SignupPage.js";
import { LoginPage } from "./routes/LoginPage.js";
import { HomePage } from "./routes/HomePage.js";
import { BoardPage } from "./routes/BoardPage.js";
import { TicketPage } from "./routes/TicketPage.js";

import {
  ForgotPasswordPage,
  ResetPasswordPage,
} from "./routes/PasswordRecoveryPage.js";

function App() {
  const { user, loading, refresh, signOut } = useSession();

  const location = useLocation();
  if (location.pathname === "/forgot-password") return <ForgotPasswordPage />;
  if (location.pathname === "/reset-password")
    return <ResetPasswordPage onReset={signOut} />;

  if (loading)
    return (
      <div className="app-loading" role="status">
        <span className="loading-mark">↗</span>Finding your path…
      </div>
    );

  if (!user) {
    return (
      <Routes>
        <Route
          path="/signup"
          element={<SignupPage onDone={() => refresh(true)} />}
        />
        <Route
          path="/login"
          element={<LoginPage onDone={() => refresh(true)} />}
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<HomePage user={user} onSignOut={signOut} />} />
      <Route path="/projects/:id" element={<BoardPage />} />
      <Route path="/tickets/:id" element={<TicketPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
