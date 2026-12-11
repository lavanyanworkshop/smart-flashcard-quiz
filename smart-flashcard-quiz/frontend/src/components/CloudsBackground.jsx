import React from "react";

const CLOUD_PATH =
  "M25 50h68a16 16 0 0 0 2-31.9A22 22 0 0 0 53 12a18 18 0 0 0-34 8 15 15 0 0 0 6 30Z";

export default function CloudsBackground() {
  return (
    <div className="clouds-bg" aria-hidden="true">
      {["c1", "c2", "c3", "c4", "c5", "c6"].map((cls) => (
        <svg key={cls} className={`cloud ${cls}`} viewBox="0 0 120 60">
          <path d={CLOUD_PATH} />
        </svg>
      ))}
    </div>
  );
}
