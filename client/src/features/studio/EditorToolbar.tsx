import type { ReactNode } from 'react';

export interface ToolItem {
  id: string;
  label: string;
  icon: ReactNode;
  active?: boolean;
  disabled?: boolean;
  run: () => void;
}

/** A row of formatting buttons. It knows nothing about TipTap, so it is easy to test. */
export function EditorToolbar({ groups }: Readonly<{ groups: ToolItem[][] }>) {
  return (
    <div role="toolbar" aria-label="Formatting" className="toolbar">
      {groups.map((group, gi) => (
        <span key={group[0]?.id ?? gi} style={{ display: 'contents' }}>
          {gi > 0 ? <span className="tool-sep" aria-hidden="true" /> : null}
          {group.map((t) => (
            <button key={t.id} type="button" className="tool" aria-label={t.label} title={t.label}
              aria-pressed={!!t.active} disabled={t.disabled} onMouseDown={(e) => e.preventDefault()} onClick={t.run}>
              {t.icon}
            </button>
          ))}
        </span>
      ))}
    </div>
  );
}

const svg = (children: ReactNode) => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">{children}</svg>
);

export const ICONS = {
  bold: <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>B</span>,
  italic: <span style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: 16 }}>I</span>,
  underline: <span style={{ fontFamily: 'var(--font-display)', textDecoration: 'underline', fontSize: 16 }}>U</span>,
  strike: <span style={{ fontFamily: 'var(--font-display)', textDecoration: 'line-through', fontSize: 16 }}>S</span>,
  h1: <span style={{ fontWeight: 600, fontSize: 14 }}>H1</span>,
  h2: <span style={{ fontWeight: 600, fontSize: 14 }}>H2</span>,
  bullet: svg(<><circle cx="3" cy="5" r="1.2" fill="currentColor" /><circle cx="3" cy="13" r="1.2" fill="currentColor" /><path d="M7 5h9M7 13h9" /></>),
  ordered: svg(<><path d="M2.5 3.5h1v4M2.5 11h2l-2 3h2" strokeWidth="1.2" /><path d="M7 5h9M7 13h9" /></>),
  task: svg(<><rect x="1.5" y="2.5" width="6" height="6" /><path d="M3 5.5l1.5 1.5 2.5-3" stroke="#782F40" /><rect x="1.5" y="10.5" width="6" height="6" /><path d="M10 5.5h7M10 13.5h7" /></>),
  quote: <span style={{ fontFamily: 'var(--font-display)', fontSize: 24, lineHeight: 1 }}>&ldquo;</span>,
  undo: svg(<path d="M6 4L2.5 7.5 6 11M3 7.5h7.5a4.5 4.5 0 010 9H8" />),
  redo: svg(<path d="M12 4l3.5 3.5L12 11M15 7.5H7.5a4.5 4.5 0 000 9H10" />),
};
