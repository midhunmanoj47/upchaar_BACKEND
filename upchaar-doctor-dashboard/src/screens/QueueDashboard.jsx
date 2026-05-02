import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { connectSocket, getSocket, disconnectSocket } from '../services/socket';
import PatientRow from '../components/PatientRow';
import TokenDisplay from '../components/TokenDisplay';
import PrescriptionForm from './PrescriptionForm';

export default function QueueDashboard() {
    const [staff, setStaff] = useState(null);
    const [doctor, setDoctor] = useState(null);
    const [queue, setQueue] = useState([]);
    const [currentToken, setCurrentToken] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [isAvailable, setIsAvailable] = useState(false);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [showPrescription, setShowPrescription] = useState(false);
    const [currentStep, setCurrentStep] = useState(null);
    const [loading, setLoading] = useState(true);
    const [confirmAction, setConfirmAction] = useState(null);
    const navigate = useNavigate();

    const staffData = JSON.parse(localStorage.getItem('staff') || '{}');

    const fetchQueue = useCallback(async () => {
        if (!staffData.doctorId) return;
        try {
            const res = await api.get(`/doctors/${staffData.doctorId}/queue`);
            setQueue(res.data || []);
            if (res.data?.length > 0) {
                const inProgress = res.data.find(s => s.status === 'in_progress');
                setCurrentToken(inProgress?.tokenNo || res.data[0]?.tokenNo || 0);
                setCurrentStep(inProgress || res.data[0]);
            }
        } catch (err) {
            console.error('Failed to fetch queue:', err);
        }
    }, [staffData.doctorId]);

    useEffect(() => {
        const staff = JSON.parse(localStorage.getItem('staff') || '{}');
        if (!staff.id) { navigate('/'); return; }
        setStaff(staff);

        const init = async () => {
            try {
                // Get doctor info
                if (staff.doctorId) {
                    const docRes = await api.get(`/doctors?hospital_id=${staff.hospitalId}`);
                    const doc = docRes.data?.find(d => d.id === staff.doctorId);
                    if (doc) {
                        setDoctor(doc);
                        setIsAvailable(doc.isAvailable);
                    }
                }
                await fetchQueue();
            } catch (err) {
                console.error('Init error:', err);
            } finally {
                setLoading(false);
            }
        };

        init();

        // Socket setup
        const socket = connectSocket();
        if (staff.doctorId) {
            // We'll join after getting dept info
            setTimeout(() => {
                const doc = JSON.parse(localStorage.getItem('doctor') || '{}');
                if (doc.departmentId) {
                    socket.emit('join:department', { departmentId: doc.departmentId });
                }
            }, 1000);
        }

        return () => disconnectSocket();
    }, [navigate, fetchQueue]);

    // Listen for socket events
    useEffect(() => {
        const socket = getSocket();
        if (!socket) return;

        const handleTokenUpdate = (data) => {
            setCurrentToken(data.currentToken);
            fetchQueue();
        };

        socket.on('queue:token_update', handleTokenUpdate);
        socket.on('queue:paused', () => setIsPaused(true));
        socket.on('queue:resumed', () => setIsPaused(false));

        return () => {
            socket.off('queue:token_update', handleTokenUpdate);
            socket.off('queue:paused');
            socket.off('queue:resumed');
        };
    }, [fetchQueue]);

    // Store doctor info for socket room
    useEffect(() => {
        if (doctor) {
            localStorage.setItem('doctor', JSON.stringify(doctor));
            const socket = getSocket();
            if (socket) {
                socket.emit('join:department', { departmentId: doctor.departmentId });
            }
        }
    }, [doctor]);

    const toggleAvailability = async () => {
        if (!doctor) return;
        try {
            const res = await api.patch(`/doctors/${doctor.id}/availability`, { is_available: !isAvailable });
            setIsAvailable(res.data.isAvailable);
        } catch (err) {
            console.error('Toggle failed:', err);
        }
    };

    const handleDone = (step) => {
        setCurrentStep(step || queue[0]);
        setShowPrescription(true);
    };

    const handleDoneNoPrescription = async () => {
        const step = currentStep || queue[0];
        if (!step || !doctor) return;
        try {
            await api.post(`/queue/${doctor.departmentId}/done`, { journey_step_id: step.id });
            setConfirmAction(null);
            fetchQueue();
        } catch (err) {
            console.error('Done failed:', err);
        }
    };

    const handleSkip = async () => {
        const step = queue[0];
        if (!step || !doctor) return;
        try {
            await api.post(`/queue/${doctor.departmentId}/skip`, { token_no: step.tokenNo });
            fetchQueue();
        } catch (err) {
            console.error('Skip failed:', err);
        }
    };

    const handlePause = async () => {
        if (!doctor) return;
        try {
            if (isPaused) {
                await api.post(`/queue/${doctor.departmentId}/resume`);
            } else {
                await api.post(`/queue/${doctor.departmentId}/pause`);
            }
            setIsPaused(!isPaused);
        } catch (err) {
            console.error('Pause/resume failed:', err);
        }
    };

    const handleCallNext = () => {
        setCurrentStep(queue[0]);
        setConfirmAction('callNext');
    };

    const handlePrescriptionSubmit = async () => {
        setShowPrescription(false);
        fetchQueue();
    };

    const handleLogout = () => {
        localStorage.clear();
        navigate('/');
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)]">
                <div className="text-teal-400 text-xl">Loading...</div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[var(--color-bg)] flex flex-col">
            {/* Header */}
            <header className="bg-[var(--color-surface)] border-b border-white/5 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <span className="text-xl">🏥</span>
                    <div>
                        <h1 className="text-lg font-bold text-teal-400">UPCHAAR</h1>
                        <p className="text-xs text-[var(--color-text-muted)]">{staff?.name || 'Doctor'}</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={toggleAvailability}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${isAvailable
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            }`}
                    >
                        {isAvailable ? '● Available' : '● On Break'}
                    </button>
                    <button onClick={handleLogout} className="text-[var(--color-text-muted)] hover:text-white text-sm">
                        Logout
                    </button>
                </div>
            </header>

            {/* Main Content */}
            <div className="flex-1 flex flex-col lg:flex-row gap-0">
                {/* Left Panel — Current Token + Actions */}
                <div className="lg:w-[400px] xl:w-[440px] p-6 flex flex-col gap-6 border-r border-white/5">
                    <TokenDisplay token={currentToken} isPaused={isPaused} queueLength={queue.length} />

                    {/* Action Buttons */}
                    <div className="flex flex-col gap-3">
                        <button
                            onClick={handleCallNext}
                            disabled={queue.length === 0 || isPaused}
                            className="w-full py-4 rounded-xl bg-gradient-to-r from-teal-600 to-teal-500 hover:from-teal-500 hover:to-teal-400 text-white font-bold text-lg transition-all disabled:opacity-30 cursor-pointer"
                        >
                            📢 Call Next
                        </button>
                        <div className="flex gap-3">
                            <button
                                onClick={() => handleDone(queue[0])}
                                disabled={queue.length === 0}
                                className="flex-1 py-3 rounded-xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 font-semibold hover:bg-emerald-600/30 transition disabled:opacity-30 cursor-pointer"
                            >
                                ✓ Mark Done
                            </button>
                            <button
                                onClick={handleSkip}
                                disabled={queue.length === 0}
                                className="flex-1 py-3 rounded-xl bg-amber-600/20 border border-amber-500/30 text-amber-400 font-semibold hover:bg-amber-600/30 transition disabled:opacity-30 cursor-pointer"
                            >
                                ⏭ Skip
                            </button>
                        </div>
                        <button
                            onClick={handlePause}
                            className={`w-full py-3 rounded-xl font-semibold transition cursor-pointer ${isPaused
                                    ? 'bg-blue-600/20 border border-blue-500/30 text-blue-400 hover:bg-blue-600/30'
                                    : 'bg-red-600/20 border border-red-500/30 text-red-400 hover:bg-red-600/30'
                                }`}
                        >
                            {isPaused ? '▶ Resume Queue' : '⏸ Pause Queue'}
                        </button>
                    </div>

                    {/* Schedule link */}
                    <button
                        onClick={() => navigate('/schedule')}
                        className="mt-auto py-3 rounded-xl bg-[var(--color-surface-light)] text-[var(--color-text-muted)] hover:text-white transition cursor-pointer"
                    >
                        📅 Manage Schedule
                    </button>
                </div>

                {/* Right Panel — Queue List */}
                <div className="flex-1 p-6 overflow-auto">
                    <h2 className="text-lg font-semibold mb-4 text-[var(--color-text-muted)]">
                        Waiting Queue ({queue.length} patients)
                    </h2>

                    {queue.length === 0 ? (
                        <div className="text-center py-20 text-[var(--color-text-muted)]">
                            <p className="text-5xl mb-4">🪑</p>
                            <p className="text-lg">No patients in queue</p>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-2">
                            {queue.map((step, idx) => (
                                <PatientRow
                                    key={step.id}
                                    step={step}
                                    isFirst={idx === 0}
                                    onClick={() => setSelectedPatient(step)}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Patient Slide-over */}
            {selectedPatient && (
                <div className="fixed inset-0 z-40 flex justify-end" onClick={() => setSelectedPatient(null)}>
                    <div className="absolute inset-0 bg-black/50" />
                    <div
                        className="relative w-full max-w-md bg-[var(--color-surface)] h-full overflow-y-auto animate-slide-in p-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button onClick={() => setSelectedPatient(null)} className="absolute top-4 right-4 text-gray-400 hover:text-white text-xl cursor-pointer">
                            ✕
                        </button>
                        <h3 className="text-xl font-bold mb-4">Patient Details</h3>
                        <div className="space-y-3">
                            <div className="bg-[var(--color-surface-light)] rounded-xl p-4">
                                <p className="text-sm text-[var(--color-text-muted)]">Name</p>
                                <p className="font-semibold">{selectedPatient.visit?.patient?.name || 'N/A'}</p>
                            </div>
                            <div className="bg-[var(--color-surface-light)] rounded-xl p-4">
                                <p className="text-sm text-[var(--color-text-muted)]">UPCHAAR ID</p>
                                <p className="font-mono text-teal-400">{selectedPatient.visit?.patient?.upchaarId || 'N/A'}</p>
                            </div>
                            <div className="flex gap-3">
                                <div className="flex-1 bg-[var(--color-surface-light)] rounded-xl p-4">
                                    <p className="text-sm text-[var(--color-text-muted)]">Age</p>
                                    <p className="font-semibold">{selectedPatient.visit?.patient?.age || 'N/A'}</p>
                                </div>
                                <div className="flex-1 bg-[var(--color-surface-light)] rounded-xl p-4">
                                    <p className="text-sm text-[var(--color-text-muted)]">Gender</p>
                                    <p className="font-semibold">{selectedPatient.visit?.patient?.gender || 'N/A'}</p>
                                </div>
                            </div>
                            <div className="bg-[var(--color-surface-light)] rounded-xl p-4">
                                <p className="text-sm text-[var(--color-text-muted)]">Token</p>
                                <p className="text-2xl font-bold text-teal-400">#{selectedPatient.tokenNo}</p>
                            </div>
                            <div className="bg-[var(--color-surface-light)] rounded-xl p-4">
                                <p className="text-sm text-[var(--color-text-muted)]">Status</p>
                                <p className="font-semibold capitalize">{selectedPatient.status?.replace('_', ' ')}</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Confirm Dialog */}
            {confirmAction && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
                    <div className="bg-[var(--color-surface)] rounded-2xl p-6 max-w-sm w-full mx-4 animate-fade-in">
                        <h3 className="text-lg font-bold mb-2">Mark as Done?</h3>
                        <p className="text-[var(--color-text-muted)] text-sm mb-6">
                            Mark as Done with no prescription? The patient will not be sent to pharmacy or lab.
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setConfirmAction(null)}
                                className="flex-1 py-2 rounded-xl bg-[var(--color-surface-light)] text-[var(--color-text-muted)] cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleDoneNoPrescription}
                                className="flex-1 py-2 rounded-xl bg-amber-600 text-white font-semibold cursor-pointer"
                            >
                                Yes, No Prescription
                            </button>
                            <button
                                onClick={() => { setConfirmAction(null); handleDone(queue[0]); }}
                                className="flex-1 py-2 rounded-xl bg-teal-600 text-white font-semibold cursor-pointer"
                            >
                                Write Prescription
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Prescription Modal */}
            {showPrescription && (
                <PrescriptionForm
                    step={currentStep}
                    doctor={doctor}
                    onClose={() => setShowPrescription(false)}
                    onSubmit={handlePrescriptionSubmit}
                />
            )}
        </div>
    );
}
