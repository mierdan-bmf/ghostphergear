import type { ReactNode } from "react";

// Tiny, safe markdown subset for policy text. Supports
// ## headings, - lists, > notes, **bold** and paragraphs. No raw HTML.
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : part,
  );
}

export function Markdown({ source }: { source: string }) {
  // A heading ends at its line, even when text follows on the next line.
  const blocks = source
    .replace(/\r\n/g, "\n")
    .replace(/^(#{2,3} .*)\n(?!\n)/gm, "$1\n\n")
    .split(/\n{2,}/);
  return (
    <div className="prose-gpg">
      {blocks.map((block, i) => {
        const b = block.trim();
        if (!b) return null;
        if (b.startsWith("### ")) return <h3 key={i}>{inline(b.slice(4))}</h3>;
        if (b.startsWith("## ")) return <h2 key={i}>{inline(b.slice(3))}</h2>;
        if (b.startsWith("> ")) return <aside key={i}>{inline(b.replace(/^> ?/gm, ""))}</aside>;
        if (/^[-*] /.test(b))
          return (
            <ul key={i}>
              {b.split("\n").map((li, j) => (
                <li key={j}>{inline(li.replace(/^[-*] /, ""))}</li>
              ))}
            </ul>
          );
        return <p key={i}>{inline(b)}</p>;
      })}
    </div>
  );
}
