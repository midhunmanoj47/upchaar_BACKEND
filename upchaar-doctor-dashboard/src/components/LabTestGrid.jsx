export default function LabTestGrid({ tests, selectedTests, onToggle }) {
    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {tests.map((test) => (
                <button
                    key={test}
                    onClick={() => onToggle(test)}
                    className={`p-2.5 rounded-lg text-sm text-left transition cursor-pointer ${selectedTests.includes(test)
                            ? 'bg-blue-500/20 border border-blue-500/50 text-blue-400'
                            : 'bg-[var(--color-surface-light)] border border-transparent text-[var(--color-text-muted)] hover:border-white/10'
                        }`}
                >
                    {selectedTests.includes(test) ? '☑ ' : '☐ '}{test}
                </button>
            ))}
        </div>
    );
}
