import { ArrowUpRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router';
import { DitherField } from './dither-field';
import { PixelSprite, type sprites } from './pixel-sprite';

const labs: {
  id: string;
  title: string;
  question: string;
  art: keyof typeof sprites;
  color: string;
}[] = [
  {
    id: 'goroutines',
    title: 'Goroutines',
    question: 'Does main wait for goroutines automatically?',
    art: 'gopher',
    color: '#2563eb',
  },
  {
    id: 'unbuffered',
    title: 'Unbuffered Channels',
    question: 'What must happen before an unbuffered send completes?',
    art: 'handoff',
    color: '#ec4899',
  },
  {
    id: 'worker-pool',
    title: 'Worker Pool',
    question: 'Who closes results?',
    art: 'pool',
    color: '#f97316',
  },
  {
    id: 'cancellation',
    title: 'Cancellation',
    question: 'Does cancel wait for the worker?',
    art: 'stop',
    color: '#16a34a',
  },
  {
    id: 'deadlock',
    title: 'Deadlock',
    question: 'Does a timeout prove deadlock?',
    art: 'lock',
    color: '#8b5cf6',
  },
  {
    id: 'goroutine-leak',
    title: 'Goroutine Leak',
    question: 'Does a waiting goroutine prove a leak?',
    art: 'drop',
    color: '#eab308',
  },
];

export function LandingLearn() {
  const reduceMotion = useReducedMotion();
  return (
    <section className="landing-section" id="learn" aria-labelledby="learn-title">
      <div className="relative overflow-hidden rounded-3xl px-3 py-10 sm:p-12 lg:px-20 lg:py-16">
        <DitherField />
        <div className="relative mx-auto max-w-4xl rounded-2xl bg-white p-6 shadow-[0_8px_30px_#1d4ed81f] sm:p-10">
          <p className="landing-kicker">Learn Go concurrency</p>
          <h2 id="learn-title" className="mb-3! text-balance">
            Predict it, run it, then read the trace.
          </h2>
          <p className="mb-0! max-w-xl">
            46 labs, from goroutines to leaks. Each asks one question, then answers it with a real
            execution trace.
          </p>
          <ul className="m-0 mt-8 grid list-none gap-x-8 gap-y-2 p-0 sm:grid-cols-2">
            {labs.map((lab, index) => (
              <motion.li
                key={lab.id}
                initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(8px)' }}
                whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1], delay: index * 0.05 }}
              >
                <Link
                  to={`/labs/${lab.id}`}
                  className="group -mx-3 flex gap-4 rounded-xl px-3 py-3 no-underline hover:bg-neutral-50 motion-safe:transition-colors motion-safe:duration-150"
                >
                  <span className="mt-0.5">
                    <PixelSprite art={lab.art} color={lab.color} />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 text-[15px] font-medium text-neutral-900">
                      {lab.title}
                      <ArrowUpRight
                        size={14}
                        aria-hidden="true"
                        className="text-neutral-400 motion-safe:transition-transform motion-safe:duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </span>
                    <span className="mt-0.5 block text-[14px] leading-relaxed text-neutral-600">
                      {lab.question}
                    </span>
                  </span>
                </Link>
              </motion.li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-neutral-100 pt-5">
            <Link className="landing-text-link" to="/lab/learn">
              All 46 labs <ArrowUpRight size={15} />
            </Link>
            <Link className="landing-text-link" to="/lab/challenges">
              Go challenges and Gossip Glomers <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
