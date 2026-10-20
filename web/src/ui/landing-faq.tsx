import { AnimatePresence, motion, type Transition, useReducedMotion } from 'motion/react';
import { Fragment, useId, useState } from 'react';

const SEND: Transition = { type: 'spring', visualDuration: 0.42, bounce: 0.28 };
const SHIFT: Transition = { type: 'spring', visualDuration: 0.4, bounce: 0.1 };
const LEAVE: Transition = { duration: 0.16, ease: [0.4, 0, 1, 1] };
const INSTANT: Transition = { duration: 0 };

const questions = [
  {
    question: 'Does my code run in the browser?',
    answer:
      'Go programs run through the local Go runner. The browser can parse imported trace artifacts with WebAssembly. It does not compile and execute your Go programs.',
  },
  {
    question: 'Can I use this with my own code?',
    answer:
      'Yes. Use the local CLI to inspect a project, or import supported trace and profile artifacts into the laboratory. Start with the repository’s setup guide for commands and supported inputs.',
  },
  {
    question: 'What can I learn beyond concurrency?',
    answer:
      'Explore profiling, race detection, compiler diagnostics, and links to Go kata and Fly.io distributed systems challenges. The Fly.io challenges use their own Maelstrom workflow.',
  },
];

export function LandingFAQ() {
  const uid = useId();
  const [open, setOpen] = useState<number | null>(null);
  const [keyboard, setKeyboard] = useState(false);
  const reduced = useReducedMotion() || keyboard;

  return (
    <section className="landing-section landing-faq" aria-labelledby="faq-title">
      <div className="mx-auto w-full max-w-[640px]">
        <p className="landing-kicker">BEFORE YOU START</p>
        <h2 id="faq-title" className="mb-8!">
          A few things to know.
        </h2>
        <div className="relative flex w-full flex-col gap-[16px] sm:gap-[20px]">
          {questions.map(({ question, answer }, index) => {
            const expanded = open === index;
            const questionId = `${uid}-${index}-question`;
            const answerId = `${uid}-${index}-answer`;
            return (
              <Fragment key={question}>
                <motion.button
                  id={questionId}
                  type="button"
                  data-faq-question
                  aria-expanded={expanded}
                  aria-controls={expanded ? answerId : undefined}
                  layout="position"
                  layoutDependency={open}
                  transition={reduced ? INSTANT : SHIFT}
                  whileTap={reduced ? undefined : { scale: 0.97 }}
                  onPointerDown={() => setKeyboard(false)}
                  onKeyDown={(event) => {
                    setKeyboard(true);
                    const steps = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
                    if (!steps.includes(event.key)) return;
                    event.preventDefault();
                    const buttons =
                      event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
                        '[data-faq-question]',
                      );
                    const next =
                      event.key === 'Home'
                        ? 0
                        : event.key === 'End'
                          ? questions.length - 1
                          : (index + (event.key === 'ArrowDown' ? 1 : -1) + questions.length) %
                            questions.length;
                    buttons?.[next]?.focus();
                  }}
                  onClick={() => setOpen(expanded ? null : index)}
                  className={`max-w-[92%] sm:max-w-[85%] self-start rounded-[18px] rounded-bl-[6px] border px-4 py-3 text-left text-[15px]! leading-[1.5] text-neutral-800! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0055ff] ${expanded ? 'border-blue-200 bg-blue-50' : 'border-transparent bg-neutral-100 hover:bg-neutral-200/70'}`}
                >
                  {question}
                </motion.button>
                <AnimatePresence initial={false} mode="popLayout">
                  {expanded && (
                    <motion.div
                      key={answerId}
                      layout="position"
                      layoutDependency={open}
                      initial={{ opacity: 0, scale: reduced ? 1 : 0.6, y: reduced ? 0 : 12 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{
                        opacity: 0,
                        scale: reduced ? 1 : 0.9,
                        transition: reduced ? INSTANT : LEAVE,
                      }}
                      transition={reduced ? INSTANT : SEND}
                      style={{ originX: 1, originY: 1 }}
                      className="flex items-end justify-end gap-2"
                    >
                      <section
                        id={answerId}
                        aria-labelledby={questionId}
                        className="max-w-[calc(100%-32px)] sm:max-w-[85%] rounded-[18px] rounded-br-[6px] bg-[#0055ff] px-4 py-3 text-[15px] leading-[1.6] text-white"
                      >
                        {answer}
                      </section>
                      <img
                        src="/landing/stovepipe-hat.svg"
                        alt=""
                        width={24}
                        height={36}
                        className="h-9 w-6 shrink-0 object-contain"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </Fragment>
            );
          })}
        </div>
      </div>
    </section>
  );
}
