import { moveItem } from './list-utils';

describe('moveItem', () => {
  it('moves an item forward and backward in place', () => {
    const list = ['a', 'b', 'c', 'd'];
    moveItem(list, 0, 2);
    expect(list).toEqual(['b', 'c', 'a', 'd']);
    moveItem(list, 3, 0);
    expect(list).toEqual(['d', 'b', 'c', 'a']);
  });

  it('ignores invalid movements without mutating the list', () => {
    const list = ['a', 'b'];
    moveItem(list, 1, 1);
    moveItem(list, -1, 0);
    moveItem(list, 0, 9);
    expect(list).toEqual(['a', 'b']);
  });
});
