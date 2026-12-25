import { expect } from 'chai';
import { signupSchema, loginSchema } from '../../src/validators/auth';
import { createNoteSchema, updateNoteSchema, listNotesQuery, noteIdParams } from '../../src/validators/notes';

describe('validators', () => {
  it('accepts a good signup and cleans the email', () => {
    const r = signupSchema.parse({ name: 'Esha', email: '  ESHA@Mail.com ', password: 'notes2026' });
    expect(r.email).to.equal('esha@mail.com');
  });

  it('rejects weak passwords and unknown fields', () => {
    expect(signupSchema.safeParse({ name: 'E', email: 'e@x.com', password: 'short1' }).success).to.equal(false);
    expect(signupSchema.safeParse({ name: 'E', email: 'e@x.com', password: 'lettersonly' }).success).to.equal(false);
    expect(loginSchema.safeParse({ email: 'e@x.com', password: 'x', admin: true }).success).to.equal(false);
  });

  it('only allows known paper styles and a real TipTap doc', () => {
    expect(createNoteSchema.safeParse({ paperStyle: 'dotted' }).success).to.equal(true);
    expect(createNoteSchema.safeParse({ paperStyle: 'neon' }).success).to.equal(false);
    expect(createNoteSchema.safeParse({ content: { type: 'html', content: [] } }).success).to.equal(false);
  });

  it('checks nested content all the way down', () => {
    expect(createNoteSchema.safeParse({ content: { type: 'doc', content: [{ type: 'paragraph', content: 'oops' }] } }).success).to.equal(false);
    expect(createNoteSchema.safeParse({ content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 5 }] }] } }).success).to.equal(false);
    const ok = { type: 'doc', content: [{ type: 'paragraph', attrs: { textAlign: 'left' }, content: [{ type: 'text', text: 'hi', marks: [{ type: 'bold' }] }] }] };
    expect(createNoteSchema.safeParse({ content: ok }).success).to.equal(true);
  });

  it('rejects documents nested absurdly deep', () => {
    let node: Record<string, unknown> = { type: 'text', text: 'x' };
    for (let i = 0; i < 40; i++) node = { type: 'blockquote', content: [node] };
    expect(createNoteSchema.safeParse({ content: { type: 'doc', content: [node] } }).success).to.equal(false);
  });

  it('needs at least one field to update', () => {
    expect(updateNoteSchema.safeParse({}).success).to.equal(false);
    expect(updateNoteSchema.safeParse({ title: 'x' }).success).to.equal(true);
    expect(updateNoteSchema.safeParse({ expectedVersion: 2 }).success).to.equal(false);
    expect(updateNoteSchema.safeParse({ title: 'x', expectedVersion: 2 }).success).to.equal(true);
  });

  it('parses list filters and note ids', () => {
    expect(listNotesQuery.parse({ favorite: 'true', search: ' milk ' })).to.deep.equal({ favorite: true, search: 'milk' });
    expect(noteIdParams.safeParse({ id: '123' }).success).to.equal(false);
  });
});
