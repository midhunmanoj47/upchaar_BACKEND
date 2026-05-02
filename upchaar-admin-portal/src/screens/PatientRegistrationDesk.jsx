import { useState, useEffect, useRef } from 'react';
import api from '../services/api';

export default function PatientRegistrationDesk() {
    const staff = JSON.parse(localStorage.getItem('admin_staff') || '{}');
    const [isKiosk, setIsKiosk] = useState(false);
    const [tab, setTab] = useState('register');
    const kioskTimerRef = useRef(null);

    // Register form
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [age, setAge] = useState('');
    const [gender, setGender] = useState('');
    const [registeredPatient, setRegisteredPatient] = useState(null);

    // Search
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResult, setSearchResult] = useState(null);
    const [searchError, setSearchError] = useState('');

    // Token
    const [departments, setDepartments] = useState([]);
    const [selectedDept, setSelectedDept] = useState('');
    const [assignedToken, setAssignedToken] = useState(null);
    const [activePatient, setActivePatient] = useState(null);

    useEffect(() => {
        const fetchDepts = async () => {
            try {
                const res = await api.get(`/hospitals/${staff.hospitalId}/departments`);
                setDepartments(res.data || []);
            } catch { }
        };
        fetchDepts();
    }, [staff.hospitalId]);

    const handleRegister = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/auth/register', { name, phone, age: parseInt(age) || undefined, gender });
            setRegisteredPatient(res.data.patient);
            setActivePatient(res.data.patient);
            setName(''); setPhone(''); setAge(''); setGender('');
        } catch (err) {
            alert(err?.error || 'Registration failed');
        }
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        setSearchError('');
        setSearchResult(null);
        try {
            // Try by phone first — use auth/request-otp to check if phone exists
            // For prototype, just search via /auth/me won't work without token
            // We'll use a simple approach: try to find via OTP flow
            setSearchError('Search functionality requires admin search endpoint. Use phone to look up patient.');
        } catch (err) {
            setSearchError(err?.error || 'Search failed');
        }
    };

    const handleAssignToken = async () => {
        if (!activePatient || !selectedDept) return;
        try {
            // Create visit
            const visitRes = await api.post('/visits', { hospital_id: staff.hospitalId, patient_id: activePatient.id });
            const visitId = visitRes.data.visitId;

            // Add step
            const stepRes = await api.post(`/visits/${visitId}/steps`, { department_id: selectedDept });
            setAssignedToken(stepRes.data);
        } catch (err) {
            alert(err?.error || 'Token assignment failed');
        }
    };

    const handlePrint = () => window.print();

    const handleCopy = (text) => {
        navigator.clipboard.writeText(text);
        alert('Copied to clipboard!');
    };

    // Kiosk mode — hold logo for 3 seconds
    const startKioskTimer = () => {
        kioskTimerRef.current = setTimeout(() => setIsKiosk(false), 3000);
    };
    const clearKioskTimer = () => {
        if (kioskTimerRef.current) clearTimeout(kioskTimerRef.current);
    };

    const inputClass = `w-full px-4 py-3 rounded-xl bg-[var(--color-surface-light)] border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isKiosk ? 'text-lg' : 'text-sm'}`;

    return (
        <div className={`p-6 animate-fade-in ${isKiosk ? 'kiosk-mode' : ''}`}>
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold">Patient Registration Desk</h1>
                <button
                    onClick={() => { if (!isKiosk) { setIsKiosk(true); document.documentElement.requestFullscreen?.(); } }}
                    className="px-4 py-2 rounded-xl bg-[var(--color-surface-light)] text-[var(--color-text-muted)] hover:text-white text-sm transition cursor-pointer"
                >
                    {isKiosk ? '' : '🖥️ Enter Kiosk Mode'}
                </button>
            </div>

            {/* Kiosk exit hint */}
            {isKiosk && (
                <div className="mb-4 text-center">
                    <button onMouseDown={startKioskTimer} onMouseUp={clearKioskTimer} onMouseLeave={clearKioskTimer}
                        onTouchStart={startKioskTimer} onTouchEnd={clearKioskTimer}
                        className="text-indigo-400 text-3xl font-bold cursor-pointer"
                    >
                        🏥 UPCHAAR
                    </button>
                    <p className="text-xs text-[var(--color-text-muted)]">Hold logo for 3 seconds to exit kiosk</p>
                </div>
            )}

            {/* Tabs (hidden in kiosk) */}
            {!isKiosk && (
                <div className="flex gap-2 mb-6">
                    {['register', 'search', 'token'].map(t => (
                        <button key={t} onClick={() => setTab(t)}
                            className={`px-4 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${tab === t ? 'bg-indigo-600 text-white' : 'bg-[var(--color-surface)] text-[var(--color-text-muted)]'
                                }`}>
                            {t === 'register' ? '📝 Register' : t === 'search' ? '🔍 Search' : '🎫 Token'}
                        </button>
                    ))}
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Register New Patient */}
                {(tab === 'register' || isKiosk) && (
                    <div className="bg-[var(--color-surface)] rounded-2xl border border-white/5 p-6">
                        <h2 className="text-lg font-semibold mb-4">Register New Patient</h2>
                        <form onSubmit={handleRegister} className="space-y-4">
                            <div><label className="block text-sm text-[var(--color-text-muted)] mb-1">Full Name*</label><input className={inputClass} value={name} onChange={e => setName(e.target.value)} required /></div>
                            <div><label className="block text-sm text-[var(--color-text-muted)] mb-1">Phone*</label><input type="tel" className={inputClass} value={phone} onChange={e => setPhone(e.target.value)} required /></div>
                            <div><label className="block text-sm text-[var(--color-text-muted)] mb-1">Age</label><input type="number" className={inputClass} value={age} onChange={e => setAge(e.target.value)} /></div>
                            <div>
                                <label className="block text-sm text-[var(--color-text-muted)] mb-2">Gender</label>
                                <div className="flex gap-3">
                                    {['Male', 'Female', 'Other'].map(g => (
                                        <button key={g} type="button" onClick={() => setGender(g)}
                                            className={`flex-1 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${gender === g ? 'bg-indigo-500/20 border border-indigo-500/50 text-indigo-400' : 'bg-[var(--color-surface-light)] text-[var(--color-text-muted)]'
                                                }`}>{g}</button>
                                    ))}
                                </div>
                            </div>
                            <button type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold cursor-pointer">Register Patient</button>
                        </form>

                        {registeredPatient && (
                            <div className="mt-4 p-4 rounded-xl bg-emerald-900/20 border border-emerald-500/30 animate-fade-in">
                                <p className="text-sm text-emerald-400 mb-1">Registration Successful!</p>
                                <p className="text-3xl font-black text-emerald-400 tracking-wider">{registeredPatient.upchaarId}</p>
                                <div className="flex gap-2 mt-3">
                                    <button onClick={() => handleCopy(registeredPatient.upchaarId)} className="px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-400 text-sm cursor-pointer">📋 Copy</button>
                                    <button onClick={handlePrint} className="px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-400 text-sm cursor-pointer">🖨️ Print Slip</button>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Token Assignment */}
                {(tab === 'token' || isKiosk) && (
                    <div className="bg-[var(--color-surface)] rounded-2xl border border-white/5 p-6">
                        <h2 className="text-lg font-semibold mb-4">Token Assignment</h2>

                        {activePatient && (
                            <div className="mb-4 p-3 rounded-xl bg-indigo-900/20 border border-indigo-500/30">
                                <p className="text-sm text-[var(--color-text-muted)]">Patient</p>
                                <p className="font-semibold">{activePatient.name} <span className="text-indigo-400">({activePatient.upchaarId})</span></p>
                            </div>
                        )}

                        <div className="space-y-4">
                            <select className={inputClass} value={selectedDept} onChange={e => setSelectedDept(e.target.value)}>
                                <option value="">Select Department</option>
                                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                            </select>

                            <button onClick={handleAssignToken} disabled={!activePatient || !selectedDept}
                                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-semibold disabled:opacity-30 cursor-pointer">
                                🎫 Assign Token
                            </button>

                            {assignedToken && (
                                <div className="p-6 rounded-xl bg-teal-900/20 border border-teal-500/30 text-center animate-fade-in">
                                    <p className="text-sm text-teal-400 mb-2">Token Assigned!</p>
                                    <p className="text-6xl font-black text-teal-400">{assignedToken.tokenNo}</p>
                                    <p className="text-sm text-[var(--color-text-muted)] mt-2">{assignedToken.department?.name}</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Search */}
                {tab === 'search' && !isKiosk && (
                    <div className="bg-[var(--color-surface)] rounded-2xl border border-white/5 p-6">
                        <h2 className="text-lg font-semibold mb-4">Search Patient</h2>
                        <form onSubmit={handleSearch} className="space-y-4">
                            <input className={inputClass} placeholder="Phone or UPCHAAR ID" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                            <button type="submit" className="w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold cursor-pointer">🔍 Search</button>
                        </form>
                        {searchError && <p className="mt-3 text-sm text-amber-400">{searchError}</p>}
                        {searchResult && (
                            <div className="mt-4 p-4 rounded-xl bg-[var(--color-surface-light)]">
                                <p className="font-semibold">{searchResult.name}</p>
                                <p className="text-sm text-indigo-400">{searchResult.upchaarId}</p>
                                <button onClick={() => { setActivePatient(searchResult); setTab('token'); }}
                                    className="mt-2 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm cursor-pointer">Assign Token →</button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
