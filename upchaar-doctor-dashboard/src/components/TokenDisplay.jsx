export default function TokenDisplay({ token, isPaused, queueLength }) {
    return (
        <div className={`relative rounded-2xl p-8 text-center border ${isPaused
                ? 'bg-amber-900/20 border-amber-500/30'
                : 'bg-gradient-to-br from-teal-900/40 to-teal-800/20 border-teal-500/20'
            }`}>
            {isPaused && (
                <div className="absolute top-3 right-3 px-2 py-1 rounded-full bg-amber-500/20 text-amber-400 text-xs font-semibold">
                    PAUSED
                </div>
            )}
            <p className="text-sm text-[var(--color-text-muted)] mb-1">Now Serving</p>
            <p className={`text-7xl font-black tracking-tight ${isPaused ? 'text-amber-400' : 'text-teal-400'} ${!isPaused && token > 0 ? 'animate-pulse-glow' : ''}`}
                style={!isPaused && token > 0 ? { borderRadius: '16px' } : {}}>
                {token > 0 ? token : '—'}
            </p>
            <p className="text-sm text-[var(--color-text-muted)] mt-3">
                {queueLength} patient{queueLength !== 1 ? 's' : ''} waiting
            </p>
        </div>
    );
}
