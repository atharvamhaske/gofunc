import { AnimatePresence, motion, type Transition, useReducedMotion } from 'motion/react';
import { useId, useState } from 'react';

const SEND: Transition = { duration: 0.4, ease: [0.22, 1, 0.36, 1] };
const SHIFT: Transition = { duration: 0.45, ease: [0.22, 1, 0.36, 1] };
const LEAVE: Transition = { duration: 0.3, ease: [0.4, 0, 0.2, 1] };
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
        <div data-faq-list className="relative flex w-full flex-col gap-[16px] sm:gap-[20px]">
          {questions.map(({ question, answer }, index) => {
            const expanded = open === index;
            const questionId = `${uid}-${index}-question`;
            const answerId = `${uid}-${index}-answer`;
            return (
              <div key={question} className="flex min-w-0 flex-col">
                <motion.button
                  id={questionId}
                  type="button"
                  data-faq-question
                  aria-expanded={expanded}
                  aria-controls={expanded ? answerId : undefined}
                  whileTap={reduced ? undefined : { scale: 0.97 }}
                  onPointerDown={() => setKeyboard(false)}
                  onKeyDown={(event) => {
                    setKeyboard(true);
                    const steps = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
                    if (!steps.includes(event.key)) return;
                    event.preventDefault();
                    const buttons = event.currentTarget
                      .closest('[data-faq-list]')
                      ?.querySelectorAll<HTMLButtonElement>('[data-faq-question]');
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
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      key={answerId}
                      initial={{ height: 0 }}
                      animate={{ height: 'auto' }}
                      exit={{ height: 0 }}
                      transition={reduced ? INSTANT : SHIFT}
                      className="w-full overflow-hidden"
                    >
                      <motion.div
                        initial={{ opacity: 0, y: reduced ? 0 : 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{
                          opacity: 0,
                          y: reduced ? 0 : 4,
                          transition: reduced ? INSTANT : LEAVE,
                        }}
                        transition={reduced ? INSTANT : SEND}
                        className="flex items-end justify-end gap-2 pt-4 pb-1 sm:pt-5"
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
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
