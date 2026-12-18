import { useState } from "react";
import { Link } from "react-router-dom";
import { TICKET_STATUSES, type TicketStatus } from "@trail/shared";
import type { Ticket } from "../api/endpoints.js";
import { STATUS_LABELS } from "../routes/HomePage.js";
export function Board({
  tickets,
  onStatusChange,
}: {
  tickets: Ticket[];
  onStatusChange: (id: string, status: TicketStatus) => Promise<void>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string[]>([]);
  async function move(id: string, status: TicketStatus) {
    setPending((p) => [...p, id]);
    setError(null);
    try {
      await onStatusChange(id, status);
    } catch {
      setError("That ticket could not be moved. Please try again.");
    } finally {
      setPending((p) => p.filter((value) => value !== id));
    }
  }
  return (
    <>
      {error && (
        <p role="alert" className="error-banner">
          {error}
        </p>
      )}
      <div className="board">
        {TICKET_STATUSES.map((status) => {
          const column = tickets.filter((t) => t.status === status);
          return (
            <section
              key={status}
              aria-label={STATUS_LABELS[status]}
              className={`board-column column-${status}`}
            >
              <h2>
                <span className={`status-dot status-${status}`} />
                {STATUS_LABELS[status]}
                <span className="column-count">{column.length}</span>
              </h2>
              <ul>
                {column.map((t) => (
                  <li key={t.id} className="ticket">
                    <div className="task-card-top">
                      <Link to={`/tickets/${t.id}`}>{t.key}</Link>
                      <span className={`badge priority-${t.priority}`}>
                        {t.priority}
                      </span>
                    </div>
                    <Link to={`/tickets/${t.id}`} className="ticket-title">
                      {t.title}
                    </Link>
                    {t.description && (
                      <p className="task-description">{t.description}</p>
                    )}
                    <label>
                      <span className="sr-only">Status for {t.key}</span>
                      <select
                        value={t.status}
                        disabled={pending.includes(t.id)}
                        onChange={(e) =>
                          void move(t.id, e.target.value as TicketStatus)
                        }
                      >
                        {TICKET_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    </label>
                  </li>
                ))}
              </ul>
              {!column.length && (
                <div className="column-empty">
                  <span aria-hidden="true">· · ·</span>
                  <p>A little room for what’s next.</p>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
