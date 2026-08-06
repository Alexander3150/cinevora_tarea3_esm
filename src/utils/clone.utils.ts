export function cloneEntity<T>(entity: T): T {
  return structuredClone(entity);
}
