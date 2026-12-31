"use client";
import { useState } from "react";
import { MapPin, Map as Atlas } from "lucide-react";
export function CityMap({
  query,
  precise,
}: {
  query: string;
  precise: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="city-map">
      {show ? (
        <iframe
          autoFocus
          title={"Google Maps · " + query}
          referrerPolicy="no-referrer"
          src={
            "https://maps.google.com/maps?output=embed&z=" +
            (precise ? 17 : 12) +
            "&q=" +
            encodeURIComponent(query)
          }
        />
      ) : (
        <button type="button" onClick={() => setShow(true)}>
          <svg
            aria-hidden="true"
            viewBox="0 0 600 400"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <pattern
                id="waves"
                width="66"
                height="10"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M0 5q16-6 33 0t33 0"
                  fill="none"
                  stroke="#738876"
                  opacity=".55"
                />
              </pattern>
            </defs>
            <circle cx="366" cy="183" r="107" fill="#ce613b" />
            <g stroke="#20483b" strokeWidth="2" fill="#efe7d5">
              <path d="M-10 235v-46h72v12h46v-33h48v51h28v-22h92v-18h81v18h58v10h51v-54h28v22h42v-37h78v99Z" />
              <path d="M86 237v-44h36v-35h16q40-51 80 0h17v35h72v44Z" />
              <path d="M248 230V77h-3v-8h11V48h16v21h11v8h-3v153M264 48V26m-16 51h32m-32 76h32m-32 8h32M122 158h112m-56-26v-18" />
              <path d="M253 82l22 22-22 22 22 22m0-66-22 22 22 22-22 22" />
              {Array.from({ length: 7 }, (_, i) => (
                <path
                  key={i}
                  transform={"translate(" + (100 + i * 20) + " 0)"}
                  fill="#20483b"
                  d="M0 231v-31q6-18 12 0v31Z"
                />
              ))}
              <path d="M0 232h600v10H0Z" fill="#20483b" />
            </g>
            <path d="M0 242h600v158H0Z" fill="url(#waves)" />
            <g fill="#173d32">
              {[0, 1].map((i) => (
                <g
                  key={i}
                  transform={
                    i ? "translate(568 144) scale(.75)" : "translate(493 98)"
                  }
                >
                  <path d="M-7 140Q14 71 0 0Q22 65 5 140Z" />
                  {[0, 40, 88, 146, 205, 266, 317].map((r) => (
                    <path
                      key={r}
                      transform={"rotate(" + r + ")"}
                      d="M0 0Q38-31 69 11Q39-7 31 2L28-4L25 1Z"
                    />
                  ))}
                </g>
              ))}
            </g>
          </svg>
          <span>
            {precise ? (
              <MapPin className="pin" size={18} />
            ) : (
              <Atlas size={18} />
            )}
            Load Google Maps
          </span>
        </button>
      )}
    </div>
  );
}
