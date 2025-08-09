import { useEffect, useState } from 'react';
import api from '../../utils/apiClient.js';

export default function UsersList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/auth/users');
      setItems(res.data.data.users);
    } catch (e) {
      setError(e?.response?.data?.message || 'Failed to load');
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="card">
      <div className="flex between" style={{marginBottom:12}}>
        <h3 style={{margin:0}}>Users</h3>
        <button className="btn secondary" onClick={load}>Refresh</button>
      </div>
      {error && <div className="muted">{error}</div>}
      {loading ? <div className="muted">Loading…</div> : (
        <table className="table">
          <thead>
            <tr>
              <th>Username</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map(u => (
              <tr key={u.id}>
                <td>{u.username}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>{u.isActive ? 'Active' : 'Inactive'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

