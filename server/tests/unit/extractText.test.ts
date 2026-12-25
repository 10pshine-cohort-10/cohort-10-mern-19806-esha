import { expect } from 'chai';
import { extractText } from '../../src/utils/extractText';

describe('extractText', () => {
  it('returns an empty string for nothing', () => {
    expect(extractText(null)).to.equal('');
    expect(extractText({ type: 'doc', content: [] })).to.equal('');
  });

  it('joins headings, paragraphs and task items into plain text', () => {
    const doc = {
      type: 'doc',
      content: [
        { type: 'heading', content: [{ type: 'text', text: 'Groceries' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'Buy ' }, { type: 'text', text: 'milk' }] },
        { type: 'taskList', content: [{ type: 'taskItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'eggs' }] }] }] },
      ],
    };
    expect(extractText(doc)).to.equal('Groceries Buy milk eggs');
  });

  it('keeps a space between nested blocks but not inside one line', () => {
    const p = (t: string) => ({ type: 'paragraph', content: [{ type: 'text', text: t }] });
    const quote = { type: 'doc', content: [{ type: 'blockquote', content: [p('red'), p('blue')] }] };
    expect(extractText(quote)).to.equal('red blue');
    const item = { type: 'doc', content: [{ type: 'bulletList', content: [{ type: 'listItem', content: [p('one'), p('two')] }] }] };
    expect(extractText(item)).to.equal('one two');
    const marks = { type: 'paragraph', content: [{ type: 'text', text: 'bold' }, { type: 'text', text: 'ly' }] };
    expect(extractText(marks)).to.equal('boldly');
  });
});
