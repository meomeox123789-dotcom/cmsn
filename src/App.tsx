import { lazy, Suspense } from 'react';

const GamePage = lazy(() => import('./GamePage'));
const WishPage = lazy(() => import('./wish/WishPage'));
const WishWallPage = lazy(() => import('./wish/WishWallPage'));

function currentPath(): string {
  const p = window.location.pathname.replace(/\/+$/, '');
  return p === '' ? '/' : p.toLowerCase();
}

export default function App() {
  const path = currentPath();
  return (
    <Suspense fallback={<div style={{ position: 'fixed', inset: 0, background: '#fff0f5' }} />}>
      {path === '/wish' ? <WishPage /> : path === '/wishwall' ? <WishWallPage /> : <GamePage />}
    </Suspense>
  );
}
