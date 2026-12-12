import { t } from '@/i18n';
import { axisTicks, shortDate } from '@/lib/profile';
import { cn } from '@/lib/utils';

export interface ChartPoint {
  /** Data ISO da Partida. */
  date: string;
  map: string;
  value: number;
}

interface LineChartProps {
  label: string;
  /** O valor da última Partida, em destaque. */
  valueText: string;
  hint: string;
  /** Da Partida mais antiga para a mais recente. */
  points: ChartPoint[];
  /** Distância entre os degraus do eixo vertical. */
  step: number;
  format?: (value: number) => string;
}

/** Onde o tooltip se ancora: nas pontas ele cresce para dentro, para o corte do card não esconder. */
function tooltipSide(index: number, count: number) {
  if (count > 1 && index === 0) return 'left-0';
  if (count > 1 && index === count - 1) return 'right-0';
  return 'left-1/2 -translate-x-1/2';
}

/**
 * Um card com a métrica da última Partida e uma linha por Partida (um eixo só, grade sutil, linha `bone`).
 * O desenho é feito em HTML: a linha é um SVG esticado (traço sem escala) e as marcas, os degraus e as datas
 * são posicionados em porcentagem, então o gráfico acompanha a largura do card.
 */
export function LineChart({ label, valueText, hint, points, step, format = String }: LineChartProps) {
  const ticks = axisTicks(Math.max(...points.map((point) => point.value)), step);
  const max = ticks.at(-1)!;
  const x = (index: number) => (points.length === 1 ? 50 : (index / (points.length - 1)) * 100);
  const y = (value: number) => (value / max) * 100;

  return (
    <figure className="chamfer flex flex-col gap-2 bg-surface p-4">
      <figcaption className="text-xs font-semibold uppercase leading-[15px] tracking-wider text-muted">{label}</figcaption>
      <p className="flex items-end gap-2">
        <span className="font-display text-3xl font-medium leading-[36px] tracking-wide tabular-nums">{valueText}</span>
        <span className="text-xs leading-[15px] text-muted">{hint}</span>
      </p>
      <div className="relative h-[134px]">
        <div className="absolute top-2 right-4 left-9 h-[100px]">
          {ticks.map((tick) => (
            <div key={tick} className="absolute right-0 left-0 h-px translate-y-1/2 bg-line" style={{ bottom: `${y(tick)}%` }}>
              <span className="absolute top-1/2 right-full mr-2 -translate-y-1/2 text-[11px] leading-[14px] tabular-nums text-muted">
                {format(tick)}
              </span>
            </div>
          ))}
          <div className="absolute inset-y-0 right-4 left-4">
            {points.length > 1 && (
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 h-full w-full overflow-visible text-bone">
                <polyline
                  points={points.map((point, index) => `${x(index)},${100 - y(point.value)}`).join(' ')}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  className="[vector-effect:non-scaling-stroke]"
                />
              </svg>
            )}
            {points.map((point, index) => {
              const text = t('profile.evolution.point', { date: shortDate(point.date), map: point.map, value: format(point.value) });
              return (
                <div key={point.date} className="absolute" style={{ left: `${x(index)}%`, bottom: `${y(point.value)}%` }}>
                  {/* A marca fica centrada no ponto; o foco por teclado mostra o mesmo tooltip do mouse. */}
                  <span
                    role="img"
                    aria-label={text}
                    tabIndex={0}
                    className="peer absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-bone"
                  />
                  <span
                    role="tooltip"
                    className={cn(
                      'pointer-events-none absolute bottom-3 z-10 hidden whitespace-nowrap bg-raised px-2 py-1 text-xs leading-[15px] peer-hover:block peer-focus-visible:block',
                      tooltipSide(index, points.length),
                    )}
                  >
                    {text}
                  </span>
                </div>
              );
            })}
            {points.map((point, index) => (
              <span
                key={point.date}
                className="absolute top-full mt-2.5 -translate-x-1/2 text-[11px] leading-[14px] text-muted"
                style={{ left: `${x(index)}%` }}
              >
                {shortDate(point.date)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}
