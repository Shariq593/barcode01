import { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import api from '../../utils/apiClient.js';

export default function BarcodeScan() {
  const videoRef = useRef(null);
  const [code, setCode] = useState('');
  const [product, setProduct] = useState(null);
  const [error, setError] = useState(null);
  const [scanner, setScanner] = useState(null);

  useEffect(() => {
    const reader = new BrowserMultiFormatReader();
    setScanner(reader);
    const start = async () => {
      try {
        const devices = await BrowserMultiFormatReader.listVideoInputDevices();
        const deviceId = devices?.[0]?.deviceId;
        if (!deviceId) return;
        await reader.decodeFromVideoDevice(deviceId, videoRef.current, (res, err) => {
          if (res) {
            const v = res.getText();
            setCode(v);
          }
        });
      } catch (e) {
        // camera not available
      }
    };
    start();
    return () => reader.reset();
  }, []);

  const lookup = async (value) => {
    if (!value) return;
    setError(null);
    setProduct(null);
    try {
      const res = await api.get(`/barcodes/scan/${encodeURIComponent(value)}`);
      setProduct(res.data.data.product);
    } catch (e) {
      setError(e?.response?.data?.message || 'Not found');
    }
  };

  useEffect(() => {
    const t = setTimeout(() => lookup(code), 300);
    return () => clearTimeout(t);
  }, [code]);

  return (
    <div className="grid cols-2">
      <div className="card">
        <h3 style={{marginTop:0}}>Scan</h3>
        <video ref={videoRef} style={{width:'100%', borderRadius:12, background:'#0b1220'}} muted playsInline />
        <div style={{height:12}} />
        <input className="input" placeholder="Type or scan barcode" value={code} onChange={e=>setCode(e.target.value)} />
      </div>
      <div className="card">
        <h3 style={{marginTop:0}}>Result</h3>
        {!code && <div className="muted">Point camera at a barcode or type it above.</div>}
        {error && <div className="muted">{error}</div>}
        {product && (
          <div>
            <div><b>{product.productName}</b></div>
            <div className="muted">{product.category}</div>
            <div style={{height:8}} />
            <div>Barcode: <span className="kbd">{product.barcodeNo}</span></div>
            <div>Stock: {product.stockPcs}</div>
            <div>MRP: ₹{Number(product.MRP).toFixed(2)} | Sell: ₹{Number(product.sRate).toFixed(2)}</div>
          </div>
        )}
      </div>
    </div>
  );
}

