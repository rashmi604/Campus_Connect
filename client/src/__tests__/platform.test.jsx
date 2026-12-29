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

const mockOppService = vi.hoisted(() => ({
  listPublic: vi.fn(),
  getDetails: vi.fn(),
  listSaved: vi.fn(),
  save: vi.fn(),
  unsave: vi.fn(),
  getSavedStatus: vi.fn(),
  listMine: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}));

const mockNotifService = vi.hoisted(() => ({
  list: vi.fn(),
  getUnreadCount: vi.fn(),
  markAsRead: vi.fn(),
  markAllAsRead: vi.fn(),
  remove: vi.fn(),
}));

const mockAnnouncementService = vi.hoisted(() => ({
  listPublic: vi.fn(),
  getBySlug: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  publish: vi.fn(),
  archive: vi.fn(),
  remove: vi.fn(),
}));

const mockAdminService = vi.hoisted(() => ({
  getOverview: vi.fn(),
  getUserAnalytics: vi.fn(),
  getEventAnalytics: vi.fn(),
  getRegistrationAnalytics: vi.fn(),
  getAttendanceAnalytics: vi.fn(),
  getOpportunityAnalytics: vi.fn(),
  listUsers: vi.fn(),
  updateUserStatus: vi.fn(),
  updateUserRole: vi.fn(),
  listEvents: vi.fn(),
  cancelEvent: vi.fn(),
  listOpportunities: vi.fn(),
  moderateOpportunity: vi.fn(),
  listAnnouncements: vi.fn(),
  listAuditLogs: vi.fn(),
  exportCsv: vi.fn(),
}));

vi.mock('../services/authService', () => mockAuthService);
vi.mock('../services/opportunityService', () => ({ opportunityService: mockOppService }));
vi.mock('../services/notificationService', () => ({ notificationService: mockNotifService }));
vi.mock('../services/announcementService', () => ({ announcementService: mockAnnouncementService }));
vi.mock('../services/adminService', () => ({ adminService: mockAdminService }));

import { AuthProvider } from '../context/AuthContext';
import { AppRoutes } from '../routes/AppRoutes';

const STUDENT_USER = {
  id: 'stu1',
  fullName: 'Riya Student',
  email: 'riya@campus.edu',
  role: 'student',
  accountStatus: 'active',
};

const ADMIN_USER = {
  id: 'adm1',
  fullName: 'Campus Admin',
  email: 'admin@campus.edu',
  role: 'admin',
  accountStatus: 'active',
};

const SAMPLE_OPP = {
  id: 'opp1',
  slug: 'summer-cloud-internship',
  title: 'Summer Cloud Internship',
  organization: 'Nimbus Labs',
  category: 'Internship',
  opportunityType: 'Summer',
  mode: 'Online',
  location: 'Remote',
  shortDescription: 'Work on distributed Node.js services.',
  description: 'Build reliable APIs and collaborate with experienced engineers.',
  applicationUrl: 'https://careers.nimbus.example/apply',
  applicationDeadline: '2027-02-01T00:00:00.000Z',
  requiredSkills: ['Node.js', 'React'],
  compensation: '$1,500/month',
  featured: true,
  isSaved: false,
  isExpired: false,
};

const renderAt = (initialEntry) =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );

describe('CampusConnect Modules 6–8 Frontend UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockNotifService.getUnreadCount.mockResolvedValue(2);
    mockNotifService.list.mockResolvedValue({
      notifications: [
        {
          id: 'n1',
          type: 'Announcement',
          title: 'Campus Wi-Fi Upgrade',
          message: 'Scheduled maintenance this Sunday.',
          actionUrl: '/announcements',
          read: false,
          createdAt: '2026-12-28T10:00:00.000Z',
        },
      ],
      unreadCount: 1,
      pagination: { page: 1, total: 1, totalPages: 1 },
    });
    mockOppService.listPublic.mockResolvedValue({
      opportunities: [SAMPLE_OPP],
      pagination: { page: 1, total: 1, totalPages: 1 },
    });
    mockOppService.save.mockResolvedValue({ saved: true });
    mockOppService.unsave.mockResolvedValue({ saved: false });
    mockAnnouncementService.listPublic.mockResolvedValue({
      announcements: [
        {
          id: 'a1',
          slug: 'campus-wifi-upgrade',
          title: 'Campus Wi-Fi Upgrade',
          summary: 'Scheduled upgrade in Block B.',
          category: 'Maintenance',
          audience: 'All',
          priority: 'Important',
          publishedAt: '2026-12-28T09:00:00.000Z',
        },
      ],
      pagination: { page: 1, total: 1, totalPages: 1 },
    });
  });

  it('1. renders public opportunities discovery and allows student bookmarking', async () => {
    const user = userEvent.setup();
    mockAuthService.refreshSessionRequest.mockResolvedValue({
      user: STUDENT_USER,
      accessToken: 'tok',
    });

    renderAt('/opportunities');

    expect(await screen.findByText('Summer Cloud Internship')).toBeInTheDocument();
    const saveBtn = screen.getByRole('button', { name: /save summer cloud internship/i });
    await user.click(saveBtn);
    await waitFor(() => expect(mockOppService.save).toHaveBeenCalledWith('opp1'));
  });

  it('2. renders announcements page cleanly with priority badges', async () => {
    mockAuthService.refreshSessionRequest.mockRejectedValue({ status: 401 });
    renderAt('/announcements');

    expect(await screen.findByText('Campus Wi-Fi Upgrade')).toBeInTheDocument();
    expect(screen.getAllByText('Important').length).toBeGreaterThanOrEqual(2);
  });

  it('3. renders notification center and supports mark-all-read', async () => {
    const user = userEvent.setup();
    mockAuthService.refreshSessionRequest.mockResolvedValue({
      user: STUDENT_USER,
      accessToken: 'tok',
    });
    mockNotifService.markAllAsRead.mockResolvedValue({ modifiedCount: 1 });

    renderAt('/notifications');

    expect(await screen.findByText('Campus Wi-Fi Upgrade')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /mark all read/i }));
    await waitFor(() => expect(mockNotifService.markAllAsRead).toHaveBeenCalled());
  });

  it('4. blocks students from accessing /admin/dashboard', async () => {
    mockAuthService.refreshSessionRequest.mockResolvedValue({
      user: STUDENT_USER,
      accessToken: 'tok',
    });

    renderAt('/admin/dashboard');

    expect(await screen.findByText(/access denied/i)).toBeInTheDocument();
  });

  it('5. renders admin dashboard KPIs for authorized admin users', async () => {
    mockAuthService.refreshSessionRequest.mockResolvedValue({
      user: ADMIN_USER,
      accessToken: 'admin-tok',
    });
    mockAdminService.getOverview.mockResolvedValue({
      totalUsers: 42,
      totalStudents: 35,
      totalOrganizers: 6,
      totalAdmins: 1,
      suspendedUsers: 0,
      totalEvents: 8,
      publishedEvents: 5,
      draftEvents: 2,
      cancelledEvents: 1,
      totalRegistrations: 120,
      confirmedRegistrations: 110,
      checkedInCount: 88,
      attendanceRate: 80,
      totalOpportunities: 14,
      approvedOpportunities: 10,
      pendingModeration: 4,
    });
    mockAdminService.getUserAnalytics.mockResolvedValue({ monthlyGrowth: [] });
    mockAdminService.getRegistrationAnalytics.mockResolvedValue({ monthlyRegistrations: [] });

    renderAt('/admin/dashboard');

    expect(await screen.findByText('42')).toBeInTheDocument();
    expect(screen.getByText('Pending Moderation')).toBeInTheDocument();
    expect(screen.getByText('120')).toBeInTheDocument();
  });
});
