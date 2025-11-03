// src/components/StarRating.jsx
import { useState } from "react";
import { Star } from "lucide-react";

export default function StarRating({ value = 0, onChange, size = 22, label = "Rate", id = "rating" }) {
  const [hover, setHover] = useState(null);
  const handle = (n) => onChange?.(n);

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm font-medium sr-only">{label}</label>
      <div id={id} role="radiogroup" aria-label={label} className="flex gap-1">
        {[1,2,3,4,5].map((n) => {
          const active = (hover ?? value) >= n;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={value === n}
              onMouseEnter={() => setHover(n)}
              onMouseLeave={() => setHover(null)}
              onClick={() => handle(n)}
              className="p-1 rounded transition hover:scale-110 focus:outline-none focus:ring"
              title={`${n} star${n>1?"s":""}`}
            >
              <Star size={size} className={active ? "fill-yellow-400 stroke-yellow-500" : "stroke-gray-400"} />
            </button>
          );
        })}
      </div>
      <span className="text-sm text-gray-500">{value || 0}/5</span>
    </div>
  );
}
