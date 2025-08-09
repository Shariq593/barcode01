import { Routes, Route, Navigate, Link } from 'react-router-dom';
import LoginPage from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ProductsList from './pages/products/ProductsList.jsx';
import ProductForm from './pages/products/ProductForm.jsx';
import BarcodeScan from './pages/products/BarcodeScan.jsx';
import InvoicesList from './pages/invoices/InvoicesList.jsx';
import InvoiceCreate from './pages/invoices/InvoiceCreate.jsx';
import LedgersList from './pages/ledgers/LedgersList.jsx';
import LedgerForm from './pages/ledgers/LedgerForm.jsx';
import SyncStatus from './pages/admin/SyncStatus.jsx';
import UsersList from './pages/admin/UsersList.jsx';
import { Protected, useAuth } from './state/AuthContext.jsx';

function Layout({ children }) {
  const { user, logout } = useAuth();
  return (
    <div className="app">
      <nav className="topnav">
        <div className="brand">Vyapar</div>
        {user && (
          <div className="navlinks">
            <Link to="/">Dashboard</Link>
            <Link to="/products">Products</Link>
            <Link to="/scan">Scan</Link>
            <Link to="/invoices">Invoices</Link>
            <Link to="/ledgers">Ledgers</Link>
            {user.role === 'admin' && <Link to="/admin/sync">Sync</Link>}
            {user.role === 'admin' && <Link to="/admin/users">Users</Link>}
            <button className="logout" onClick={logout}>Logout</button>
          </div>
        )}
      </nav>
      <main className="content">{children}</main>
    </div>
  );
}

export default function App() {
  const { isAuthenticated } = useAuth();
  return (
    <Layout>
      <Routes>
        <Route path="/login" element={isAuthenticated ? <Navigate to="/" /> : <LoginPage />} />

        <Route path="/" element={<Protected><Dashboard /></Protected>} />
        <Route path="/products" element={<Protected><ProductsList /></Protected>} />
        <Route path="/products/new" element={<Protected requiredRoles={["admin","cashier"]}><ProductForm /></Protected>} />
        <Route path="/products/:id" element={<Protected requiredRoles={["admin","cashier"]}><ProductForm /></Protected>} />

        <Route path="/scan" element={<Protected><BarcodeScan /></Protected>} />

        <Route path="/invoices" element={<Protected><InvoicesList /></Protected>} />
        <Route path="/invoices/new" element={<Protected requiredRoles={["admin","cashier"]}><InvoiceCreate /></Protected>} />

        <Route path="/ledgers" element={<Protected><LedgersList /></Protected>} />
        <Route path="/ledgers/new" element={<Protected requiredRoles={["admin","cashier"]}><LedgerForm /></Protected>} />

        <Route path="/admin/sync" element={<Protected requiredRoles={["admin"]}><SyncStatus /></Protected>} />
        <Route path="/admin/users" element={<Protected requiredRoles={["admin"]}><UsersList /></Protected>} />

        <Route path="*" element={<Navigate to={isAuthenticated ? '/' : '/login'} />} />
      </Routes>
    </Layout>
  );
}

