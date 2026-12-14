import { useState, useEffect, useRef } from 'react';
import { Gift, Music2, VolumeX, Sparkles, Heart, ArrowRight } from 'lucide-react';
import MusicToggle from '../components/common/MusicToggle';
import Confetti from '../components/common/Confetti';
import FloatingHearts from '../components/common/FloatingHearts';

export default function WelcomePage({ onStart, musicEnabled }) {
  const [opened, setOpened] = useState(false);
  const [boxOpen, setBoxOpen] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [shake, setShake] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    audioRef.current = document.getElementById('birthday-audio');
  }, []);

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (musicOn) {
      audio.pause();
      setMusicOn(false);
    } else {
      audio.play().then(() => setMusicOn(true)).catch(() => {});
    }
  };

  const handleGiftClick = () => {
    setShake(true);
    setTimeout(() => setShake(false), 400);
  };

  const handleGiftOpen = () => {
    setBoxOpen(true);
    setShowConfetti(true);
    setTimeout(() => {
      setOpened(true);
    }, 1200);
  };

  return (
    <section className="welcome-page">
      <div className="sky-decor" aria-hidden="true">
        {showConfetti && <Confetti count={50} className="confetti-overlay" />}
        <FloatingHearts count={10} className="hearts-overlay" />
      </div>

      <div className="welcome-controls">
        <MusicToggle enabled={musicEnabled} />
      </div>

      <audio ref={audioRef} id="birthday-audio" loop preload="none">
        <source src="/music/birthday.mp3" type="audio/mpeg" />
      </audio>

      {!opened ? (
        <div className="welcome-card">
          <div className={`gift-container ${shake ? 'shake' : ''} ${boxOpen ? 'box-open' : ''}`} onClick={boxOpen ? handleGiftOpen : handleGiftClick}>
            <div className="gift-box">
              <div className="gift-bow">♡</div>
              <div className="gift-ribbon"></div>
              <div className="gift-top"></div>
              <span className="gift-emoji">🎁</span>
            </div>
            <div className="gift-lid" />
            <span className="gift-hint">Chạm vào hộp quà</span>
          </div>

          <div className="welcome-content">
            <div className="welcome-eyebrow">
              <Sparkles size={14} /> psst... có một bí mật <Sparkles size={14} />
            </div>
            <h1>
              Gửi đến <br />
              <span className="name-highlight">Lăng Mộng Dao</span>
            </h1>
            <p className="welcome-copy">
              Có một món quà nhỏ được chuẩn bị bằng thật nhiều yêu thương.
              Bạn đã sẵn sàng mở chưa?
            </p>

            {!boxOpen && (
              <button className="btn btn-primary btn-start" onClick={handleGiftOpen}>
                Mở món quà <Gift size={18} />
              </button>
            )}

            <p className="welcome-note">✿ Chạm để khám phá điều bất ngờ ✿</p>
          </div>
        </div>
      ) : (
        <div className="welcome-transition">
          <div className="transition-content">
            <h2>Hộp quà đã mở! 🎉</h2>
            <p>Hãy bắt đầu hành trình tìm kiếm món quà bí mật.</p>
            <button className="btn btn-primary" onClick={onStart}>
              Bắt đầu hành trình <ArrowRight size={16} />
            </button>
          </div>
          <Heart size={40} className="transition-heart" />
          <Confetti count={30} className="confetti-bottom" />
        </div>
      )}
    </section>
  );
}
