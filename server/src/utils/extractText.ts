/** A TipTap (ProseMirror) document node. Only the fields we read are typed. */
export interface DocNode {
  type?: string;
  text?: string;
  content?: DocNode[];
  [key: string]: unknown;
}

/** Nodes whose children are pieces of one line of text, so they join with nothing in between. */
const TEXT_BLOCKS = new Set(['paragraph', 'heading', 'codeBlock']);

/** Turns a TipTap document into plain text, used for search and previews. */
export function extractText(node: DocNode | undefined | null): string {
  if (!node) return '';
  if (typeof node.text === 'string') return node.text;
  const children = Array.isArray(node.content) ? node.content.map(extractText) : [];
  if (TEXT_BLOCKS.has(node.type ?? '')) return children.join('');
  return children.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}
