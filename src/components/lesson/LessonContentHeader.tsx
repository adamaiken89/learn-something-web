import type { MetaField } from "../../lib/lessonMetadata";

interface Props {
  h1: string;
  meta: MetaField[];
}

const MODULE_PREFIX = /^Module (\d+): (.+)$/;

function parseH1(h1: string): { badge: string | null; title: string } {
  const m = h1.match(MODULE_PREFIX);
  if (m) return { badge: `Module ${m[1]}`, title: m[2] };
  return { badge: null, title: h1 };
}

export default function LessonContentHeader({ h1, meta }: Props) {
  if (!h1 && meta.length === 0) return null;

  const { badge, title } = parseH1(h1);

  return (
    <header className="lesson-header-compact">
      {badge && <span className="lesson-badge">{badge}</span>}
      {title && <h1 className="lesson-title-compact">{title}</h1>}
      {meta.length > 0 && (
        <div className="lesson-meta">
          {meta.map((m) => {
            const isDesc = m.key === "description";
            return (
              <span key={m.key} className="meta-group">
                {!isDesc && <span className="meta-divider" />}
                <span
                  className={`meta-item${isDesc ? " meta-description" : ""}`}
                >
                  <span className="meta-icon">{m.icon}</span>
                  <span className="meta-label">{m.label}</span>
                  <span className="meta-value">{m.value}</span>
                </span>
              </span>
            );
          })}
        </div>
      )}
    </header>
  );
}
