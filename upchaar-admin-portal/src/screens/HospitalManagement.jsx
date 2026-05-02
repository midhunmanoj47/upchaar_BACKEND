import { useState, useEffect } from 'react';
import api from '../services/api';

const FACILITIES = ['ICU', 'Blood Bank', 'X-Ray', 'OT', 'Pharmacy', 'NICU', 'MRI', 'Dialysis', 'Dental', 'CT Scan'];
const ICON_KEYS = ['general_opd', 'pathology', 'pharmacy', 'cardiology', 'orthopedics', 'ent', 'dermatology', 'pediatrics', 'gynecology', 'neurology', 'ophthalmology'];

export default function HospitalManagement() {
    const staff = JSON.parse(localStorage.getItem('admin_staff') || '{}');
    const [hospital, setHospital] = useState(null);
    const [departments, setDepartments] = useState([]);
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showDeptForm, setShowDeptForm] = useState(false);
    const [showDocForm, setShowDocForm] = useState(false);
    const [deptForm, setDeptForm] = useState({ name: '', nameHindi: '', iconKey: '', block: '', floor: '', roomNo: '', shortDescription: '', navigationNote: '' });
    const [docForm, setDocForm] = useState({ name: '', specialization: '', phone: '', departmentId: '' });

    useEffect(() => {
        const fetch = async () => {
            try {
                const [hospRes, deptRes, docRes] = await Promise.all([
                    api.get(`/hospitals/${staff.hospitalId}`),
                    api.get(`/hospitals/${staff.hospitalId}/departments`),
                    api.get(`/doctors?hospital_id=${staff.hospitalId}`),
                ]);
                setHospital(hospRes.data);
                setDepartments(deptRes.data || []);
                setDoctors(docRes.data || []);
            } catch (err) { console.error(err); }
            finally { setLoading(false); }
        };
        if (staff.hospitalId) fetch();
    }, [staff.hospitalId]);

    const updateHospital = (field, value) => setHospital(prev => ({ ...prev, [field]: value }));

    const toggleFacility = (f) => {
        const current = hospital?.facilities || [];
        updateHospital('facilities', current.includes(f) ? current.filter(x => x !== f) : [...current, f]);
    };

    const saveHospital = async () => {
        setSaving(true);
        try {
            const { id, departments: _d, waitHistory: _w, bloodBank: _b, doctors: _doc, visits: _v, googleMapsUrl: _g, ...data } = hospital;
            await api.patch(`/admin/hospitals/${id}`, data);
            alert('Hospital saved!');
        } catch (err) { alert('Save failed'); }
        finally { setSaving(false); }
    };

    const saveDepartment = async () => {
        try {
            await api.post('/admin/departments', { ...deptForm, hospitalId: staff.hospitalId });
            setShowDeptForm(false);
            setDeptForm({ name: '', nameHindi: '', iconKey: '', block: '', floor: '', roomNo: '', shortDescription: '', navigationNote: '' });
            const res = await api.get(`/hospitals/${staff.hospitalId}/departments`);
            setDepartments(res.data || []);
        } catch (err) { alert('Save failed'); }
    };

    const saveDoctor = async () => {
        try {
            await api.post('/admin/doctors', { ...docForm, hospitalId: staff.hospitalId });
            setShowDocForm(false);
            setDocForm({ name: '', specialization: '', phone: '', departmentId: '' });
            const res = await api.get(`/doctors?hospital_id=${staff.hospitalId}`);
            setDoctors(res.data || []);
        } catch (err) { alert('Save failed'); }
    };

    if (loading) return <div className="flex-1 flex items-center justify-center text-indigo-400">Loading...</div>;

    const inputClass = "w-full px-4 py-2.5 rounded-xl bg-[var(--color-surface-light)] border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm";
    const labelClass = "block text-sm font-medium text-[var(--color-text-muted)] mb-1.5";

    return (
        <div className="p-6 space-y-6 animate-fade-in max-w-5xl">
            <h1 className="text-2xl font-bold">Hospital Management</h1>

            {/* Hospital Form */}
            <div className="bg-[var(--color-surface)] rounded-2xl border border-white/5 p-6 space-y-5">
                <h2 className="text-lg font-semibold mb-2">Hospital Details</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label className={labelClass}>Name</label><input className={inputClass} value={hospital?.name || ''} onChange={e => updateHospital('name', e.target.value)} /></div>
                    <div><label className={labelClass}>Phone</label><input className={inputClass} value={hospital?.phone || ''} onChange={e => updateHospital('phone', e.target.value)} /></div>
                    <div className="md:col-span-2"><label className={labelClass}>Address</label><input className={inputClass} value={hospital?.address || ''} onChange={e => updateHospital('address', e.target.value)} /></div>
                    <div><label className={labelClass}>City</label><input className={inputClass} value={hospital?.city || ''} onChange={e => updateHospital('city', e.target.value)} /></div>
                    <div><label className={labelClass}>State</label><input className={inputClass} value={hospital?.state || ''} onChange={e => updateHospital('state', e.target.value)} /></div>
                    <div><label className={labelClass}>Pincode</label><input className={inputClass} value={hospital?.pincode || ''} onChange={e => updateHospital('pincode', e.target.value)} /></div>
                    <div><label className={labelClass}>Image URL</label><input className={inputClass} value={hospital?.imageUrl || ''} onChange={e => updateHospital('imageUrl', e.target.value)} /></div>
                </div>

                {/* Lat/Lng */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label className={labelClass}>Latitude</label><input type="number" step="0.00000001" className={inputClass} value={hospital?.latitude || ''} onChange={e => updateHospital('latitude', parseFloat(e.target.value))} /></div>
                    <div>
                        <label className={labelClass}>Longitude</label>
                        <input type="number" step="0.00000001" className={inputClass} value={hospital?.longitude || ''} onChange={e => updateHospital('longitude', parseFloat(e.target.value))} />
                        <a href="https://maps.google.com" target="_blank" rel="noreferrer" className="text-xs text-indigo-400 hover:underline mt-1 inline-block">📍 Get from Google Maps</a>
                    </div>
                </div>

                {/* Rating */}
                <div>
                    <label className={labelClass}>Rating: {hospital?.rating || 0}</label>
                    <input type="range" min="0" max="5" step="0.1" value={hospital?.rating || 0} onChange={e => updateHospital('rating', parseFloat(e.target.value))} className="w-full accent-indigo-500" />
                </div>

                {/* Beds */}
                <div className="grid grid-cols-2 gap-4">
                    <div><label className={labelClass}>Beds Total</label><input type="number" className={inputClass} value={hospital?.bedsTotal || 0} onChange={e => updateHospital('bedsTotal', parseInt(e.target.value))} /></div>
                    <div><label className={labelClass}>Beds Available</label><input type="number" className={inputClass} value={hospital?.bedsAvailable || 0} onChange={e => updateHospital('bedsAvailable', parseInt(e.target.value))} /></div>
                </div>

                {/* Facilities */}
                <div>
                    <label className={labelClass}>Facilities</label>
                    <div className="flex flex-wrap gap-2">
                        {FACILITIES.map(f => (
                            <button key={f} onClick={() => toggleFacility(f)}
                                className={`px-3 py-1.5 rounded-full text-sm transition cursor-pointer ${(hospital?.facilities || []).includes(f)
                                    ? 'bg-indigo-500/20 border border-indigo-500/50 text-indigo-400'
                                    : 'bg-[var(--color-surface-light)] border border-transparent text-[var(--color-text-muted)]'
                                    }`}>
                                {f}
                            </button>
                        ))}
                    </div>
                </div>

                <button onClick={saveHospital} disabled={saving}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold transition disabled:opacity-50 cursor-pointer">
                    {saving ? 'Saving...' : 'Save Hospital'}
                </button>
            </div>

            {/* Departments */}
            <div className="bg-[var(--color-surface)] rounded-2xl border border-white/5 p-6">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold">Departments ({departments.length})</h2>
                    <button onClick={() => setShowDeptForm(!showDeptForm)}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition cursor-pointer">
                        + Add Department
                    </button>
                </div>

                {showDeptForm && (
                    <div className="bg-[var(--color-surface-light)] rounded-xl p-4 mb-4 space-y-3 animate-fade-in">
                        <div className="grid grid-cols-2 gap-3">
                            <input className={inputClass} placeholder="Name" value={deptForm.name} onChange={e => setDeptForm({ ...deptForm, name: e.target.value })} />
                            <input className={inputClass} placeholder="Name (Hindi)" value={deptForm.nameHindi} onChange={e => setDeptForm({ ...deptForm, nameHindi: e.target.value })} />
                            <select className={inputClass} value={deptForm.iconKey} onChange={e => setDeptForm({ ...deptForm, iconKey: e.target.value })}>
                                <option value="">Icon Key</option>
                                {ICON_KEYS.map(k => <option key={k} value={k}>{k}</option>)}
                            </select>
                            <input className={inputClass} placeholder="Block" value={deptForm.block} onChange={e => setDeptForm({ ...deptForm, block: e.target.value })} />
                            <input className={inputClass} placeholder="Floor" value={deptForm.floor} onChange={e => setDeptForm({ ...deptForm, floor: e.target.value })} />
                            <input className={inputClass} placeholder="Room No" value={deptForm.roomNo} onChange={e => setDeptForm({ ...deptForm, roomNo: e.target.value })} />
                        </div>
                        <div>
                            <textarea className={inputClass} placeholder="Short description (max 100)" maxLength={100} value={deptForm.shortDescription}
                                onChange={e => setDeptForm({ ...deptForm, shortDescription: e.target.value })} rows={2} />
                            <p className="text-xs text-[var(--color-text-muted)] mt-1">{deptForm.shortDescription.length}/100</p>
                        </div>
                        <div>
                            <textarea className={inputClass} placeholder="Navigation note (max 200)" maxLength={200} value={deptForm.navigationNote}
                                onChange={e => setDeptForm({ ...deptForm, navigationNote: e.target.value })} rows={2} />
                            <p className="text-xs text-[var(--color-text-muted)] mt-1">{deptForm.navigationNote.length}/200</p>
                        </div>
                        <button onClick={saveDepartment} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium cursor-pointer">Save Department</button>
                    </div>
                )}

                <div className="space-y-2">
                    {departments.map(d => (
                        <div key={d.id} className="bg-[var(--color-surface-light)] rounded-xl p-3 flex items-center justify-between">
                            <div>
                                <p className="font-medium">{d.name} {d.nameHindi && <span className="text-[var(--color-text-muted)]">({d.nameHindi})</span>}</p>
                                <p className="text-xs text-[var(--color-text-muted)]">Block {d.block} • {d.floor} • Room {d.roomNo}</p>
                            </div>
                            <span className="text-xs text-indigo-400">{d.iconKey}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Doctors */}
            <div className="bg-[var(--color-surface)] rounded-2xl border border-white/5 p-6">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold">Doctors ({doctors.length})</h2>
                    <button onClick={() => setShowDocForm(!showDocForm)}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition cursor-pointer">
                        + Add Doctor
                    </button>
                </div>

                {showDocForm && (
                    <div className="bg-[var(--color-surface-light)] rounded-xl p-4 mb-4 space-y-3 animate-fade-in">
                        <div className="grid grid-cols-2 gap-3">
                            <input className={inputClass} placeholder="Name" value={docForm.name} onChange={e => setDocForm({ ...docForm, name: e.target.value })} />
                            <input className={inputClass} placeholder="Specialization" value={docForm.specialization} onChange={e => setDocForm({ ...docForm, specialization: e.target.value })} />
                            <input className={inputClass} placeholder="Phone" value={docForm.phone} onChange={e => setDocForm({ ...docForm, phone: e.target.value })} />
                            <select className={inputClass} value={docForm.departmentId} onChange={e => setDocForm({ ...docForm, departmentId: e.target.value })}>
                                <option value="">Assign Department</option>
                                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                            </select>
                        </div>
                        <button onClick={saveDoctor} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium cursor-pointer">Save Doctor</button>
                    </div>
                )}

                <div className="space-y-2">
                    {doctors.map(d => (
                        <div key={d.id} className="bg-[var(--color-surface-light)] rounded-xl p-3 flex items-center justify-between">
                            <div>
                                <p className="font-medium">{d.name}</p>
                                <p className="text-xs text-[var(--color-text-muted)]">{d.specialization} • {d.department?.name || ''}</p>
                            </div>
                            <span className={`text-xs ${d.isAvailable ? 'text-emerald-400' : 'text-[var(--color-text-muted)]'}`}>
                                {d.isAvailable ? '● Available' : '○ Offline'}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
