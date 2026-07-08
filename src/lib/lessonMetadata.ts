const META_FIELDS: Record<string, { icon: string; label: string }> = {
  "est. study time": { icon: "⏱", label: "Study Time" },
  language: { icon: "🌐", label: "Language" },
  description: { icon: "📝", label: "Description" },
  framework: { icon: "🔧", label: "Framework" },
};

export interface MetaField {
  key: string;
  icon: string;
  label: string;
  value: string;
}

/**
 * Parse lesson markdown, extract:
 * - h1 (first `# Heading`)
 * - meta fields (lines with `label: value` between h1 and first `##`)
 * - bodyContent (everything from first `##` onward)
 */
export function parseLessonMarkdown(markdown: string): {
  h1: string;
  meta: MetaField[];
  bodyContent: string;
} {
  const lines = markdown.split("\n");
  let h1 = "";
  const meta: MetaField[] = [];
  let metaEnd = 0;
  let pastH1 = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Detect h1
    if (line.startsWith("# ") && !pastH1) {
      h1 = line.replace(/^# /, "").trim();
      pastH1 = true;
      metaEnd = i;
      continue;
    }

    // h2 starts body
    if (pastH1 && line.startsWith("## ")) {
      metaEnd = i;
      break;
    }

    // Parse meta fields between h1 and first h2
    if (pastH1) {
      const colonIdx = line.indexOf(":");
      if (colonIdx !== -1) {
        const label = line.slice(0, colonIdx).trim().toLowerCase();
        const field = META_FIELDS[label];
        if (field) {
          meta.push({
            key: label,
            icon: field.icon,
            label: field.label,
            value: line.slice(colonIdx + 1).trim(),
          });
          metaEnd = i;
        }
      }
    }
  }

  // Consume empty lines after meta end
  let bodyStart = metaEnd;
  while (bodyStart < lines.length && !lines[bodyStart].trim()) bodyStart++;

  const bodyContent = lines.slice(bodyStart).join("\n").trim();

  return { h1, meta, bodyContent };
}
