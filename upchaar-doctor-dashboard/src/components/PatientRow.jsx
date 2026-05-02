export default function PatientRow({ step, isFirst, onClick }) {
    const patient = step.visit?.patient;
    const waitMins = step.queueJoinedAt
        ? Math.round((Date.now() - new Date(step.queueJoinedAt).getTime()) / 60000)
        : '?';

    return (
        <button
            onClick={onClick}
            className={`w-full text-left flex items-center gap-4 p-4 rounded-xl transition cursor-pointer ${isFirst
                    ? 'bg-teal-500/10 border border-teal-500/30'
                    : 'bg-[var(--color-surface)] border border-white/5 hover:border-white/10'
                }`}
        >
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg ${isFirst ? 'bg-teal-500 text-white' : 'bg-[var(--color-surface-light)] text-teal-400'
                }`}>
                {step.tokenNo}
            </div>
            <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{patient?.name || 'Unknown'}</p>
                <p className="text-sm text-[var(--color-text-muted)]">
                    {patient?.upchaarId || ''} • {patient?.age ? `${patient.age}y` : ''} {patient?.gender || ''}
                </p>
            </div>
            <div className="text-right">
                <p className="text-sm text-[var(--color-text-muted)]">{waitMins} min</p>
                <p className={`text-xs font-medium capitalize ${step.status === 'in_progress' ? 'text-teal-400' : 'text-[var(--color-text-muted)]'
                    }`}>
                    {step.status?.replace('_', ' ')}
                </p>
            </div>
        </button>
    );
}
