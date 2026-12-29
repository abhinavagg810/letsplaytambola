import { Bullets, CtaBand, P, Section, Steps } from '../website/guide/GuideShell';
import guide from '../website/guide/guide.module.css';
import { JsonLd } from '../website/guide/JsonLd';
import { MAX_TICKETS } from './ticketSet';
import { TicketGenerator } from './TicketGenerator';
import { ToolShell } from './ToolShell';
import styles from './tools.module.css';

const FAQ: [q: string, a: string][] = [
  ['Are these real Tambola tickets?', 'Yes. Every ticket follows the standard rules: 3 rows and 9 columns, 15 numbers, 5 in each row, every column used, each column holding its own range (1–9, 10–19 … 80–90) with numbers going down from smallest to biggest. No two tickets in a set are the same.'],
  ['Can I print the same tickets again?', 'Yes. Each set has a code, shown above the tickets and on every printed ticket. Type that code (with the same number of tickets) and you get exactly the same set back. The address of the page also keeps the code, so you can bookmark it.'],
  ['Is anything uploaded or saved on your server?', 'No. The tickets are made inside your own browser, and nothing you type here — the title, the host’s name or the set code — is sent to us. As on every page of the site, we record the visit and that tickets were generated or printed, and how many (see our Privacy Policy).'],
  ['Can I save the tickets as a PDF to send on WhatsApp?', 'Yes. Tap Print / Save as PDF and pick “Save as PDF” (or “Microsoft Print to PDF”) as the printer. You can then share the PDF file like any other.'],
  ['How do I check a claim with paper tickets?', 'Print the calling sheet as well and cross out each number as it is called. When someone claims, read their numbers aloud and check that every one of them is crossed out on the sheet.'],
];

export function TicketGeneratorPage() {
  return (
    <ToolShell
      path="/tambola-ticket-generator"
      label="Ticket generator"
      kicker="FREE TOOL · PRINTABLE TICKETS"
      title="Tambola ticket generator"
      appName="Tambola ticket generator — Letsplaytambola"
      appDescription={`Make up to ${MAX_TICKETS} valid Tambola (Housie) tickets and print them on A4, with an optional title, host name, ticket numbers and a matching calling sheet. Free, in your browser.`}
      intro={
        <p>
          Make up to {MAX_TICKETS} proper Tambola (Housie) tickets in one go and print them on A4 — with your party’s name on top, numbered, in colour or black and
          white. Free, no sign-up, and it all happens in your browser.
        </p>
      }
      tool={<TicketGenerator />}
    >
      <div className={styles.explain}>
        <Section id="how-to-use" title="How to use printed tickets">
          <Steps
            items={[
              { title: 'Choose and print', body: 'Pick how many tickets you need — one per player plus a few spare — and print. Six to a page is the usual size; choose 3 large for elders or young children.' },
              { title: 'Cut along the dashed lines', body: 'Each ticket has a dashed border to cut on. Numbered tickets make it easy to see which ones have been given out.' },
              { title: 'Hand out a ticket and a pen', body: 'Players cross out or circle numbers as they are called. Pencils with erasers save arguments over a wrong mark.' },
              { title: 'Call the numbers', body: <>Call from a bag of tokens, or use our free <a href="/tambola-number-caller">number caller</a> on a phone, laptop or TV — it reads every number aloud.</> },
            ]}
          />
        </Section>

        <Section id="calling-sheet" title="The calling sheet">
          <P>
            Tap <b>Print a calling sheet</b> for a 1 to 90 board on one A4 page. The caller crosses out every number as it is called, so a claim can be checked
            in seconds: read the player’s numbers aloud and look for each one on the sheet.
          </P>
          <P>The sheet also has a small table for the prizes and their winners — handy at a kitty party where gifts are given out at the end.</P>
        </Section>

        <Section id="tips" title="Tips for a smooth paper game">
          <Bullets
            items={[
              'Print a few more tickets than players: someone always arrives late or spills chai on theirs.',
              'Write the ways to win on a card for everyone to see — for example Early Five, the three lines, Four Corners and Full House.',
              <>Not sure what a pattern means? Every one is drawn on our <a href="/ways-to-win">ways to win</a> page.</>,
              'Keep the set code on the calling sheet. If tickets go missing, you can print the very same set again.',
              'For a family spread across cities, skip paper: host an online game and share one WhatsApp link instead.',
            ]}
          />
        </Section>

        <Section id="paper-or-online" title="Paper tickets or an online game?">
          <P>
            Paper is lovely when everyone is in one room — no phones needed, and Nani can play with her reading glasses and a pen. An online game is better when people
            are in different homes or cities, or when you want claims checked automatically: each player gets a ticket on their own phone and the caller speaks on
            every phone. <a href="/host">Host an online game</a> or read <a href="/how-to-play">how to play</a>.
          </P>
        </Section>

        <Section id="faq" title="Questions people ask">
          <div className={guide.faqList}>
            {FAQ.map(([q, a], i) => (
              <details key={q} className={guide.faqItem} open={i === 0}>
                <summary className={guide.faqQ}>{q}</summary>
                <div className={guide.faqA}>{a}</div>
              </details>
            ))}
          </div>
        </Section>
      </div>
      <CtaBand title="Need a caller for your paper game?" body="Our free number caller draws, shows and reads out every number — on one phone, a laptop or the TV." href="/tambola-number-caller" label="Open the number caller" />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
        }}
      />
    </ToolShell>
  );
}
