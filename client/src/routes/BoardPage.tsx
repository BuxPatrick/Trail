import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { endpoints, type Project, type Ticket } from "../api/endpoints.js";
import { Board } from "../components/Board.js";
import { NewTicketForm } from "../components/NewTicketForm.js";
import { PageNav, ProjectArt } from "../components/Design.js";
export function BoardPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const load = useCallback(async () => {
    if (!id) return;
    setError(null);
    setProject(null);
    try {
      const [p, t, all] = await Promise.all([
        endpoints.getProject(id),
        endpoints.listTickets(id),
        endpoints.listProjects(),
      ]);
      setProject(p);
      setTickets(t);
      setAllProjects(all);
    } catch {
      setError("That project could not be loaded.");
    }
  }, [id]);
  useEffect(() => {
    void load();
  }, [load]);
  return (
    <>
      <PageNav />
      <main className="page-main board-page">
        <div className="breadcrumb">
          <Link to="/">Your workspace</Link>
          <span>/</span>
          <span>{project?.name || "Project"}</span>
        </div>
        {error ? (
          <div className="error-banner" role="alert">
            {error}
            <button className="text-button" onClick={() => void load()}>
              Try again
            </button>
          </div>
        ) : !project || !id ? (
          <p role="status">Finding your project…</p>
        ) : (
          <>
            <header className="project-header">
              <div className="project-header-art">
                <ProjectArt
                  variant={
                    Array.from(project.key).reduce(
                      (sum, c) => sum + c.charCodeAt(0),
                      0,
                    ) % 4
                  }
                />
              </div>
              <div className="project-header-title">
                <p className="eyebrow">A LITTLE CLOSER, EVERY DAY</p>
                <h1>
                  {project.key} - {project.name}
                </h1>
                <p>
                  {project.description ||
                    "Every big idea starts with a small step."}
                </p>
              </div>
              <button
                className="primary-button"
                onClick={() => setShowCreate(!showCreate)}
                aria-expanded={showCreate}
                aria-controls="create-ticket"
              >
                ＋ New ticket
              </button>
            </header>
            <div className="board-toolbar">
              <span className="board-tab">
                Project board{" "}
                <span className="count-label">{tickets.length}</span>
              </span>
              <span className="board-progress">
                {
                  tickets.filter(
                    (t) => t.status === "done" || t.status === "closed",
                  ).length
                }{" "}
                completed
              </span>
              {allProjects.length > 1 && (
                <label className="project-switch">
                  <span className="sr-only">Switch project</span>
                  <select
                    value={id}
                    onChange={(e) => {
                      setShowCreate(false);
                      navigate(`/projects/${e.target.value}`);
                    }}
                  >
                    {allProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.key} - {p.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            {showCreate && (
              <div id="create-ticket">
                <NewTicketForm
                  projectId={id}
                  onCreated={(t) => {
                    setTickets((prev) => [...prev, t]);
                    setShowCreate(false);
                  }}
                />
              </div>
            )}
            <Board
              tickets={tickets}
              onStatusChange={async (ticketId, status) => {
                const updated = await endpoints.updateTicket(ticketId, {
                  status,
                });
                setTickets((prev) =>
                  prev.map((t) => (t.id === ticketId ? updated : t)),
                );
              }}
            />
          </>
        )}
      </main>
      <footer className="site-footer">
        <span>Trail · A little space for big ideas.</span>
        <span>Keep moving forward. ↗</span>
      </footer>
    </>
  );
}
