/** Reordena una lista en el mismo array (útil para tarjetas y bullets). */
export function moveItem<T>(list: T[], from: number, to: number): void {
  if (
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= list.length ||
    to >= list.length
  ) {
    return;
  }
  const [item] = list.splice(from, 1);
  list.splice(to, 0, item);
}
