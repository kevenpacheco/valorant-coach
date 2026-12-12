import { t } from '@/i18n';
import { APP_NAME } from '@/lib/app';

export function Footer() {
  return (
    <footer className="px-10 py-4 text-[11px] leading-[15px] text-muted">
      <p className="max-w-[640px]">{t('footer.riot', { app: APP_NAME })}</p>
    </footer>
  );
}
