import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { formatDate } from '@/lib/format';
import { leaveRow } from '@/test/fixtures';
import { LeaveTable } from './LeaveTable';

describe('LeaveTable', () => {
  it('shows the date range, the reason and a status badge for each request', () => {
    render(
      <LeaveTable
        rows={[
          leaveRow(),
          leaveRow({ id: 'l2', status: 'approved', reason: 'Wedding' }),
          leaveRow({ id: 'l3', status: 'rejected', reason: 'Trip' }),
        ]}
      />,
    );

    // all three rows use the same dates, so the range text appears once per row
    expect(
      screen.getAllByText(`${formatDate('2026-03-10')} to ${formatDate('2026-03-12')}`),
    ).toHaveLength(3);
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText('Approved')).toBeInTheDocument();
    expect(screen.getByText('Rejected')).toBeInTheDocument();
    expect(screen.getByText('Wedding')).toBeInTheDocument();
  });

  it('shows a single date for a one-day request', () => {
    render(<LeaveTable rows={[leaveRow({ startDate: '2026-03-10', endDate: '2026-03-10' })]} />);

    expect(screen.getByText(formatDate('2026-03-10'))).toBeInTheDocument();
    expect(screen.queryByText(/ to /)).not.toBeInTheDocument();
  });

  it('only shows the employee and actions columns when asked', () => {
    const { rerender } = render(<LeaveTable rows={[leaveRow()]} />);
    expect(screen.queryByText('Employee')).not.toBeInTheDocument();
    expect(screen.queryByText('Actions')).not.toBeInTheDocument();

    rerender(<LeaveTable rows={[leaveRow()]} showEmployee actions={() => <button>Approve</button>} />);
    expect(screen.getByText('Employee')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument();
  });

  it('renders the reason as text, never as HTML', () => {
    const { container } = render(<LeaveTable rows={[leaveRow({ reason: '<img src=x onerror=alert(1)>' })]} />);

    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
  });
});