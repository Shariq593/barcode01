import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/apiClient.js';

export default function InvoicesList() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await api.get('/invoices', { params: { page, limit: 20, search } });
        setItems(res.data.data.invoices);
        setTotalPages(res.data.data.pagination.pages);
      } catch (e) {
        // noop
      } finally { setLoading(false); }
    })();
  }, [page, search]);

  return (
    <div className="card">
      <div className="flex between" style={{marginBottom:12}}>
        <input className="input" style={{width:280}} placeholder="Search invoice no" value={search} onChange={e=>setSearch(e.target.value)} />
        <Link className="btn" to="/invoices/new">New invoice</Link>
      </div>
      {loading ? <div className="muted">Loading…</div> : (
        <table className="table">
          <thead>
            <tr>
              <th>No</th>
              <th>Date</th>
              <th>Party</th>
              <th>Total</th>
              <th>Paid</th>
              <th>Balance</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map(inv => (
              <tr key={inv.id}>
                <td>{inv.invoiceNumber}</td>
                <td>{new Date(inv.invoiceDate).toLocaleDateString()}</td>
                <td>{inv.Customer?.name || inv.Supplier?.name || '-'}</td>
                <td>{Number(inv.totalAmount).toFixed(2)}</td>
                <td>{Number(inv.paidAmount).toFixed(2)}</td>
                <td>{Number(inv.balanceAmount).toFixed(2)}</td>
                <td>{inv.status}</td>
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

