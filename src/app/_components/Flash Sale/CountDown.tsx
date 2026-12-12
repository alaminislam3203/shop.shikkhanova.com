"use client";
import { useEffect, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";

interface CountDownProps {
  initialSecondsLeft: number;
}

const CountDown = ({ initialSecondsLeft }: CountDownProps) => {
  const [timeLeft, setTimeLeft] = useState<number>(
    initialSecondsLeft > 0 ? initialSecondsLeft : 0,
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prevTime) => (prevTime > 0 ? prevTime - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (time: number) => {
    const hours = Math.floor(time / 3600);
    const minutes = Math.floor((time % 3600) / 60);
    const seconds = time % 60;
    return { hours, minutes, seconds };
  };

  const { hours, minutes, seconds } = formatTime(timeLeft);

  const pad = (n: number) => String(n).padStart(2, '0');

  const { lang } = useLanguage();
  const isBn = lang === "bn";
  const units = [
    { value: hours, label: isBn ? 'ঘণ্টা' : 'HRS' },
    { value: minutes, label: isBn ? 'মিনিট' : 'MIN' },
    { value: seconds, label: isBn ? 'সেকেন্ড' : 'SEC' },
  ];

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      {units.map((unit, i) => (
        <div key={unit.label} className="flex items-center gap-1.5 sm:gap-2">
          <div className="flex flex-col items-center gap-0.5">
            {/* Flip-card style box */}
            <div
              className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-lg overflow-hidden shadow-lg"
              style={{
                background: 'linear-gradient(180deg, #2a2a2a 0%, #0f0f0f 100%)',
                border: '1px solid rgba(251,191,36,0.35)',
                boxShadow: '0 2px 6px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.08)',
              }}
            >
              {/* Top half subtle sheen */}
              <div className="absolute top-0 left-0 right-0 h-1/2 bg-white/5" />
              {/* Bottom half deeper shade */}
              <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-black/30" />
              {/* Center line */}
              <div className="absolute top-1/2 left-0 right-0 h-px bg-black/50" />
              <span className="absolute inset-0 flex items-center justify-center text-white font-black text-sm sm:text-base tabular-nums tracking-tight drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]">
                {pad(unit.value)}
              </span>
            </div>
            <span className="text-[8px] sm:text-[9px] font-bold text-amber-300/70 tracking-widest uppercase">
              {unit.label}
            </span>
          </div>

          {/* Colon separator (not after last) */}
          {i < units.length - 1 && (
            <span className="text-amber-400 font-black text-base sm:text-lg leading-none mb-3 opacity-80 animate-pulse">
              :
            </span>
          )}
        </div>
      ))}
    </div>
  );
};

export default CountDown;

