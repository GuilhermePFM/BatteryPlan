import { lazy, Suspense } from "react";

// The winners' list loads with its own data.
const Winners = lazy(() => import("../auction/Winners"));

export function Auction() {
  return (
    <div className="page">
      <div className="wrap">
        <Suspense fallback={<div className="chart-placeholder" style={{ height: 360, borderRadius: 14, marginTop: 32 }} />}>
          <Winners />
        </Suspense>
      </div>
    </div>
  );
}
