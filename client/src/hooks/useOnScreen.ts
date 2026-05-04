import { useEffect, useRef, useState } from "react";

export function useOnScreen<T extends Element>(options?: IntersectionObserverInit): {
  ref: React.RefObject<T | null>;
  isIntersecting: boolean;
} {
  const ref = useRef<T | null>(null);
  const [isIntersecting, setIntersecting] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      setIntersecting(entry.isIntersecting);
    }, options);
    obs.observe(el);
    return () => obs.disconnect();
  }, [options?.root, options?.rootMargin, options?.threshold]);

  return { ref, isIntersecting };
}
