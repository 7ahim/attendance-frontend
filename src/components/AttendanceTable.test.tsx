import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { attendanceRow } from '@/test/fixtures';
import { AttendanceTable } from './AttendanceTable';

describe('AttendanceTable', () => {
  it('shows late, left early and worked hours', () => {
    render(
      <AttendanceTable
        rows={[
          attendanceRow({
            checkOutAt: '2026-03-05T12:30:00.000Z',
            isLate: true,
            leftEarly: true,
            workedMinutes: 450,
          }),
        ]}
      />,
    );

    expect(screen.getByText('Present')).toBeInTheDocument();
    expect(screen.getByText('Late')).toBeInTheDocument();
    expect(screen.getByText('Left early')).toBeInTheDocument();
    expect(screen.getByText('7h 30m')).toBeInTheDocument();
  });

  it('marks an open day as in progress and a leave day as on leave', () => {
    render(
      <AttendanceTable
        rows={[
          attendanceRow(),
          attendanceRow({ id: null, status: 'on_leave', checkInAt: null, workDate: '2026-03-06' }),
        ]}
      />,
    );

    expect(screen.getByText('In progress')).toBeInTheDocument();
    expect(screen.getByText('On leave')).toBeInTheDocument();
  });

  it('only shows the employee column when asked', () => {
    const { rerender } = render(<AttendanceTable rows={[attendanceRow()]} />);
    expect(screen.queryByText('Employee')).not.toBeInTheDocument();

    rerender(<AttendanceTable rows={[attendanceRow()]} showEmployee />);
    expect(screen.getByText('Employee')).toBeInTheDocument();
    expect(screen.getByText('Eva')).toBeInTheDocument();
  });

  it('renders server text as text, never as HTML', () => {
    const { container } = render(
      <AttendanceTable rows={[attendanceRow({ userName: '<b>Mallory</b>' })]} showEmployee />,
    );

    expect(screen.getByText('<b>Mallory</b>')).toBeInTheDocument();
    expect(container.querySelector('b')).toBeNull();
  });
});
