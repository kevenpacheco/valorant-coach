import { t } from '@/i18n';
import { APP_NAME } from '@/lib/app';

export function Footer() {
  return <footer className="px-6 py-4 text-[11px] leading-relaxed text-muted">{t('footer.riot', { app: APP_NAME })}</footer>;
}
