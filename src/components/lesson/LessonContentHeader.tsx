import type { MetaField } from "../../lib/lessonMetadata";

interface Props {
  h1: string;
  meta: MetaField[];
}

export default function LessonContentHeader({ h1, meta }: Props) {
  if (!h1 && meta.length === 0) return null;

  return (
    <>
      {h1 && <h1>{h1}</h1>}
      {meta.length > 0 && (
        <div className="lesson-meta">
          {meta.map((m, i) => {
            const isDesc = m.key === "description";
            return (
              <span
                key={m.key}
                style={isDesc ? { flexBasis: "100%" } : undefined}
              >
                {!isDesc && i > 0 && <span className="meta-divider" />}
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
    </>
  );
}
