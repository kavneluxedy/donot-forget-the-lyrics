import { animate } from "motion/react";
import { useEffect, useRef, useState } from "react";

/** Nombre qui défile jusqu'à sa nouvelle valeur. */
export function ScoreTicker({ value, format }: { value: number; format?: (n: number) => string }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const c = animate(from.current, value, {
      duration: 0.9,
      ease: "easeOut",
      onUpdate: (v) => setShown(Math.round(v)),
      onComplete: () => (from.current = value),
    });
    return () => {
      from.current = value;
      c.stop();
    };
  }, [value]);
  return <span className="ticker">{format ? format(shown) : shown}</span>;
}
