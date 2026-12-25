import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockAuthService = vi.hoisted(() => ({
  registerRequest: vi.fn(),
  loginRequest: vi.fn(),
  refreshSessionRequest: vi.fn(),
  logoutRequest: vi.fn(),
  logoutAllRequest: vi.fn(),
  getCurrentUserRequest: vi.fn(),
  forgotPasswordRequest: vi.fn(),
  resetPasswordRequest: vi.fn(),
}));

const mockEventService = vi.hoisted(() => ({
  listPublicEventsRequest: vi.fn(),
  getEventDetailsRequest: vi.fn(),
  getOrganizerDashboardRequest: vi.fn(),
  listOrganizerEventsRequest: vi.fn(),
  createEventRequest: vi.fn(),
  updateEventRequest: vi.fn(),
  publishEventRequest: vi.fn(),
  unpublishEventRequest: vi.fn(),
  cancelEventRequest: vi.fn(),
  deleteEventRequest: vi.fn(),
  uploadEventBannerRequest: vi.fn(),
  deleteEventBannerRequest: vi.fn(),
  registerForEventRequest: vi.fn(),
  cancelRegistrationRequest: vi.fn(),
  listMyRegistrationsRequest: vi.fn(),
  getTicketRequest: vi.fn(),
  reissueTicketRequest: vi.fn(),
  checkInTicketRequest: vi.fn(),
  listEventAttendanceRequest: vi.fn(),
  getAttendanceStatsRequest: vi.fn(),
  exportAttendeesCsvRequest: vi.fn(),
}));

vi.mock('../services/authService', () => mockAuthService);
vi.mock('../services/eventService', () => mockEventService);
vi.mock('qrcode', () => ({
  default: { toDataURL: vi.fn().mockResolvedValue('data:image/png;base64,FAKEQR') },
}));
vi.mock('html5-qrcode', () => ({
  Html5Qrcode: class MockHtml5Qrcode {
    start() {
      const err = new Error('Permission denied');
      err.name = 'NotAllowedError';
      return Promise.reject(err);
    }
    stop() {
      return Promise.resolve();
    }
    clear() {}
    isScanning = false;
  },
}));

import { AuthProvider } from '../context/AuthContext';
import { AppRoutes } from '../routes/AppRoutes';

const STUDENT_USER = {
  id: '507f1f77bcf86cd799439011',
  fullName: 'Priya Verma',
  email: 'priya@campus.edu',
  role: 'student',
  accountStatus: 'active',
};

const ORGANIZER_USER = {
  id: '507f1f77bcf86cd799439022',
  fullName: 'Dr. Mehta',
  email: 'mehta@campus.edu',
  role: 'organizer',
  accountStatus: 'active',
};

const FUTURE_START = new Date(Date.now() + 72 * 3600_000).toISOString();
const FUTURE_END = new Date(Date.now() + 96 * 3600_000).toISOString();
const FUTURE_DEADLINE = new Date(Date.now() + 48 * 3600_000).toISOString();

const SAMPLE_EVENT = {
  id: '607f1f77bcf86cd799439001',
  slug: 'autumn-campus-hackathon',
  title: 'Autumn Campus Hackathon',
  shortDescription: 'Build solutions in 24 hours.',
  description: 'A full 24-hour student build sprint with mentors and live demos.',
  category: 'Hackathon',
  bannerImage: null,
  venue: 'Innovation Hall',
  eventMode: 'Offline',
  startDate: FUTURE_START,
  endDate: FUTURE_END,
  registrationDeadline: FUTURE_DEADLINE,
  capacity: 50,
  registeredCount: 12,
  remainingSeats: 38,
  isRegistrationOpen: true,
  status: 'Published',
  eligibility: 'Open to all students',
  requirements: 'Bring laptop',
  tags: ['React', 'Node.js'],
  organizer: { id: ORGANIZER_USER.id, fullName: 'Dr. Mehta', college: 'Campus Tech' },
};

const renderAt = (entry, authUser = null) => {
  if (authUser) {
    mockAuthService.refreshSessionRequest.mockResolvedValue({
      user: authUser,
      accessToken: 'memory-token',
    });
  } else {
    mockAuthService.refreshSessionRequest.mockRejectedValue(new Error('No session'));
  }

  return render(
    <MemoryRouter initialEntries={[entry]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );
};

describe('CampusConnect Events, Registration, Tickets & Organizer UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEventService.listPublicEventsRequest.mockResolvedValue({
      events: [SAMPLE_EVENT],
      pagination: { total: 1, page: 1, totalPages: 1 },
    });
    mockEventService.getEventDetailsRequest.mockResolvedValue({
      event: SAMPLE_EVENT,
      isOwner: false,
      myRegistration: null,
    });
    mockEventService.listMyRegistrationsRequest.mockResolvedValue({
      registrations: [
        {
          id: '707f1f77bcf86cd799439099',
          registrationNumber: 'CC-2026-ABCDEF12',
          registrationStatus: 'Confirmed',
          attendanceStatus: 'Not Checked In',
          registeredAt: new Date().toISOString(),
          event: SAMPLE_EVENT,
        },
      ],
      pagination: { total: 1, page: 1, totalPages: 1 },
    });
    mockEventService.getTicketRequest.mockResolvedValue({
      ticket: {
        registrationId: '707f1f77bcf86cd799439099',
        registrationNumber: 'CC-2026-ABCDEF12',
        registrationStatus: 'Confirmed',
        attendanceStatus: 'Not Checked In',
        ticketCode: 'cct_opaque_high_entropy_credential_123456',
        studentName: 'Priya Verma',
        studentCollege: 'Campus Tech',
        event: SAMPLE_EVENT,
      },
    });
    mockEventService.getOrganizerDashboardRequest.mockResolvedValue({
      stats: {
        totalEvents: 4,
        publishedEvents: 3,
        draftEvents: 1,
        upcomingEvents: 2,
        totalRegistrations: 42,
        checkedInCount: 18,
        pendingAttendance: 24,
        attendancePercentage: 43,
      },
      recentEvents: [SAMPLE_EVENT],
    });
    mockEventService.listOrganizerEventsRequest.mockResolvedValue({
      events: [{ ...SAMPLE_EVENT, status: 'Draft', id: '607f1f77bcf86cd799439002' }],
      pagination: { total: 1, page: 1, totalPages: 1 },
    });
    mockEventService.getAttendanceStatsRequest.mockResolvedValue({
      event: SAMPLE_EVENT,
      stats: {
        totalRegistrations: 12,
        confirmedRegistrations: 12,
        cancelledRegistrations: 0,
        checkedInCount: 5,
        pendingAttendance: 7,
        attendancePercentage: 42,
      },
    });
  });

  it('1. renders public event discovery cards cleanly', async () => {
    renderAt('/events');
    expect(await screen.findByRole('heading', { name: 'Autumn Campus Hackathon' })).toBeInTheDocument();
    expect(screen.getByText('38 left')).toBeInTheDocument();
  });

  it('2. sends search query when typing in discovery search input', async () => {
    const user = userEvent.setup();
    renderAt('/events');
    await screen.findByRole('heading', { name: 'Autumn Campus Hackathon' });

    await user.type(screen.getByLabelText(/search events/i), 'Hack');
    await waitFor(() => {
      expect(mockEventService.listPublicEventsRequest).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'Hack' }),
        expect.anything(),
      );
    });
  });

  it('3. filters published events by category chips', async () => {
    const user = userEvent.setup();
    renderAt('/events');
    await screen.findByRole('heading', { name: 'Autumn Campus Hackathon' });

    await user.click(screen.getByRole('button', { name: 'Workshop' }));
    await waitFor(() => {
      expect(mockEventService.listPublicEventsRequest).toHaveBeenLastCalledWith(
        expect.objectContaining({ category: 'Workshop' }),
        expect.anything(),
      );
    });
  });

  it('4. supports discovery pagination controls', async () => {
    const user = userEvent.setup();
    mockEventService.listPublicEventsRequest.mockResolvedValue({
      events: [SAMPLE_EVENT],
      pagination: { total: 20, page: 1, totalPages: 3 },
    });
    renderAt('/events');
    expect(await screen.findByText('Page 1 of 3')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => {
      expect(mockEventService.listPublicEventsRequest).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2 }),
        expect.anything(),
      );
    });
  });

  it('5. renders event details page with organizer and venue information', async () => {
    renderAt('/events/autumn-campus-hackathon', STUDENT_USER);
    expect(await screen.findByRole('heading', { name: 'Autumn Campus Hackathon' })).toBeInTheDocument();
    expect(screen.getByText(/dr\. mehta/i)).toBeInTheDocument();
    expect(screen.getByText('Innovation Hall')).toBeInTheDocument();
  });

  it('6. registers a student on event details and shows success confirmation', async () => {
    const user = userEvent.setup();
    mockEventService.registerForEventRequest.mockResolvedValue({
      registration: {
        id: '707f1f77bcf86cd799439099',
        registrationNumber: 'CC-2026-NEW12345',
        registrationStatus: 'Confirmed',
        attendanceStatus: 'Not Checked In',
      },
      ticketCode: 'cct_new_code',
      remainingSeats: 37,
    });

    renderAt('/events/autumn-campus-hackathon', STUDENT_USER);
    await user.click(await screen.findByRole('button', { name: /register for event/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/registration confirmed/i);
  });

  it('7. surfaces capacity exhaustion errors cleanly during registration', async () => {
    const user = userEvent.setup();
    mockEventService.registerForEventRequest.mockRejectedValue(
      new Error('This event has reached maximum capacity.'),
    );

    renderAt('/events/autumn-campus-hackathon', STUDENT_USER);
    await user.click(await screen.findByRole('button', { name: /register for event/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/maximum capacity/i);
  });

  it('8. displays My Events tabs and loads registrations', async () => {
    const user = userEvent.setup();
    renderAt('/my-events', STUDENT_USER);
    expect(await screen.findByText('CC-2026-ABCDEF12')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Cancelled' }));
    await waitFor(() => {
      expect(mockEventService.listMyRegistrationsRequest).toHaveBeenLastCalledWith(
        expect.objectContaining({ tab: 'cancelled' }),
        expect.anything(),
      );
    });
  });

  it('9. renders digital ticket with QR code image and opaque ticket code', async () => {
    renderAt('/my-events/707f1f77bcf86cd799439099/ticket', STUDENT_USER);
    expect(await screen.findByTestId('ticket-code-value')).toHaveTextContent(
      'cct_opaque_high_entropy_credential_123456',
    );
    expect(screen.getByAltText(/qr ticket code/i)).toHaveAttribute(
      'src',
      'data:image/png;base64,FAKEQR',
    );
  });

  it('10. renders organizer dashboard with real statistics', async () => {
    renderAt('/organizer/dashboard', ORGANIZER_USER);
    expect(await screen.findByRole('heading', { name: 'Welcome back, Dr. Mehta!' })).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('43%')).toBeInTheDocument();
  });

  it('11. validates event creation form required fields before submitting', async () => {
    const user = userEvent.setup();
    renderAt('/organizer/events/create', ORGANIZER_USER);

    await user.click(await screen.findByRole('button', { name: /save as draft/i }));
    expect(await screen.findByText(/event title must be at least 3 characters/i)).toBeInTheDocument();
    expect(mockEventService.createEventRequest).not.toHaveBeenCalled();
  });

  it('12. loads existing event values in edit mode', async () => {
    mockEventService.getEventDetailsRequest.mockResolvedValue({
      event: SAMPLE_EVENT,
      isOwner: true,
    });
    renderAt(`/organizer/events/${SAMPLE_EVENT.id}/edit`, ORGANIZER_USER);
    expect(await screen.findByDisplayValue('Autumn Campus Hackathon')).toBeInTheDocument();
  });

  it('13. allows organizer to publish a draft event from My Events', async () => {
    const user = userEvent.setup();
    mockEventService.publishEventRequest.mockResolvedValue({ event: SAMPLE_EVENT });
    renderAt('/organizer/events', ORGANIZER_USER);

    await user.click(await screen.findByRole('button', { name: /^publish$/i }));
    await waitFor(() => {
      expect(mockEventService.publishEventRequest).toHaveBeenCalledWith('607f1f77bcf86cd799439002');
    });
  });

  it('14. handles QR scanner camera permission denial gracefully', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn() },
    });

    renderAt(`/organizer/events/${SAMPLE_EVENT.id}/attendance`, ORGANIZER_USER);
    await user.click(await screen.findByRole('button', { name: /start camera/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/permission was denied/i);
  });

  it('15. validates and checks in a ticket using manual entry fallback', async () => {
    const user = userEvent.setup();
    mockEventService.checkInTicketRequest.mockResolvedValue({
      attendee: {
        registrationNumber: 'CC-2026-ABCDEF12',
        student: { fullName: 'Priya Verma' },
      },
      stats: {
        totalRegistrations: 12,
        confirmedRegistrations: 12,
        checkedInCount: 6,
        pendingAttendance: 6,
        attendancePercentage: 50,
      },
    });

    renderAt(`/organizer/events/${SAMPLE_EVENT.id}/attendance`, ORGANIZER_USER);
    await user.type(
      await screen.findByLabelText(/manual ticket code/i),
      'cct_opaque_high_entropy_credential_123456',
    );
    await user.click(screen.getByRole('button', { name: /validate & check in/i }));

    expect(await screen.findByRole('status')).toHaveTextContent('Checked In Successfully');
    expect(screen.getByText('50%')).toBeInTheDocument();
  });

  it('16. displays duplicate check-in warning clearly on 409 response', async () => {
    const user = userEvent.setup();
    const dupErr = new Error('This ticket has already been checked in.');
    dupErr.status = 409;
    mockEventService.checkInTicketRequest.mockRejectedValue(dupErr);

    renderAt(`/organizer/events/${SAMPLE_EVENT.id}/attendance`, ORGANIZER_USER);
    await user.type(
      await screen.findByLabelText(/manual ticket code/i),
      'cct_opaque_high_entropy_credential_123456',
    );
    await user.click(screen.getByRole('button', { name: /validate & check in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/already checked in/i);
  });

  it('17. renders crisp empty state when no events match discovery filters', async () => {
    mockEventService.listPublicEventsRequest.mockResolvedValue({
      events: [],
      pagination: { total: 0, page: 1, totalPages: 1 },
    });
    renderAt('/events');
    expect(await screen.findByRole('heading', { name: /no events found/i })).toBeInTheDocument();
  });

  it('18. opens organizer mobile sidebar drawer cleanly', async () => {
    const user = userEvent.setup();
    renderAt('/organizer/dashboard', ORGANIZER_USER);
    await screen.findByRole('heading', { name: 'Welcome back, Dr. Mehta!' });

    await user.click(screen.getByRole('button', { name: /open dashboard menu/i }));
    expect(screen.getByRole('dialog', { name: /dashboard navigation/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /close sidebar/i }));
  });
});
