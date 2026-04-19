/// Collapse a markdown string into a plain-text one-line preview.
export function markdownPreview(md: string, max = 180): string {
  const stripped = md
    .replace(/```[\s\S]*?```/g, " ")           // fenced code blocks
    .replace(/`[^`]*`/g, " ")                   // inline code
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")      // images
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")    // links → text only
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")         // headings
    .replace(/^\s{0,3}>\s?/gm, "")              // blockquote marks
    .replace(/^\s*[-*+]\s+/gm, "")              // bullets
    .replace(/^\s*\d+\.\s+/gm, "")              // ordered list
    .replace(/[*_~`]+/g, "")                    // inline emphasis
    .replace(/\s+/g, " ")
    .trim();
  if (stripped.length <= max) return stripped;
  return stripped.slice(0, max).replace(/\s+\S*$/, "") + "…";
}
