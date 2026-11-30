import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar, initials } from './Avatar';

describe('initials', () => {
  it('uses the first and last word', () => {
    expect(initials('Eva Employee')).toBe('EE');
    expect(initials('  anna  maria  lopez ')).toBe('AL');
  });

  it('uses one letter for a single word and a question mark for nothing', () => {
    expect(initials('Eva')).toBe('E');
    expect(initials('   ')).toBe('?');
  });
});

describe('Avatar', () => {
  it('shows the initials and is hidden from screen readers', () => {
    render(<Avatar name="Eva Employee" />);
    expect(screen.getByText('EE')).toHaveAttribute('aria-hidden', 'true');
  });
});