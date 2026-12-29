import type { Metadata } from 'next';
import { NumberCallerPage } from '@/features/tools/NumberCallerPage';
import { pageMetadata } from '@/features/website/guide/meta';

export const metadata: Metadata = pageMetadata({
  path: '/tambola-number-caller',
  title: 'Free Tambola number caller with voice',
  description: 'Call Tambola (Housie) numbers for a room from one phone, laptop or TV: random draw 1–90, each number read aloud with its call, full board, auto call, undo and TV mode.',
});

/** `/tambola-number-caller` — the offline, one-screen caller. */
export default function NumberCallerRoute() {
  return <NumberCallerPage />;
}
