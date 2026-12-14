'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, CircleAlert, CircleX, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useRankArt } from '@/assets/game';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageSkeleton, Skeleton, SkeletonLine } from '@/components/ui/skeleton';
import { t, tDynamic } from '@/i18n';
import { api, errorText } from '@/lib/api';
import type { ApiKeyStatus, Check, Settings } from '@/lib/types';
import { cn } from '@/lib/utils';

const settingsKey = ['settings'] as const;
const REGIONS = ['br', 'latam', 'na', 'eu', 'ap', 'kr'];
const PLATFORMS = ['pc', 'console'];

function useSaveMutation<T>(mutationFn: (body: T) => Promise<void>) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => client.invalidateQueries({ queryKey: settingsKey }) });
}

function Feedback({ mutation }: { mutation: { error: unknown; isSuccess: boolean } }) {
  if (mutation.error) return <Alert>{errorText(mutation.error)}</Alert>;
  if (mutation.isSuccess) return <Alert tone="ok">{t('common.saved')}</Alert>;
  return null;
}

function RankBadge({ rank }: { rank: NonNullable<NonNullable<Settings['riotAccount']>['rank']> }) {
  const art = useRankArt(rank.tier);
  return (
    <div className="mt-5 flex items-center gap-3 border-t border-line pt-4">
      {art.icon && <img src={art.icon} alt="" className="h-10 w-10" />}
      <div>
        <p className="font-display text-lg uppercase">
          {art.name ?? rank.name}
          {rank.rr !== null && <span className="ml-2 text-sm text-muted">{rank.rr} RR</span>}
        </p>
        <p className="text-xs text-muted">
          {t('settings.riot.rankCheckedAt', { date: new Date(rank.checkedAt).toLocaleString('pt-BR') })}
        </p>
      </div>
    </div>
  );
}

function RiotAccountCard({ account }: { account: Settings['riotAccount'] }) {
  const [form, setForm] = useState({ name: '', tag: '', region: 'br', platform: 'pc' });
  useEffect(() => {
    if (account) setForm({ name: account.name, tag: account.tag, region: account.region, platform: account.platform });
  }, [account]);
  const save = useSaveMutation((body: typeof form) => api('PUT', '/api/settings/riot-account', body));
  const set = (field: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [field]: e.target.value });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(form);
  };

  return (
    <Card>
      <CardTitle>{t('settings.riot.title')}</CardTitle>
      <CardDescription>{t('settings.riot.description')}</CardDescription>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid grid-cols-[1fr_7rem] gap-3">
          <div>
            <Label htmlFor="riot-name">{t('settings.riot.name')}</Label>
            <Input id="riot-name" required maxLength={32} value={form.name} onChange={set('name')} />
          </div>
          <div>
            <Label htmlFor="riot-tag">{t('settings.riot.tag')}</Label>
            <Input id="riot-tag" required maxLength={9} placeholder="#BR1" value={form.tag} onChange={set('tag')} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="riot-region">{t('settings.riot.region')}</Label>
            <Select id="riot-region" value={form.region} onChange={set('region')}>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r.toUpperCase()}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="riot-platform">{t('settings.riot.platform')}</Label>
            <Select id="riot-platform" value={form.platform} onChange={set('platform')}>
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p.toUpperCase()}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <Feedback mutation={save} />
        <div className="flex items-center justify-between gap-3">
          {account && (
            <span className={cn('flex items-center gap-1.5 text-sm', account.verified ? 'text-ok' : 'text-muted')}>
              {account.verified && <ShieldCheck className="h-4 w-4" aria-hidden />}
              {t(account.verified ? 'settings.riot.verified' : 'settings.riot.notVerified')}
            </span>
          )}
          <Button type="submit" disabled={save.isPending} className="ml-auto">
            {t(save.isPending ? 'common.saving' : 'common.save')}
          </Button>
        </div>
      </form>
      {account?.rank && <RankBadge rank={account.rank} />}
    </Card>
  );
}

function ApiKeyField({ provider, status }: { provider: 'gemini' | 'henrik'; status: ApiKeyStatus }) {
  const [value, setValue] = useState('');
  const save = useSaveMutation((v: string) => api('PUT', `/api/settings/api-keys/${provider}`, { value: v }));
  const remove = useSaveMutation((_: void) => api('DELETE', `/api/settings/api-keys/${provider}`));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(value, { onSuccess: () => setValue('') });
  };

  return (
    <form onSubmit={submit} className="border-t border-line pt-4 first:border-t-0 first:pt-0">
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <Label htmlFor={`key-${provider}`} className="mb-0">
          {t(provider === 'gemini' ? 'settings.keys.gemini' : 'settings.keys.henrik')}
        </Label>
        <span className={cn('text-xs', status.configured ? 'text-ok' : 'text-warn')}>
          {status.configured ? t('settings.keys.configured', { last4: status.last4 }) : t('settings.keys.notConfigured')}
        </span>
      </div>
      <div className="flex gap-2">
        <Input
          id={`key-${provider}`}
          type="password"
          autoComplete="off"
          minLength={8}
          required
          placeholder={t(status.configured ? 'settings.keys.replacePlaceholder' : 'settings.keys.placeholder')}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <Button type="submit" disabled={save.isPending}>
          {t('common.save')}
        </Button>
        {status.configured && (
          <Button type="button" variant="ghost" onClick={() => remove.mutate()} disabled={remove.isPending}>
            {t('common.remove')}
          </Button>
        )}
      </div>
      <p className="mt-1 text-xs text-muted">{t(provider === 'gemini' ? 'settings.keys.geminiHelp' : 'settings.keys.henrikHelp')}</p>
      <div className="mt-2">
        <Feedback mutation={save.error || save.isSuccess ? save : remove} />
      </div>
    </form>
  );
}

function GeminiModelsCard({ models }: { models: string[] }) {
  const [text, setText] = useState(models.join('\n'));
  useEffect(() => setText(models.join('\n')), [models]);
  const save = useSaveMutation((list: string[]) => api('PUT', '/api/settings/gemini-models', { models: list }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(text.split(/\s+/).filter(Boolean));
  };

  return (
    <Card>
      <CardTitle>{t('settings.models.title')}</CardTitle>
      <CardDescription>{t('settings.models.description')}</CardDescription>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <textarea
          aria-label={t('settings.models.title')}
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full border border-field-line bg-ink px-3 py-2 font-mono text-sm text-bone focus:border-brand focus:outline-none"
        />
        <Feedback mutation={save} />
        <Button type="submit" disabled={save.isPending} className="self-end">
          {t(save.isPending ? 'common.saving' : 'common.save')}
        </Button>
      </form>
    </Card>
  );
}

const STATUS_ICON = {
  ok: <CheckCircle2 className="h-5 w-5 shrink-0 text-ok" aria-hidden />,
  warning: <CircleAlert className="h-5 w-5 shrink-0 text-warn" aria-hidden />,
  error: <CircleX className="h-5 w-5 shrink-0 text-brand" aria-hidden />,
};

function DiagnosticsCard() {
  const client = useQueryClient();
  const run = useMutation({
    mutationFn: () => api<{ checks: Check[] }>('POST', '/api/diagnostics'),
    // The Henrik check refreshes the Rank and verifies the Riot account.
    onSuccess: () => client.invalidateQueries({ queryKey: settingsKey }),
  });

  return (
    <Card>
      <CardTitle>{t('settings.diagnostics.title')}</CardTitle>
      <CardDescription>{t('settings.diagnostics.description')}</CardDescription>
      {run.data && (
        <ul className="mb-5 flex flex-col gap-3">
          {run.data.checks.map((check) => (
            <li key={check.id} className="flex gap-3">
              {STATUS_ICON[check.status]}
              <div>
                <p className="font-semibold">{t(`settings.diagnostics.checks.${check.id}`)}</p>
                <p className="text-sm text-muted">
                  {tDynamic(`settings.diagnostics.codes.${check.code}`, check.params) ?? check.code}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {run.error && (
        <div className="mb-4">
          <Alert>{errorText(run.error)}</Alert>
        </div>
      )}
      <Button onClick={() => run.mutate()} disabled={run.isPending}>
        {t(run.isPending ? 'settings.diagnostics.running' : 'settings.diagnostics.run')}
      </Button>
    </Card>
  );
}

/** Os avisos das outras telas apontam para um campo (/settings#key-henrik): ele só existe depois que os dados chegam. */
function useFocusOnHash(ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    const field = document.getElementById(window.location.hash.slice(1));
    field?.scrollIntoView({ block: 'center' });
    field?.focus({ preventScroll: true });
  }, [ready]);
}

function FieldSkeleton({ label }: { label: string }) {
  return (
    <div>
      <Label>{label}</Label>
      <Skeleton className="h-10" />
    </div>
  );
}

function KeySkeleton({ label, help }: { label: string; help: string }) {
  return (
    <div className="border-t border-line pt-4 first:border-t-0 first:pt-0">
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <Label className="mb-0">{label}</Label>
        <Skeleton className="h-2.5 w-[106px]" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-10 flex-1" />
        <Skeleton className="chamfer-sm h-10 w-[86px]" />
        <Skeleton className="chamfer-sm h-10 w-[98px]" />
      </div>
      <p className="mt-1 text-xs text-muted">{help}</p>
    </div>
  );
}

/** Os três primeiros cards: os de baixo ficam fora da tela. */
function SettingsSkeleton() {
  return (
    <PageSkeleton className="mx-auto max-w-[960px] gap-0">
      <h1 className="mb-8 text-3xl">{t('settings.title')}</h1>
      <div className="flex flex-col gap-6">
        <Card>
          <CardTitle>{t('settings.riot.title')}</CardTitle>
          <CardDescription>{t('settings.riot.description')}</CardDescription>
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-[1fr_7rem] gap-3">
              <FieldSkeleton label={t('settings.riot.name')} />
              <FieldSkeleton label={t('settings.riot.tag')} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FieldSkeleton label={t('settings.riot.region')} />
              <FieldSkeleton label={t('settings.riot.platform')} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <SkeletonLine className="h-[19px]" width="w-20" />
              <Skeleton className="chamfer-sm h-10 w-[86px]" />
            </div>
          </div>
          <Skeleton className="mt-5 h-[59px]" />
        </Card>
        <Card>
          <CardTitle>{t('settings.keys.title')}</CardTitle>
          <CardDescription>{t('settings.keys.description')}</CardDescription>
          <div className="flex flex-col gap-4">
            <KeySkeleton label={t('settings.keys.gemini')} help={t('settings.keys.geminiHelp')} />
            <KeySkeleton label={t('settings.keys.henrik')} help={t('settings.keys.henrikHelp')} />
          </div>
        </Card>
        <Card>
          <CardTitle>{t('settings.diagnostics.title')}</CardTitle>
          <CardDescription>{t('settings.diagnostics.description')}</CardDescription>
          <Skeleton className="chamfer-sm h-10 w-[169px]" />
        </Card>
      </div>
    </PageSkeleton>
  );
}

export default function SettingsPage() {
  const { data, error, isPending } = useQuery({ queryKey: settingsKey, queryFn: () => api<Settings>('GET', '/api/settings') });

  useFocusOnHash(data !== undefined);

  if (isPending) return <SettingsSkeleton />;
  if (error) return <Alert>{errorText(error)}</Alert>;

  return (
    <div className="mx-auto max-w-[960px]">
      <h1 className="mb-8 text-3xl">{t('settings.title')}</h1>
      <div className="flex flex-col gap-6">
        <RiotAccountCard account={data.riotAccount} />
        <Card>
          <CardTitle>{t('settings.keys.title')}</CardTitle>
          <CardDescription>{t('settings.keys.description')}</CardDescription>
          <div className="flex flex-col gap-4">
            <ApiKeyField provider="gemini" status={data.apiKeys.gemini} />
            <ApiKeyField provider="henrik" status={data.apiKeys.henrik} />
          </div>
        </Card>
        <DiagnosticsCard />
        <GeminiModelsCard models={data.geminiModels} />
        <Card>
          <CardTitle>{t('settings.recordings.title')}</CardTitle>
          <CardDescription>{t('settings.recordings.description')}</CardDescription>
          <code className="block break-all bg-ink px-3 py-2 text-sm">{data.recordingsFolder}</code>
        </Card>
      </div>
    </div>
  );
}
