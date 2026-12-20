import type { DocJSON, PaperStyle } from '../api/types';

type Node = Record<string, unknown>;
const text = (t: string): Node => ({ type: 'text', text: t });
const p = (t = ''): Node => (t ? { type: 'paragraph', content: [text(t)] } : { type: 'paragraph' });
const h = (level: 1 | 2, t: string): Node => ({ type: 'heading', attrs: { level }, content: [text(t)] });
const tasks = (...items: string[]): Node => ({
  type: 'taskList',
  content: items.map((t) => ({ type: 'taskItem', attrs: { checked: false }, content: [p(t)] })),
});
const bullets = (...items: string[]): Node => ({
  type: 'bulletList',
  content: items.map((t) => ({ type: 'listItem', content: [p(t)] })),
});

export interface Template {
  id: string;
  name: string;
  hint: string;
  title: string;
  paperStyle: PaperStyle;
  content: DocJSON;
}

export const TEMPLATES: Template[] = [
  {
    id: 'journal',
    name: 'Daily journal',
    hint: 'lined',
    title: 'Today',
    paperStyle: 'lined',
    content: { type: 'doc', content: [h(2, 'How I feel'), p(), h(2, 'Three good things'), bullets('', '', ''), h(2, 'Tomorrow I want to'), p()] },
  },
  {
    id: 'meeting',
    name: 'Meeting notes',
    hint: 'lined',
    title: 'Meeting notes',
    paperStyle: 'lined',
    content: { type: 'doc', content: [h(2, 'Who was there'), p(), h(2, 'What we talked about'), bullets(''), h(2, 'Action items'), tasks('')] },
  },
  {
    id: 'trip',
    name: 'Trip plan',
    hint: 'grid',
    title: 'Trip plan',
    paperStyle: 'grid',
    content: { type: 'doc', content: [h(2, 'Where and when'), p(), h(2, 'Day by day'), bullets('Day 1', 'Day 2'), h(2, 'Pack'), tasks('Passport', 'Chargers', 'Comfortable shoes')] },
  },
  {
    id: 'grocery',
    name: 'Grocery list',
    hint: 'dotted',
    title: 'Groceries',
    paperStyle: 'dotted',
    content: { type: 'doc', content: [tasks('Eggs', 'Milk', 'Bread', '')] },
  },
  {
    id: 'study',
    name: 'Study plan',
    hint: 'grid',
    title: 'Study plan',
    paperStyle: 'grid',
    content: { type: 'doc', content: [h(2, 'Goal'), p(), h(2, 'Topics'), tasks('', ''), h(2, 'Questions to ask'), bullets('')] },
  },
];

export const EMPTY_DOC: DocJSON = { type: 'doc', content: [p()] };
