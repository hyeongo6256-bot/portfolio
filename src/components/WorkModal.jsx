import { useEffect, useMemo, useState } from 'react';

const hasKorean = (text) => /[가-힣]/.test(text);

function buildPages(project) {
  const { tag, title, date, subline, description, exhibit, thumbImage, thumbPosition, thumbVideo, leadImages, customPages, details } = project;

  if (customPages && leadImages?.length) {
    return leadImages
      .filter(Boolean)
      .map((item, i) => (typeof item === 'string' ? { type: 'image', src: item, alt: `${title} ${i + 1}` } : item));
  }

  const pages = [];

  leadImages?.forEach((src, i) => {
    if (src) pages.push({ type: 'image', src, alt: `${title} ${i + 1}` });
  });

  pages.push({ type: 'cover', tag, title, date, subline, description, exhibit });

  if (thumbVideo) {
    pages.push({ type: 'video', src: thumbVideo, poster: thumbImage });
  } else if (thumbImage) {
    pages.push({ type: 'image', src: thumbImage, alt: title, position: thumbPosition });
  }

  details?.sections?.forEach((section) => {
    pages.push({ type: 'section', heading: section.heading, body: section.body });
  });

  details?.gallery?.forEach((item, i) => {
    if (!item) return;
    if (typeof item === 'string') {
      pages.push({ type: 'image', src: item, alt: `${title} 이미지 ${i + 1}` });
    } else {
      pages.push(item);
    }
  });

  return pages;
}

function ImageThenVideoInset({ image, bgImage, video, box, delay }) {
  const [showVideo, setShowVideo] = useState(false);

  useEffect(() => {
    setShowVideo(false);
    const timer = setTimeout(() => setShowVideo(true), delay ?? 2000);
    return () => clearTimeout(timer);
  }, [image, bgImage, video, delay]);

  if (!showVideo) {
    return <img src={image} className="work-book__video-overlay-bg" />;
  }

  return (
    <>
      <img src={bgImage} className="work-book__video-overlay-bg" />
      <video
        src={video}
        autoPlay
        playsInline
        controls
        className="work-book__video-overlay-video work-book__video-overlay-video--contain"
        style={{
          left: `${box.left * 100}%`,
          top: `${box.top * 100}%`,
          width: `${box.width * 100}%`,
          height: `${box.height * 100}%`,
        }}
      />
    </>
  );
}

function Page({ page, pageNumber }) {
  if (!page) return <div className="work-book__page" />;

  if (page.type === 'video-spread' || page.type === 'spread-filler') {
    return <div className="work-book__page" />;
  }

  if (page.type === 'image') {
    return (
      <div className="work-book__page work-book__page--image">
        <img
          src={page.src}
          alt={page.alt}
          style={page.position ? { objectPosition: page.position } : undefined}
        />
      </div>
    );
  }

  if (page.type === 'video') {
    return (
      <div className="work-book__page work-book__page--video-fill">
        <video src={page.src} className="work-book__video-fill-bg" autoPlay muted loop playsInline />
        <video src={page.src} poster={page.poster} controls playsInline className="work-book__video-fill-fg" />
      </div>
    );
  }

  if (page.type === 'image-video-inset-delay') {
    return (
      <div className="work-book__page work-book__page--image work-book__page--video-overlay">
        <ImageThenVideoInset
          image={page.image}
          bgImage={page.bgImage}
          video={page.video}
          box={page.box}
          delay={page.delay}
        />
      </div>
    );
  }

  if (page.type === 'video-insert') {
    return (
      <div className="work-book__page work-book__page--image work-book__page--video-overlay">
        <img src={page.bgImage} className="work-book__video-overlay-bg" />
        <video
          src={page.video}
          controls
          autoPlay
          muted
          loop
          playsInline
          className="work-book__video-overlay-video"
          style={{ top: `${page.boxTop * 100}%`, height: `${page.boxHeight * 100}%` }}
        />
      </div>
    );
  }

  if (page.type === 'section') {
    const bodyParagraphs = Array.isArray(page.body) ? page.body : [page.body];
    return (
      <div className="work-book__page work-book__page--text">
        <h4>{page.heading}</h4>
        {bodyParagraphs.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
        <div className="work-book__page-footer">
          <span>{pageNumber}</span>
        </div>
      </div>
    );
  }

  const paragraphs = Array.isArray(page.description)
    ? page.description
    : page.description
      ? [page.description]
      : [];

  return (
    <div className="work-book__page work-book__page--text">
      <span className="work-card__tag">{page.tag}</span>
      <h3>{page.title}</h3>
      {page.date && <p className="work-modal__date">{page.date}</p>}
      {page.subline && <p className="work-modal__subline">{page.subline}</p>}
      {paragraphs.map((paragraph, i) => {
        const isLangBreak = i > 0 && hasKorean(paragraphs[i - 1]) && !hasKorean(paragraph);
        return (
          <p key={i} className={isLangBreak ? 'work-modal__lang-break' : undefined}>
            {paragraph}
          </p>
        );
      })}
      <div className="work-book__page-footer">
        <span>{pageNumber}</span>
        {page.exhibit && <span>{page.exhibit}</span>}
      </div>
    </div>
  );
}

export default function WorkModal({ project, onClose }) {
  const pages = useMemo(() => buildPages(project), [project]);
  const spreadCount = Math.ceil(pages.length / 2);
  const [spreadIndex, setSpreadIndex] = useState(0);

  const goPrev = () => setSpreadIndex((i) => Math.max(0, i - 1));
  const goNext = () => setSpreadIndex((i) => Math.min(spreadCount - 1, i + 1));

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') goNext();
      if (event.key === 'ArrowLeft') goPrev();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, spreadCount]);

  useEffect(() => {
    const scrollY = window.scrollY;
    const { body } = document;
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    return () => {
      body.style.position = '';
      body.style.top = '';
      body.style.left = '';
      body.style.right = '';
      window.scrollTo(0, scrollY);
    };
  }, []);

  const leftIndex = spreadIndex * 2;
  const rightIndex = leftIndex + 1;
  const leftPage = pages[leftIndex];
  const isVideoSpread = leftPage?.type === 'video-spread';

  return (
    <div className="work-modal-overlay" onClick={onClose}>
      <div className="work-modal work-book" onClick={(event) => event.stopPropagation()}>
        <button className="work-modal__close" onClick={onClose} aria-label="닫기">×</button>
        <button
          type="button"
          className="work-book__nav-btn work-book__nav-btn--prev"
          onClick={goPrev}
          disabled={spreadIndex === 0}
          aria-label="이전 페이지"
        >
          ‹
        </button>
        <button
          type="button"
          className="work-book__nav-btn work-book__nav-btn--next"
          onClick={goNext}
          disabled={spreadIndex === spreadCount - 1}
          aria-label="다음 페이지"
        >
          ›
        </button>
        <div className={`work-book__spread${isVideoSpread ? ' work-book__spread--video-spread' : ''}`}>
          <Page key={leftIndex} page={leftPage} pageNumber={String(leftIndex + 1).padStart(2, '0')} />
          <Page key={rightIndex} page={pages[rightIndex]} pageNumber={String(rightIndex + 1).padStart(2, '0')} />
          {isVideoSpread && (
            <>
              <video
                key={`spread-video-fg-${leftIndex}`}
                src={leftPage.src}
                className="work-book__video-spread-fg"
                controls
                autoPlay
                playsInline
              />
            </>
          )}
        </div>
        <span className="work-book__page-count">{spreadIndex + 1} / {spreadCount}</span>
      </div>
    </div>
  );
}
