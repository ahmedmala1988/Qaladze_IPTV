interface TvBackgroundProps {
  dimmed?: boolean;
}

export function TvBackground({ dimmed = false }: TvBackgroundProps) {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
      style={{
        background:
          'radial-gradient(120% 80% at 50% 0%, #0d2b78 0%, #07194b 42%, #03091f 86%, #020617 100%)',
      }}
    >
      {/* Ambient glowing blue pools */}
      <div
        className="absolute -top-32 left-1/4 w-[62vw] h-[50vh] rounded-full blur-3xl opacity-35"
        style={{
          background: 'radial-gradient(circle, #1d4ed8 0%, rgba(29, 78, 216, 0) 70%)',
        }}
      />
      <div
        className="absolute bottom-0 right-1/4 w-[55vw] h-[45vh] rounded-full blur-3xl opacity-30"
        style={{
          background: 'radial-gradient(circle, #0284c7 0%, rgba(2, 132, 199, 0) 72%)',
        }}
      />

      {/* Sweeping royal blue silk waves matching the Smart TV reference */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className={`absolute inset-0 w-full h-full tv-wave-animate transition-opacity duration-300 ${
          dimmed ? 'opacity-28' : 'opacity-85'
        }`}
      >
        <defs>
          <linearGradient id="tvWave1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0e2c7a" stopOpacity="0.1" />
            <stop offset="45%" stopColor="#1e64ff" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.16" />
          </linearGradient>
          <linearGradient id="tvWave2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.22" />
            <stop offset="50%" stopColor="#1d4ed8" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#0a1f5c" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="tvWave3" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0c4a6e" stopOpacity="0.14" />
            <stop offset="50%" stopColor="#2563eb" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.08" />
          </linearGradient>
        </defs>

        <path
          d="M-120,610 C220,420 520,760 880,530 C1140,365 1320,460 1560,340 L1560,920 L-120,920 Z"
          fill="url(#tvWave1)"
        />
        <path
          d="M-120,520 C180,690 480,430 820,585 C1120,720 1320,450 1560,520 L1560,920 L-120,920 Z"
          fill="url(#tvWave2)"
        />
        <path
          d="M-100,450 C260,560 540,390 920,545 C1160,645 1360,490 1560,430"
          fill="none"
          stroke="url(#tvWave3)"
          strokeWidth="90"
          strokeOpacity="0.32"
        />
        <path
          d="M-120,680 C240,540 600,660 980,500 C1210,400 1380,470 1560,410"
          fill="none"
          stroke="#60a5fa"
          strokeWidth="2"
          strokeOpacity="0.22"
        />
        <path
          d="M-120,560 C310,640 590,460 940,590 C1180,680 1360,560 1560,490"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.5"
          strokeOpacity="0.18"
        />
      </svg>

      {/* Darkening scrim when watching or browsing dense lists */}
      <div
        className={`absolute inset-0 transition-opacity duration-300 ${
          dimmed ? 'bg-[#020617]/55 opacity-100' : 'bg-[#020617]/22 opacity-100'
        }`}
      />
    </div>
  );
}
