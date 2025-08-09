import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../state/AuthContext.jsx';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const ok = await login(username, password);
      if (ok) navigate('/');
      else setError('Login failed');
    } catch (err) {
      setError(err?.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="center" style={{minHeight:'60vh'}}>
      <form onSubmit={onSubmit} className="card" style={{width:360}}>
        <h2 style={{marginTop:0}}>Sign in</h2>
        <div style={{height:8}} />
        {error && <div className="card" style={{background:'#180d0d', borderColor:'#7f1d1d', color:'#fecaca'}}>{error}</div>}
        <label>Username or Email</label>
        <input className="input" value={username} onChange={e=>setUsername(e.target.value)} placeholder="admin" />
        <div style={{height:8}} />
        <label>Password</label>
        <input className="input" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••" />
        <div style={{height:16}} />
        <button className="btn" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
        <div className="muted" style={{marginTop:12}}>Default: admin / admin123</div>
      </form>
    </div>
  );
}

