import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Music, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { getSoundSettings, setSoundSettings, subscribeSound } from '../audio/sound';

function Switch({
  on,
  label,
  icon,
  onChange,
}: {
  on: boolean;
  label: string;
  icon: ReactNode;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      className="flex w-full items-center justify-between gap-4 rounded-xl px-3 py-2 text-sm text-parchment/90 hover:bg-white/5"
      onClick={() => onChange(!on)}
    >
      <span className="flex items-center gap-2">
        {icon} {label}
      </span>
      <span
        className={`relative h-5 w-9 rounded-full transition-colors ${on ? 'bg-gold/80' : 'bg-white/15'}`}
      >
        <span
          className={`absolute top-0.5 size-4 rounded-full bg-night transition-all ${on ? 'left-[1.1rem]' : 'left-0.5'}`}
        />
      </span>
    </button>
  );
}

/** The HUD's sound button: a small menu with separate switches for music and effects. */
export function SoundMenu() {
  const settings = useSyncExternalStore(subscribeSound, getSoundSettings);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const silent = !settings.music && !settings.sfx;

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', away);
    window.addEventListener('keydown', esc, true);
    return () => {
      window.removeEventListener('pointerdown', away);
      window.removeEventListener('keydown', esc, true);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        className="glass icon-btn text-parchment/80 hover:text-gold-light"
        aria-label="Sound settings"
        aria-expanded={open}
        aria-haspopup="true"
        title="Sound"
        onClick={() => setOpen(!open)}
      >
        {silent ? (
          <VolumeX size={17} aria-hidden="true" />
        ) : (
          <Volume2 size={17} aria-hidden="true" />
        )}
      </button>
      {open && (
        <div
          className="glass absolute right-0 top-[calc(100%+0.5rem)] w-52 rounded-2xl p-1.5"
          role="group"
          aria-label="Sound"
        >
          <Switch
            on={settings.music}
            label="Music"
            icon={<Music size={15} aria-hidden="true" />}
            onChange={(music) => setSoundSettings({ music })}
          />
          <Switch
            on={settings.sfx}
            label="Effects"
            icon={<Sparkles size={15} aria-hidden="true" />}
            onChange={(sfx) => setSoundSettings({ sfx })}
          />
        </div>
      )}
    </div>
  );
}
