import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EditorToolbar, ICONS, type ToolItem } from '../features/studio/EditorToolbar';

describe('EditorToolbar', () => {
  const make = (over: Partial<ToolItem> = {}): ToolItem => ({ id: 'bold', label: 'Bold', icon: ICONS.bold, run: jest.fn(), ...over });

  it('renders a labelled toolbar with one button per tool', () => {
    render(<EditorToolbar groups={[[make()], [make({ id: 'h1', label: 'Heading 1', icon: ICONS.h1 })]]} />);
    expect(screen.getByRole('toolbar', { name: 'Formatting' })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('runs the tool on click and shows which ones are active', async () => {
    const bold = make({ active: true });
    render(<EditorToolbar groups={[[bold]]} />);
    const btn = screen.getByRole('button', { name: 'Bold' });
    expect(btn).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(btn);
    expect(bold.run).toHaveBeenCalledTimes(1);
  });

  it('does not run a disabled tool', async () => {
    const undo = make({ id: 'undo', label: 'Undo', icon: ICONS.undo, disabled: true });
    render(<EditorToolbar groups={[[undo]]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(undo.run).not.toHaveBeenCalled();
  });
});
