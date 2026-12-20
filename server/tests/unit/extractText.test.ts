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
});
