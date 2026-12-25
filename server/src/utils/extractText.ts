/** A TipTap (ProseMirror) document node. Only the fields we read are typed. */
export interface DocNode {
  type?: string;
  text?: string;
  content?: DocNode[];
  [key: string]: unknown;
}

const BLOCK_TYPES = new Set(['paragraph', 'heading', 'listItem', 'taskItem', 'blockquote', 'codeBlock']);

/** Turns a TipTap document into plain text, used for search and previews. */
export function extractText(node: DocNode | undefined | null): string {
  if (!node) return '';
  if (typeof node.text === 'string') return node.text;
  const children = (node.content ?? []).map(extractText);
  const joined = children.join(BLOCK_TYPES.has(node.type ?? '') ? '' : ' ');
  return joined.replace(/\s+/g, ' ').trim();
}
