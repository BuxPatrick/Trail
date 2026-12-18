import { Link } from "react-router-dom";
import type { ReactNode } from "react";
export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Trail home">
      <svg
        width="32"
        height="34"
        viewBox="0 0 32 34"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M3 27 13 5c1-3 5-3 6 0l10 22c2 5-3 7-6 3L9 14"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="m10 29 7-10"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <span>trail.</span>
    </Link>
  );
}
export function Arrow() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <path d="M6 18 18 6M6 6h12v12" />
    </svg>
  );
}
export function ProjectArt({ variant = 0 }: { variant?: number }) {
  return (
    <div className={`project-art art-${variant % 4}`} aria-hidden="true">
      <svg viewBox="0 0 480 320" preserveAspectRatio="xMidYMid slice">
        {variant % 4 === 0 ? (
          <>
            <circle cx="355" cy="85" r="40" fill="#f9deb5" />
            <path d="M0 240 140 85 310 320H0Z" fill="#6f8980" />
            <path d="m100 320 210-205 170 205Z" fill="#294f48" />
            <path
              d="M175 320c20-48 120-73 112-118s-40-58-8-85c-10 32 36 37 45 77s-76 89-80 126"
              fill="#dbe1c7"
            />
          </>
        ) : variant % 4 === 1 ? (
          <>
            <circle cx="100" cy="90" r="43" fill="#f1bc7c" />
            <path d="M0 205Q130 120 270 215T500 195V320H0" fill="#c68f76" />
            <path d="M0 270Q180 155 480 260V320H0" fill="#a75e48" />
            <path d="M480 300Q200 210 100 320H480" fill="#eac3a0" />
            <path
              d="M340 95v125m-30-90q-5 40 30 35m35-55q10 45-35 40"
              stroke="#694a3b"
              strokeWidth="10"
              fill="none"
              strokeLinecap="round"
            />
          </>
        ) : variant % 4 === 2 ? (
          <>
            <circle cx="355" cy="88" r="35" fill="#f5deac" />
            <path d="M0 180Q160 120 290 190T480 160V320H0" fill="#acc8c6" />
            <path d="M0 235q130-55 255 0t225-5v90H0" fill="#759e9d" />
            <path d="M0 290q170-55 310-8t170-12v50H0" fill="#356c71" />
            <path d="m210 90-40 90h80Z" fill="#fff8e9" />
            <path
              d="M210 85v125m-56-20h110l-20 20h-65Z"
              stroke="#3c6263"
              strokeWidth="3"
              fill="#3c6263"
            />
          </>
        ) : (
          <>
            <circle cx="345" cy="90" r="45" fill="#eacba6" />
            <path d="M0 270Q120 180 255 245T480 215V320H0" fill="#a5a487" />
            <path
              d="M60 270V125m-30 80 30-65 35 65m-70 25 35-70 40 70m265 35V95m-40 80 40-70 40 70m-85 35 45-85 50 85"
              stroke="#626e52"
              strokeWidth="13"
              fill="#626e52"
              strokeLinejoin="round"
            />
            <path d="M0 305q215-95 480 0v15H0" fill="#788261" />
          </>
        )}
      </svg>
    </div>
  );
}
export function PageNav({ children }: { children?: ReactNode }) {
  return (
    <header className="site-header">
      <Brand />
      <nav aria-label="Main navigation">
        <Link className="nav-home" to="/">
          Your workspace
        </Link>
      </nav>
      <div className="nav-end">
        {children ?? (
          <span className="workspace-pill">
            <span className="online-dot" /> Personal workspace
          </span>
        )}
      </div>
    </header>
  );
}
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="auth-page">
      <header className="auth-header">
        <Brand />
        <span>A little space for big ideas.</span>
      </header>
      <main className="auth-layout">
        <section className="auth-story">
          <span className="eyebrow">LESS BUSY. MORE POSSIBILITY.</span>
          <h2>
            Good work starts
            <br />
            with a clear path.
          </h2>
          <p>
            Bring your projects, plans, and next big thing together. Find your
            focus. Make your move.
          </p>
          <div className="auth-art">
            <ProjectArt />
            <div className="floating-note">
              <span className="note-check">✓</span>
              <div>
                <strong>A little progress, every day.</strong>
                <span>Your next chapter starts here.</span>
              </div>
            </div>
            <span className="art-caption">
              A fresh perspective on getting things done.
            </span>
          </div>
        </section>
        <div className="auth-form-wrap">
          {children}
          <p className="auth-footnote">Your ideas deserve a place to grow.</p>
        </div>
      </main>
      <footer className="site-footer">
        <span>© {new Date().getFullYear()} Trail</span>
        <span>Go at your own pace.</span>
      </footer>
    </div>
  );
}
