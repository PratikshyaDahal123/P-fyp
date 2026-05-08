export default function Toggle({ enabled, onChange, size = 'md' }) {
  const sizes = {
    sm: {
      track: 'w-9 h-5',
      thumb: 'w-3.5 h-3.5',
      translateOn: 'translate-x-4',
      translateOff: 'translate-x-0.5',
    },
    md: {
      track: 'w-11 h-6',
      thumb: 'w-4 h-4',
      translateOn: 'translate-x-5',
      translateOff: 'translate-x-1',
    },
    lg: {
      track: 'w-14 h-7',
      thumb: 'w-5 h-5',
      translateOn: 'translate-x-7',
      translateOff: 'translate-x-1',
    },
  }

  const s = sizes[size] || sizes.md

  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={() => onChange(!enabled)}
      className={`
        relative inline-flex items-center shrink-0 cursor-pointer rounded-full 
        border-2 border-transparent transition-colors duration-200 ease-in-out
        focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2
        ${s.track}
        ${enabled ? 'bg-primary' : 'bg-muted'}
      `}
    >
      <span className="sr-only">{enabled ? 'Enabled' : 'Disabled'}</span>
      <span
        aria-hidden="true"
        className={`
          pointer-events-none inline-block rounded-full bg-white shadow-lg 
          ring-0 transition-transform duration-200 ease-in-out
          ${s.thumb}
          ${enabled ? s.translateOn : s.translateOff}
        `}
      />
    </button>
  )
}
