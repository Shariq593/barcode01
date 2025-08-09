import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../utils/apiClient.js';

const initial = {
  category: '', productName: '', size: '', HSNCode: '',
  stockPcs: 0, pcsPerBox: 1, pRate: 0, sRate: 0, MRP: 0,
  articleNo: '', barcodeNo: '', lowStockThreshold: 10,
};

export default function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const res = await api.get(`/products/${id}`);
        setForm({ ...initial, ...res.data.data.product });
      } catch (e) {
        setError(e?.response?.data?.message || 'Failed to load');
      }
    })();
  }, [id]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (id) await api.put(`/products/${id}`, form);
      else await api.post('/products', form);
      navigate('/products');
    } catch (e) {
      setError(e?.response?.data?.message || 'Save failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="card">
      <h3 style={{marginTop:0}}>{id ? 'Edit product' : 'New product'}</h3>
      {error && <div className="card" style={{background:'#180d0d', borderColor:'#7f1d1d', color:'#fecaca'}}>{error}</div>}
      <div className="grid cols-3">
        <div>
          <label>Category</label>
          <input className="input" value={form.category} onChange={e=>setForm({...form, category:e.target.value})} required />
        </div>
        <div>
          <label>Product name</label>
          <input className="input" value={form.productName} onChange={e=>setForm({...form, productName:e.target.value})} required />
        </div>
        <div>
          <label>Size</label>
          <input className="input" value={form.size||''} onChange={e=>setForm({...form, size:e.target.value})} />
        </div>
        <div>
          <label>HSN</label>
          <input className="input" value={form.HSNCode||''} onChange={e=>setForm({...form, HSNCode:e.target.value})} />
        </div>
        <div>
          <label>Stock (pcs)</label>
          <input className="input" type="number" step="0.01" value={form.stockPcs} onChange={e=>setForm({...form, stockPcs:Number(e.target.value)})} required />
        </div>
        <div>
          <label>Pcs per box</label>
          <input className="input" type="number" value={form.pcsPerBox||1} onChange={e=>setForm({...form, pcsPerBox:Number(e.target.value)})} />
        </div>
        <div>
          <label>Purchase rate</label>
          <input className="input" type="number" step="0.01" value={form.pRate} onChange={e=>setForm({...form, pRate:Number(e.target.value)})} required />
        </div>
        <div>
          <label>Selling rate</label>
          <input className="input" type="number" step="0.01" value={form.sRate} onChange={e=>setForm({...form, sRate:Number(e.target.value)})} required />
        </div>
        <div>
          <label>MRP</label>
          <input className="input" type="number" step="0.01" value={form.MRP} onChange={e=>setForm({...form, MRP:Number(e.target.value)})} required />
        </div>
        <div>
          <label>Article no</label>
          <input className="input" value={form.articleNo||''} onChange={e=>setForm({...form, articleNo:e.target.value})} />
        </div>
        <div>
          <label>Barcode</label>
          <input className="input" value={form.barcodeNo||''} onChange={e=>setForm({...form, barcodeNo:e.target.value})} />
        </div>
        <div>
          <label>Low stock threshold</label>
          <input className="input" type="number" value={form.lowStockThreshold||10} onChange={e=>setForm({...form, lowStockThreshold:Number(e.target.value)})} />
        </div>
      </div>
      <div className="flex" style={{marginTop:16}}>
        <button className="btn" disabled={loading}>{loading? 'Saving…':'Save'}</button>
        <button type="button" className="btn secondary" onClick={()=>navigate('/products')}>Cancel</button>
      </div>
    </form>
  );
}

