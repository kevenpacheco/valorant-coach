import { Play } from 'lucide-react';
import { useCallback, useRef } from 'react';
import { t } from '@/i18n';
import { parseTimestamp } from '@/lib/matches';

/** Estado do player: o timestamp de um Achado chama `seek`, que leva o vídeo até o momento e toca. */
export function useMatchVideo() {
  const frame = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  const seek = useCallback((timestamp: string) => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    frame.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    const element = video.current;
    if (!element) return;
    element.currentTime = parseTimestamp(timestamp);
    element.play().catch(() => {
      // O navegador pode recusar o play; o vídeo já está no momento certo.
    });
  }, []);

  return { frame, video, seek };
}

export function MatchVideo({
  src,
  frame,
  video,
}: {
  src: string | null;
  frame: React.RefObject<HTMLElement | null>;
  video: React.RefObject<HTMLVideoElement | null>;
}) {
  return (
    <section ref={frame} aria-label={t('match.video.label')} className="flex h-[360px] flex-col items-center justify-center gap-3 bg-black">
      {src ? (
        <video ref={video} src={src} controls preload="metadata" className="h-full w-full object-contain" />
      ) : (
        <>
          <Play className="h-12 w-12 text-bone" strokeWidth={1} aria-hidden />
          <p className="text-sm leading-[19px] text-muted">{t('match.video.placeholder')}</p>
        </>
      )}
    </section>
  );
}
