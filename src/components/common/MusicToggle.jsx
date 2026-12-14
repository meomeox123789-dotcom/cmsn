import { useState } from 'react';
import { Music2, VolumeX } from 'lucide-react';

export default function MusicToggle({ enabled = true }) {
  const [musicOn, setMusicOn] = useState(false);
  const [notice, setNotice] = useState('');

  if (!enabled) return null;

  return (
    <button
      className="music-toggle"
      aria-label={musicOn ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
      onClick={() => {
        const audio = document.getElementById('birthday-audio');
        if (!audio) return;
        if (musicOn) {
          audio.pause();
          setMusicOn(false);
        } else {
          audio
            .play()
            .then(() => setMusicOn(true))
            .catch(() => setNotice('Trình duyệt chưa phát được nhạc. Hãy nhấn lại sau!'));
        }
      }}
    >
      {musicOn ? <Music2 size={16} /> : <VolumeX size={16} />}
      <span>{musicOn ? 'Tắt nhạc' : 'Bật nhạc'}</span>
      {notice && <span className="notice">{notice}</span>}
    </button>
  );
}
