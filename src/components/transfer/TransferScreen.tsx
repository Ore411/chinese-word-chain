'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { TeahouseButton, TeahouseNotification, TeahousePanel, TeahouseScreen } from '@/components/teahouse';
import { GAME_NAME } from '@/lib/brand';
import { receiveTransfer, sendTransfer, TRANSFER_PATH, type Host, type ReceiveState, type SendState } from '@/lib/transfer/channel';
import { CLIENT_ID_KEY, isEmptyTransfer, NAME_KEY, readTransfer, type TransferData } from '@/lib/transfer/data';
import { useTransferRole } from '@/lib/transfer/useTransferRole';
import styles from './transfer.module.css';

interface Addresses { from: string; to: string }

const host = () => window as unknown as Host;
const hostname = (origin: string) => new URL(origin).host;
const count = (n: number) => `${n} ${n === 1 ? 'word' : 'words'}`;

/** /transfer: the old address offers the copy, the new address receives it. Anywhere else there is nothing to do. */
export default function TransferScreen({ from, to }: Addresses) {
  const role = useTransferRole();
  return (
    <TeahouseScreen title={GAME_NAME} subtitle="Move your data" music={false} backHref="/" backText="Main menu">
      <TeahousePanel as="main" variant="wood" ornaments padding="lg">
        <div className={styles.body}>
          {role === null && <p role="status">One moment…</p>}
          {role === 'source' && <Sender to={to} />}
          {role === 'target' && <Receiver from={from} />}
          {role === 'none' && <>
            <h1 className={styles.title}>Not available here</h1>
            <p>Data can only be moved from the old address of the game to the new one.</p>
          </>}
        </div>
      </TeahousePanel>
    </TeahouseScreen>
  );
}

function readHere() {
  try { return readTransfer(window.localStorage); } catch { return null; }
}

/** What is in the parcel, in words */
function Contents({ data }: { data: TransferData }) {
  const { settings } = data;
  const other = Object.keys(settings).filter(key => key !== NAME_KEY && key !== CLIENT_ID_KEY);
  return (
    <ul className={styles.list}>
      {data.words.length > 0 && <li>{count(data.words.length)} from My Vocabulary, with your learning progress</li>}
      {settings[NAME_KEY] && <li>Your player name: {settings[NAME_KEY]}</li>}
      {settings[CLIENT_ID_KEY] && <li>Your player ID for online rooms</li>}
      {other.length > 0 && <li>Your sound and display settings</li>}
    </ul>
  );
}

const SEND_NOTICE: Record<Exclude<SendState, 'done'>, { tone: 'info' | 'error'; title: string; text: ReactNode }> = {
  blocked: { tone: 'error', title: 'The window was blocked', text: 'Your browser did not open the new address. Allow pop-ups for this page (in the address bar or the browser settings) and tap the button again.' },
  opening: { tone: 'info', title: 'Opening the new address…', text: 'Please leave this page open.' },
  silent: { tone: 'error', title: 'No answer yet', text: 'The new address has not answered. Check your connection and leave both windows open, or try again.' },
  sent: { tone: 'info', title: 'Waiting for you', text: 'Go to the new window and confirm there. Please leave this page open.' },
  declined: { tone: 'info', title: 'Not copied', text: 'You chose not to copy your data. You can start again at any time.' },
  failed: { tone: 'error', title: 'It could not be saved', text: 'The new address could not save your data. The new window says why. Nothing was lost here.' },
  closed: { tone: 'error', title: 'The new window was closed', text: 'It was closed before the copy was confirmed. You can start again.' },
};

function Sender({ to }: { to: string }) {
  const [here, setHere] = useState(readHere);
  const [state, setState] = useState<SendState | null>(null);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const start = () => {
    stop.current?.();
    const now = readHere();   // the newest state, not the one from when the page was opened
    setHere(now);
    if (!now || isEmptyTransfer(now.data)) return;
    // No 'noopener': the two windows have to talk to each other. Both belong to the game.
    stop.current = sendTransfer({ host: host(), open: url => window.open(url, '_blank'), to, id: crypto.randomUUID(), data: now.data, onState: setState });
  };

  if (!here) return <Unreadable />;
  if (state === 'done') {
    return <>
      <h1 className={styles.title}>All done</h1>
      <TeahouseNotification tone="success" title="Your data is at the new address">From now on, play at {hostname(to)}. Your data here has not been changed.</TeahouseNotification>
    </>;
  }
  const notice = state && SEND_NOTICE[state];
  const busy = state === 'opening' || state === 'sent';
  return <>
    <h1 className={styles.title}>{GAME_NAME} has a new address</h1>
    <p>The new address is <b className={styles.address}>{hostname(to)}</b>. You can take your data with you:</p>
    <Contents data={here.data} />
    {here.unreadable && <TeahouseNotification tone="error" title="My Vocabulary cannot be read">The saved words on this device are damaged and cannot be copied. They are left as they are.</TeahouseNotification>}
    {here.skipped > 0 && <TeahouseNotification tone="info" title={`${count(here.skipped)} cannot be copied`}>These entries are damaged. They are left as they are.</TeahouseNotification>}
    {isEmptyTransfer(here.data)
      ? <p>There is nothing to copy on this device.</p>
      : <>
        <p className={styles.quiet}>The new address opens in a new window and asks you to confirm. Your data goes directly from this window to that one, inside your browser. It is not sent to a server, and nothing is deleted here.</p>
        {notice && <TeahouseNotification key={state} tone={notice.tone} title={notice.title}>{notice.text}</TeahouseNotification>}
        <TeahouseButton fullWidth variant={busy ? 'secondary' : 'primary'} onClick={start}>{state ? 'Try again' : 'Copy to the new address'}</TeahouseButton>
      </>}
  </>;
}

function Unreadable() {
  return <>
    <h1 className={styles.title}>Your data cannot be read</h1>
    <TeahouseNotification tone="error" title="The browser blocks saved data">Allow this site to save data (cookies and website data) or leave private browsing, then open this page again.</TeahouseNotification>
  </>;
}

function Receiver({ from }: { from: string }) {
  const [opened] = useState(() => (window.opener as Window | null) !== null);
  const [state, setState] = useState<ReceiveState>({ step: 'waiting' });
  const transfer = useRef<ReturnType<typeof receiveTransfer> | null>(null);

  useEffect(() => {
    const opener = window.opener as Window | null;
    if (!opener) return;
    const receiving = receiveTransfer({
      host: host(), opener, from, storage: () => window.localStorage,
      onState: next => {
        setState(next);
        // The sound and music switches read the storage again, as after a change in another tab
        if (next.step === 'done') window.dispatchEvent(new StorageEvent('storage', { key: null }));
      },
    });
    transfer.current = receiving;
    return () => { receiving.stop(); transfer.current = null; };
  }, [from]);

  if (!opened) {
    return <>
      <h1 className={styles.title}>Bring your data along</h1>
      <p>Did you play at the old address, <b className={styles.address}>{hostname(from)}</b>? Start there, in the same browser: your words, progress and settings can then be copied to this address.</p>
      <TeahouseButton fullWidth href={`${from}${TRANSFER_PATH}`}>Go to the old address</TeahouseButton>
    </>;
  }
  if (state.step === 'offer') {
    return <>
      <h1 className={styles.title}>Copy your data here?</h1>
      <p>From <b className={styles.address}>{hostname(from)}</b>:</p>
      <Contents data={state.data} />
      <p className={styles.quiet}>Words you already have here are kept, each with its latest learning progress. A name, player ID or setting that exists here stays as it is.</p>
      {state.failure === 'storage' && <TeahouseNotification tone="error" title="It could not be saved">The browser’s storage for this site is full or blocked. Nothing was changed here. Free some space or allow this site to save data, then try again.</TeahouseNotification>}
      {state.failure === 'corrupt' && <TeahouseNotification tone="error" title="My Vocabulary here cannot be read">The words saved at this address are damaged, so nothing was changed. Your data at the old address is safe.</TeahouseNotification>}
      <TeahouseButton fullWidth onClick={() => transfer.current?.accept()}>{state.failure ? 'Try again' : 'Copy my data'}</TeahouseButton>
      <TeahouseButton fullWidth variant="secondary" size="sm" onClick={() => transfer.current?.decline()}>No, thanks</TeahouseButton>
    </>;
  }
  if (state.step === 'done') {
    const { added, updated, settings } = state.result;
    const parts = [added > 0 && `${count(added)} added`, updated > 0 && `learning progress updated for ${count(updated)}`, settings > 0 && 'settings copied'].filter(Boolean);
    return <>
      <h1 className={styles.title}>All done</h1>
      <TeahouseNotification tone="success" title="Your data is here">{parts.length > 0 ? `${parts.join(', ').replace(/^./, c => c.toUpperCase())}.` : 'Everything was already here.'} You can close the old window.</TeahouseNotification>
      <TeahouseButton fullWidth href="/">Main menu</TeahouseButton>
    </>;
  }
  if (state.step === 'declined') {
    return <>
      <h1 className={styles.title}>Nothing was copied</h1>
      <p>You can start again from the old address at any time.</p>
      <TeahouseButton fullWidth href="/">Main menu</TeahouseButton>
    </>;
  }
  return <>
    <h1 className={styles.title}>Bring your data along</h1>
    {state.step === 'invalid' && <TeahouseNotification tone="error" title="The data cannot be used">What arrived is not game data. Nothing was changed. Please start again from the old address.</TeahouseNotification>}
    {state.step === 'silent' && <TeahouseNotification tone="error" title="No answer yet">The old window has not answered. Leave it open, or start again from there.</TeahouseNotification>}
    {state.step === 'waiting' && <TeahouseNotification tone="info" title="Waiting for the old window…">Please leave both windows open.</TeahouseNotification>}
  </>;
}
