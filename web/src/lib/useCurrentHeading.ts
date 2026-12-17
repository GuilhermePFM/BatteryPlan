import { useEffect, useState } from "react";

// The id of the last element among `ids` whose top has scrolled past the
// sticky header, for a table of contents that marks where the reader is. It
// works for headings and for whole sections alike; at the foot of the page
// the last one wins, as it may never reach the top.
export function useCurrentHeading(ids: readonly string[], offset = 120): string | null {
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const elements = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => e !== null);
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const passed = elements.filter((e) => e.getBoundingClientRect().top <= offset);
      const last = atBottom ? elements[elements.length - 1] : passed[passed.length - 1];
      setCurrent(last?.id ?? null);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [ids, offset]);
  return current;
}
