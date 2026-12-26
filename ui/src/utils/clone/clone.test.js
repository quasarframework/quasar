import { describe, expect, test } from 'vitest'

import clone from './clone.js'

describe('[clone API]', () => {
  describe('[Functions]', () => {
    describe('[(function)default]', () => {
      test.each([
        ['Number', 5],
        ['String', 'a'],
        ['Boolean', true],
        ['Null', null],
        ['Undefined', void 0],
        ['NaN', Number.NaN],
        ['Infinity', Infinity]
      ])('clone(%s)', (_, value) => {
        const result = clone(value)

        expect(result).toBe(value)
      })

      test('clone(Date)', () => {
        const date = new Date(150)
        const result = clone(date)

        expect(result.getTime()).toBe(date.getTime())

        expect(result).not.toBe(date)
      })

      test('clone(RegExp)', () => {
        const regex = /./
        const result = clone(regex)

        expect(result.source).toBe(regex.source)

        expect(result.flags).toBe(regex.flags)

        expect(result).not.toBe(regex)
      })

      test('clone(Array)', () => {
        const array = [1, 2, 3]
        const result = clone(array)

        expect(result).toStrictEqual(array)

        expect(result).not.toBe(array)
      })

      test('clone(Object)', () => {
        const object = { a: true, b: false }
        const result = clone(object)

        expect(result).toStrictEqual(object)

        expect(result).not.toBe(object)
      })

      test('clone(Set)', () => {
        const set = new Set([1, 2, 3])
        const result = clone(set)

        expect([...result.values()]).toStrictEqual([...set.values()])

        expect(result).not.toBe(set)
      })

      test('clone(Map)', () => {
        const map = new Map([
          [1, 'one'],
          [2, 'two']
        ])
        const result = clone(map)

        expect([...result.entries()]).toStrictEqual([...map.entries()])

        expect(result).not.toBe(map)
      })

      test('clone(Map) with object keys', () => {
        const key = { id: 1 }
        const map = new Map([[key, { value: 2 }]])
        const result = clone(map)
        const [clonedKey] = result.keys()

        expect(clonedKey).toStrictEqual(key)

        expect(clonedKey).not.toBe(key)

        clonedKey.id = 99

        expect(key.id).toBe(1)
      })

      test('clone(Map) with function keys', () => {
        const arrowKey = () => 42
        const boundKey = (value => value + 1).bind(null, 41)
        const map = new Map([
          [arrowKey, 'arrow'],
          [boundKey, 'bound']
        ])
        const result = clone(map)
        const [clonedArrowKey, clonedBoundKey] = result.keys()

        expect(clonedArrowKey).toBe(arrowKey)
        expect(clonedArrowKey()).toBe(42)
        expect(clonedBoundKey).toBe(boundKey)
        expect(clonedBoundKey()).toBe(42)
      })

      test('clone(Map) with URL and Promise keys', () => {
        const urlKey = new URL('https://example.com/')
        const promiseKey = Promise.resolve(1)
        const map = new Map([
          [urlKey, 'url'],
          [promiseKey, 'promise']
        ])
        const result = clone(map)
        const [clonedUrlKey, clonedPromiseKey] = result.keys()

        expect(clonedUrlKey).toBe(urlKey)
        expect(clonedPromiseKey).toBe(promiseKey)
        expect(result.get(urlKey)).toBe('url')
      })
    })
  })
})
