import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Logo } from '../components/Logo';

describe('Logo', () => {
  it('links home with an accessible name', () => {
    render(<MemoryRouter><Logo /></MemoryRouter>);
    const link = screen.getByRole('link', { name: 'margin. home' });
    expect(link).toHaveAttribute('href', '/');
    expect(link).toHaveTextContent('margin.');
  });

  it('can point somewhere else and switch to the dark version', () => {
    render(<MemoryRouter><Logo to="/shelf" onDark /></MemoryRouter>);
    const link = screen.getByRole('link', { name: 'margin. home' });
    expect(link).toHaveAttribute('href', '/shelf');
    expect(link).toHaveClass('on-dark');
  });
});
