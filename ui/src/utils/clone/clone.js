// adapted from https://stackoverflow.com/a/40294058

// Only keys cloneDeep can rebuild structurally are deep-cloned.
// Other keys (URL, Promise, class instances, boxed primitives, ...)
// keep their identity, as they did before Map keys were cloned:
// sending them through the constructor fallback below would throw
// or lose their internal state.
function isCloneableKey(key) {
  if (key === null || typeof key !== 'object') return false

  // exact prototypes only: subclass instances (of Array, Date, RegExp,
  // Set or Map) would lose their prototype and methods if rebuilt as
  // the base type, so they keep their identity like other class
  // instances
  const proto = Object.getPrototypeOf(key)
  return (
    proto === Array.prototype ||
    proto === Date.prototype ||
    proto === RegExp.prototype ||
    proto === Set.prototype ||
    proto === Map.prototype ||
    proto === Object.prototype ||
    proto === null
  )
}

export default function cloneDeep(data, hash = new WeakMap()) {
  if (Object(data) !== data || typeof data === 'function') return data
  if (hash.has(data)) return hash.get(data)

  const result = Array.isArray(data)
    ? // construct without arguments: a custom array constructor may
      // treat a length argument as an element; the source length is
      // restored below so sparse arrays keep their trailing holes
      new data.constructor()
    : data instanceof Date
      ? new Date(data)
      : data instanceof RegExp
        ? new RegExp(data.source, data.flags)
        : data instanceof Set
          ? new Set()
          : data instanceof Map
            ? new Map()
            : typeof data.constructor !== 'function'
              ? Object.create(null)
              : data.prototype !== void 0 &&
                  typeof data.prototype.constructor === 'function'
                ? data
                : // oxlint-disable-next-line new-cap
                  new data.constructor()

  if (
    typeof data.constructor === 'function' &&
    typeof data.valueOf === 'function'
  ) {
    const val = data.valueOf()

    if (Object(val) !== val) {
      // oxlint-disable-next-line new-cap
      const localResult = new data.constructor(val)
      hash.set(data, localResult)
      return localResult
    }
  }

  hash.set(data, result)

  if (Array.isArray(data) && result.length !== data.length) {
    // writing even the same length throws when a custom array
    // constructor froze the result
    result.length = data.length
  }

  if (data instanceof Set) {
    data.forEach(val => {
      result.add(cloneDeep(val, hash))
    })
  } else if (data instanceof Map) {
    data.forEach((val, key) => {
      result.set(
        isCloneableKey(key) ? cloneDeep(key, hash) : key,
        cloneDeep(val, hash)
      )
    })
  }

  return Object.assign(
    result,
    ...Object.keys(data).map(key => ({ [key]: cloneDeep(data[key], hash) }))
  )
}
