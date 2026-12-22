"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";

const FilmCanvas = dynamic(() => import("./FilmCanvas"), {
  ssr: false,
  loading: () => null,
});

const GREETING = "Giáng Sinh an lành 🎄";
const MUSIC_PATH = "/audio/merry-christmas.mp3";
const MISSING_MUSIC_MESSAGE = "Chưa có bản thu có lời. Thêm file nhạc được phép sử dụng vào public/audio/merry-christmas.mp3.";
const AUTOPLAY_BLOCKED_MESSAGE = "Trình duyệt chặn tự phát nhạc. Chạm “Bật nhạc Noel” để nghe.";
const LETTER_LINES = [
  { text: "Không phải món quà đắt tiền.", className: "wish-first" },
  { text: "Là một bữa cơm ấm.", className: "wish-highlight" },
  { text: "Không phải chỉ là hạt gạo.", className: "wish-first" },
  { text: "Là bao nắng mưa gom lại.", className: "wish-highlight" },
  { text: "Không phải lời chúc cầu kỳ.", className: "wish-first" },
  { text: "Là mong bạn luôn no đủ, bình an.", className: "wish-highlight" },
  { text: GREETING, className: "holiday-greeting" },
];

function WishLetter({ onLineStart }) {
  const [characters, setCharacters] = useState(() => LETTER_LINES.map(() => 0));
  const [activeLine, setActiveLine] = useState(0);
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    let lineIndex = 0;
    let characterIndex = 0;
    let timer;
    let mounted = true;

    onLineStart(LETTER_LINES[0].text);

    function typeNextCharacter() {
      if (!mounted) return;
      const charactersInLine = Array.from(LETTER_LINES[lineIndex].text);

      if (characterIndex < charactersInLine.length) {
        characterIndex += 1;
        const visibleCharacters = characterIndex;
        const currentLine = lineIndex;
        const character = charactersInLine[characterIndex - 1];
        setCharacters((previous) => previous.map((count, index) => (
          index === currentLine ? visibleCharacters : count
        )));
        const punctuationDelay = /[.!?🎄]/u.test(character) ? 150 : 0;
        timer = setTimeout(typeNextCharacter, 42 + punctuationDelay);
        return;
      }

      lineIndex += 1;
      characterIndex = 0;
      if (lineIndex >= LETTER_LINES.length) {
        setComplete(true);
        return;
      }

      setActiveLine(lineIndex);
      onLineStart(LETTER_LINES[lineIndex].text);
      const linePause = lineIndex % 2 === 0 ? 420 : 260;
      timer = setTimeout(typeNextCharacter, linePause);
    }

    timer = setTimeout(typeNextCharacter, 450);
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [onLineStart]);

  return (
    <section
      className={`wish-panel${complete ? " wish-panel--complete" : ""}`}
      aria-label="Lời chúc Giáng Sinh"
      aria-live={complete ? "polite" : "off"}
      aria-atomic="true"
    >
      <div className="wish-letter">
        {LETTER_LINES.map((line, index) => {
          const visibleText = Array.from(line.text).slice(0, characters[index]).join("");
          if (!visibleText && index !== activeLine) return null;
          return (
            <p className={line.className} key={line.text}>
              {visibleText}
              {!complete && index === activeLine && <span className="typing-caret" aria-hidden="true" />}
            </p>
          );
        })}
      </div>
    </section>
  );
}

export default function Home() {
  const [recipient, setRecipient] = useState("bạn");
  const [particleText, setParticleText] = useState(LETTER_LINES[0].text);
  const [welcome, setWelcome] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicIssue, setMusicIssue] = useState("");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [lowPower, setLowPower] = useState(true);
  const audioRef = useRef(null);
  const fadeTimer = useRef(null);
  const welcomeTimer = useRef(null);
  const welcomed = useRef(false);

  useEffect(() => {
    const name = new URLSearchParams(window.location.search).get("to");
    if (name?.trim()) setRecipient(name.trim().slice(0, 40));

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(preference.matches);
    updateMotion();
    preference.addEventListener("change", updateMotion);

    const deviceMemory = navigator.deviceMemory || 4;
    setLowPower(
      navigator.hardwareConcurrency <= 4
      || deviceMemory <= 4
      || window.matchMedia("(max-width: 700px)").matches,
    );

    return () => preference.removeEventListener("change", updateMotion);
  }, []);

  useEffect(() => () => {
    if (fadeTimer.current) clearInterval(fadeTimer.current);
    if (welcomeTimer.current) clearTimeout(welcomeTimer.current);
    audioRef.current?.pause();
  }, []);

  const handleLetterLineStart = useCallback((text) => setParticleText(text), []);

  const beginWelcome = useCallback(() => {
    if (welcomed.current) return;
    welcomed.current = true;
    setWelcome(true);
    welcomeTimer.current = setTimeout(() => setWelcome(false), 7900);
  }, []);

  const fadeVolume = useCallback((audio, target, duration, onComplete) => {
    if (fadeTimer.current) clearInterval(fadeTimer.current);
    const startVolume = audio.volume;
    const startTime = performance.now();
    fadeTimer.current = setInterval(() => {
      const progress = Math.min(1, (performance.now() - startTime) / duration);
      audio.volume = startVolume + (target - startVolume) * progress;
      if (progress === 1) {
        clearInterval(fadeTimer.current);
        fadeTimer.current = null;
        onComplete?.();
      }
    }, 40);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0;
    audio.play()
      .then(() => {
        setMusicPlaying(true);
        fadeVolume(audio, 0.34, 1800);
      })
      .catch((error) => {
        setMusicPlaying(false);
        setMusicIssue(
          error.name === "NotAllowedError"
            ? AUTOPLAY_BLOCKED_MESSAGE
            : audio.error
              ? MISSING_MUSIC_MESSAGE
              : "Không thể tự phát nhạc. Chạm “Bật nhạc Noel” để thử lại.",
        );
      });
  }, [fadeVolume]);

  async function toggleMusic() {
    const audio = audioRef.current;
    if (!audio) return;
    beginWelcome();
    setMusicIssue("");

    if (!audio.paused) {
      fadeVolume(audio, 0, 360, () => {
        audio.pause();
        audio.currentTime = 0;
      });
      return;
    }

    audio.volume = 0;
    try {
      await audio.play();
      setMusicPlaying(true);
      fadeVolume(audio, 0.34, 1800);
    } catch (error) {
      setMusicPlaying(false);
      setMusicIssue(
        error.name === "NotAllowedError"
          ? AUTOPLAY_BLOCKED_MESSAGE
          : audio.error || error.name === "NotSupportedError"
            ? MISSING_MUSIC_MESSAGE
            : "Không thể phát nhạc. Hãy kiểm tra file âm thanh trong thư mục public/audio.",
      );
    }
  }

  function handleMusicError() {
    setMusicPlaying(false);
    setMusicIssue(MISSING_MUSIC_MESSAGE);
  }

  function handleMusicPlay() {
    setMusicPlaying(true);
    setMusicIssue("");
  }

  function handleMusicPause() {
    setMusicPlaying(false);
  }

  return (
    <main className="christmas-world">
      <FilmCanvas
        lowPower={lowPower}
        reducedMotion={reducedMotion}
        welcome={welcome}
        text={particleText}
      />

      <header className="top-bar">
        <div className="title-block">
          <h1>Món quà Noel dành cho {recipient}</h1>
        </div>
        <div className="music-control">
          <button
            className={`music-button${musicPlaying ? " is-playing" : ""}`}
            type="button"
            onClick={toggleMusic}
            aria-label={musicPlaying ? "Tắt nhạc Noel" : "Bật nhạc Noel"}
            aria-pressed={musicPlaying}
          >
            {musicPlaying && <span className="record-disc" aria-hidden="true" />}
            <span>{musicPlaying ? "Tắt nhạc" : "🎄 Bật nhạc Noel"}</span>
          </button>
          {musicPlaying && <p className="music-playing-note">Đang phát · chạm để tắt</p>}
          {musicIssue && <p className="music-issue" role="status">{musicIssue}</p>}
        </div>
      </header>

      <WishLetter onLineStart={handleLetterLineStart} />

      <audio
        ref={audioRef}
        src={MUSIC_PATH}
        loop
        autoPlay
        preload="auto"
        onError={handleMusicError}
        onPlay={handleMusicPlay}
        onPause={handleMusicPause}
      />
    </main>
  );
}
