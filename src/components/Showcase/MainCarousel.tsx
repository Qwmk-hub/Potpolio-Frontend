import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { mainImages } from "../../data/mainImages";
import "./MainCarousel.css";

const AUTOPLAY_DELAY = 3000;
const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function CarouselImage({ image, index }: { image: (typeof mainImages)[number]; index: number }) {
  const [failed, setFailed] = useState(false);

  return failed ? (
    <p className="main-carousel__error">사진을 불러오지 못했습니다.</p>
  ) : (
    <img
      className="main-carousel__image"
      src={image.src}
      alt={image.alt}
      loading={index === 0 ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}

export default function MainCarousel() {
  const [autoplay] = useState(() => Autoplay({
    delay: AUTOPLAY_DELAY,
    playOnInit: false,
    // Resume after dragging only when the user hasn't explicitly paused.
    stopOnInteraction: true,
    stopOnFocusIn: false,
  }));
  const [viewportRef, carousel] = useEmblaCarousel({ loop: true }, [autoplay]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progressKey, setProgressKey] = useState(0);
  const wantsAutoplay = useRef(!reduceMotion());

  useEffect(() => {
    if (!carousel) return;
    const updateSelection = () => setSelectedIndex(carousel.selectedScrollSnap());
    const onPlay = () => setIsPlaying(true);
    const onStop = () => setIsPlaying(false);
    const onTimerSet = () => setProgressKey((key) => key + 1);
    const restorePlayback = () => {
      if (wantsAutoplay.current && !document.hidden) autoplay.play(reduceMotion());
      else autoplay.stop();
    };
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionPreferenceChange = () => {
      if (motionPreference.matches) {
        wantsAutoplay.current = false;
        autoplay.stop();
      }
    };
    updateSelection();
    carousel.on("select", updateSelection).on("reInit", updateSelection)
      .on("autoplay:play", onPlay).on("autoplay:stop", onStop)
      .on("autoplay:timerset", onTimerSet)
      .on("reInit", restorePlayback).on("pointerUp", restorePlayback);
    document.addEventListener("visibilitychange", restorePlayback);
    motionPreference.addEventListener("change", onMotionPreferenceChange);
    restorePlayback();
    return () => {
      carousel.off("select", updateSelection).off("reInit", updateSelection)
        .off("autoplay:play", onPlay).off("autoplay:stop", onStop)
        .off("autoplay:timerset", onTimerSet)
        .off("reInit", restorePlayback).off("pointerUp", restorePlayback);
      document.removeEventListener("visibilitychange", restorePlayback);
      motionPreference.removeEventListener("change", onMotionPreferenceChange);
      autoplay.stop();
    };
  }, [carousel, autoplay]);

  const previous = () => {
    carousel?.scrollPrev(reduceMotion());
    autoplay.reset();
  };
  const next = () => {
    carousel?.scrollNext(reduceMotion());
    autoplay.reset();
  };
  const togglePlayback = () => {
    wantsAutoplay.current = !wantsAutoplay.current;
    if (wantsAutoplay.current) autoplay.play(reduceMotion());
    else autoplay.stop();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      previous();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      next();
    }
  };

  return (
    <div
      className="main-carousel"
      role="region"
      aria-roledescription="캐러셀"
      aria-label="포트폴리오 활동 사진"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <div className="main-carousel__viewport" ref={viewportRef}>
        <div className="main-carousel__track">
          {mainImages.map((image, index) => (
            <div
              className="main-carousel__slide"
              key={image.file}
              role="group"
              aria-roledescription="슬라이드"
              aria-label={`${index + 1} / ${mainImages.length}`}
              aria-hidden={index !== selectedIndex}
            >
              <CarouselImage image={image} index={index} />
              <div className="main-carousel__caption">
                <p className="main-carousel__subtitle" lang="en">{image.subtitle}</p>
                <h2 className="main-carousel__title">{image.title}</h2>
              </div>
            </div>
          ))}
        </div>
      </div>

      <button className="main-carousel__arrow main-carousel__arrow--previous" type="button" aria-label="이전 사진" onClick={previous} disabled={!carousel}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg>
      </button>
      <button className="main-carousel__arrow main-carousel__arrow--next" type="button" aria-label="다음 사진" onClick={next} disabled={!carousel}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m10 6 6 6-6 6" /></svg>
      </button>

      <div className="main-carousel__controls">
        <div className="main-carousel__dots" role="group" aria-label="사진 선택">
          {mainImages.map((image, index) => (
            <button
              className="main-carousel__dot"
              key={image.file}
              type="button"
              aria-label={`${index + 1}번째 사진 보기`}
              aria-current={selectedIndex === index ? "true" : undefined}
              disabled={!carousel}
              onClick={() => {
                carousel?.scrollTo(index, reduceMotion());
                autoplay.reset();
              }}
            />
          ))}
        </div>
        <span className="main-carousel__count" aria-live={isPlaying ? "off" : "polite"} aria-atomic="true">
          <span className="main-carousel__sr-only">현재 사진 </span>
          {selectedIndex + 1} / {mainImages.length}
        </span>
      </div>

      <button
        className="main-carousel__playback"
        type="button"
        aria-label={isPlaying ? "자동 재생 일시정지" : "자동 재생 시작"}
        title={isPlaying ? "자동 재생 일시정지" : "자동 재생 시작"}
        onClick={togglePlayback}
        disabled={!carousel}
      >
        {isPlaying ? (
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="6" width="3" height="12" rx=".7" /><rect x="14" y="6" width="3" height="12" rx=".7" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13L18 12z" /></svg>
        )}
      </button>
      <div className="main-carousel__progress" aria-hidden="true">
        <div
          className="main-carousel__progress-fill"
          key={progressKey}
          style={{ animationDuration: `${AUTOPLAY_DELAY}ms`, animationPlayState: isPlaying ? "running" : "paused" }}
        />
      </div>
    </div>
  );
}
