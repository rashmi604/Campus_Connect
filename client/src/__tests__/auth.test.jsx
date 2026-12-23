import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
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

vi.mock('../services/authService', () => mockAuthService);

import { AuthProvider } from '../context/AuthContext';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { AppRoutes } from '../routes/AppRoutes';

const SAMPLE_STUDENT = {
  id: '507f1f77bcf86cd799439011',
  fullName: 'Aarav Sharma',
  email: 'aarav.sharma@campus.edu',
  role: 'student',
  college: 'Campus Institute of Technology',
  course: 'B.Tech Computer Science',
  yearOfStudy: '2nd Year',
  accountStatus: 'active',
};

const renderAppAt = (initialEntry = '/') =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );

describe('CampusConnect Frontend Authentication Flows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    window.sessionStorage.clear();
    mockAuthService.refreshSessionRequest.mockRejectedValue(new Error('No active session'));
  });

  it('validates login form inputs and toggles password visibility', async () => {
    const user = userEvent.setup();
    renderAppAt('/login');

    const submitButton = await screen.findByRole('button', { name: /sign in/i });
    await user.click(submitButton);

    expect(await screen.findByText('Email address is required.')).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();
    expect(mockAuthService.loginRequest).not.toHaveBeenCalled();

    const passwordInput = screen.getByLabelText(/^password/i);
    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: /hide password/i }));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('validates registration form and does not allow selecting a role', async () => {
    const user = userEvent.setup();
    renderAppAt('/register');

    await screen.findByRole('heading', { name: /create your student account/i });
    expect(screen.queryByLabelText(/role/i)).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/full name/i), 'Aarav Sharma');
    await user.type(screen.getByLabelText(/email address/i), 'aarav@campus.edu');
    await user.type(screen.getByLabelText(/^password/i), 'weak');
    await user.type(screen.getByLabelText(/^confirm password/i), 'different');
    await user.click(screen.getByRole('button', { name: /create student account/i }));

    expect(await screen.findByText(/at least 8 characters/i)).toBeInTheDocument();
    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument();
    expect(screen.getByText('College name is required.')).toBeInTheDocument();
    expect(screen.getByText(/acknowledge the platform terms/i)).toBeInTheDocument();
    expect(mockAuthService.registerRequest).not.toHaveBeenCalled();
  });

  it('shows authentication loading state while restoring session', () => {
    mockAuthService.refreshSessionRequest.mockReturnValue(new Promise(() => {}));
    renderAppAt('/account');

    expect(screen.getByText('Verifying your session...')).toBeInTheDocument();
  });

  it('redirects unauthenticated visitors away from protected /account route', async () => {
    renderAppAt('/account');

    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  it('redirects authenticated student away from admin-only protected route to /unauthorized', async () => {
    mockAuthService.refreshSessionRequest.mockResolvedValue({
      user: SAMPLE_STUDENT,
      accessToken: 'memory-only-token',
    });

    render(
      <MemoryRouter initialEntries={['/admin-secret']}>
        <AuthProvider>
          <Routes>
            <Route
              path="/admin-secret"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <div>Secret Admin View</div>
                </ProtectedRoute>
              }
            />
            <Route path="/unauthorized" element={<h1>Access denied</h1>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: /access denied/i })).toBeInTheDocument();
    expect(screen.queryByText('Secret Admin View')).not.toBeInTheDocument();
  });

  it('restores session in memory without writing tokens to Web Storage and logs out cleanly', async () => {
    const user = userEvent.setup();
    mockAuthService.refreshSessionRequest.mockResolvedValue({
      user: SAMPLE_STUDENT,
      accessToken: 'in-memory-access-token',
    });
    mockAuthService.logoutRequest.mockResolvedValue({ success: true });

    renderAppAt('/account');

    expect(await screen.findByRole('heading', { name: 'Aarav Sharma' })).toBeInTheDocument();
    expect(screen.getByText('Campus Institute of Technology')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /my account/i })).toBeInTheDocument();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);

    const logoutButtons = screen.getAllByRole('button', { name: /^logout$/i });
    await user.click(logoutButtons[logoutButtons.length - 1]);

    await waitFor(() => {
      expect(mockAuthService.logoutRequest).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByRole('heading', { name: /your campus life/i })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /^login$/i })).toBeInTheDocument();
  });

  it('displays API errors cleanly when login fails', async () => {
    const user = userEvent.setup();
    mockAuthService.loginRequest.mockRejectedValue(new Error('Invalid email or password.'));

    renderAppAt('/login');

    await user.type(await screen.findByLabelText(/email address/i), 'aarav@campus.edu');
    await user.type(screen.getByLabelText(/^password/i), 'WrongPassword!1');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
  });

  it('handles forgot-password success generically without leaking account existence', async () => {
    const user = userEvent.setup();
    mockAuthService.forgotPasswordRequest.mockResolvedValue({
      success: true,
      message:
        'If an active account matches that email address, password reset instructions have been sent.',
    });

    renderAppAt('/forgot-password');

    await user.type(await screen.findByLabelText(/email address/i), 'unknown@campus.edu');
    await user.click(screen.getByRole('button', { name: /send reset instructions/i }));

    expect(await screen.findByRole('status')).toHaveTextContent(/if an active account matches/i);
    expect(mockAuthService.forgotPasswordRequest).toHaveBeenCalledWith({
      email: 'unknown@campus.edu',
    });
  });

  it('handles API unavailable errors cleanly during registration', async () => {
    const user = userEvent.setup();
    const unavailableError = new Error('Unable to reach the CampusConnect API server.');
    unavailableError.code = 'API_UNAVAILABLE';
    mockAuthService.registerRequest.mockRejectedValue(unavailableError);

    renderAppAt('/register');

    await user.type(await screen.findByLabelText(/full name/i), 'Aarav Sharma');
    await user.type(screen.getByLabelText(/email address/i), 'aarav@campus.edu');
    await user.type(screen.getByLabelText(/^password/i), 'StrongPassword!1');
    await user.type(screen.getByLabelText(/^confirm password/i), 'StrongPassword!1');
    await user.type(screen.getByLabelText(/college/i), 'Campus Institute');
    await user.type(screen.getByLabelText(/course/i), 'B.Tech CSE');
    await user.selectOptions(screen.getByLabelText(/year of study/i), '2nd Year');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /create student account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Unable to reach the CampusConnect API server.',
    );
  });
});
