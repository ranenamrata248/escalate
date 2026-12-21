
import { useEffect, useState } from 'react';
import {
  registerUser,
  loginUser,
  getCurrentUser,
  logoutUser,
} from './api/authService';
import {
  getComplaints,
  createComplaint,
  getComplaintById,
  addFollowUp,
} from './api/api';
import './App.css';

const emptyAuthForm = { name: '', email: '', password: '' };

const emptyComplaintForm = {
  title: '',
  description: '',
  category: '',
  location: '',
};

const getError = (err, fallback) =>
  err.response?.data?.message || fallback;

const formatDate = (date) => {
  if (!date) return 'Date unavailable';
  return new Date(date).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

const formatStatus = (status = 'OPEN') =>
  status.replaceAll('_', ' ');

function App() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState(emptyAuthForm);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [complaints, setComplaints] = useState([]);
  const [loadingComplaints, setLoadingComplaints] = useState(false);
  const [complaintError, setComplaintError] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [complaintForm, setComplaintForm] = useState(emptyComplaintForm);
  const [submittingComplaint, setSubmittingComplaint] = useState(false);

  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [followUp, setFollowUp] = useState('');
  const [submittingFollowUp, setSubmittingFollowUp] = useState(false);
  const [detailMessage, setDetailMessage] = useState('');
  const [detailError, setDetailError] = useState('');

  useEffect(() => {
    const verifyUser = async () => {
      if (!localStorage.getItem('token')) {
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

  useEffect(() => {
    if (user) {
      loadComplaints();
    }
  }, [user]);

  const loadComplaints = async () => {
    setLoadingComplaints(true);
    setComplaintError('');

    try {
      const response = await getComplaints();
      setComplaints(response.complaints || []);
    } catch (err) {
      setComplaintError(
        getError(err, 'Could not load your complaints.')
      );
    } finally {
      setLoadingComplaints(false);
    }
  };

  const openComplaint = async (id) => {
    setSelectedComplaint(null);
    setLoadingDetail(true);
    setDetailError('');
    setDetailMessage('');
    setFollowUp('');

    try {
      const response = await getComplaintById(id);
      setSelectedComplaint(response.complaint);
    } catch (err) {
      setDetailError(
        getError(err, 'Could not load complaint details.')
      );
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleAuthChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
    setError('');
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setForm(emptyAuthForm);
    setError('');
    setMessage('');
  };

  const handleAuthSubmit = async (event) => {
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
        setForm({ ...emptyAuthForm, email });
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
        getError(err, 'Something went wrong. Please try again.')
      );

      logoutUser();
    } finally {
      setLoading(false);
    }
  };

  const handleCreateComplaint = async (event) => {
    event.preventDefault();
    setComplaintError('');
    setMessage('');

    const data = {
      title: complaintForm.title.trim(),
      description: complaintForm.description.trim(),
      category: complaintForm.category,
      location: complaintForm.location.trim(),
    };

    if (data.title.length < 5 || data.title.length > 150) {
      setComplaintError('Title must contain 5 to 150 characters.');
      return;
    }

    if (data.description.length < 20 || data.description.length > 5000) {
      setComplaintError('Description must contain 20 to 5000 characters.');
      return;
    }

    if (!data.category || !data.location) {
      setComplaintError('Please complete all required fields.');
      return;
    }

    setSubmittingComplaint(true);

    try {
      await createComplaint(data);

      setComplaintForm(emptyComplaintForm);
      setShowCreateForm(false);
      setMessage('Your complaint has been submitted successfully.');
      await loadComplaints();
    } catch (err) {
      setComplaintError(
        getError(err, 'Failed to submit your complaint.')
      );
    } finally {
      setSubmittingComplaint(false);
    }
  };

  const handleFollowUp = async (event) => {
    event.preventDefault();
    setDetailError('');
    setDetailMessage('');

    if (followUp.trim().length < 5 || followUp.trim().length > 2000) {
      setDetailError('Follow-up must contain 5 to 2000 characters.');
      return;
    }

    setSubmittingFollowUp(true);

    try {
      await addFollowUp(selectedComplaint._id, followUp.trim());
      setFollowUp('');
      setDetailMessage('Follow-up added successfully.');

      await openComplaint(selectedComplaint._id);
      await loadComplaints();
    } catch (err) {
      setDetailError(
        getError(err, 'Could not submit your follow-up.')
      );
    } finally {
      setSubmittingFollowUp(false);
    }
  };

  const handleLogout = () => {
    logoutUser();
    setUser(null);
    setComplaints([]);
    setSelectedComplaint(null);
    setForm(emptyAuthForm);
    setMessage('');
    setError('');
  };

  const goToDashboard = () => {
    setSelectedComplaint(null);
    setShowCreateForm(false);
    setComplaintError('');
    setDetailError('');
    setDetailMessage('');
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

          <div className="user-navigation">
            <span className="nav-user">{user.name}</span>
            <button className="logout-button" onClick={handleLogout}>
              Log out
            </button>
          </div>
        </nav>

        <div className="complaint-page">
          {loadingDetail ? (
            <div className="empty-state">
              <div className="loader"></div>
              <p>Loading complaint details...</p>
            </div>
          ) : selectedComplaint ? (
            <section>
              <button className="back-button" onClick={goToDashboard}>
                ← Back to dashboard
              </button>

              <div className="page-heading">
                <span className="eyebrow">COMPLAINT DETAILS</span>
                <h1>{selectedComplaint.title}</h1>
                <p>
                  Reference ID: {selectedComplaint._id}
                </p>
              </div>

              {detailError && (
                <div className="error-message">{detailError}</div>
              )}

              {detailMessage && (
                <div className="success-message">{detailMessage}</div>
              )}

              <div className="content-card">
                <div className="detail-header">
                  <span className={`status-badge status-${selectedComplaint.status?.toLowerCase()}`}>
                    {formatStatus(selectedComplaint.status)}
                  </span>

                  <span className="level-badge">
                    {formatStatus(selectedComplaint.currentLevel || 'LEVEL_1')}
                  </span>
                </div>

                <div className="detail-grid">
                  <div>
                    <span className="detail-label">CATEGORY</span>
                    <strong>{selectedComplaint.category}</strong>
                  </div>

                  <div>
                    <span className="detail-label">LOCATION</span>
                    <strong>{selectedComplaint.location}</strong>
                  </div>

                  <div>
                    <span className="detail-label">SUBMITTED</span>
                    <strong>{formatDate(selectedComplaint.createdAt)}</strong>
                  </div>

                  <div>
                    <span className="detail-label">LAST UPDATED</span>
                    <strong>{formatDate(selectedComplaint.updatedAt)}</strong>
                  </div>
                </div>

                <div className="description-section">
                  <h3>Complaint description</h3>
                  <p>{selectedComplaint.description}</p>
                </div>
              </div>

              <div className="content-card timeline-card">
                <div className="section-heading">
                  <div>
                    <span className="eyebrow">ACTIVITY</span>
                    <h2>Complaint timeline</h2>
                  </div>
                </div>

                <div className="timeline">
                  {[...(selectedComplaint.timeline || [])]
                    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
                    .map((event, index) => (
                      <div className="timeline-item" key={event._id || index}>
                        <div className="timeline-marker"></div>
                        <div className="timeline-content">
                          <span className="timeline-type">
                            {formatStatus(event.type)}
                          </span>
                          <p>{event.description}</p>
                          <span className="timeline-date">
                            {formatDate(event.createdAt)}
                          </span>
                          {event.performedBy?.name && (
                            <span className="timeline-actor">
                              By {event.performedBy.name}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {selectedComplaint.status !== 'RESOLVED' && (
                <div className="content-card">
                  <span className="eyebrow">NEED TO ADD SOMETHING?</span>
                  <h2>Submit a follow-up</h2>
                  <p className="muted-text">
                    Add additional information to your existing complaint.
                  </p>

                  <form onSubmit={handleFollowUp}>
                    <div className="field-group">
                      <label htmlFor="followUp">Your message</label>
                      <textarea
                        id="followUp"
                        value={followUp}
                        onChange={(e) => setFollowUp(e.target.value)}
                        placeholder="Write your follow-up message..."
                        minLength={5}
                        maxLength={2000}
                        rows={4}
                        required
                      />
                    </div>

                    <button
                      className="submit-button action-button"
                      disabled={submittingFollowUp}
                    >
                      {submittingFollowUp ? 'Submitting...' : 'Submit follow-up'}
                    </button>
                  </form>
                </div>
              )}

              {selectedComplaint.status === 'RESOLVED' && (
                <div className="success-message">
                  This complaint has been resolved. Follow-ups are closed.
                </div>
              )}
            </section>
          ) : (
            <section>
              <div className="page-heading dashboard-heading">
                <div>
                  <span className="eyebrow">CITIZEN PORTAL</span>
                  <h1>Welcome, {user.name}!</h1>
                  <p>Raise civic concerns and track their progress.</p>
                </div>

                <button
                  className="submit-button create-button"
                  onClick={() => {
                    setShowCreateForm(!showCreateForm);
                    setComplaintError('');
                  }}
                >
                  {showCreateForm ? 'Cancel' : '+ New complaint'}
                </button>
              </div>

              {message && (
                <div className="success-message">{message}</div>
              )}

              {complaintError && (
                <div className="error-message">{complaintError}</div>
              )}

              {showCreateForm && (
                <div className="content-card create-form-card">
                  <span className="eyebrow">RAISE YOUR VOICE</span>
                  <h2>Submit a complaint</h2>
                  <p className="muted-text">
                    Provide accurate information so your concern can be tracked.
                  </p>

                  <form onSubmit={handleCreateComplaint}>
                    <div className="field-group">
                      <label htmlFor="title">Complaint title</label>
                      <input
                        id="title"
                        value={complaintForm.title}
                        onChange={(e) => setComplaintForm({
                          ...complaintForm,
                          title: e.target.value,
                        })}
                        placeholder="e.g. Damaged road near main market"
                        minLength={5}
                        maxLength={150}
                        required
                      />
                    </div>

                    <div className="field-group">
                      <label htmlFor="category">Category</label>
                      <select
                        id="category"
                        value={complaintForm.category}
                        onChange={(e) => setComplaintForm({
                          ...complaintForm,
                          category: e.target.value,
                        })}
                        required
                      >
                        <option value="">Select a category</option>
                        <option value="ROADS">Roads</option>
                        <option value="WATER">Water supply</option>
                        <option value="GARBAGE">Garbage management</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>

                    <div className="field-group">
                      <label htmlFor="location">Complaint location</label>
                      <input
                        id="location"
                        value={complaintForm.location}
                        onChange={(e) => setComplaintForm({
                          ...complaintForm,
                          location: e.target.value,
                        })}
                        placeholder="Enter area, street or landmark"
                        maxLength={300}
                        required
                      />
                    </div>

                    <div className="field-group">
                      <label htmlFor="description">Description</label>
                      <textarea
                        id="description"
                        value={complaintForm.description}
                        onChange={(e) => setComplaintForm({
                          ...complaintForm,
                          description: e.target.value,
                        })}
                        placeholder="Describe the issue in detail..."
                        minLength={20}
                        maxLength={5000}
                        rows={5}
                        required
                      />
                      <span className="field-hint">
                        Minimum 20 characters. Maximum 5000 characters.
                      </span>
                    </div>

                    <button
                      className="submit-button action-button"
                      type="submit"
                      disabled={submittingComplaint}
                    >
                      {submittingComplaint ? 'Submitting...' : 'Submit complaint'}
                    </button>
                  </form>
                </div>
              )}

              <div className="section-heading complaints-heading">
                <div>
                  <span className="eyebrow">YOUR RECORDS</span>
                  <h2>My complaints</h2>
                </div>

                <button
                  className="refresh-button"
                  onClick={loadComplaints}
                  disabled={loadingComplaints}
                >
                  ↻ Refresh
                </button>
              </div>

              {loadingComplaints ? (
                <div className="empty-state">
                  <div className="loader"></div>
                  <p>Loading your complaints...</p>
                </div>
              ) : complaintError ? (
                <div className="content-card empty-state">
                  <p>{complaintError}</p>
                  <button className="refresh-button" onClick={loadComplaints}>
                    Try again
                  </button>
                </div>
              ) : complaints.length === 0 ? (
                <div className="content-card empty-state">
                  <div className="empty-icon">+</div>
                  <h3>No complaints yet</h3>
                  <p>
                    You haven't submitted any complaints.
                    Start by raising your first civic concern.
                  </p>
                  <button
                    className="submit-button create-button"
                    onClick={() => setShowCreateForm(true)}
                  >
                    Submit your first complaint
                  </button>
                </div>
              ) : (
                <div className="complaint-list">
                  {complaints.map((complaint) => (
                    <button
                      type="button"
                      className="complaint-card"
                      key={complaint._id}
                      onClick={() => openComplaint(complaint._id)}
                    >
                      <div className="complaint-card-top">
                        <span className={`status-badge status-${complaint.status?.toLowerCase()}`}>
                          {formatStatus(complaint.status)}
                        </span>
                        <span className="complaint-date">
                          {formatDate(complaint.createdAt)}
                        </span>
                      </div>

                      <h3>{complaint.title}</h3>
                      <p>{complaint.description}</p>

                      <div className="complaint-card-bottom">
                        <span>{complaint.category}</span>
                        <span>{complaint.location}</span>
                        <strong>View details →</strong>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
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

          <form onSubmit={handleAuthSubmit}>
            {mode === 'register' && (
              <div className="field-group">
                <label htmlFor="name">Full name</label>
                <input
                  id="name"
                  name="name"
                  value={form.name}
                  onChange={handleAuthChange}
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
                value={form.email}
                onChange={handleAuthChange}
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
                value={form.password}
                onChange={handleAuthChange}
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
            Your account is protected with secure authentication.
          </div>
        </div>
      </section>
    </main>
  );
}

export default App;
