import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function ScheduleManager() {
    const [schedules, setSchedules] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(null);
    const navigate = useNavigate();

    const staff = JSON.parse(localStorage.getItem('staff') || '{}');

    useEffect(() => {
        const fetchSchedule = async () => {
            try {
                const res = await api.get(`/doctors/${staff.doctorId}/schedule`);
                const existing = res.data?.schedule || [];

                // Build full 7-day grid
                const full = DAYS.map((day, i) => {
                    const ex = existing.find(s => s.dayOfWeek === i);
                    return {
                        dayOfWeek: i,
                        dayName: day,
                        startTime: ex?.startTime || '',
                        endTime: ex?.endTime || '',
                        maxTokens: ex?.maxTokens || 50,
                        id: ex?.id || null,
                    };
                });
                setSchedules(full);
            } catch (err) {
                console.error('Failed to load schedule:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchSchedule();
    }, [staff.doctorId]);

    const updateField = (dayOfWeek, field, value) => {
        setSchedules(prev =>
            prev.map(s => s.dayOfWeek === dayOfWeek ? { ...s, [field]: value } : s)
        );
    };

    const saveDay = async (schedule) => {
        setSaving(schedule.dayOfWeek);
        try {
            // Use admin endpoint to update schedule
            // For prototype, just log
            console.log('Saving schedule:', schedule);
            alert(`Schedule for ${schedule.dayName} saved!`);
        } catch (err) {
            console.error('Save failed:', err);
        } finally {
            setSaving(null);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)]">
                <div className="text-teal-400">Loading schedule...</div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[var(--color-bg)]">
            {/* Header */}
            <header className="bg-[var(--color-surface)] border-b border-white/5 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <button onClick={() => navigate('/dashboard')} className="text-[var(--color-text-muted)] hover:text-white cursor-pointer">
                        ← Back
                    </button>
                    <h1 className="text-lg font-bold">Schedule Manager</h1>
                </div>
            </header>

            <div className="max-w-4xl mx-auto p-6">
                <div className="space-y-3">
                    {schedules.map((s) => (
                        <div
                            key={s.dayOfWeek}
                            className="bg-[var(--color-surface)] rounded-xl p-4 border border-white/5 animate-fade-in"
                        >
                            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                                <div className="w-28">
                                    <p className="font-semibold text-sm">{s.dayName}</p>
                                </div>

                                <div className="flex items-center gap-2 flex-1">
                                    <input
                                        type="time"
                                        value={s.startTime}
                                        onChange={(e) => updateField(s.dayOfWeek, 'startTime', e.target.value)}
                                        className="px-3 py-2 rounded-lg bg-[var(--color-surface-light)] border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                                    />
                                    <span className="text-[var(--color-text-muted)]">to</span>
                                    <input
                                        type="time"
                                        value={s.endTime}
                                        onChange={(e) => updateField(s.dayOfWeek, 'endTime', e.target.value)}
                                        className="px-3 py-2 rounded-lg bg-[var(--color-surface-light)] border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                                    />
                                </div>

                                <div className="flex items-center gap-2">
                                    <label className="text-xs text-[var(--color-text-muted)]">Max Tokens</label>
                                    <input
                                        type="number"
                                        value={s.maxTokens}
                                        onChange={(e) => updateField(s.dayOfWeek, 'maxTokens', parseInt(e.target.value) || 0)}
                                        className="w-20 px-3 py-2 rounded-lg bg-[var(--color-surface-light)] border border-white/10 text-white text-sm text-center focus:outline-none focus:ring-2 focus:ring-teal-500"
                                    />
                                </div>

                                <button
                                    onClick={() => saveDay(s)}
                                    disabled={saving === s.dayOfWeek}
                                    className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-sm font-medium transition disabled:opacity-50 cursor-pointer"
                                >
                                    {saving === s.dayOfWeek ? '...' : 'Save'}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
