import { useEffect, useMemo, useState } from 'react';
import api from '../../utils/apiClient.js';

export default function InvoiceCreate() {
  const [type, setType] = useState('sale');
  const [partyOptions, setPartyOptions] = useState([]);
  const [partyId, setPartyId] = useState('');
  const [items, setItems] = useState([]);
  const [scan, setScan] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // Load parties
  useEffect(() => {
    (async () => {
      try {
        const url = type === 'sale' ? '/ledgers/customers' : '/ledgers/suppliers';
        const res = await api.get(url);
        const arr = type === 'sale' ? res.data.data.customers : res.data.data.suppliers;
        setPartyOptions(arr);
      } catch (e) {
        // noop
      }
    })();
  }, [type]);

  const addByBarcode = async () => {
    if (!scan) return;
    try {
      const res = await api.get(`/barcodes/scan/${encodeURIComponent(scan)}`);
      const p = res.data.data.product;
      setItems(prev => {
        const idx = prev.findIndex(x => x.productId === p.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
          return copy;
        }
        return [...prev, { productId: p.id, name: p.productName, unitPrice: Number(p.sRate), quantity: 1, discountPercentage: 0 }];
      });
      setScan('');
    } catch (e) {
      setError(e?.response?.data?.message || 'Product not found');
    }
  };

  const totals = useMemo(() => {
    const subtotal = items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
    const discount = items.reduce((s, it) => s + (it.unitPrice * it.quantity * (it.discountPercentage||0))/100, 0);
    const taxable = subtotal - discount;
    const cgst = taxable * 0.09; // 9% of 18%
    const sgst = taxable * 0.09;
    const total = taxable + cgst + sgst;
    return { subtotal, discount, cgst, sgst, total };
  }, [items]);

  const submit = async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = {
        type,
        customerId: type==='sale' ? partyId : undefined,
        supplierId: type!=='sale' ? partyId : undefined,
        items: items.map(i => ({ productId: i.productId, quantity: i.quantity, unitPrice: i.unitPrice, discountPercentage: i.discountPercentage }))
      };
      const res = await api.post('/invoices', payload);
      window.location.href = '/invoices';
    } catch (e) {
      setError(e?.response?.data?.message || 'Failed to create invoice');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid cols-2">
      <div className="card">
        <h3 style={{marginTop:0}}>New invoice</h3>
        {error && <div className="card" style={{background:'#180d0d', borderColor:'#7f1d1d', color:'#fecaca'}}>{error}</div>}
        <div className="grid cols-3">
          <div>
            <label>Type</label>
            <select className="select" value={type} onChange={e=>{setType(e.target.value); setPartyId('');}}>
              <option value="sale">Sale</option>
              <option value="return">Return</option>
              <option value="purchase">Purchase</option>
            </select>
          </div>
          <div>
            <label>{type==='sale' ? 'Customer' : 'Supplier'}</label>
            <select className="select" value={partyId} onChange={e=>setPartyId(e.target.value)}>
              <option value="">Walk-in</option>
              {partyOptions.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label>Scan barcode</label>
            <div className="flex">
              <input className="input" value={scan} onChange={e=>setScan(e.target.value)} onKeyDown={e=>{ if (e.key==='Enter') { e.preventDefault(); addByBarcode(); } }} placeholder="Scan or type and press Enter" />
              <button type="button" className="btn secondary" onClick={addByBarcode}>Add</button>
            </div>
          </div>
        </div>
        <table className="table" style={{marginTop:12}}>
          <thead>
            <tr>
              <th>Item</th>
              <th style={{width:100}}>Qty</th>
              <th style={{width:140}}>Price</th>
              <th style={{width:140}}>Disc %</th>
              <th style={{width:140}}>Amount</th>
              <th style={{width:60}} />
            </tr>
          </thead>
          <tbody>
            {items.map((it, idx) => (
              <tr key={it.productId}>
                <td>{it.name}</td>
                <td><input className="input" type="number" value={it.quantity} onChange={e=>{
                  const v = Number(e.target.value); const copy = [...items]; copy[idx] = { ...it, quantity: v }; setItems(copy);
                }} /></td>
                <td><input className="input" type="number" step="0.01" value={it.unitPrice} onChange={e=>{
                  const v = Number(e.target.value); const copy = [...items]; copy[idx] = { ...it, unitPrice: v }; setItems(copy);
                }} /></td>
                <td><input className="input" type="number" step="0.01" value={it.discountPercentage||0} onChange={e=>{
                  const v = Number(e.target.value); const copy = [...items]; copy[idx] = { ...it, discountPercentage: v }; setItems(copy);
                }} /></td>
                <td>{(it.unitPrice * it.quantity * (1 - (it.discountPercentage||0)/100)).toFixed(2)}</td>
                <td><button className="btn danger" onClick={()=>setItems(items.filter(x=>x.productId!==it.productId))}>X</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card">
        <h3 style={{marginTop:0}}>Summary</h3>
        <div className="muted">Subtotal: ₹{totals.subtotal.toFixed(2)}</div>
        <div className="muted">Discount: -₹{totals.discount.toFixed(2)}</div>
        <div className="muted">CGST: ₹{totals.cgst.toFixed(2)}</div>
        <div className="muted">SGST: ₹{totals.sgst.toFixed(2)}</div>
        <div style={{height:8}} />
        <div><b>Total: ₹{totals.total.toFixed(2)}</b></div>
        <div style={{height:16}} />
        <button className="btn" disabled={loading || items.length===0} onClick={submit}>{loading? 'Creating…':'Create invoice'}</button>
      </div>
    </div>
  );
}

