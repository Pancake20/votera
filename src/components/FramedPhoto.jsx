import { useState } from 'react';

export default function FramedPhoto({ src, frame, alt, className = '', loading = 'lazy', eager = false }) {
  const [failed, setFailed] = useState(false);
  const initials = String(alt || '?')
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

  return (
    <div className={className}>
      {src && !failed ? (
        <img
          className="photo"
          src={src}
          alt={alt}
          width="700"
          height="875"
          loading={eager ? 'eager' : loading}
          fetchPriority={eager ? 'high' : undefined}
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="photo-fallback" role="img" aria-label={alt}>{initials}</div>
      )}
      {frame && <img className="frame" src={frame} alt="" aria-hidden="true" />}
    </div>
  );
}
