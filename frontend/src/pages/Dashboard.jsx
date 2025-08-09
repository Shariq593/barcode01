import { useEffect, useState } from 'react';
import api from '../utils/apiClient.js';

export default function Dashboard() {
  const [health, setHealth] = useState(null);
  const [errors, setErrors] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/');
        setErrors(null);
      } catch (e) {
        // ignore, backend may not expose root
      }
      try {
        const res = await fetch('/health');
        const data = await res.json();
        setHealth(data);
      } catch (e) {
        setErrors('Backend is not reachable.');
      }
    })();
  }, []);

  return (
    <div className="grid cols-3">
      <div className="card">
        <h3 style={{marginTop:0}}>System</h3>
        {health ? (
          <div>
            <div><b>Status</b>: {String(health.success)}</div>
            <div><b>Message</b>: {health.message}</div>
            <div><b>Version</b>: {health.version}</div>
            <div><b>Time</b>: {new Date(health.timestamp).toLocaleString()}</div>
          </div>
        ) : (
          <div className="muted">Checking service health…</div>
        )}
        {errors && <div className="muted" style={{marginTop:8}}>{errors}</div>}
      </div>
      <div className="card">
        <h3 style={{marginTop:0}}>Quick actions</h3>
        <div className="flex">
          <a className="btn" href="/scan">Scan barcode</a>
          <a className="btn secondary" href="/invoices/new">New invoice</a>
        </div>
      </div>
      <div className="card">
        <h3 style={{marginTop:0}}>Reports</h3>
        <div className="muted">Sales report, outstanding, etc. are available via Invoices and Ledgers pages.</div>
      </div>
    </div>
  );
}

