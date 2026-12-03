import React, { useEffect, useState } from 'react';
import { resolveMediaUrl } from '../services/apiTransport.js';

export default function SharedImage({ src, alt, ...props }) {
  const [resolved, setResolved] = useState(null);
  useEffect(() => {
    let active = true;
    setResolved(null);
    void resolveMediaUrl(src).then(url => {
      if (active) setResolved({ source: src, url });
    }).catch(() => {});
    return () => { active = false; };
  }, [src]);
  if (resolved?.source !== src) return <span role="img" aria-label={alt} {...props} />;
  return <img src={resolved.url} alt={alt} {...props} />;
}
