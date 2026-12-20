import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PaperPicker } from '../features/studio/PaperPicker';

describe('PaperPicker', () => {
  it('shows all four papers and marks the chosen one', () => {
    render(<PaperPicker value="grid" onChange={() => undefined} />);
    for (const name of ['Lined', 'Dotted', 'Grid', 'Blank']) expect(screen.getByRole('button', { name })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Grid' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Lined' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('tells the parent when a paper is picked', async () => {
    const onChange = jest.fn();
    render(<PaperPicker value="lined" onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Dotted' }));
    expect(onChange).toHaveBeenCalledWith('dotted');
  });
});
