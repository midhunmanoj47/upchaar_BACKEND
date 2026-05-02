import { BrowserRouter, Routes, Route, Navigate, NavLink, useNavigate } from 'react-router-dom';
import Login from './screens/Login';
import Dashboard from './screens/Dashboard';
import HospitalManagement from './screens/HospitalManagement';
import PatientRegistrationDesk from './screens/PatientRegistrationDesk';
import BloodBankEditor from './screens/BloodBankEditor';
import StaffManagement from './screens/StaffManagement';
import './index.css';

function ProtectedRoute({ children }) {
  const token = localStorage.getItem('admin_token');
  return token ? children : <Navigate to="/" replace />;
}

const NAV_ITEMS = [
  { path: '/dashboard', icon: '📊', label: 'Dashboard' },
  { path: '/hospitals', icon: '🏥', label: 'Hospitals' },
  { path: '/registration', icon: '📝', label: 'Registration' },
  { path: '/blood-bank', icon: '🩸', label: 'Blood Bank' },
  { path: '/staff', icon: '👤', label: 'Staff' },
];

function Layout({ children }) {
  const navigate = useNavigate();
  const staff = JSON.parse(localStorage.getItem('admin_staff') || '{}');

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_staff');
    navigate('/');
  };

  return (
    <div className="min-h-screen flex bg-[var(--color-bg)]">
      {/* Sidebar */}
      <aside className="w-64 bg-[var(--color-surface)] border-r border-white/5 flex flex-col">
        <div className="p-5 border-b border-white/5">
          <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
            UPCHAAR Admin
          </h1>
          <p className="text-xs text-[var(--color-text-muted)] mt-1">{staff.name}</p>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${isActive
                  ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/20'
                  : 'text-[var(--color-text-muted)] hover:bg-white/5 hover:text-white border border-transparent'
                }`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-white/5">
          <button onClick={handleLogout} className="w-full px-4 py-2.5 rounded-xl text-sm text-[var(--color-text-muted)] hover:text-white hover:bg-white/5 transition cursor-pointer text-left">
            🚪 Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>} />
        <Route path="/hospitals" element={<ProtectedRoute><Layout><HospitalManagement /></Layout></ProtectedRoute>} />
        <Route path="/registration" element={<ProtectedRoute><Layout><PatientRegistrationDesk /></Layout></ProtectedRoute>} />
        <Route path="/blood-bank" element={<ProtectedRoute><Layout><BloodBankEditor /></Layout></ProtectedRoute>} />
        <Route path="/staff" element={<ProtectedRoute><Layout><StaffManagement /></Layout></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
