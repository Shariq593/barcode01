import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/apiClient.js';
import { useAuth } from '../../state/AuthContext.jsx';

export default function LedgersList() {
  const { user } = useAuth();
  const canEdit = useMemo(() => user?.role === 'admin' || user?.role === 'cashier', [user]);
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await api.get('/ledgers', { params: { page, limit: 20, search, category } });
        setItems(res.data.data.ledgers);
        setTotalPages(res.data.data.pagination.pages);
      } catch (e) { /* noop */ }
      finally { setLoading(false); }
    })();
  }, [page, search, category]);

  return (
    <div className="card">
      <div className="flex between" style={{marginBottom:12}}>
        <div className="flex">
          <input className="input" style={{width:280}} placeholder="Search name/phone/GST" value={search} onChange={e=>setSearch(e.target.value)} />
          <select className="select" value={category} onChange={e=>setCategory(e.target.value)}>
            <option value="">All</option>
            <option value="customer">Customer</option>
            <option value="supplier">Supplier</option>
          </select>
        </div>
        {canEdit && <Link className="btn" to="/ledgers/new">Add ledger</Link>}
      </div>
      {loading ? <div className="muted">Loading…</div> : (
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Category</th>
              <th>Phone</th>
              <th>GST</th>
              <th>Balance</th>
            </tr>
          </thead>
          <tbody>
            {items.map(l => (
              <tr key={l.id}>
                <td>{l.name}</td>
                <td>{l.category}</td>
                <td>{l.phone1 || '-'}</td>
                <td>{l.gstNo || '-'}</td>
                <td>{Number(l.currentBalance).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="flex between" style={{marginTop:12}}>
        <div className="muted">Page {page} / {totalPages}</div>
        <div className="flex">
          <button className="btn secondary" onClick={()=>setPage(Math.max(1, page-1))} disabled={page<=1}>Prev</button>
          <button className="btn secondary" onClick={()=>setPage(Math.min(totalPages, page+1))} disabled={page>=totalPages}>Next</button>
        </div>
      </div>
    </div>
  );
}

