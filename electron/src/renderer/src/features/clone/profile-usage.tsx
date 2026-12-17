import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { ProfileUsage } from '@shared/api/types';
import { apiJson, describeError } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { PipelineFailure } from '@/components/pipeline-failure';

export function ProfileUsagePanel({ id }: { id: string }) {
  const { t } = useTranslation();
  const usage = useQuery({
    queryKey: ['profile-usage', id],
    queryFn: ({ signal }) =>
      apiJson<ProfileUsage>(`/profiles/${encodeURIComponent(id)}/usage`, { signal }),
  });
  if (usage.isPending)
    return (
      <p role="status" className="text-xs text-muted-foreground">
        {t('preferences.loading')}
      </p>
    );
  if (usage.isError)
    return (
      <PipelineFailure
        fallback={describeError(usage.error)}
        action={
          <Button type="button" variant="ghost" size="sm" onClick={() => void usage.refetch()}>
            {t('backend.retry')}
          </Button>
        }
      />
    );
  if (!usage.data.synth_total) return null;
  return (
    <section className="space-y-3 border-t border-border/50 pt-4">
      <h3 className="text-sm font-medium">{t('voice_profile.used_title')}</h3>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span>{t('voice_profile.synth_clips', { count: usage.data.synth_total })}</span>
      </div>
    </section>
  );
}
