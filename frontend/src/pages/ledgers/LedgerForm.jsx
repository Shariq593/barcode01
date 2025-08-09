import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/apiClient.js';

const initial = {
  name: '', category: 'customer', openingBalance: 0,
  address: '', state: '', pincode: '', phone1: '', phone2: '', aadhar: '', pan: '', gstNo: '', email: ''
};

export default function LedgerForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post('/ledgers', form);
      navigate('/ledgers');
    } catch (e) {
      setError(e?.response?.data?.message || 'Save failed');
    } finally { setLoading(false); }
  };

  return (
    <form className="card" onSubmit={onSubmit}>
      <h3 style={{marginTop:0}}>New ledger</h3>
      {error && <div className="card" style={{background:'#180d0d', borderColor:'#7f1d1d', color:'#fecaca'}}>{error}</div>}
      <div className="grid cols-3">
        <div>
          <label>Name</label>
          <input className="input" value={form.name} onChange={e=>setForm({...form, name:e.target.value})} required />
        </div>
        <div>
          <label>Category</label>
          <select className="select" value={form.category} onChange={e=>setForm({...form, category:e.target.value})}>
            <option value="customer">Customer</option>
            <option value="supplier">Supplier</option>
          </select>
        </div>
        <div>
          <label>Opening balance</label>
          <input className="input" type="number" step="0.01" value={form.openingBalance} onChange={e=>setForm({...form, openingBalance:Number(e.target.value)})} />
        </div>
        <div>
          <label>Phone</label>
          <input className="input" value={form.phone1} onChange={e=>setForm({...form, phone1:e.target.value})} />
        </div>
        <div>
          <label>GST</label>
          <input className="input" value={form.gstNo} onChange={e=>setForm({...form, gstNo:e.target.value})} />
        </div>
        <div>
          <label>Email</label>
          <input className="input" value={form.email} onChange={e=>setForm({...form, email:e.target.value})} />
        </div>
        <div style={{gridColumn:"1 / -1"}}>
          <label>Address</label>
          <textarea className="textarea" rows={3} value={form.address} onChange={e=>setForm({...form, address:e.target.value})} />
        </div>
      </div>
      <div className="flex" style={{marginTop:16}}>
        <button className="btn" disabled={loading}>{loading? 'Saving…':'Save'}</button>
        <button type="button" className="btn secondary" onClick={()=>navigate('/ledgers')}>Cancel</button>
      </div>
    </form>
  );
}

