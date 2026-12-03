const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const records = value => Array.isArray(value) && value.every(item => object(item) && ['string', 'number'].includes(typeof item.id));

// Apply this device's edits to the latest server value, preserving unrelated edits.
export function mergeChanges(base, local, remote) {
  if (same(base, local)) return remote;
  if (same(base, remote)) return local;
  if (records(base) && records(local) && records(remote)) {
    const before = new Map(base.map(item => [item.id, item]));
    const after = new Map(local.map(item => [item.id, item]));
    const result = new Map(remote.map(item => [item.id, item]));
    for (const [id, old] of before) {
      if (!after.has(id)) result.delete(id);
      else if (!same(old, after.get(id)) && result.has(id)) result.set(id, mergeChanges(old, after.get(id), result.get(id)));
    }
    for (const [id, item] of after) if (!before.has(id)) result.set(id, result.has(id) ? mergeChanges({}, item, result.get(id)) : item);
    return [...result.values()];
  }
  if (object(base) && object(local) && object(remote)) {
    const result = new Map(Object.entries(remote));
    for (const key of new Set([...Object.keys(base), ...Object.keys(local)])) {
      if (same(base[key], local[key])) continue;
      if (!(key in local)) result.delete(key);
      else result.set(key, mergeChanges(base[key], local[key], remote[key]));
    }
    return Object.fromEntries(result);
  }
  return local;
}

// A legacy import adds missing records; it never replaces newer server values.
export function mergeImported(remote, incoming, tombstones = [], path = '$') {
  if (remote === undefined) return incoming;
  if (records(remote) && records(incoming)) {
    const result = new Map(remote.map(item => [item.id, item]));
    for (const item of incoming) {
      const itemPath = `${path}/${item.id}`;
      if (tombstones.includes(itemPath)) continue;
      result.set(item.id, result.has(item.id) ? mergeImported(result.get(item.id), item, tombstones, itemPath) : item);
    }
    return [...result.values()];
  }
  if (object(remote) && object(incoming)) return Object.fromEntries([...new Set([...Object.keys(incoming), ...Object.keys(remote)])]
    .map(key => [key, mergeImported(remote[key], incoming[key], tombstones, `${path}/${key}`)]));
  return remote;
}
export function deletedPaths(before, after, path = '$') {
  if (records(before) && records(after)) {
    const next = new Map(after.map(item => [item.id, item]));
    return before.flatMap(item => next.has(item.id) ? deletedPaths(item, next.get(item.id), `${path}/${item.id}`) : [`${path}/${item.id}`]);
  }
  if (object(before) && object(after)) return Object.keys(before).flatMap(key => deletedPaths(before[key], after[key], `${path}/${key}`));
  return [];
}

