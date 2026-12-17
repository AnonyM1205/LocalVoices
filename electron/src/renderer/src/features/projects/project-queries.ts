import { queryOptions } from '@tanstack/react-query';
import { projectLibrary } from '@/features/longform/project-library';

export const longformProjectsQuery = queryOptions({
  queryKey: ['longform-projects'],
  queryFn: projectLibrary.list,
});
