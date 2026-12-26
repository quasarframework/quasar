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

      test('clone(Map) with sparse array keys keeps their length', () => {
        const emptySparse = new Array(2)
        const trailingHoles = [1]
        trailingHoles.length = 3
        const map = new Map([
          [emptySparse, 'empty'],
          [trailingHoles, 'trailing']
        ])
        const result = clone(map)
        const [clonedEmpty, clonedTrailing] = result.keys()

        expect(clonedEmpty).not.toBe(emptySparse)
        expect(clonedEmpty.length).toBe(2)
        expect(clonedTrailing).not.toBe(trailingHoles)
        expect(clonedTrailing.length).toBe(3)
        expect(clonedTrailing[0]).toBe(1)
      })

      test('clone preserves custom array constructor semantics', () => {
        class Items extends Array {
          constructor(...items) {
            super()
            this.push(...items)
          }
        }

        const empty = clone(new Items())
        expect(empty).toBeInstanceOf(Items)
        expect(empty.length).toBe(0)

        const sparse = new Items()
        sparse.length = 3
        const clonedSparse = clone(sparse)
        expect(clonedSparse.length).toBe(3)
        expect(0 in clonedSparse).toBe(false)
      })

      test('clone preserves a frozen empty array subclass', () => {
        class FrozenEmpty extends Array {
          constructor() {
            super()
            Object.freeze(this)
          }
        }

        const result = clone(new FrozenEmpty())
        expect(result).toBeInstanceOf(FrozenEmpty)
        expect(result.length).toBe(0)
      })

      test('clone(Map) keeps subclass keys by identity', () => {
        class MyMap extends Map {}
        class MySet extends Set {}
        class MyDate extends Date {}
        class MyRegExp extends RegExp {}
        class MyArray extends Array {}
        const keys = [
          new MyMap(),
          new MySet(),
          new MyDate(0),
          new MyRegExp('a'),
          new MyArray(1, 2)
        ]
        const map = new Map(keys.map((key, i) => [key, i]))
        const result = clone(map)

        const clonedKeys = [...result.keys()]
        expect(clonedKeys).toStrictEqual(keys)
        clonedKeys.forEach((clonedKey, i) => {
          expect(clonedKey).toBe(keys[i])
        })
      })
    })
  })
})
