function toByteView(v) {
  return v.constructor === ArrayBuffer
    ? new Uint8Array(v)
    : new Uint8Array(v.buffer, v.byteOffset, v.byteLength)
}

function hasCustomConversion(aFn, bFn, nativeFn) {
  return (
    typeof aFn === 'function' &&
    aFn !== nativeFn &&
    typeof bFn === 'function' &&
    bFn !== nativeFn
  )
}

export function isDeepEqual(a, b) {
  if (a === b) return true

  if (
    a !== null &&
    b !== null &&
    typeof a === 'object' &&
    typeof b === 'object'
  ) {
    if (a.constructor !== b.constructor) {
      return false
    }

    let length, i

    if (a.constructor === Array) {
      length = a.length

      if (length !== b.length) {
        return false
      }

      for (i = length; i-- !== 0;) {
        if (!isDeepEqual(a[i], b[i])) return false
      }

      return true
    }

    if (a.constructor === Map) {
      if (a.size !== b.size) {
        return false
      }

      const aEntries = [...a.entries()]
      const bEntries = [...b.entries()]

      // fast path: identical keys (the common case)
      if (
        aEntries.every(
          ([key, value]) => b.has(key) && isDeepEqual(value, b.get(key))
        )
      ) {
        return true
      }

      // keys may be structurally equal without being identical,
      // e.g. two independent clones of a Map with object keys
      const used = Array.from({ length: bEntries.length }, () => false)
      const matchEntry = index =>
        index === aEntries.length ||
        bEntries.some(([bKey, bValue], bIndex) => {
          if (
            used[bIndex] ||
            !isDeepEqual(aEntries[index][0], bKey) ||
            !isDeepEqual(aEntries[index][1], bValue)
          ) {
            return false
          }

          used[bIndex] = true

          if (matchEntry(index + 1)) {
            return true
          }

          used[bIndex] = false
          return false
        })

      return matchEntry(0)
    }

    if (a.constructor === Set) {
      if (a.size !== b.size) {
        return false
      }

      const aValues = [...a.values()]
      const bValues = [...b.values()]

      // fast path: identical elements (the common case)
      if (aValues.every(value => b.has(value))) {
        return true
      }

      // elements may be structurally equal without being identical,
      // e.g. two independent clones of a Set of objects
      const used = Array.from({ length: bValues.length }, () => false)
      const matchValue = index =>
        index === aValues.length ||
        bValues.some((bValue, bIndex) => {
          if (used[bIndex] || !isDeepEqual(aValues[index], bValue)) {
            return false
          }

          used[bIndex] = true

          if (matchValue(index + 1)) {
            return true
          }

          used[bIndex] = false
          return false
        })

      return matchValue(0)
    }

    if (a.constructor === ArrayBuffer || a.constructor === DataView) {
      if (a.byteLength !== b.byteLength) return false

      // neither has indexed access, so compare their exposed byte ranges
      a = toByteView(a)
      b = toByteView(b)
    }

    if (ArrayBuffer.isView(a)) {
      length = a.length

      if (length !== b.length) return false

      for (i = length; i-- !== 0;) {
        if (a[i] !== b[i]) return false
      }

      return true
    }

    if (a.constructor === RegExp) {
      return a.source === b.source && a.flags === b.flags
    }

    if (hasCustomConversion(a.valueOf, b.valueOf, Object.prototype.valueOf)) {
      return a.valueOf() === b.valueOf()
    }

    if (
      hasCustomConversion(a.toString, b.toString, Object.prototype.toString)
    ) {
      return a.toString() === b.toString()
    }

    const keys = Object.keys(a).filter(key => a[key] !== void 0)
    length = keys.length

    if (length !== Object.keys(b).filter(key => b[key] !== void 0).length) {
      return false
    }

    for (i = length; i-- !== 0;) {
      const key = keys[i]
      if (!isDeepEqual(a[key], b[key])) return false
    }

    return true
  }

  // true if both NaN, false otherwise
  // oxlint-disable-next-line no-self-compare
  return a !== a && b !== b
}

// not perfect, but what we ARE interested is for Arrays not to slip in
// as spread operator will mess things up in various areas
export function isObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

export function isDate(v) {
  return Object.prototype.toString.call(v) === '[object Date]'
}

export function isRegexp(v) {
  return Object.prototype.toString.call(v) === '[object RegExp]'
}

export function isNumber(v) {
  return typeof v === 'number' && Number.isFinite(v)
}

export default {
  deepEqual: isDeepEqual,
  object: isObject,
  date: isDate,
  regexp: isRegexp,
  number: isNumber
}
