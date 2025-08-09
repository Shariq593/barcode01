import { useEffect, useState } from 'react';
import api from '../../utils/apiClient.js';

export default function SyncStatus() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = async () => {
    try {
      const res = await api.get('/sync/status');
      setData(res.data.data);
      setError(null);
    } catch (e) {
      setError(e?.response?.data?.message || 'Failed to load');
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="card">
      <div className="flex between" style={{marginBottom:12}}>
        <h3 style={{margin:0}}>Sync status</h3>
        <button className="btn secondary" onClick={load}>Refresh</button>
      </div>
      {error && <div className="muted">{error}</div>}
      {!data ? <div className="muted">Loading…</div> : (
        <div>
          <div><b>Node</b>: {data.nodeId}</div>
          <div><b>Enabled</b>: {String(data.isEnabled)}</div>
          <div><b>Interval</b>: {data.syncInterval} ms</div>
          <div style={{height:12}} />
          <table className="table">
            <thead>
              <tr>
                <th>Model</th>
                <th>Count</th>
                <th>Last updated</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(data.modelStats || {}).map(([name, s]) => (
                <tr key={name}>
                  <td>{name}</td>
                  <td>{s.count}</td>
                  <td>{s.lastUpdated ? new Date(s.lastUpdated).toLocaleString() : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

