import { useState, useEffect } from 'react';
import api from '../services/api';

const LAB_TESTS = [
    'CBC', 'Blood Sugar (Fasting)', 'Blood Sugar (PP)', 'LFT', 'RFT', 'Lipid Profile',
    'Urine R/E', 'X-Ray Chest', 'X-Ray Other', 'ECG', 'USG Abdomen', 'Thyroid Profile',
    'HbA1c', 'Dengue NS1', 'Malaria Card', 'COVID Antigen',
];

export default function PrescriptionForm({ step, doctor, onClose, onSubmit }) {
    const [pharmacyNeeded, setPharmacyNeeded] = useState(false);
    const [selectedTests, setSelectedTests] = useState([]);
    const [otherTest, setOtherTest] = useState('');
    const [referralDeptId, setReferralDeptId] = useState('');
    const [referralNote, setReferralNote] = useState('');
    const [doctorNotes, setDoctorNotes] = useState('');
    const [departments, setDepartments] = useState([]);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const fetchDepts = async () => {
            try {
                const staff = JSON.parse(localStorage.getItem('staff') || '{}');
                const res = await api.get(`/hospitals/${staff.hospitalId}/departments`);
                // Filter out current department
                setDepartments((res.data || []).filter(d => d.id !== doctor?.departmentId));
            } catch { }
        };
        fetchDepts();
    }, [doctor]);

    const toggleTest = (test) => {
        setSelectedTests(prev =>
            prev.includes(test) ? prev.filter(t => t !== test) : [...prev, test]
        );
    };

    const handleSubmit = async () => {
        setSubmitting(true);
        try {
            const allTests = [...selectedTests];
            if (otherTest.trim()) allTests.push(otherTest.trim());

            // 1. Create prescription
            await api.post('/prescriptions', {
                visit_id: step.visitId,
                journey_step_id: step.id,
                pharmacy_needed: pharmacyNeeded,
                lab_tests: allTests.length > 0 ? allTests : undefined,
                referral_department_id: referralDeptId || undefined,
                doctor_notes: doctorNotes || undefined,
            });

            // 2. Mark queue as done
            await api.post(`/queue/${doctor.departmentId}/done`, {
                journey_step_id: step.id,
            });

            onSubmit();
        } catch (err) {
            console.error('Prescription submit failed:', err);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="bg-[var(--color-surface)] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-fade-in">
                {/* Header */}
                <div className="sticky top-0 bg-[var(--color-surface)] border-b border-white/5 px-6 py-4 flex items-center justify-between z-10">
                    <h2 className="text-xl font-bold">Prescription</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white text-xl cursor-pointer">✕</button>
                </div>

                <div className="p-6 space-y-6">
                    {/* Patient Info */}
                    <div className="bg-[var(--color-surface-light)] rounded-xl p-4 flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-teal-500/20 flex items-center justify-center text-teal-400 font-bold">
                            #{step?.tokenNo}
                        </div>
                        <div>
                            <p className="font-semibold">{step?.visit?.patient?.name || 'Patient'}</p>
                            <p className="text-sm text-[var(--color-text-muted)]">
                                {step?.visit?.patient?.upchaarId} • {step?.visit?.patient?.age || '?'}y • {step?.visit?.patient?.gender || 'N/A'}
                            </p>
                        </div>
                    </div>

                    {/* Section 1: Pharmacy */}
                    <div>
                        <h3 className="text-sm font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-3">
                            Pharmacy
                        </h3>
                        <button
                            onClick={() => setPharmacyNeeded(!pharmacyNeeded)}
                            className={`w-full py-4 rounded-xl font-semibold text-lg transition-all cursor-pointer ${pharmacyNeeded
                                    ? 'bg-teal-500/20 border-2 border-teal-500 text-teal-400'
                                    : 'bg-[var(--color-surface-light)] border-2 border-transparent text-[var(--color-text-muted)]'
                                }`}
                        >
                            {pharmacyNeeded ? '✓ Send to Pharmacy' : 'Send patient to Pharmacy?'}
                        </button>
                    </div>

                    {/* Section 2: Lab Tests */}
                    <div>
                        <h3 className="text-sm font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-3">
                            Lab Tests ({selectedTests.length} selected)
                        </h3>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {LAB_TESTS.map((test) => (
                                <button
                                    key={test}
                                    onClick={() => toggleTest(test)}
                                    className={`p-2.5 rounded-lg text-sm text-left transition cursor-pointer ${selectedTests.includes(test)
                                            ? 'bg-blue-500/20 border border-blue-500/50 text-blue-400'
                                            : 'bg-[var(--color-surface-light)] border border-transparent text-[var(--color-text-muted)] hover:border-white/10'
                                        }`}
                                >
                                    {selectedTests.includes(test) ? '☑ ' : '☐ '}{test}
                                </button>
                            ))}
                        </div>
                        <input
                            type="text"
                            value={otherTest}
                            onChange={(e) => setOtherTest(e.target.value)}
                            placeholder="Other test (type here)"
                            className="w-full mt-2 px-4 py-2.5 rounded-lg bg-[var(--color-surface-light)] border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        />
                    </div>

                    {/* Section 3: Referral */}
                    <div>
                        <h3 className="text-sm font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-3">
                            Referral
                        </h3>
                        <select
                            value={referralDeptId}
                            onChange={(e) => setReferralDeptId(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl bg-[var(--color-surface-light)] border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                        >
                            <option value="">No referral</option>
                            {departments.map((d) => (
                                <option key={d.id} value={d.id}>{d.name}</option>
                            ))}
                        </select>
                        {referralDeptId && (
                            <input
                                type="text"
                                value={referralNote}
                                onChange={(e) => setReferralNote(e.target.value)}
                                placeholder="Short note (optional)"
                                className="w-full mt-2 px-4 py-2.5 rounded-lg bg-[var(--color-surface-light)] border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                            />
                        )}
                    </div>

                    {/* Doctor Notes */}
                    <div>
                        <h3 className="text-sm font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-3">
                            Doctor Notes
                        </h3>
                        <textarea
                            value={doctorNotes}
                            onChange={(e) => setDoctorNotes(e.target.value)}
                            placeholder="Optional notes shown to patient..."
                            rows={3}
                            className="w-full px-4 py-3 rounded-xl bg-[var(--color-surface-light)] border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none text-sm"
                        />
                    </div>

                    {/* Submit */}
                    <button
                        onClick={handleSubmit}
                        disabled={submitting}
                        className="w-full py-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold text-lg transition-all disabled:opacity-50 cursor-pointer"
                    >
                        {submitting ? 'Processing...' : '✓ Done & Send Patient'}
                    </button>
                </div>
            </div>
        </div>
    );
}
