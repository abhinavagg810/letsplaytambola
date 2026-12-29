import type { Metadata } from 'next';
import { TicketGeneratorPage } from '@/features/tools/TicketGeneratorPage';
import { pageMetadata } from '@/features/website/guide/meta';

export const metadata: Metadata = pageMetadata({
  path: '/tambola-ticket-generator',
  title: 'Free Tambola ticket generator (printable, A4)',
  description: 'Make up to 120 valid Tambola (Housie) tickets and print them on A4 — your party’s name on top, numbered, colour or black and white, with a calling sheet. Free, no sign-up.',
});

/** `/tambola-ticket-generator` — printable tickets, made in the browser. */
export default function TicketGeneratorRoute() {
  return <TicketGeneratorPage />;
}
