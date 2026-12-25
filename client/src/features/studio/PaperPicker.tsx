import type { PaperStyle } from '../../api/types';

export const PAPERS: { id: PaperStyle; label: string }[] = [
  { id: 'lined', label: 'Lined' },
  { id: 'dotted', label: 'Dotted' },
  { id: 'grid', label: 'Grid' },
  { id: 'blank', label: 'Blank' },
];

interface PaperPickerProps {
  value: PaperStyle;
  onChange: (paper: PaperStyle) => void;
}

export function PaperPicker({ value, onChange }: Readonly<PaperPickerProps>) {
  return (
    <section aria-labelledby="paper-title">
      <h2 id="paper-title" className="eyebrow">Paper</h2>
      <div className="papers">
        {PAPERS.map((p) => (
          <button key={p.id} type="button" className="paper-btn" aria-pressed={value === p.id} onClick={() => onChange(p.id)}>
            <span className={`swatch-paper swatch-${p.id}`} aria-hidden="true" />
            {p.label}
          </button>
        ))}
      </div>
    </section>
  );
}
