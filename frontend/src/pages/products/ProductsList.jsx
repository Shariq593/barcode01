import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/apiClient.js';
import { useAuth } from '../../state/AuthContext.jsx';

export default function ProductsList() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [lowStock, setLowStock] = useState(false);
  const [loading, setLoading] = useState(true);

  const canEdit = useMemo(() => user?.role === 'admin' || user?.role === 'cashier', [user]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await api.get('/products', { params: { page, limit: 20, search, lowStock } });
        setItems(res.data.data.products);
        setTotalPages(res.data.data.pagination.pages);
      } catch (e) {
        // noop
      } finally {
        setLoading(false);
      }
    })();
  }, [page, search, lowStock]);

  return (
    <div className="card">
      <div className="flex between" style={{marginBottom:12}}>
        <div className="flex" style={{alignItems:'center'}}>
          <input className="input" style={{width:280}} placeholder="Search name, barcode, article" value={search} onChange={e=>setSearch(e.target.value)} />
          <label className="flex" style={{alignItems:'center', gap:8}}>
            <input type="checkbox" checked={lowStock} onChange={e=>setLowStock(e.target.checked)} /> Low stock
          </label>
        </div>
        <div className="flex">
          <Link className="btn secondary" to="/scan">Scan</Link>
          {canEdit && <Link className="btn" to="/products/new">Add product</Link>}
        </div>
      </div>
      {loading ? (
        <div className="muted">Loading…</div>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Barcode</th>
              <th>Stock</th>
              <th>MRP</th>
              <th>Sell</th>
              {canEdit && <th />}
            </tr>
          </thead>
          <tbody>
            {items.map(p => (
              <tr key={p.id}>
                <td>{p.productName}</td>
                <td>{p.category}</td>
                <td className="muted">{p.barcodeNo || '-'}</td>
                <td>{p.stockPcs}</td>
                <td>{Number(p.MRP).toFixed(2)}</td>
                <td>{Number(p.sRate).toFixed(2)}</td>
                {canEdit && (
                  <td><Link className="btn secondary" to={`/products/${p.id}`}>Edit</Link></td>
                )}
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

