import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  createProjectSchema,
  TICKET_STATUSES,
  type TicketStatus,
} from "@trail/shared";
import {
  endpoints,
  type Project,
  type PublicUser,
  type TaskItem,
} from "../api/endpoints.js";
import { ApiError } from "../api/client.js";
import { Arrow, PageNav, ProjectArt } from "../components/Design.js";
export const STATUS_LABELS: Record<TicketStatus, string> = {
  backlog: "Backlog",
  todo: "To do",
  in_progress: "In progress",
  blocked: "Blocked",
  done: "Done",
  closed: "Closed",
};
type Filter = "all" | "focus" | "in_progress" | "todo";
export function HomePage({
  user,
  onSignOut,
}: {
  user: PublicUser;
  onSignOut: () => Promise<void>;
}) {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  async function load() {
    setError(null);
    setLoading(true);
    try {
      const [p, t] = await Promise.all([
        endpoints.listProjects(),
        endpoints.listMyTasks(),
      ]);
      setProjects(p);
      setTasks(t);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Your workspace could not be loaded. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  const focusCount = tasks.filter(
    (t) => t.status === "blocked" || t.priority === "urgent",
  ).length;
  const visibleTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          (filter === "all" ||
            (filter === "focus"
              ? t.status === "blocked" || t.priority === "urgent"
              : t.status === filter)) &&
          `${t.title} ${t.key} ${t.projectName}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [tasks, filter, query],
  );
  async function create(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = createProjectSchema.safeParse({ name });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the project details.");
      return;
    }
    setBusy(true);
    try {
      const project = await endpoints.createProject(parsed.data);
      navigate(`/projects/${project.id}`);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not create the project.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function moveTask(id: string, status: TicketStatus) {
    setPending((p) => [...p, id]);
    setError(null);
    try {
      await endpoints.updateTicket(id, { status });
      setTasks((current) =>
        status === "done" || status === "closed"
          ? current.filter((t) => t.id !== id)
          : current.map((t) => (t.id === id ? { ...t, status } : t)),
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not move that task. Try again.",
      );
    } finally {
      setPending((p) => p.filter((value) => value !== id));
    }
  }
  return (
    <div className="workspace-page">
      <a className="skip-link" href="#workspace">
        Skip to workspace
      </a>
      <PageNav>
        <span className="workspace-pill">
          <span className="online-dot" />
          Personal workspace
        </span>
        <span className="avatar" title={user.displayName}>
          {user.displayName.slice(0, 1).toUpperCase()}
        </span>
        <button
          className="text-button signout"
          onClick={() => void onSignOut()}
        >
          Sign out
        </button>
      </PageNav>
      <main id="workspace" className="workspace-main">
        <section className="welcome-row">
          <div>
            <p className="eyebrow">YOUR SPACE TO MAKE THINGS HAPPEN</p>
            <h1>
              Make room for your
              <br className="desktop-break" /> best work
              <span className="coral">.</span>
            </h1>
            <p className="intro">
              Welcome back, {user.displayName.split(" ")[0]}. A fresh
              perspective starts here.
            </p>
          </div>
          <div className="welcome-side">
            <span className="date-label">
              {new Intl.DateTimeFormat("en", {
                weekday: "long",
                month: "long",
                day: "numeric",
              }).format(new Date())}
            </span>
            <button
              className="primary-button"
              onClick={() => setCreating(!creating)}
              aria-expanded={creating}
              aria-controls="new-project"
            >
              <span aria-hidden="true">＋</span> New project
            </button>
          </div>
        </section>
        {error && (
          <div className="error-banner" role="alert">
            {error}{" "}
            <button className="text-button" onClick={() => void load()}>
              Retry
            </button>
          </div>
        )}
        {creating && (
          <form className="project-create" id="new-project" onSubmit={create}>
            <div>
              <h2>A new beginning</h2>
              <p className="muted-tight">Give your next idea a home.</p>
            </div>
            <label>
              Name
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="What are you working on?"
                required
                maxLength={120}
                disabled={busy}
              />
            </label>
            <button type="submit" disabled={busy}>
              {busy ? "Creating…" : "Create"}
            </button>
            <button
              type="button"
              className="text-button"
              onClick={() => setCreating(false)}
            >
              Cancel
            </button>
          </form>
        )}
        <section
          className="projects-section"
          aria-labelledby="projects-heading"
        >
          <div className="section-heading">
            <div>
              <h2 id="projects-heading">
                Your projects{" "}
                <span className="count-label">{projects.length}</span>
              </h2>
              <p>Big ideas. Small steps. All in one place.</p>
            </div>
            <span className="section-note">A home for every idea</span>
          </div>
          {loading ? (
            <div
              className="project-grid"
              aria-label="Loading projects"
              role="status"
            >
              {[0, 1, 2].map((i) => (
                <div className="skeleton project-skeleton" key={i} />
              ))}
            </div>
          ) : (
            <div className="project-grid">
              {projects.map((p) => (
                <Link
                  to={`/projects/${p.id}`}
                  key={p.id}
                  className="project-tile"
                  aria-label={`${p.key} - ${p.name}`}
                >
                  <div className="tile-cover">
                    <ProjectArt
                      variant={
                        Array.from(p.key).reduce(
                          (sum, c) => sum + c.charCodeAt(0),
                          0,
                        ) % 4
                      }
                    />
                    <span className="tile-key">{p.key}</span>
                    <span className="tile-open">
                      <Arrow />
                    </span>
                  </div>
                  <div className="tile-info">
                    <div>
                      <h3>{p.name}</h3>
                      <p>
                        {p.description || "A little closer to something great."}
                      </p>
                    </div>
                    <span className="project-task-count">
                      {tasks.filter((t) => t.projectId === p.id).length} of your
                      open tasks
                    </span>
                  </div>
                </Link>
              ))}
              <button
                className="new-project-tile"
                onClick={() => setCreating(true)}
              >
                <span className="add-circle">＋</span>
                <strong>Start something new</strong>
                <span>Every great thing starts with an idea.</span>
              </button>
            </div>
          )}
        </section>
        <section className="tasks-section" aria-labelledby="tasks-heading">
          <div className="section-heading">
            <div>
              <h2 id="tasks-heading">
                A little focus goes a long way<span className="coral">.</span>
              </h2>
              <p>Your next steps, without the noise.</p>
            </div>
            <span className="open-count">{tasks.length} open tasks</span>
          </div>
          <div className="task-toolbar">
            <div className="filter-tabs" role="group" aria-label="Filter tasks">
              {(
                [
                  ["all", "All tasks"],
                  ["focus", "Needs attention"],
                  ["in_progress", "In progress"],
                  ["todo", "To do"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                >
                  {label}
                  {value === "focus" && focusCount > 0 && (
                    <span className="filter-count">{focusCount}</span>
                  )}
                </button>
              ))}
            </div>
            <label className="search-field">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.6"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="10" cy="10" r="6" />
                <path d="m15 15 5 5" />
              </svg>
              <input
                aria-label="Search tasks"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find a task…"
              />
            </label>
          </div>
          {loading ? (
            <p role="status" className="empty-state">
              Gathering your next steps…
            </p>
          ) : visibleTasks.length === 0 ? (
            <div className="empty-state">
              <span className="empty-symbol" aria-hidden="true">
                ↗
              </span>
              <h3>
                {tasks.length
                  ? "A little breathing room"
                  : "Your next chapter is unwritten"}
              </h3>
              <p>
                {tasks.length
                  ? "No tasks match this view. Try another filter or search."
                  : "Create a project and add your first ticket. We’ll keep your next steps here."}
              </p>
              {tasks.length > 0 && (
                <button
                  className="text-button"
                  onClick={() => {
                    setFilter("all");
                    setQuery("");
                  }}
                >
                  Show all tasks
                </button>
              )}
            </div>
          ) : (
            <ol className="task-grid">
              {visibleTasks.map((task) => (
                <li key={task.id} className="task-card">
                  <div className="task-card-top">
                    <Link
                      to={`/projects/${task.projectId}`}
                      className="task-project"
                    >
                      {task.projectName}
                    </Link>
                    <span className={`badge priority-${task.priority}`}>
                      {task.priority}
                    </span>
                  </div>
                  <Link to={`/tickets/${task.id}`} className="task-title">
                    {task.title}
                  </Link>
                  <p className="task-description">
                    {task.description ||
                      "The next small step toward a bigger idea."}
                  </p>
                  <div className="task-card-bottom">
                    <Link to={`/tickets/${task.id}`} className="task-key">
                      {task.key}
                    </Link>
                    <label className="status-control">
                      <span className="sr-only">Move {task.key}</span>
                      <select
                        className={`status-${task.status}`}
                        value={task.status}
                        disabled={pending.includes(task.id)}
                        onChange={(e) =>
                          void moveTask(task.id, e.target.value as TicketStatus)
                        }
                      >
                        {TICKET_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </main>
      <footer className="site-footer">
        <span>
          © {new Date().getFullYear()} Trail · Made for moving forward.
        </span>
        <span>One step at a time. ↗</span>
      </footer>
    </div>
  );
}
