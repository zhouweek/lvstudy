import type { CSSProperties } from 'react';

export function Icon({
  name,
  size = 22,
  className = '',
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const paths: Record<string, React.ReactNode> = {
    home: (
      <>
        <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" />
        <path d="M9 21v-8h6v8" />
      </>
    ),
    compass: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m16 8-3 5-5 3 3-5Z" />
      </>
    ),
    chart: (
      <>
        <path d="M4 3v18h17M8 17v-4m5 4V8m5 9V5" />
      </>
    ),
    settings: (
      <>
        <path d="M4 7h16M4 17h16" />
        <circle cx="9" cy="7" r="3" />
        <circle cx="15" cy="17" r="3" />
      </>
    ),
    leaf: (
      <>
        <path d="M20 3C9 2 3 7 5 14c2 7 15 6 15-11ZM4 21l11-11" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z" />,
    book: (
      <>
        <path d="M12 5C8 2 3 3 3 3v16s5-1 9 2c4-3 9-2 9-2V3s-5-1-9 2Zm0 0v16" />
      </>
    ),
    shield: (
      <>
        <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),
    sound: (
      <>
        <path d="m11 4-6 5H2v6h3l6 5ZM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    download: (
      <>
        <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" />
      </>
    ),
    upload: (
      <>
        <path d="M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5" />
      </>
    ),
    close: <path d="m6 6 12 12M6 18 18 6" />,
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {paths[name] || paths.compass}
    </svg>
  );
}

export function Harbor({ small = false }: { small?: boolean }) {
  return (
    <div className={`harbor ${small ? 'small' : ''}`} aria-hidden="true">
      <div className="cloud cloud-a" />
      <div className="cloud cloud-b" />
      <div className="sun-disc" />
      <div className="island island-back" />
      <div className="island island-front" />
      <div className="lighthouse">
        <div className="roof" />
        <div className="light-window" />
        <div className="tower" />
        <div className="door" />
      </div>
      <div className="boat">
        <div className="sail" />
        <div className="mast" />
        <div className="hull" />
      </div>
      <span className="seagull gull-a">⌁</span>
      <span className="seagull gull-b">⌁</span>
      <div className="wave w1" />
      <div className="wave w2" />
      <div className="wave w3" />
    </div>
  );
}
export function SubjectArt({ subject }: { subject: string }) {
  return (
    <div className={`subject-art ${subject}`} aria-hidden="true">
      {subject === 'chinese' ? (
        <>
          <span className="art-book">文</span>
          <span className="art-spark">✦</span>
          <span className="art-leaf">🌿</span>
        </>
      ) : subject === 'math' ? (
        <>
          <span className="math-block b1">2</span>
          <span className="math-block b2">＋</span>
          <span className="math-block b3">3</span>
        </>
      ) : (
        <>
          <span className="english-bubble">Hello!</span>
          <span className="english-letter">Aa</span>
          <span className="art-spark">✦</span>
        </>
      )}
    </div>
  );
}
export function Ring({ value, children }: { value: number; children: React.ReactNode }) {
  return (
    <div
      className="ring"
      style={{ '--ring-value': `${Math.max(0, Math.min(100, value))}%` } as CSSProperties}
    >
      <div>{children}</div>
    </div>
  );
}
