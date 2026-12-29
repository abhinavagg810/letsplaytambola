'use client';
// The interactive part of /tambola-number-caller: one screen calls the numbers for a room (paper tickets, a TV, a
// projector). Nothing is sent to a server except usage events; the game is kept in this browser's localStorage.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Ball, Board, Button, Input, Pill } from '@/components';
import { AUTO_SECONDS, calloutFor, spokenNumber } from '@/core';
import type { AutoSeconds } from '@/core';
import { speakNumber, stopSpeech, unlockSpeech } from '@/lib/speech';
import { track } from '@/lib/track';
import { useMuted } from '@/lib/useMuted';
import {
  STORAGE_KEY, TOTAL, checkText, cryptoRandInt, drawNext, initialState, isFinished, latest, parseState, reset, serialise, undo,
} from './callerState';
import type { CallerState } from './callerState';
import styles from './tools.module.css';

function load(): CallerState {
  try {
    return parseState(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return initialState();
  }
}

function save(s: CallerState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, serialise(s));
  } catch {
    // storage blocked (private mode): the game still works until the page closes
  }
}

const isTyping = (el: EventTarget | null): boolean =>
  el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

export function NumberCaller() {
  const [s, setS] = useState<CallerState>(initialState);
  const [ready, setReady] = useState(false);
  const [autoOn, setAutoOn] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [check, setCheck] = useState('');
  const [muted, setMuted] = useMuted();
  /** The latest state, for timers and key handlers (kept in step by the effect below). */
  const stateRef = useRef(s);

  // Load the saved game once, in the browser.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the first render must match the server's
    setS(load());
    setReady(true);
  }, []);

  useEffect(() => {
    stateRef.current = s;
    if (ready) save(s);
  }, [s, ready]);

  const call = useCallback(() => {
    const prev = stateRef.current;
    if (isFinished(prev)) return;
    const next = drawNext(prev, cryptoRandInt);
    const n = latest(next);
    stateRef.current = next;
    setS(next);
    if (n !== null) speakNumber(n);
    if (prev.called.length === 0) track('tool_caller_start');
    if (isFinished(next)) {
      setAutoOn(false);
      track('tool_caller_finish', { called: next.called.length });
    }
  }, []);

  const onCall = () => {
    unlockSpeech();
    call();
  };

  const toggleAuto = useCallback(() => {
    unlockSpeech();
    setAutoOn((on) => {
      if (!on && isFinished(stateRef.current)) return false;
      if (!on) track('tool_caller_auto', { sec: stateRef.current.auto });
      return !on;
    });
  }, []);

  const onUndo = useCallback(() => {
    stopSpeech();
    setS((prev) => undo(prev));
  }, []);

  const doReset = () => {
    const prev = stateRef.current;
    if (prev.called.length && !isFinished(prev)) track('tool_caller_finish', { called: prev.called.length });
    stopSpeech();
    setAutoOn(false);
    setS(reset(prev));
    setConfirming(false);
    setCheck('');
  };

  const setSeconds = (sec: AutoSeconds) => {
    setS((prev) => ({ ...prev, auto: sec }));
    if (autoOn) track('tool_caller_auto', { sec });
  };

  const setBig = useCallback((big: boolean) => {
    setS((prev) => ({ ...prev, big }));
  }, []);

  // Auto call: the next number comes one full interval after switching on, after the last call, and after the tab
  // becomes visible again. Hidden tab = paused.
  useEffect(() => {
    const onVis = () => setHidden(document.visibilityState === 'hidden');
    onVis();
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const count = s.called.length;
  useEffect(() => {
    if (!autoOn || hidden || count >= TOTAL) return;
    const t = setTimeout(call, s.auto * 1000);
    return () => clearTimeout(t);
  }, [autoOn, hidden, count, s.auto, call]);

  // Keyboard: Space (or N) = next number, A = auto on/off, U = undo, Esc leaves TV mode.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      const k = e.key.toLowerCase();
      const onControl = e.target instanceof HTMLElement && ['BUTTON', 'A', 'SUMMARY'].includes(e.target.tagName);
      if ((k === ' ' || k === 'spacebar') && !onControl) {
        e.preventDefault();
        unlockSpeech();
        call();
      } else if (k === 'n') {
        unlockSpeech();
        call();
      } else if (k === 'a') toggleAuto();
      else if (k === 'u') onUndo();
      else if (k === 'escape' && stateRef.current.big) setBig(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [call, toggleAuto, onUndo, setBig]);

  // TV mode: no page scrolling underneath.
  useEffect(() => {
    if (!s.big) return;
    const html = document.documentElement;
    html.classList.add(styles.lockScroll);
    return () => html.classList.remove(styles.lockScroll);
  }, [s.big]);

  const n = latest(s);
  const finished = isFinished(s);
  const previous = s.called.slice(0, -1).slice(-6).reverse();
  const checkMsg = checkText(s, check);

  return (
    <section className={`${styles.caller} ${s.big ? styles.tv : ''}`} aria-labelledby="caller-h" data-ready={ready ? '1' : undefined}>
      <h2 id="caller-h" className="visually-hidden">Number caller</h2>
      <div className={styles.stage}>
        <div className={styles.ballCol}>
          <Ball number={n} size={s.big ? 220 : 150} label="" className={styles.ball} />
          <div className={styles.callText} aria-live="polite">
            {n !== null ? (
              <>
                <span className={styles.callout}>{calloutFor(n)}</span>
                <span className={styles.spoken}>{spokenNumber(n)}</span>
              </>
            ) : (
              <span className={styles.callout}>Ready when you are</span>
            )}
            <span className="visually-hidden">{n !== null ? `Number ${n}.` : ''}</span>
          </div>
          <span className={styles.counter}>
            {finished ? 'All numbers called' : `${count} of ${TOTAL} called`}
          </span>
          {previous.length ? (
            <div className={styles.prev}>
              <span className={styles.prevLabel}>BEFORE THAT</span>
              <ol className={styles.prevList} aria-label="Previous numbers, newest first">
                {previous.map((p) => (
                  <li key={p} className={styles.prevBall}>{p}</li>
                ))}
              </ol>
            </div>
          ) : null}
        </div>

        <div className={styles.boardCol}>
          <Board called={s.called} latest={n} className={styles.board} />
        </div>

      <div className={styles.controls}>
        <Button size={64} fontSize={22} onClick={onCall} disabledLook={finished} className={styles.callBtn}>
          {finished ? 'All 90 numbers called' : count ? 'Call next number' : 'Call the first number'}
        </Button>

        <div className={styles.autoRow}>
          <button type="button" role="switch" aria-checked={autoOn} className={`${styles.autoBtn} ${autoOn ? styles.autoOn : ''}`} onClick={toggleAuto}>
            <span className={styles.autoDot} aria-hidden="true" />
            {autoOn ? (hidden ? 'Auto call paused' : `Auto call on · every ${s.auto} s`) : 'Auto call off'}
          </button>
          <div className={styles.secs} role="group" aria-label="Seconds between numbers">
            {AUTO_SECONDS.map((sec) => (
              <Pill key={sec} size={44} selected={s.auto === sec} onClick={() => setSeconds(sec)} aria-label={`${sec} seconds`}>
                {sec}s
              </Pill>
            ))}
          </div>
        </div>

        <div className={styles.smallRow}>
          <Pill size={44} onClick={onUndo} disabled={!count}>↶ Undo last</Pill>
          <Pill size={44} onClick={() => setMuted(!muted)} aria-pressed={!muted}>
            {muted ? 'Sound off' : 'Sound on'}
          </Pill>
          <Pill size={44} onClick={() => setBig(!s.big)} aria-pressed={s.big}>
            {s.big ? 'Exit TV mode' : 'TV mode'}
          </Pill>
          <Pill size={44} onClick={() => setConfirming(true)} disabled={!count}>Reset</Pill>
        </div>

        {confirming ? (
          <div className={styles.confirm} role="alertdialog" aria-labelledby="reset-q">
            <p id="reset-q">Start a new game? All {count} called numbers will be cleared.</p>
            <div className={styles.smallRow}>
              <Button size={50} variant="primary" onClick={doReset} autoFocus>Yes, reset</Button>
              <Button size={50} variant="outline" onClick={() => setConfirming(false)}>Cancel</Button>
            </div>
          </div>
        ) : null}
      </div>

      <div className={styles.extras}>
        {!s.big ? (
          <>
            <label className={styles.check}>
              <span className={styles.checkLabel}>Check a number</span>
              <Input
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={2}
                value={check}
                onChange={(e) => setCheck(e.target.value.replace(/\D/g, '').slice(0, 2))}
                placeholder="e.g. 42"
                size={56}
                name="check"
                autoComplete="off"
              />
            </label>
            <p className={styles.checkOut} aria-live="polite">{checkMsg}</p>
            <p className={styles.keys}>
              Keyboard: <kbd>Space</kbd> next number · <kbd>A</kbd> auto call · <kbd>U</kbd> undo
            </p>
          </>
        ) : (
          <p className={styles.keys}>
            <kbd>Space</kbd> next · <kbd>A</kbd> auto · <kbd>U</kbd> undo · <kbd>Esc</kbd> exit TV mode
          </p>
        )}
      </div>
      </div>
    </section>
  );
}
