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

      test.each([
        ['arrow', value => value + 1],
        [
          'method',
          {
            callback(value) {
              return value + 1
            }
          }.callback
        ],
        [
          'bound',
          function increment(value) {
            return value + this.increment
          }.bind({ increment: 1 })
        ]
      ])('preserves %s callbacks in cloned objects', (_, callback) => {
        const source = { nested: { callback } }
        const result = clone(source)

        expect(result).not.toBe(source)
        expect(result.nested).not.toBe(source.nested)
        expect(result.nested.callback).toBe(callback)
        expect(result.nested.callback(1)).toBe(2)
      })

      test('does not mutate properties on a function while cloning it', () => {
        function callback() {
          return 42
        }
        const settings = { enabled: true }
        callback.settings = settings

        const result = clone(callback)

        expect(result).toBe(callback)
        expect(result()).toBe(42)
        expect(callback.settings).toBe(settings)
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
    })
  })
})
