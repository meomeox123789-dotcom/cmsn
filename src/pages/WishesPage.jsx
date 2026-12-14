import { useState } from 'react';
import { Inbox, Heart, Sparkles, ArrowLeft } from 'lucide-react';
import { useWishes } from '../hooks/useWishes';
import WishForm from '../components/wishes/WishForm';
import WishList from '../components/wishes/WishList';

export default function WishesPage({ sessionToken }) {
  const [view, setView] = useState('wall');

  const {
    wishes,
    revealed,
    loading,
    sending,
    sendStatus,
    submitWish,
    markRevealed,
  } = useWishes(sessionToken);

  return (
    <section className="wishes-page">
      <header className="page-header">
        <button className="btn btn-ghost btn-back" onClick={() => setView('wall')}>
          <ArrowLeft size={16} /> Về trước
        </button>
        <Inbox size={20} />
        <h1>Lời chúc sinh nhật</h1>
        <Sparkles size={16} />
      </header>

      {view === 'form' ? (
        <div className="wish-form-container">
          <WishForm
            onSubmit={submitWish}
            sending={sending}
            sendStatus={sendStatus}
          />
        </div>
      ) : (
        <div className="wish-wall-container">
          <div className="wall-actions">
            <button className="btn btn-outline" onClick={() => setView('form')}>
              <Heart size={16} /> Gửi lời chúc của bạn
            </button>
          </div>
          <WishList
            wishes={wishes}
            revealedIds={revealed}
            onReveal={markRevealed}
          />
        </div>
      )}
    </section>
  );
}
