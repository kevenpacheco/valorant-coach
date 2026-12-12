import { t } from '@/i18n';

/** "Nova análise" ainda não existe: entra na etapa 2 do painel. */
export default function NewAnalysisPage() {
  const step = 2;
  return (
    <div>
      <h1 className="mb-6 text-3xl">{t('common.newAnalysis')}</h1>
      <div className="chamfer max-w-lg border border-dashed border-line p-8">
        <h2 className="mb-2 text-brand">{t('comingSoon.title')}</h2>
        <p className="text-muted">{t('comingSoon.body', { step })}</p>
      </div>
    </div>
  );
}
