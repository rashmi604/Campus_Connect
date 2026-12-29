import { render, screen, waitFor, within } from '@testing-library/react';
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

const mockStudentService = vi.hoisted(() => ({
  getStudentProfileRequest: vi.fn(),
  updateStudentProfileRequest: vi.fn(),
  getStudentDashboardRequest: vi.fn(),
  uploadStudentAvatarRequest: vi.fn(),
  deleteStudentAvatarRequest: vi.fn(),
}));

vi.mock('../services/authService', () => mockAuthService);
vi.mock('../services/studentService', () => mockStudentService);
vi.mock('../services/notificationService', () => ({
  notificationService: {
    getUnreadCount: vi.fn().mockResolvedValue(0),
    list: vi.fn().mockResolvedValue({ notifications: [], unreadCount: 0, pagination: { page: 1, totalPages: 1 } }),
    markAsRead: vi.fn().mockResolvedValue({}),
    markAllAsRead: vi.fn().mockResolvedValue({}),
    remove: vi.fn().mockResolvedValue({}),
  },
}));

import { AuthProvider } from '../context/AuthContext';
import { AppRoutes } from '../routes/AppRoutes';

const STUDENT_PROFILE = {
  id: '507f1f77bcf86cd799439011',
  fullName: 'Priya Verma',
  email: 'priya.verma@campus.edu',
  role: 'student',
  college: 'National Institute of Technology',
  course: 'B.Tech Computer Science',
  yearOfStudy: '3rd Year',
  profileImage: null,
  bio: 'Building clean full-stack web apps.',
  skills: ['React', 'Node.js'],
  interests: ['Hackathons'],
  linkedinUrl: 'https://linkedin.com/in/priya',
  githubUrl: '',
  portfolioUrl: '',
  accountStatus: 'active',
  createdAt: '2026-12-20T10:00:00.000Z',
  profileUpdatedAt: '2026-12-22T10:00:00.000Z',
};

const COMPLETION_DATA = {
  completionPercentage: 83,
  completedFields: [
    { key: 'fullName', label: 'Full Name', weight: 10 },
    { key: 'college', label: 'College', weight: 10 },
    { key: 'course', label: 'Course', weight: 10 },
    { key: 'yearOfStudy', label: 'Year of Study', weight: 5 },
    { key: 'bio', label: 'Bio', weight: 15 },
    { key: 'skills', label: 'Skills', weight: 15 },
    { key: 'interests', label: 'Interests', weight: 10 },
    { key: 'linkedinUrl', label: 'LinkedIn', weight: 8 },
  ],
  missingFields: [
    { key: 'profileImage', label: 'Profile Picture', weight: 10 },
    { key: 'githubUrl', label: 'GitHub', weight: 7 },
  ],
  suggestions: ['Upload a profile picture.', 'Complete your professional links.'],
};

const renderAppAt = (initialEntry = '/dashboard') =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );

describe('CampusConnect Student Dashboard & Profile UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.URL.createObjectURL = vi.fn(() => 'blob:http://localhost/avatar-preview');
    window.URL.revokeObjectURL = vi.fn();

    mockAuthService.refreshSessionRequest.mockResolvedValue({
      user: STUDENT_PROFILE,
      accessToken: 'memory-student-token',
    });

    mockStudentService.getStudentDashboardRequest.mockResolvedValue({
      success: true,
      student: STUDENT_PROFILE,
      profileCompletion: COMPLETION_DATA,
      overview: {
        completionPercentage: 83,
        totalSkills: 2,
        totalInterests: 1,
        accountStatus: 'active',
        createdAt: STUDENT_PROFILE.createdAt,
        profileUpdatedAt: STUDENT_PROFILE.profileUpdatedAt,
      },
    });

    mockStudentService.getStudentProfileRequest.mockResolvedValue({
      success: true,
      profile: STUDENT_PROFILE,
      profileCompletion: COMPLETION_DATA,
    });
  });

  it('1. renders personalized student dashboard with live campus feeds', async () => {
    renderAppAt('/dashboard');

    expect(
      await screen.findByRole('heading', { name: 'Welcome back, Priya Verma!' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Upcoming Registered Events')).toBeInTheDocument();
    expect(screen.getByText('Recommended Opportunities')).toBeInTheDocument();
    expect(screen.getByText('Recent Announcements')).toBeInTheDocument();
    expect(screen.getByText('Dashboard Overview')).toBeInTheDocument();
  });

  it('2. displays real student profile details on the dashboard', async () => {
    renderAppAt('/dashboard');

    const profileSection = await screen.findByRole('region', { name: 'Priya Verma' });
    expect(within(profileSection).getByText('National Institute of Technology')).toBeInTheDocument();
    expect(within(profileSection).getByText('B.Tech Computer Science')).toBeInTheDocument();
    expect(within(profileSection).getByText('3rd Year')).toBeInTheDocument();
    expect(within(profileSection).getByText('Building clean full-stack web apps.')).toBeInTheDocument();
    expect(within(profileSection).getByText('React')).toBeInTheDocument();
    expect(within(profileSection).getByText('Hackathons')).toBeInTheDocument();
  });

  it('3. displays accurate profile completion percentage, missing fields, and suggestions', async () => {
    renderAppAt('/dashboard');

    expect(await screen.findByTestId('completion-percentage')).toHaveTextContent('83%');
    expect(screen.getByText('Profile Picture')).toBeInTheDocument();
    expect(screen.getByText('GitHub')).toBeInTheDocument();
    expect(screen.getByText('Upload a profile picture.')).toBeInTheDocument();
  });

  it('4. toggles edit mode and warns before discarding unsaved profile changes', async () => {
    const user = userEvent.setup();
    renderAppAt('/profile');

    await user.click(await screen.findByRole('button', { name: /edit profile/i }));
    const bioField = screen.getByLabelText(/^bio$/i);
    await user.clear(bioField);
    await user.type(bioField, 'Updated unsaved bio.');

    await user.click(screen.getByRole('button', { name: /cancel editing/i }));
    expect(await screen.findByText('You have unsaved changes')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /discard changes/i }));
    expect(screen.getByLabelText(/^bio$/i)).toHaveValue('Building clean full-stack web apps.');
  });

  it('5. supports adding, removing, and blocking duplicate skills', async () => {
    const user = userEvent.setup();
    renderAppAt('/profile?edit=true');

    const skillInput = await screen.findByLabelText(/^skills$/i);
    await user.type(skillInput, 'TypeScript{Enter}');
    expect(screen.getByText('TypeScript')).toBeInTheDocument();

    await user.type(skillInput, 'react{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent(/already added/i);

    await user.click(screen.getByRole('button', { name: 'Remove TypeScript' }));
    expect(screen.queryByText('TypeScript')).not.toBeInTheDocument();
  });

  it('6. supports adding, removing, and blocking duplicate interests', async () => {
    const user = userEvent.setup();
    renderAppAt('/profile?edit=true');

    const interestInput = await screen.findByLabelText(/^interests$/i);
    await user.type(interestInput, 'AI/ML{Enter}');
    expect(screen.getByText('AI/ML')).toBeInTheDocument();

    await user.type(interestInput, 'hackathons{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent(/already added/i);

    await user.click(screen.getByRole('button', { name: 'Remove AI/ML' }));
    expect(screen.queryByText('AI/ML')).not.toBeInTheDocument();
  });

  it('7. validates HTTPS-only social links before submission', async () => {
    const user = userEvent.setup();
    renderAppAt('/profile?edit=true');

    const githubInput = await screen.findByLabelText(/github url/i);
    await user.type(githubInput, 'http://github.com/priya');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(
      await screen.findByText(/github url must be a valid https url/i),
    ).toBeInTheDocument();
    expect(mockStudentService.updateStudentProfileRequest).not.toHaveBeenCalled();
  });

  it('8. previews valid avatar image and rejects invalid file types', async () => {
    const user = userEvent.setup({ applyAccept: false });
    renderAppAt('/profile');

    const fileInput = await screen.findByLabelText(/choose profile picture/i);

    const invalidFile = new File(['<svg></svg>'], 'bad.svg', { type: 'image/svg+xml' });
    await user.upload(fileInput, invalidFile);
    expect(await screen.findByRole('alert')).toHaveTextContent(/only jpeg, png, and webp/i);

    const validFile = new File([new Uint8Array([137, 80, 78, 71])], 'avatar.png', {
      type: 'image/png',
    });
    await user.upload(fileInput, validFile);
    expect(await screen.findByAltText('Selected avatar preview')).toHaveAttribute(
      'src',
      'blob:http://localhost/avatar-preview',
    );
    expect(screen.getByRole('button', { name: /save image/i })).toBeInTheDocument();
  });

  it('9. saves updated profile changes and displays success feedback', async () => {
    const user = userEvent.setup();
    const updatedProfile = {
      ...STUDENT_PROFILE,
      githubUrl: 'https://github.com/priya',
      skills: ['React', 'Node.js', 'MongoDB'],
    };
    mockStudentService.updateStudentProfileRequest.mockResolvedValue({
      success: true,
      profile: updatedProfile,
      profileCompletion: { ...COMPLETION_DATA, completionPercentage: 90 },
    });

    renderAppAt('/profile?edit=true');

    const skillInput = await screen.findByLabelText(/^skills$/i);
    await user.type(skillInput, 'MongoDB{Enter}');
    await user.type(screen.getByLabelText(/github url/i), 'https://github.com/priya');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(mockStudentService.updateStudentProfileRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          githubUrl: 'https://github.com/priya',
          skills: ['React', 'Node.js', 'MongoDB'],
        }),
      );
    });
    expect(await screen.findByRole('status')).toHaveTextContent(/saved/i);
    expect(screen.getByText('90% Complete')).toBeInTheDocument();
  });

  it('10. handles API failures on dashboard and allows retry', async () => {
    const user = userEvent.setup();
    mockStudentService.getStudentDashboardRequest.mockRejectedValueOnce(
      new Error('Server temporarily unavailable.'),
    );

    renderAppAt('/dashboard');

    expect(await screen.findByRole('alert')).toHaveTextContent('Server temporarily unavailable.');
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(
      await screen.findByRole('heading', { name: 'Welcome back, Priya Verma!' }),
    ).toBeInTheDocument();
  });

  it('11. opens and closes the mobile dashboard navigation drawer', async () => {
    const user = userEvent.setup();
    renderAppAt('/dashboard');

    await screen.findByRole('heading', { name: 'Welcome back, Priya Verma!' });
    await user.click(screen.getByRole('button', { name: /open dashboard menu/i }));

    expect(screen.getByRole('dialog', { name: /dashboard navigation/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /close sidebar/i }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /dashboard navigation/i })).not.toBeInTheDocument();
    });
  });

  it('12. enforces role protection on /dashboard and /profile routes', async () => {
    mockAuthService.refreshSessionRequest.mockRejectedValueOnce(new Error('No session'));
    const { unmount } = renderAppAt('/dashboard');
    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    unmount();

    mockAuthService.refreshSessionRequest.mockResolvedValueOnce({
      user: { ...STUDENT_PROFILE, role: 'organizer' },
      accessToken: 'organizer-token',
    });
    renderAppAt('/profile');
    expect(await screen.findByRole('heading', { name: /access denied/i })).toBeInTheDocument();
  });
});
