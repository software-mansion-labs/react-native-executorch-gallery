import type { ModelSource } from 'react-native-executorch';

/** Lists the remote files the gallery tracks in its download and storage controls. */
export function getModelDownloadSources(source: ModelSource | readonly ModelSource[]): string[] {
  const paths = [source].flat().flatMap((model) => {
    if (typeof model === 'string') return [model];
    if ('programPath' in model) return [model.programPath, model.dataMapPath].flat();
    return [];
  });
  return [...new Set(paths.filter((path) => /^https?:\/\//.test(path)))];
}
