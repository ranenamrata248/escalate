import { useEffect, useState } from 'react';
import {
  registerUser,
  loginUser,
  getCurrentUser,
  logoutUser,
} from './api/authService';
import './App.css';

function App() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const verifyUser = async () => {
      const token = localStorage.getItem('token');

      if (!token) {
        setCheckingAuth(false);
        return;
      }

      try {
        const response = await getCurrentUser();
        setUser(response.user);
      } catch {
        logoutUser();
      } finally {
        setCheckingAuth(false);
      }
    };

    verifyUser();
  }, []);

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
    setError('');
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setForm({ name: '', email: '', password: '' });
    setError('');
    setMessage('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    const name = form.name.trim();
    const email = form.email.trim();

    if (mode === 'register') {
      if (name.length < 2 || name.length > 100) {
        setError('Name must contain 2 to 100 characters.');
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError('Please enter a valid email address.');
        return;
      }

      if (form.password.length < 8) {
        setError('Password must contain at least 8 characters.');
        return;
      }
    }

    if (mode === 'login' && (!email || !form.password)) {
      setError('Please enter your email and password.');
      return;
    }

    setLoading(true);

    try {
      if (mode === 'register') {
        await registerUser({
          name,
          email,
          password: form.password,
        });

        setMessage('Registration successful! You can now log in.');
        setMode('login');
        setForm({
          name: '',
          email,
          password: '',
        });
      } else {
        await loginUser({
          email,
          password: form.password,
        });

        const response = await getCurrentUser();
        setUser(response.user);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Something went wrong. Please try again.'
      );
      logoutUser();
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logoutUser();
    setUser(null);
    setForm({ name: '', email: '', password: '' });
    setMessage('You have been logged out successfully.');
    setMode('login');
  };

  if (checkingAuth) {
    return (
      <main className="loading-screen">
        <div className="loader"></div>
        <p>Connecting to Escalate...</p>
      </main>
    );
  }

  if (user) {
    return (
      <main className="dashboard-shell">
        <nav className="topbar">
          <a className="brand" href="/">
            <span className="brand-icon">E</span>
            <span>escalate<span className="brand-dot">.</span></span>
          </a>
          <button className="logout-button" onClick={handleLogout}>
            Log out
          </button>
        </nav>

        <section className="welcome-card">
          <span className="eyebrow">CITIZEN PORTAL</span>
          <div className="welcome-icon">?</div>
          <h1>Welcome, {user.name}!</h1>
          <p>
            You're successfully logged in to Escalate.
            Your citizen account is ready.
          </p>
          <div className="account-details">
            <div>
              <span>EMAIL ADDRESS</span>
              <strong>{user.email}</strong>
            </div>
            <div>
              <span>ACCOUNT ROLE</span>
              <strong>{user.role}</strong>
            </div>
          </div>
          <p className="dashboard-note">
            Your complaint dashboard will be available in the next development step.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="auth-shell">
      <section className="visual-panel">
        <nav className="topbar">
          <a className="brand" href="/">
            <span className="brand-icon">E</span>
            <span>escalate<span className="brand-dot">.</span></span>
          </a>
          <span className="portal-label">CITIZEN PORTAL</span>
        </nav>

        <div className="visual-content">
          <div className="visual-badge">
            <span className="status-dot"></span>
            YOUR VOICE MATTERS
          </div>
          <h1>Speak up.<br />Be heard.<br /><span>Get action.</span></h1>
          <p>
            A smarter way to raise civic complaints, track progress,
            and hold the system accountable.
          </p>

          <div className="visual-decoration">
            <div className="orbit orbit-one"></div>
            <div className="orbit orbit-two"></div>
            <div className="visual-symbol">E</div>
            <span className="floating-tag tag-one">REPORT</span>
            <span className="floating-tag tag-two">TRACK</span>
            <span className="floating-tag tag-three">RESOLVE</span>
          </div>
        </div>

        <div className="visual-footer">
          <span>BUILT FOR CITIZENS</span>
          <span>TRANSPARENT · ACCOUNTABLE · CONNECTED</span>
        </div>
      </section>

      <section className="form-panel">
        <div className="form-container">
          <div className="mobile-brand">
            <span className="brand-icon">E</span>
            <span>escalate<span className="brand-dot">.</span></span>
          </div>

          <div className="form-heading">
            <span className="eyebrow">
              {mode === 'login' ? 'WELCOME BACK' : 'JOIN ESCALATE'}
            </span>
            <h2>
              {mode === 'login' ? 'Sign in to your account' : 'Create your account'}
            </h2>
            <p>
              {mode === 'login'
                ? 'Continue your journey towards better civic accountability.'
                : 'Create a citizen account to raise and track complaints.'}
            </p>
          </div>

          <div className="mode-switch">
            <button
              type="button"
              className={mode === 'login' ? 'active' : ''}
              onClick={() => switchMode('login')}
            >
              Sign in
            </button>
            <button
              type="button"
              className={mode === 'register' ? 'active' : ''}
              onClick={() => switchMode('register')}
            >
              Register
            </button>
          </div>

          {message && <div className="success-message">{message}</div>}
          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleSubmit}>
            {mode === 'register' && (
              <div className="field-group">
                <label htmlFor="name">Full name</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="Enter your full name"
                  value={form.name}
                  onChange={handleChange}
                  minLength={2}
                  maxLength={100}
                  required
                />
              </div>
            )}

            <div className="field-group">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                autoComplete="email"
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                value={form.password}
                onChange={handleChange}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={mode === 'register' ? 8 : undefined}
                required
              />
              {mode === 'register' && (
                <span className="field-hint">Minimum 8 characters</span>
              )}
            </div>

            <button className="submit-button" type="submit" disabled={loading}>
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign in to Escalate'
                  : 'Create citizen account'}
              {!loading && <span>?</span>}
            </button>
          </form>

          <div className="form-bottom">
            {mode === 'login'
              ? "Don't have an account? "
              : 'Already have an account? '}
            <button
              type="button"
              onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
            >
              {mode === 'login' ? 'Register now' : 'Sign in'}
            </button>
          </div>

          <div className="security-note">
            <span>?</span>
            Your account is protected with secure authentication.
          </div>
        </div>
      </section>
    </main>
  );
}

export default App;
