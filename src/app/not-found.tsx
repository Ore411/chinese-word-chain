import { TeahouseButton, TeahousePanel, TeahouseScreen } from '@/components/teahouse';
import { GAME_NAME } from '@/lib/brand';

export default function NotFound() {
  return (
    <TeahouseScreen title={GAME_NAME} subtitle="Page not found" music={false}>
      <TeahousePanel as="main" variant="wood" ornaments padding="lg" className="text-center">
        <h1 className="text-[length:var(--tea-text-display)] text-[var(--tea-gold-200)]">404</h1>
        <p className="my-4">This page could not be found.</p>
        <TeahouseButton href="/" fullWidth>Back to the main menu</TeahouseButton>
      </TeahousePanel>
    </TeahouseScreen>
  );
}
