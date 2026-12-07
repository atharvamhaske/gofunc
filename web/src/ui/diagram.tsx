import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

// Shared vocabulary for the line drawings: one accent ink, a soft line color and a tint.
export const ink = '#2563eb';
export const line = '#bcd0f7';
export const fill = '#eef4ff';
export const node = { fill: '#fff', stroke: ink, strokeWidth: 1.5 };
export const pin = (x: number, y: number) => (
  <rect
    x={x - 3}
    y={y - 3}
    width="6"
    height="6"
    rx="1.5"
    fill="#fff"
    stroke={ink}
    strokeWidth="1.2"
  />
);

export type Diagram = { name: string; copy: string; art: ReactNode; to?: string };

// Cards in one bordered grid, each with a drawing on a faint grid above its text.
export function DiagramGrid({ items, className }: { items: Diagram[]; className: string }) {
  const reduceMotion = useReducedMotion();
  const span = items.length % 2 ? 'sm:last:col-span-2 lg:last:col-span-1' : '';
  return (
    <ul
      className={`m-0 grid list-none gap-px overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-200 p-0 ${className}`}
    >
      {items.map(({ name, copy, art, to }, index) => {
        const body = (
          <>
            <svg
              viewBox="0 0 240 118"
              aria-hidden="true"
              className="block h-auto max-h-32 w-full border-b border-neutral-200 bg-[#fbfcff] bg-[linear-gradient(#eef2f9_1px,transparent_1px),linear-gradient(90deg,#eef2f9_1px,transparent_1px)] bg-size-[14px_14px] sm:max-h-none"
            >
              {art}
            </svg>
            <span className="block p-5">
              <span className="block text-[14px] font-medium text-neutral-900 motion-safe:transition-colors motion-safe:duration-150 group-hover:text-blue-700">
                {name}
              </span>
              <span className="mt-1 block text-[13px] leading-relaxed text-neutral-600">
                {copy}
              </span>
            </span>
          </>
        );
        return (
          <motion.li
            key={name}
            initial={reduceMotion ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1], delay: index * 0.05 }}
            className={`bg-white ${span}`}
          >
            {to ? (
              <Link to={to} className="group block h-full no-underline">
                {body}
              </Link>
            ) : (
              body
            )}
          </motion.li>
        );
      })}
    </ul>
  );
}
