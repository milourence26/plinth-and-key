import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '../context/AuthContext.jsx';
import { ToastProvider, useToast } from '../context/ToastContext.jsx';
import { ToastViewport } from '../components/ToastViewport.jsx';
import { LoginPage } from './LoginPage.jsx';

function HomeStatus() {
  const { user, signOut } = useAuth();
  const { showToast } = useToast();
  return (
    <div>
      <p data-testid="auth-user">{user ? `${user.name} (${user.email})` : 'Guest'}</p>
      {user && (
        <button
          type="button"
          onClick={() => {
            signOut();
            showToast('Signed out successfully', 'info');
          }}
        >
          Sign Out
        </button>
      )}
    </div>
  );
}

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<HomeStatus />} />
          </Routes>
          <ToastViewport />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('LoginPage & AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('switches between Sign In and Create Account and toggles password visibility', async () => {
    const user = userEvent.setup();
    renderLogin();

    expect(screen.getByRole('heading', { name: /Welcome back/i })).toBeInTheDocument();
    const passwordInput = screen.getByLabelText(/^Password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /Show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('tab', { name: /Create Account/i }));
    expect(screen.getByRole('heading', { name: /Create your studio account/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Full name/i)).toBeInTheDocument();
  });

  it('signs in with 1-click demo member and redirects to storefront', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByRole('button', { name: /Continue as Demo Member/i }));

    expect(await screen.findByTestId('auth-user')).toHaveTextContent(
      'Maya Lin (maya.lin@example.com)'
    );
    expect(screen.getByRole('status')).toHaveTextContent(/Signed in as Maya Lin/i);

    await user.click(screen.getByRole('button', { name: /Sign Out/i }));
    expect(screen.getByTestId('auth-user')).toHaveTextContent('Guest');
    expect(screen.getByRole('status')).toHaveTextContent(/Signed out successfully/i);
  });

  it('signs in via email and password form and redirects home', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText(/Email address/i), 'alex.chen@example.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'studio2026');
    await user.click(screen.getByRole('button', { name: /^Sign In$/i }));

    expect(await screen.findByTestId('auth-user')).toHaveTextContent(
      'Alex Chen (alex.chen@example.com)'
    );
  });

  it('provides interactive studio showcase switcher, forgot-password tip, and live password strength meter', async () => {
    const user = userEvent.setup();
    renderLogin();

    // Interactive left showcase slide switcher
    await user.click(screen.getByRole('button', { name: /Showcase slide 2/i }));
    expect(screen.getByText(/Walnut Plinth Shelf/i)).toBeInTheDocument();

    // Interactive forgot password demo tip
    await user.click(screen.getByRole('button', { name: /Forgot password\?/i }));
    expect(screen.getByText(/any email and 6\+ character password works/i)).toBeInTheDocument();

    // Live password strength indicator in Create Account mode
    await user.click(screen.getByRole('tab', { name: /Create Account/i }));
    await user.type(screen.getByLabelText(/^Password$/i), 'Studio#2026!');
    expect(screen.getByTestId('password-strength')).toHaveTextContent(/Strong/i);
  });
});
