import { Bullets, CtaBand, P, Section } from '../website/guide/GuideShell';
import guide from '../website/guide/guide.module.css';
import { JsonLd } from '../website/guide/JsonLd';
import { NumberCaller } from './NumberCaller';
import { ToolShell } from './ToolShell';
import styles from './tools.module.css';

const FAQ: [q: string, a: string][] = [
  ['Does the caller work without internet?', 'Once this page has opened, the numbers are drawn inside your browser, so a weak or lost connection does not stop the game. Some phones use an online voice, so the speaking may stop without internet — the numbers still appear on screen. If the page is closed, it needs the internet to open again.'],
  ['Are the numbers really random?', 'Yes. Each number is picked at random from the numbers not yet called, using your browser’s secure random number generator where it has one. No number can come twice.'],
  ['What if I refresh the page by mistake?', 'Nothing is lost. The called numbers are kept in this browser, so the board comes back exactly as it was. Tap Reset when you want a new game.'],
  ['Why is there no sound on my iPhone?', 'iPhones only allow speech after you have tapped something on the page. Tap Call the first number (or Sound on) and the voice will start. Also check that the phone is not on silent.'],
];

export function NumberCallerPage() {
  return (
    <ToolShell
      path="/tambola-number-caller"
      label="Number caller"
      kicker="FREE TOOL · ONE SCREEN, ONE ROOM"
      title="Tambola number caller"
      appName="Tambola number caller — Letsplaytambola"
      appDescription="A free Tambola (Housie) number caller for one screen: draws 1 to 90 at random, reads each number aloud with its traditional call, shows the full board, auto call, undo and TV mode."
      intro={
        <p>
          Call a Tambola game for a room full of people from one phone, laptop or TV. Every number is drawn at random, shown big, read out with its traditional
          call — “Two fat ladies, 88!” — and lit up on the 1 to 90 board. Free, no sign-up, and the game stays on this device.
        </p>
      }
      tool={<NumberCaller />}
    >
      <div className={styles.explain}>
        <Section id="when" title="When to use this caller">
          <P>
            This caller is for games where everyone is <b>in the same room</b> with paper tickets — a kitty party at home, a society function, a classroom or a
            family evening around the TV. One person runs it; everyone else just listens and marks their tickets.
          </P>
          <P>
            If players are in different homes, or you want each person to get a ticket on their phone with claims checked automatically, <a href="/host">host an
            online game</a> instead — it has the same caller voice on every phone.
          </P>
        </Section>

        <Section id="with-tickets" title="Use it with printed tickets">
          <Bullets
            items={[
              <>Print tickets with our free <a href="/tambola-ticket-generator">ticket generator</a> — up to 120, six to an A4 page, with your party’s name on top.</>,
              'Print the matching calling sheet too, or simply use the board on this screen: every called number stays lit.',
              'To check a claim, type a number in “Check a number”, or look at the board while the player reads out their numbers.',
              'For a big room, switch on TV mode and connect the laptop to a TV or projector, or cast the browser tab.',
            ]}
          />
        </Section>

        <Section id="controls" title="The buttons, simply">
          <Bullets
            items={[
              <><b>Call next number</b> draws one number. The voice says the call, then the digits: “Quit India movement! … 4 and 2, 42”.</>,
              <><b>Auto call</b> draws a number every 4, 6, 8 or 10 seconds. It waits one full gap after you switch it on, and pauses if you switch to another tab or app.</>,
              <><b>Undo last</b> takes back the last number — for when you tapped twice by mistake.</>,
              <><b>Reset</b> clears the board for a new game (it asks first).</>,
              <>On a computer: <b>Space</b> calls the next number, <b>A</b> switches auto call on or off, <b>U</b> undoes.</>,
            ]}
          />
          <P>Want to know what each call means? See <a href="/tambola-number-calls">all 90 Tambola number calls</a>.</P>
        </Section>

        <Section id="elders" title="Easy for elders">
          <P>
            Big numbers, a clear voice and a slow pace help everyone keep up. Choose 8 or 10 seconds for auto call when grandparents are playing, keep the sound on,
            and use TV mode so the latest number can be read from across the room.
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
      <CtaBand title="Playing across cities?" body="Host a free online game instead: share one WhatsApp link, every player gets a ticket on their phone, and claims are checked for you." />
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
