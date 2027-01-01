import { useEffect, useState, type FormEvent } from 'react';
import { Shield, UserPlus, X } from 'lucide-react';
import {
  createUserApi,
  fetchUsersApi,
  updateUserApi,
  type AuthUser,
  type UserAccount,
  type UserRole,
} from '../api';

interface UsersViewProps {
  user: AuthUser;
  onToast: (message: string, type?: 'info' | 'error') => void;
}

export function UsersView({ user, onToast }: UsersViewProps) {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('counter');

  const isAdmin = user.role === 'admin';
  const canView = user.role === 'admin' || user.role === 'manager';

  async function loadUsers() {
    if (!canView) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetchUsersApi();
      setUsers(res.users);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault();
    try {
      await createUserApi({ name, email, password, role });
      onToast(`Created ${role} account for ${name}`);
      setName('');
      setEmail('');
      setPassword('');
      setRole('counter');
      setShowAdd(false);
      await loadUsers();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not create user', 'error');
    }
  }

  async function handleRoleChange(u: UserAccount, nextRole: UserRole) {
    try {
      await updateUserApi(u.id, { role: nextRole });
      onToast(`Updated ${u.name}'s role to ${nextRole}`);
      await loadUsers();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to update role', 'error');
    }
  }

  async function handleToggleActive(u: UserAccount) {
    try {
      await updateUserApi(u.id, { is_active: !u.is_active });
      onToast(`${u.name} is now ${u.is_active ? 'deactivated' : 'active'}`);
      await loadUsers();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to update status', 'error');
    }
  }

  if (!canView) {
    return (
      <div className="coming-next-card">
        <Shield size={34} color="#00c4df" />
        <h2>Restricted Access</h2>
        <p>User and role management is available to Admins and Managers. Your current role is {user.role}.</p>
      </div>
    );
  }

  return (
    <>
      <div className="sessions-toolbar">
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Users &amp; Role Permissions</h2>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Manage team access levels (Admin, Manager, Counter, Viewer)
          </p>
        </div>
        {isAdmin && (
          <button type="button" className="btn-primary-glow" onClick={() => setShowAdd(true)}>
            <UserPlus size={16} />
            Add User
          </button>
        )}
      </div>

      <section className="dash-card">
        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading team members...</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="sessions-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.name}</strong>
                      {u.id === user.id && (
                        <span style={{ marginLeft: 8, fontSize: 11, color: 'var(--brand-cyan)' }}>(You)</span>
                      )}
                    </td>
                    <td>{u.email}</td>
                    <td>
                      {isAdmin ? (
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 8,
                            border: '1px solid var(--border-strong)',
                            background: 'var(--bg-surface-elevated)',
                            color: 'var(--text-primary)',
                            fontSize: 12.5,
                            textTransform: 'capitalize',
                          }}
                        >
                          <option value="admin">Admin</option>
                          <option value="manager">Manager</option>
                          <option value="counter">Counter</option>
                          <option value="viewer">Viewer</option>
                        </select>
                      ) : (
                        <span className="status-pill in_progress" style={{ textTransform: 'capitalize' }}>
                          {u.role}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`status-pill ${u.is_active ? 'completed' : 'cancelled'}`}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    {isAdmin && (
                      <td>
                        <button
                          type="button"
                          className="btn-outline-action"
                          disabled={u.id === user.id}
                          onClick={() => handleToggleActive(u)}
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Team Member</h3>
              <button type="button" className="icon-btn" onClick={() => setShowAdd(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreateUser}>
              <div className="field">
                <label>Full Name</label>
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="field">
                <label>Email</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="form-grid">
                <div className="field">
                  <label>Temporary Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Role</label>
                  <select value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
                    <option value="counter">Counter</option>
                    <option value="manager">Manager</option>
                    <option value="viewer">Viewer</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowAdd(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-teal">
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
