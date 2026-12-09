import { t, type MessageKey } from '@/i18n';

export function ComingSoon({ title, step }: { title: MessageKey; step: number }) {
  return (
    <div>
      <h1 className="mb-6 text-3xl">{t(title)}</h1>
      <div className="chamfer max-w-lg border border-dashed border-line p-8">
        <h2 className="mb-2 text-brand">{t('comingSoon.title')}</h2>
        <p className="text-muted">{t('comingSoon.body', { step })}</p>
      </div>
    </div>
  );
}
