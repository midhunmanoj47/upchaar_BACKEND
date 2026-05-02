import { useState, useEffect } from 'react';
import api from '../services/api';

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function BloodBankEditor() {
    const staff = JSON.parse(localStorage.getItem('admin_staff') || '{}');
    const [bloodBank, setBloodBank] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(null);
    const [editValue, setEditValue] = useState(0);

    useEffect(() => {
        fetchBloodBank();
    }, []);

    const fetchBloodBank = async () => {
        try {
            const res = await api.get(`/hospitals/${staff.hospitalId}/blood-bank`);
            setBloodBank(res.data || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const saveUnits = async (bloodType) => {
        try {
            await api.patch(`/admin/blood-bank/${staff.hospitalId}`, {
                blood_type: bloodType,
                units_available: editValue,
            });
            setEditing(null);
            fetchBloodBank();
        } catch (err) {
            alert('Save failed');
        }
    };

    const getColorClass = (units) => {
        if (units === 0) return 'text-red-400 bg-red-500/10 border-red-500/30';
        if (units <= 5) return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
    };

    if (loading) return <div className="flex-1 flex items-center justify-center text-indigo-400">Loading...</div>;

    return (
        <div className="p-6 animate-fade-in max-w-3xl">
            <h1 className="text-2xl font-bold mb-6">Blood Bank Editor</h1>

            <div className="bg-[var(--color-surface)] rounded-2xl border border-white/5 overflow-hidden">
                <table className="w-full">
                    <thead>
                        <tr className="border-b border-white/5">
                            <th className="text-left px-6 py-4 text-sm text-[var(--color-text-muted)] font-medium">Blood Type</th>
                            <th className="text-left px-6 py-4 text-sm text-[var(--color-text-muted)] font-medium">Units Available</th>
                            <th className="text-left px-6 py-4 text-sm text-[var(--color-text-muted)] font-medium">Last Updated</th>
                            <th className="text-right px-6 py-4 text-sm text-[var(--color-text-muted)] font-medium">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {BLOOD_TYPES.map((type) => {
                            const record = bloodBank.find(b => b.bloodType === type);
                            const units = record?.unitsAvailable || 0;
                            const isEditing = editing === type;

                            return (
                                <tr key={type} className="border-b border-white/5 hover:bg-white/2">
                                    <td className="px-6 py-4">
                                        <span className="text-lg font-bold">{type}</span>
                                    </td>
                                    <td className="px-6 py-4">
                                        {isEditing ? (
                                            <input
                                                type="number"
                                                value={editValue}
                                                onChange={e => setEditValue(parseInt(e.target.value) || 0)}
                                                className="w-24 px-3 py-2 rounded-lg bg-[var(--color-surface-light)] border border-indigo-500 text-white text-center focus:outline-none"
                                                autoFocus
                                            />
                                        ) : (
                                            <span className={`inline-flex px-3 py-1 rounded-full text-sm font-semibold border ${getColorClass(units)}`}>
                                                {units} units
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-[var(--color-text-muted)]">
                                        {record?.updatedAt ? new Date(record.updatedAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        {isEditing ? (
                                            <div className="flex justify-end gap-2">
                                                <button onClick={() => setEditing(null)} className="px-3 py-1.5 rounded-lg bg-[var(--color-surface-light)] text-[var(--color-text-muted)] text-sm cursor-pointer">Cancel</button>
                                                <button onClick={() => saveUnits(type)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm font-medium cursor-pointer">Save</button>
                                            </div>
                                        ) : (
                                            <button onClick={() => { setEditing(type); setEditValue(units); }}
                                                className="px-3 py-1.5 rounded-lg bg-[var(--color-surface-light)] text-indigo-400 hover:bg-indigo-600/20 text-sm cursor-pointer">
                                                Edit
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Legend */}
            <div className="mt-4 flex gap-4 text-xs text-[var(--color-text-muted)]">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-500" /> 0 units</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-amber-500" /> 1-5 units</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-emerald-500" /> 6+ units</span>
            </div>
        </div>
    );
}
