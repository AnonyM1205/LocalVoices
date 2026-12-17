import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { useGenerationActivity } from '@/hooks/use-generate';
import { runRendererTask } from '@/lib/global-error-recovery';
import { Button } from '@/components/ui/button';
import { longformRoute, useLongformFailure } from '@/lib/longform-activity';

interface TaskAction {
  label: string;
  run: () => void | Promise<void>;
  disabled?: boolean;
}

interface TaskActivity {
  id: string;
  title: string;
  status: string;
  progress?: number | null;
  failed?: boolean;
  error?: string | null;
  actions: TaskAction[];
}

export function useTaskActivity(_enabled: boolean, _open: boolean) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const generation = useGenerationActivity();
  const failedRender = useLongformFailure();
  const rows: TaskActivity[] = [];
  for (const take of generation?.queue ?? []) {
    if (!generation || take.status === 'done' || take.status === 'cancelled') continue;
    const running = take.status === 'running';
    const failed = take.status === 'failed';
    rows.push({
      id: take.id,
      title: take.label,
      status:
        t(take.mode === 'design' ? 'nav.design' : 'nav.clone') +
        ' · ' +
        t(`generationQueue.status.${take.status}`),
      progress: running ? (generation.modelProgress ?? generation.progress) : undefined,
      failed,
      error: take.error,
      actions: [
        failed
          ? { label: t('common.retry'), run: () => generation.retryFailed(take.id) }
          : {
              label: t('common.cancel'),
              run: running ? generation.cancel : () => generation.removeQueued(take.id),
            },
        ...(failed
          ? [{ label: t('generationQueue.clear_finished'), run: generation.clearFinished }]
          : []),
      ],
    });
  }
  if (failedRender) {
    const { mode, title, error, retry, dismiss } = failedRender;
    const workspaceName = t(mode === 'stories' ? 'nav.stories' : 'audiobook.title');
    rows.push({
      id: 'longform-failed',
      title: title || workspaceName,
      status: t('generationQueue.status.failed'),
      failed: true,
      error,
      actions: [
        { label: workspaceName, run: () => navigate({ to: longformRoute(mode) }) },
        ...(retry ? [{ label: t('common.retry'), run: retry }] : []),
        { label: t('common.dismiss'), run: dismiss },
      ],
    });
  }

  return { tasks: rows, checkingBatch: false };
}

export function TaskActivityList({ tasks }: { tasks: TaskActivity[] }) {
  const { t } = useTranslation();
  if (tasks.length === 0) return null;
  return (
    <section aria-label={t('generationQueue.title')} className="space-y-1">
      {tasks.map(({ id, title, status, progress, failed, error, actions }) => (
        <article key={id} className="rounded-lg border border-border/60 px-3 py-2">
          <p className="truncate text-sm font-medium" title={title}>
            {title}
          </p>
          <p className={failed ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>
            {status}
          </p>
          {error && <p className="my-1 line-clamp-2 text-xs text-muted-foreground">{error}</p>}
          {progress !== undefined && (
            <progress
              aria-label={status}
              className="block h-1.5 w-full accent-primary"
              max={100}
              value={
                progress === null || !Number.isFinite(progress)
                  ? undefined
                  : Math.min(100, Math.max(0, progress))
              }
            />
          )}
          <div className="mt-1 flex flex-wrap gap-1">
            {actions.map(({ label, run, disabled }) => (
              <Button
                key={label}
                size="xs"
                variant="ghost"
                disabled={disabled}
                onClick={() => runRendererTask('Task activity action', run)}
              >
                {label}
              </Button>
            ))}
          </div>
        </article>
      ))}
    </section>
  );
}
