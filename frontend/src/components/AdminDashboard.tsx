import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpenCheck,
  Calendar,
  Home,
  LogOut,
  Plus,
  Trash2,
  Users,
  ShieldCheck,
} from 'lucide-react';
import { Logo } from './Logo';
import {
  apiRequest,
  type AdminStats,
  type ApiAppointment,
  type ApiReference,
  type AuthUser,
} from '../lib/api';

interface AdminDashboardProps {
  user: AuthUser;
  onBackToSite: () => void;
  onLogout: () => void;
}

type AdminTab = 'overview' | 'users' | 'appointments' | 'references';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  onBackToSite,
  onLogout,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [appointments, setAppointments] = useState<ApiAppointment[]>([]);
  const [references, setReferences] = useState<ApiReference[]>([]);
  const [error, setError] = useState('');

  // New reference form
  const [refTitle, setRefTitle] = useState('');
  const [refOrg, setRefOrg] = useState('');
  const [refShortOrg, setRefShortOrg] = useState('');
  const [refUrl, setRefUrl] = useState('');
  const [refSummary, setRefSummary] = useState('');

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [sRes, uRes, aRes, rRes] = await Promise.all([
        apiRequest<AdminStats>('/api/admin/stats'),
        apiRequest<AuthUser[]>('/api/admin/users'),
        apiRequest<ApiAppointment[]>('/api/admin/appointments'),
        apiRequest<ApiReference[]>('/api/references'),
      ]);
      setStats(sRes);
      setUsers(uRes);
      setAppointments(aRes);
      setReferences(rRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin data.');
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const toggleUser = async (id: number) => {
    await apiRequest<AuthUser>(`/api/admin/users/${id}/toggle-active`, {
      method: 'PATCH',
    });
    await loadAll();
  };

  const updateApptStatus = async (
    id: number,
    status: 'pending' | 'confirmed' | 'completed' | 'cancelled'
  ) => {
    await apiRequest<ApiAppointment>(`/api/admin/appointments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        admin_note: `Updated by ${user.full_name}`,
      }),
    });
    await loadAll();
  };

  const createRef = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refTitle || !refOrg || !refShortOrg || !refUrl || !refSummary) return;
    await apiRequest<ApiReference>('/api/admin/references', {
      method: 'POST',
      body: JSON.stringify({
        title: refTitle.trim(),
        organization: refOrg.trim(),
        short_org: refShortOrg.trim(),
        url: refUrl.trim(),
        last_verified: new Date().toISOString().slice(0, 10),
        summary: refSummary.trim(),
        category: 'Official Reference',
      }),
    });
    setRefTitle('');
    setRefOrg('');
    setRefShortOrg('');
    setRefUrl('');
    setRefSummary('');
    await loadAll();
  };

  const deleteRef = async (id: number) => {
    await apiRequest<void>(`/api/admin/references/${id}`, { method: 'DELETE' });
    await loadAll();
  };

  const totalRisk =
    (stats?.risk_breakdown.low ?? 0) +
    (stats?.risk_breakdown.medium ?? 0) +
    (stats?.risk_breakdown.high ?? 0);

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar" aria-label="Admin navigation">
        <div className="sidebar-brand">
          <Logo />
          <span className="sidebar-role-badge admin">Admin RBAC</span>
        </div>

        <nav className="sidebar-nav">
          <button
            type="button"
            className={`sidebar-link ${tab === 'overview' ? 'active' : ''}`}
            onClick={() => setTab('overview')}
          >
            <BarChart3 size={18} />
            System Overview
          </button>
          <button
            type="button"
            className={`sidebar-link ${tab === 'users' ? 'active' : ''}`}
            onClick={() => setTab('users')}
          >
            <Users size={18} />
            Manage Users
          </button>
          <button
            type="button"
            className={`sidebar-link ${tab === 'appointments' ? 'active' : ''}`}
            onClick={() => setTab('appointments')}
          >
            <Calendar size={18} />
            Appointments
          </button>
          <button
            type="button"
            className={`sidebar-link ${tab === 'references' ? 'active' : ''}`}
            onClick={() => setTab('references')}
          >
            <BookOpenCheck size={18} />
            Health References
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user-chip">
            <div className="sidebar-user-name">{user.full_name}</div>
            <div className="sidebar-user-email">{user.email}</div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm btn-block" onClick={onBackToSite}>
            <Home size={15} />
            Landing Page
          </button>
          <button type="button" className="btn btn-ghost btn-sm btn-block" onClick={onLogout}>
            <LogOut size={15} />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <div className="dashboard-topbar">
          <div>
            <h1>SetHealth AI Administration</h1>
            <p>Server-side role-based access control — strictly restricted to administrators</p>
          </div>
          <span className="status-badge-inline live">
            <ShieldCheck size={14} />
            Admin Authenticated
          </span>
        </div>

        {error && (
          <div className="alert-box alert-danger" role="alert">
            <span>{error}</span>
          </div>
        )}

        {tab === 'overview' && stats && (
          <>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-card-label">Registered Users</div>
                <div className="stat-card-value">{stats.total_users}</div>
              </div>
              <div className="stat-card">
                <div className="stat-card-label">Total Assessments</div>
                <div className="stat-card-value">{stats.total_assessments}</div>
              </div>
              <div className="stat-card">
                <div className="stat-card-label">Pending Appointments</div>
                <div className="stat-card-value">{stats.pending_appointments}</div>
                <div className="stat-card-sub">of {stats.total_appointments} total</div>
              </div>
              <div className="stat-card">
                <div className="stat-card-label">AI Conversations</div>
                <div className="stat-card-value">{stats.total_conversations}</div>
              </div>
            </div>

            <div className="panel-card">
              <div className="panel-card-header">
                <h2>Estimated Risk Distribution</h2>
              </div>
              {(['low', 'medium', 'high'] as const).map((tier) => {
                const count = stats.risk_breakdown[tier];
                const pct = totalRisk > 0 ? Math.round((count / totalRisk) * 100) : 0;
                return (
                  <div key={tier} className="risk-bar-row">
                    <span style={{ width: 72, textTransform: 'capitalize', fontWeight: 600 }}>
                      {tier}
                    </span>
                    <div className="risk-bar-track">
                      <div
                        className={`risk-bar-fill ${tier}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span style={{ width: 84, textAlign: 'right', color: '#486581' }}>
                      {count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {tab === 'users' && (
          <div className="panel-card">
            <div className="panel-card-header">
              <h2>Registered Accounts ({users.length})</h2>
            </div>
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td><strong>{u.full_name}</strong></td>
                      <td>{u.email}</td>
                      <td>
                        <span className={`phase-tag ${u.role === 'admin' ? 'ready' : ''}`}>
                          {u.role}
                        </span>
                      </td>
                      <td>{u.is_active ? 'Active' : 'Disabled'}</td>
                      <td>
                        {u.id !== user.id && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => void toggleUser(u.id)}
                          >
                            {u.is_active ? 'Deactivate' : 'Reactivate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'appointments' && (
          <div className="panel-card">
            <div className="panel-card-header">
              <h2>Appointment Requests ({appointments.length})</h2>
              <span className="demo-pill">Demo Doctor Workflow</span>
            </div>
            {appointments.length === 0 ? (
              <p style={{ color: '#627d98' }}>No appointment requests submitted yet.</p>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Doctor</th>
                      <th>Slot</th>
                      <th>Status</th>
                      <th>Update</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((a) => (
                      <tr key={a.id}>
                        <td>
                          <strong>{a.user_name}</strong>
                          <div style={{ fontSize: '0.78rem', color: '#627d98' }}>
                            {a.user_email}
                          </div>
                        </td>
                        <td>{a.doctor_name}</td>
                        <td>
                          {a.preferred_date} · {a.preferred_time}
                        </td>
                        <td>
                          <span
                            className={`risk-badge ${
                              a.status === 'confirmed' || a.status === 'completed'
                                ? 'low'
                                : a.status === 'cancelled'
                                ? 'high'
                                : 'medium'
                            }`}
                          >
                            {a.status}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => void updateApptStatus(a.id, 'confirmed')}
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => void updateApptStatus(a.id, 'cancelled')}
                            >
                              Cancel
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'references' && (
          <>
            <div className="panel-card">
              <div className="panel-card-header">
                <h2>Add Verified Official Source</h2>
              </div>
              <form onSubmit={createRef}>
                <div className="form-row-3">
                  <div className="form-group">
                    <label className="form-label">Title</label>
                    <input
                      className="form-input"
                      value={refTitle}
                      onChange={(e) => setRefTitle(e.target.value)}
                      placeholder="Resource title"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Organization</label>
                    <input
                      className="form-input"
                      value={refOrg}
                      onChange={(e) => setRefOrg(e.target.value)}
                      placeholder="Full official name"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Short Code</label>
                    <input
                      className="form-input"
                      value={refShortOrg}
                      onChange={(e) => setRefShortOrg(e.target.value)}
                      placeholder="WHO / ICMR / MoHFW"
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Official URL</label>
                  <input
                    className="form-input"
                    value={refUrl}
                    onChange={(e) => setRefUrl(e.target.value)}
                    placeholder="https://www.who.int/..."
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Explanation Summary</label>
                  <textarea
                    className="form-textarea"
                    style={{ minHeight: 74 }}
                    value={refSummary}
                    onChange={(e) => setRefSummary(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm">
                  <Plus size={15} />
                  Add Reference
                </button>
              </form>
            </div>

            <div className="panel-card">
              <div className="panel-card-header">
                <h3>Active Health References ({references.length})</h3>
              </div>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Org</th>
                      <th>Title</th>
                      <th>URL</th>
                      <th>Verified</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {references.map((r) => (
                      <tr key={r.id}>
                        <td><strong>{r.short_org}</strong></td>
                        <td>{r.title}</td>
                        <td>
                          <a
                            href={r.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#1677d2' }}
                          >
                            {r.url}
                          </a>
                        </td>
                        <td>{r.last_verified}</td>
                        <td>
                          <button
                            type="button"
                            className="conv-delete-btn"
                            aria-label="Delete reference"
                            onClick={() => void deleteRef(r.id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};
