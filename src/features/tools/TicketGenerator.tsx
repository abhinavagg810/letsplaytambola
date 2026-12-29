'use client';
// The interactive part of /tambola-ticket-generator: settings, the tickets on screen, and the printed pages.
// Everything happens in this browser: the only thing sent anywhere is the usage event (how many tickets, how many per page).
// The set code, count and layout are kept in the address (?set=…&n=…) so the same set can be printed again later or on
// another computer; the title and host name are kept only in this browser's localStorage.
import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Button, Field, Input, Pill, Ticket, Toggle } from '@/components';
import { cryptoRandInt } from './callerState';
import {
  DEFAULT_PER_PAGE, DEFAULT_TICKETS, MAX_HOST_LENGTH, MAX_TICKETS, MAX_TITLE_LENGTH, MIN_TICKETS, PER_PAGE_OPTIONS,
  clampCount, clampPerPage, cleanLine, cleanSetCode, generateSet, newSetCode, paginate, serial,
} from './ticketSet';
import type { PerPage } from './ticketSet';
import { track } from '@/lib/track';
import styles from './tools.module.css';

interface Settings {
  code: string;
  count: number;
  perPage: PerPage;
  title: string;
  host: string;
  numbered: boolean;
  colour: boolean;
}

const PER_PAGE_LABEL: Record<PerPage, string> = { 3: '3 large', 6: '6 (standard)', 12: '12 small' };
const randomCode = () => newSetCode(() => cryptoRandInt(1_000_000) / 1_000_000);

const LINES_KEY = 'lpt:tickets';

/** Set code, count and layout come from the address (so a bookmarked link prints the same set). */
function readUrl(): Partial<Settings> {
  const q = new URLSearchParams(window.location.search);
  const out: Partial<Settings> = {};
  const code = cleanSetCode(q.get('set'));
  if (code) out.code = code;
  if (q.has('n')) out.count = clampCount(q.get('n'));
  if (q.has('per')) out.perPage = clampPerPage(q.get('per'));
  if (q.get('num') === '0') out.numbered = false;
  if (q.get('colour') === '0') out.colour = false;
  return out;
}

/** The title and host name stay in this browser only (never in the address, never sent anywhere). */
function readLines(): Partial<Settings> {
  try {
    const o = JSON.parse(window.localStorage.getItem(LINES_KEY) ?? '{}') as Record<string, unknown>;
    return { title: cleanLine(o.title, MAX_TITLE_LENGTH), host: cleanLine(o.host, MAX_HOST_LENGTH) };
  } catch {
    return {};
  }
}

function save(s: Settings): void {
  const q = new URLSearchParams({ set: s.code, n: String(s.count), per: String(s.perPage) });
  if (!s.numbered) q.set('num', '0');
  if (!s.colour) q.set('colour', '0');
  try {
    window.history.replaceState(window.history.state, '', `${window.location.pathname}?${q.toString()}`);
  } catch {
    // some in-app browsers refuse; the set code is still shown on screen
  }
  try {
    window.localStorage.setItem(LINES_KEY, JSON.stringify({ title: s.title, host: s.host }));
  } catch {
    // storage blocked: fine, they are typed again next time
  }
}

export function TicketGenerator() {
  /** null until mounted: the set code is made in the browser, so the server page shows the form and a note. */
  const [s, setS] = useState<Settings | null>(null);
  const [countText, setCountText] = useState(String(DEFAULT_TICKETS));
  const [codeText, setCodeText] = useState('');
  const [mode, setMode] = useState<'tickets' | 'sheet'>('tickets');

  useEffect(() => {
    const fromUrl = readUrl();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the first render must match the server's
    setS({ code: randomCode(), count: DEFAULT_TICKETS, perPage: DEFAULT_PER_PAGE, title: '', host: '', numbered: true, colour: true, ...readLines(), ...fromUrl });
    setCountText(String(fromUrl.count ?? DEFAULT_TICKETS));
    setCodeText(fromUrl.code ?? '');
  }, []);

  useEffect(() => {
    if (s) save(s);
  }, [s]);

  // After the print dialog closes, go back to printing tickets (the calling sheet is a one-off).
  useEffect(() => {
    const back = () => setMode('tickets');
    window.addEventListener('afterprint', back);
    return () => window.removeEventListener('afterprint', back);
  }, []);

  const tickets = useMemo(() => (s ? generateSet(s.code, s.count) : []), [s?.code, s?.count]); // eslint-disable-line react-hooks/exhaustive-deps
  const pages = useMemo(() => (s ? paginate(tickets, s.perPage) : []), [tickets, s?.perPage]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!s) {
    return (
      <div className={styles.panel}>
        <p className={styles.loading}>Getting the ticket generator ready… (it needs JavaScript switched on in your browser).</p>
      </div>
    );
  }

  const update = (patch: Partial<Settings>) => setS((prev) => (prev ? { ...prev, ...patch } : prev));
  const commitCount = (): number => {
    const n = clampCount(countText);
    setCountText(String(n));
    return n;
  };
  const commitCode = (): string => {
    const c = cleanSetCode(codeText);
    setCodeText(c);
    return c;
  };

  const onGenerate = (e: FormEvent) => {
    e.preventDefault();
    const count = commitCount();
    const typed = commitCode();
    const code = typed || randomCode();
    update({ count, code });
    track('tool_tickets_generate', { count, perPage: s.perPage });
    // Bring the tickets into view on a phone.
    requestAnimationFrame(() => document.getElementById('your-tickets')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const newSet = () => {
    const code = randomCode();
    setCodeText('');
    update({ code });
    track('tool_tickets_generate', { count: s.count, perPage: s.perPage });
  };

  const printTickets = () => {
    setMode('tickets');
    track('tool_tickets_print', { count: s.count });
    requestAnimationFrame(() => window.print());
  };

  const printSheet = () => {
    setMode('sheet');
    requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
  };

  const headLeft = [s.title || 'Tambola', s.host ? `Host: ${s.host}` : ''].filter(Boolean).join(' · ');

  return (
    <>
      <form className={`${styles.panel} ${styles.noPrint}`} onSubmit={onGenerate} aria-labelledby="gen-h">
        <h2 id="gen-h" className={styles.panelTitle}>Make your tickets</h2>
        <div className={styles.formGrid}>
          <div className={styles.countCell}>
            <Field label="How many tickets?" hint={`From ${MIN_TICKETS} to ${MAX_TICKETS}. One per player, or a few spare.`}>
              <Input
                type="number"
                inputMode="numeric"
                min={MIN_TICKETS}
                max={MAX_TICKETS}
                name="count"
                value={countText}
                onChange={(e) => setCountText(e.target.value)}
                onBlur={() => update({ count: commitCount() })}
                size={56}
              />
            </Field>
            <div className={styles.quick} role="group" aria-label="Quick choices">
              {[6, 12, 24, 30, 60].map((n) => (
                <Pill key={n} size={44} selected={s.count === n} onClick={() => { setCountText(String(n)); update({ count: n }); }}>
                  {n}
                </Pill>
              ))}
            </div>
          </div>
          <Field label={<>Title on each ticket <span className={styles.optional}>OPTIONAL</span></>} hint={`Up to ${MAX_TITLE_LENGTH} letters, e.g. Diwali Night 2026`}>
            <Input
              name="title"
              value={s.title}
              maxLength={MAX_TITLE_LENGTH}
              placeholder="Tambola"
              autoComplete="off"
              onChange={(e) => update({ title: e.target.value.slice(0, MAX_TITLE_LENGTH) })}
              onBlur={() => update({ title: cleanLine(s.title, MAX_TITLE_LENGTH) })}
              size={56}
              fontSize={19}
            />
          </Field>
          <Field label={<>Host’s name <span className={styles.optional}>OPTIONAL</span></>}>
            <Input
              name="hostName"
              value={s.host}
              maxLength={MAX_HOST_LENGTH}
              placeholder="e.g. Priya"
              autoComplete="off"
              onChange={(e) => update({ host: e.target.value.slice(0, MAX_HOST_LENGTH) })}
              onBlur={() => update({ host: cleanLine(s.host, MAX_HOST_LENGTH) })}
              size={56}
              fontSize={19}
            />
          </Field>
        </div>

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Tickets on each A4 page</legend>
          <div className={styles.quick}>
            {PER_PAGE_OPTIONS.map((n) => (
              <Pill key={n} size={44} selected={s.perPage === n} onClick={() => update({ perPage: n })}>
                {PER_PAGE_LABEL[n]}
              </Pill>
            ))}
          </div>
        </fieldset>

        <div className={styles.rows}>
          <button type="button" role="switch" aria-checked={s.numbered} className={styles.row} onClick={() => update({ numbered: !s.numbered })}>
            <span className={styles.rowText}>
              <span className={styles.rowTitle}>Number the tickets</span>
              <span className={styles.rowSub}>Ticket 01, 02, 03… so you know which ones are given out</span>
            </span>
            <Toggle checked={s.numbered} presentational />
          </button>
          <button type="button" role="switch" aria-checked={s.colour} className={styles.row} onClick={() => update({ colour: !s.colour })}>
            <span className={styles.rowText}>
              <span className={styles.rowTitle}>Print in colour</span>
              <span className={styles.rowSub}>Off = black and white, saves ink</span>
            </span>
            <Toggle checked={s.colour} presentational />
          </button>
        </div>

        <Field className={styles.codeField} label={<>Ticket set code <span className={styles.optional}>OPTIONAL</span></>} hint={<>This set’s code is <b className={styles.codeNow}>{s.code}</b>. Type the same code later to print exactly the same tickets again.</>}>
          <Input
            variant="code"
            name="setCode"
            value={codeText}
            maxLength={12}
            placeholder={s.code}
            onChange={(e) => setCodeText(e.target.value.toUpperCase())}
            onBlur={() => { const c = commitCode(); if (c && c !== s.code) update({ code: c }); }}
            size={56}
            fontSize={20}
          />
        </Field>

        <div className={styles.actionsRow}>
          <Button type="submit" size={60}>Generate tickets</Button>
          <Button variant="outline" size={60} onClick={newSet}>Make a different set</Button>
        </div>
      </form>

      <section id="your-tickets" className={`${styles.preview} ${styles.noPrint}`} aria-labelledby="preview-h">
        <div className={styles.previewHead}>
          <div>
            <h2 id="preview-h" className={styles.panelTitle}>Your {s.count} {s.count === 1 ? 'ticket' : 'tickets'}</h2>
            <p className={styles.previewSub} aria-live="polite">
              Set <b>{s.code}</b> · {pages.length} A4 {pages.length === 1 ? 'page' : 'pages'} at {s.perPage} per page
            </p>
          </div>
          <div className={styles.actionsRow}>
            <Button size={56} onClick={printTickets}>Print / Save as PDF</Button>
            <Button variant="outline" size={56} onClick={printSheet}>Print a calling sheet</Button>
          </div>
        </div>
        <ul className={styles.ticketGrid}>
          {tickets.map((t, i) => (
            <li key={`${s.code}-${i}`}>
              <Ticket ticket={t} title={s.numbered ? `Ticket ${serial(i, s.count)}` : s.title || 'Tambola'} />
            </li>
          ))}
        </ul>
        <p className={styles.hint}>
          Tip: in the print window choose <b>A4</b>, scale <b>100%</b> (or “Actual size”), and switch <b>Headers and footers</b> off. To keep a PDF, choose
          “Save as PDF” as the printer.
        </p>
      </section>

      {/* Only on paper. */}
      <div className={`${styles.printOnly} ${s.colour ? styles.colour : styles.mono}`} aria-hidden="true">
        {mode === 'tickets'
          ? pages.map((page, p) => (
              <div key={p} className={`${styles.pPage} ${styles[`pp${s.perPage}`]}`}>
                {page.map((t, j) => {
                  const i = p * s.perPage + j;
                  return (
                    <div key={i} className={styles.pTicket}>
                      <div className={styles.pHead}>
                        <span className={styles.pTitle}>{headLeft}</span>
                        <span>{s.numbered ? `No. ${serial(i, s.count)} · ` : ''}Set {s.code}</span>
                      </div>
                      <div className={styles.pGrid}>
                        {t.flat().map((n, k) => (
                          <span key={k} className={n ? styles.pCell : `${styles.pCell} ${styles.pBlank}`}>{n || ''}</span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))
          : (
              <div className={styles.sheet}>
                <div className={styles.sheetHead}>
                  <b>Calling sheet{s.title ? ` — ${s.title}` : ''}</b>
                  <span>{s.host ? `Host: ${s.host} · ` : ''}Ticket set {s.code} ({s.count} tickets)</span>
                </div>
                <p className={styles.sheetNote}>Cross out each number as you call it. To check a claim, compare the player’s ticket with the crossed-out numbers.</p>
                <div className={styles.sheetGrid}>
                  {Array.from({ length: 90 }, (_, i) => <span key={i} className={styles.sheetCell}>{i + 1}</span>)}
                </div>
                <table className={styles.sheetTable}>
                  <thead>
                    <tr><th>Prize</th><th>Winner</th><th>Ticket no.</th><th>Prize given</th></tr>
                  </thead>
                  <tbody>
                    {['Early Five', 'Top Line', 'Middle Line', 'Bottom Line', 'Four Corners', 'Full House', '', ''].map((p, i) => (
                      <tr key={i}><td>{p}</td><td /><td /><td /></tr>
                    ))}
                  </tbody>
                </table>
                <p className={styles.sheetFoot}>Made free at letsplaytambola.com · For fun only — no real-money play.</p>
              </div>
            )}
      </div>
    </>
  );
}
