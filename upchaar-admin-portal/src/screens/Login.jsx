import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function Login() {
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const res = await api.post('/auth/login-staff', { phone, password });
            if (res.data.staff.role !== 'admin') {
                setError('Admin access required');
                return;
            }
            localStorage.setItem('admin_token', res.data.token);
            localStorage.setItem('admin_staff', JSON.stringify(res.data.staff));
            navigate('/dashboard');
        } catch (err) {
            setError(err?.error || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)] p-4">
            <div className="w-full max-w-md animate-fade-in">
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 mb-4">
                        <span className="text-2xl">🛡️</span>
                    </div>
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                        UPCHAAR Admin
                    </h1>
                    <p className="text-[var(--color-text-muted)] mt-1">Hospital Administration Portal</p>
                </div>

                <form onSubmit={handleLogin} className="bg-[var(--color-surface)] rounded-2xl p-8 shadow-2xl border border-white/5">
                    <h2 className="text-xl font-semibold mb-6">Admin Sign In</h2>

                    {error && (
                        <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{error}</div>
                    )}

                    <div className="mb-5">
                        <label className="block text-sm font-medium text-[var(--color-text-muted)] mb-2">Phone Number</label>
                        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9999999999"
                            className="w-full px-4 py-3 rounded-xl bg-[var(--color-surface-light)] border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition" required />
                    </div>

                    <div className="mb-6">
                        <label className="block text-sm font-medium text-[var(--color-text-muted)] mb-2">Password</label>
                        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••"
                            className="w-full px-4 py-3 rounded-xl bg-[var(--color-surface-light)] border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition" required />
                    </div>

                    <button type="submit" disabled={loading}
                        className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold transition-all disabled:opacity-50 cursor-pointer">
                        {loading ? 'Signing in...' : 'Sign In'}
                    </button>

                    <p className="text-xs text-[var(--color-text-muted)] mt-4 text-center">Demo: 9999999999 / admin123</p>
                </form>
            </div>
        </div>
    );
}
