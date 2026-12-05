import { h, nextTick } from 'vue'
import { describe, expect, test, vi } from 'vitest'
import { config, mount } from '@vue/test-utils'

import Notify from './Notify.js'

const mountPlugin = () => mount({ render: () => h('div') })

const getProgressBar = notifClass =>
  document.querySelector(`.${notifClass} .q-notification__progress`)

// We override Quasar install so it installs this plugin
const quasarVuePlugin = config.global.plugins.find(
  entry => entry.name === 'Quasar'
)
const { install } = quasarVuePlugin
quasarVuePlugin.install = app => install(app, { plugins: { Notify } })

describe('[Notify API]', () => {
  describe('[Injection]', () => {
    test('is injected into $q', () => {
      const wrapper = mountPlugin()
      expect(Notify.create).toBe(wrapper.vm.$q.notify)
    })
  })

  describe('[Methods]', () => {
    describe('[(method)create]', () => {
      test('should be callable', async () => {
        mountPlugin()
        await nextTick()
        const onDismiss = vi.fn()

        const dismiss = Notify.create({
          message: 'John Doe pinged you',
          group: false,
          timeout: 0,
          onDismiss
        })

        expect(dismiss).toBeTypeOf('function')

        dismiss()
        expect(onDismiss).toHaveBeenCalledTimes(1)
      })

      test('restarts the progress bar each time an update re-arms the timeout', async () => {
        mountPlugin()
        await nextTick()

        const update = Notify.create({
          message: 'Connecting',
          group: false,
          progress: true,
          timeout: 5000,
          classes: 'notify-progress-test'
        })
        await nextTick()

        let bar = getProgressBar('notify-progress-test')
        expect(bar).not.toBe(null)

        // every update restarts the timeout, so the bar
        // must start over too (a new element, a new animation)
        for (const message of ['Still connecting', 'Almost there']) {
          update({ message })
          await nextTick()

          const newBar = getProgressBar('notify-progress-test')
          expect(newBar).not.toBe(null)
          expect(newBar).not.toBe(bar)
          bar = newBar
        }

        update()
      })

      test('restarts the progress bar each time a grouped notification repeats', async () => {
        mountPlugin()
        await nextTick()

        const opts = {
          message: 'Saved',
          progress: true,
          timeout: 5000,
          classes: 'notify-group-progress-test'
        }

        Notify.create(opts)
        await nextTick()

        const bar = getProgressBar('notify-group-progress-test')
        expect(bar).not.toBe(null)

        const dismiss = Notify.create(opts)
        await nextTick()

        const newBar = getProgressBar('notify-group-progress-test')
        expect(newBar).not.toBe(null)
        expect(newBar).not.toBe(bar)

        dismiss()
      })
    })

    describe('[(method)setDefaults]', () => {
      test('should be callable', async () => {
        mountPlugin()
        await nextTick()
        const onDismiss = vi.fn()

        expect(
          Notify.setDefaults({
            group: false,
            timeout: 0,
            onDismiss
          })
        ).toBeUndefined()

        const dismiss = Notify.create({
          message: 'Default notification'
        })

        dismiss()
        expect(onDismiss).toHaveBeenCalledTimes(1)
      })
    })

    describe('[(method)registerType]', () => {
      test('should be callable', async () => {
        mountPlugin()
        await nextTick()
        const onDismiss = vi.fn()

        expect(
          Notify.registerType('my-type', {
            group: false,
            timeout: 0,
            onDismiss
          })
        ).toBeUndefined()

        const dismiss = Notify.create({
          type: 'my-type',
          message: 'Typed notification'
        })

        dismiss()
        expect(onDismiss).toHaveBeenCalledTimes(1)
      })
    })
  })
})
