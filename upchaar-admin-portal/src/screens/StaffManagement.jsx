import { useState, useEffect } from 'react';
import api from '../services/api';

export default function StaffManagement() {
    const staff = JSON.parse(localStorage.getItem('admin_staff') || '{}');
    const [staffList, setStaffList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ name: '', role: 'doctor', phone: '', password: '' });

    useEffect(() => {
        fetchStaff();
    }, []);

    const fetchStaff = async () => {
        try {
            const res = await api.get('/admin/staff');
            setStaffList(res.data || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = async (e) => {
        e.preventDefault();
        try {
            await api.post('/admin/staff', { ...form, hospitalId: staff.hospitalId });
            setShowForm(false);
            setForm({ name: '', role: 'doctor', phone: '', password: '' });
            fetchStaff();
        } catch (err) {
            alert(err?.error || 'Failed to create staff');
        }
    };

    if (loading) return <div className="flex-1 flex items-center justify-center text-indigo-400">Loading...</div>;

    const inputClass = "w-full px-4 py-2.5 rounded-xl bg-[var(--color-surface-light)] border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm";

    return (
        <div className="p-6 animate-fade-in max-w-3xl">
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold">Staff Management</h1>
                <button onClick={() => setShowForm(!showForm)}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition cursor-pointer">
                    + Add Staff
                </button>
            </div>

            {showForm && (
                <div className="bg-[var(--color-surface)] rounded-2xl border border-white/5 p-6 mb-6 animate-fade-in">
                    <h2 className="text-lg font-semibold mb-4">New Staff Account</h2>
                    <form onSubmit={handleAdd} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className="block text-sm text-[var(--color-text-muted)] mb-1">Name</label><input className={inputClass} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></div>
                            <div>
                                <label className="block text-sm text-[var(--color-text-muted)] mb-1">Role</label>
                                <select className={inputClass} value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                                    <option value="doctor">Doctor</option>
                                    <option value="admin">Admin</option>
                                </select>
                            </div>
                            <div><label className="block text-sm text-[var(--color-text-muted)] mb-1">Phone</label><input type="tel" className={inputClass} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required /></div>
                            <div><label className="block text-sm text-[var(--color-text-muted)] mb-1">Password</label><input type="password" className={inputClass} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required /></div>
                        </div>
                        <button type="submit" className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium cursor-pointer">Create Staff</button>
                    </form>
                </div>
            )}

            <div className="bg-[var(--color-surface)] rounded-2xl border border-white/5 overflow-hidden">
                <table className="w-full">
                    <thead>
                        <tr className="border-b border-white/5">
                            <th className="text-left px-6 py-3 text-sm text-[var(--color-text-muted)] font-medium">Name</th>
                            <th className="text-left px-6 py-3 text-sm text-[var(--color-text-muted)] font-medium">Role</th>
                            <th className="text-left px-6 py-3 text-sm text-[var(--color-text-muted)] font-medium">Phone</th>
                            <th className="text-left px-6 py-3 text-sm text-[var(--color-text-muted)] font-medium">Created</th>
                        </tr>
                    </thead>
                    <tbody>
                        {staffList.map((s) => (
                            <tr key={s.id} className="border-b border-white/5 hover:bg-white/2">
                                <td className="px-6 py-4 font-medium">{s.name}</td>
                                <td className="px-6 py-4">
                                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${s.role === 'admin' ? 'bg-purple-500/20 text-purple-400' : 'bg-teal-500/20 text-teal-400'
                                        }`}>
                                        {s.role}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-[var(--color-text-muted)]">{s.phone}</td>
                                <td className="px-6 py-4 text-sm text-[var(--color-text-muted)]">
                                    {new Date(s.createdAt).toLocaleDateString('en-IN')}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
