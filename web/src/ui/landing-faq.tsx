import { Accordion } from '@base-ui/react/accordion';
import { IconPlusOutline18 as Plus } from 'nucleo-ui-essential-outline-18';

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
  return (
    <section className="landing-section landing-faq" aria-labelledby="faq-title">
      <p className="landing-kicker">BEFORE YOU START</p>
      <h2 id="faq-title">A few things to know.</h2>
      <Accordion.Root multiple className="faq-list">
        {questions.map(({ question, answer }) => (
          <Accordion.Item key={question} className="faq-item">
            <Accordion.Header className="faq-heading">
              <Accordion.Trigger className="faq-trigger">
                <span>{question}</span>
                <Plus size={18} aria-hidden="true" />
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel className="faq-panel">
              <p>{answer}</p>
            </Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion.Root>
    </section>
  );
}
