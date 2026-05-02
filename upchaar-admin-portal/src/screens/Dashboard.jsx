import { useState, useEffect } from 'react';
import api from '../services/api';

export default function Dashboard() {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchStats = async () => {
        try {
            const res = await api.get('/admin/dashboard');
            setStats(res.data);
        } catch (err) {
            console.error('Failed to fetch dashboard:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStats();
        const interval = setInterval(fetchStats, 30000); // Refresh every 30s
        return () => clearInterval(interval);
    }, []);

    if (loading) {
        return <div className="flex-1 flex items-center justify-center text-indigo-400">Loading dashboard...</div>;
    }

    const cards = [
        { label: 'Patients Today', value: stats?.patientsToday || 0, icon: '👥', color: 'from-blue-500 to-indigo-600' },
        { label: 'Active Queues', value: stats?.activeQueues || 0, icon: '🔢', color: 'from-emerald-500 to-teal-600' },
        { label: 'Avg Wait', value: `${stats?.avgWait || 0} tokens`, icon: '⏱️', color: 'from-amber-500 to-orange-600' },
        { label: 'Busiest Dept', value: stats?.busiestDept?.name || 'N/A', icon: '📊', color: 'from-rose-500 to-pink-600', sub: stats?.busiestDept?.queueLength ? `${stats.busiestDept.queueLength} in queue` : '' },
    ];

    return (
        <div className="p-6 space-y-6 animate-fade-in">
            <h1 className="text-2xl font-bold">Dashboard</h1>

            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {cards.map((card) => (
                    <div key={card.label} className="bg-[var(--color-surface)] rounded-2xl p-5 border border-white/5 hover:border-white/10 transition">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-2xl">{card.icon}</span>
                            <div className={`w-10 h-1 rounded-full bg-gradient-to-r ${card.color}`} />
                        </div>
                        <p className="text-2xl font-bold">{card.value}</p>
                        <p className="text-sm text-[var(--color-text-muted)]">{card.label}</p>
                        {card.sub && <p className="text-xs text-indigo-400 mt-1">{card.sub}</p>}
                    </div>
                ))}
            </div>

            {/* Department Status Table */}
            <div className="bg-[var(--color-surface)] rounded-2xl border border-white/5 overflow-hidden">
                <div className="px-6 py-4 border-b border-white/5">
                    <h2 className="text-lg font-semibold">Department Status</h2>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-white/5">
                                <th className="text-left px-6 py-3 text-sm text-[var(--color-text-muted)] font-medium">Department</th>
                                <th className="text-left px-6 py-3 text-sm text-[var(--color-text-muted)] font-medium">Queue Length</th>
                                <th className="text-left px-6 py-3 text-sm text-[var(--color-text-muted)] font-medium">Current Token</th>
                                <th className="text-left px-6 py-3 text-sm text-[var(--color-text-muted)] font-medium">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(stats?.departmentStatus || []).map((dept) => (
                                <tr key={dept.departmentId} className="border-b border-white/5 hover:bg-white/2">
                                    <td className="px-6 py-4 font-medium">{dept.name}</td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${dept.queueLength > 5 ? 'bg-red-500/20 text-red-400' :
                                                dept.queueLength > 0 ? 'bg-amber-500/20 text-amber-400' :
                                                    'bg-emerald-500/20 text-emerald-400'
                                            }`}>
                                            {dept.queueLength}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-[var(--color-text-muted)]">{dept.currentToken || '—'}</td>
                                    <td className="px-6 py-4">
                                        <span className={`text-sm ${dept.isPaused ? 'text-amber-400' : 'text-emerald-400'}`}>
                                            {dept.isPaused ? '⏸ Paused' : '● Active'}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
