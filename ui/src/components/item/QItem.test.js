import { flushPromises, mount } from '@vue/test-utils'
import { TransitionGroup, defineComponent, h, nextTick, ref } from 'vue'
import { describe, expect, test, vi } from 'vitest'

import { getRouter } from 'testing/runtime/router.js'
import QItem from './QItem.js'
import QList from './QList.js'

describe('[QItem API]', () => {
  describe('[Props]', () => {
    describe('[(prop)to]', () => {
      test('type String has effect', async () => {
        const propVal = '/home/dashboard'
        const router = await getRouter(propVal)
        const wrapper = mount(QItem, {
          props: { to: propVal },
          global: { plugins: [router] }
        })

        expect(wrapper.get('a').attributes('href')).toBe(propVal)

        await wrapper.trigger('click')
        await flushPromises()

        expect(router.currentRoute.value.path).toBe(propVal)
      })

      test('type Object has effect', async () => {
        const path = '/my-route-name'
        const propVal = { path }
        const router = await getRouter(path)
        const wrapper = mount(QItem, {
          props: { to: propVal },
          global: { plugins: [router] }
        })

        expect(wrapper.get('a').attributes('href')).toBe(path)

        await wrapper.trigger('click')
        await flushPromises()

        expect(router.currentRoute.value.path).toBe(path)
      })
    })

    describe('[(prop)exact]', () => {
      test('type Boolean has effect', async () => {
        const router = await getRouter({ '/route': 'child' })
        await router.push('/route/child')
        const wrapper = mount(QItem, {
          props: {
            to: '/route',
            exact: true
          },
          global: { plugins: [router] }
        })

        expect(wrapper.get('a').classes()).not.toContain(
          'q-router-link--active'
        )

        await wrapper.setProps({ exact: false })

        expect(wrapper.get('a').classes()).toContain('q-router-link--active')
      })
    })

    describe('[(prop)replace]', () => {
      test('type Boolean has effect', async () => {
        const propVal = '/replacement'
        const router = await getRouter(propVal)
        const replace = vi.spyOn(router, 'replace')
        const wrapper = mount(QItem, {
          props: {
            to: propVal,
            replace: true
          },
          global: { plugins: [router] }
        })

        await wrapper.trigger('click')
        await flushPromises()

        expect(replace).toHaveBeenCalledWith(propVal)
      })
    })

    describe('[(prop)active-class]', () => {
      test('type String has effect', async () => {
        const propVal = 'item-is-active'
        const router = await getRouter('/active')
        const wrapper = mount(QItem, {
          props: {
            to: '/active',
            activeClass: propVal
          },
          global: { plugins: [router] }
        })

        await router.push('/active')

        expect(wrapper.get('a').classes()).toContain(propVal)
      })
    })

    describe('[(prop)exact-active-class]', () => {
      test('type String has effect', async () => {
        const propVal = 'item-is-exact-active'
        const router = await getRouter('/active')
        const wrapper = mount(QItem, {
          props: {
            to: '/active',
            exactActiveClass: propVal
          },
          global: { plugins: [router] }
        })

        await router.push('/active')

        expect(wrapper.get('a').classes()).toContain(propVal)
      })
    })

    describe('[(prop)href]', () => {
      test('type String has effect', () => {
        const propVal = 'https://quasar.dev'
        const wrapper = mount(QItem, {
          props: { href: propVal }
        })

        expect(wrapper.get('a').attributes('href')).toBe(propVal)
      })
    })

    describe('[(prop)target]', () => {
      test('type String has effect', () => {
        const propVal = '_blank'
        const wrapper = mount(QItem, {
          props: {
            href: 'https://quasar.dev',
            target: propVal
          }
        })

        expect(wrapper.get('a').attributes('target')).toBe(propVal)
      })
    })

    describe('[(prop)disable]', () => {
      test('type Boolean has effect', async () => {
        const wrapper = mount(QItem, {
          props: { clickable: true }
        })
        const target = wrapper.get('.q-item')

        expect(target.attributes('tabindex')).toBe('0')

        await wrapper.setProps({ disable: true })

        expect(target.classes()).toContain('disabled')
        expect(target.attributes('aria-disabled')).toBe('true')
        expect(target.attributes('tabindex')).toBeUndefined()
      })
    })

    describe('[(prop)active]', () => {
      test('type Boolean has effect', () => {
        const wrapper = mount(QItem, {
          props: {
            active: true,
            activeClass: 'selected'
          }
        })

        expect(wrapper.get('.q-item').classes()).toEqual(
          expect.arrayContaining(['q-item--active', 'selected'])
        )
      })

      test('type null has effect', async () => {
        const router = await getRouter('/active')
        const wrapper = mount(QItem, {
          props: {
            to: '/active',
            active: null
          },
          global: { plugins: [router] }
        })

        await router.push('/active')

        expect(wrapper.get('a').classes()).toContain('q-router-link--active')
      })
    })

    describe('[(prop)dark]', () => {
      test('type Boolean has effect', async () => {
        const wrapper = mount(QItem)
        const target = wrapper.get('.q-item')

        expect(target.classes()).not.toContain('q-item--dark')

        await wrapper.setProps({ dark: true })

        expect(target.classes()).toContain('q-item--dark')
      })

      test('type null has effect', async () => {
        const wrapper = mount(QItem, {
          props: { dark: null }
        })
        await wrapper.vm.$q.dark.set(false)

        expect(wrapper.get('.q-item').classes()).not.toContain('q-item--dark')

        await wrapper.vm.$q.dark.set(true)

        expect(wrapper.get('.q-item').classes()).toContain('q-item--dark')

        await wrapper.vm.$q.dark.set(false)
      })
    })

    describe('[(prop)clickable]', () => {
      test('type Boolean has effect', async () => {
        const wrapper = mount(QItem)
        const target = wrapper.get('.q-item')

        expect(target.attributes('role')).toBeUndefined()

        await wrapper.setProps({ clickable: true })

        expect(target.classes()).toContain('q-item--clickable')
        expect(target.attributes('role')).toBe('button')
        expect(target.attributes('tabindex')).toBe('0')
        expect(wrapper.find('.q-focus-helper').exists()).toBe(true)
      })

      test('a click listener implies clickability when the prop is not set', async () => {
        const onClick = vi.fn()
        const wrapper = mount(QItem, {
          props: { onClick }
        })
        const target = wrapper.get('.q-item')

        expect(target.classes()).toContain('q-item--clickable')
        expect(target.attributes('role')).toBe('button')
        expect(target.attributes('tabindex')).toBe('0')

        await target.trigger('click')

        expect(onClick).toHaveBeenCalledTimes(1)
      })

      test('an explicit false wins over a click listener', () => {
        const wrapper = mount(QItem, {
          props: { clickable: false, onClick: () => {} }
        })
        const target = wrapper.get('.q-item')

        expect(target.classes()).not.toContain('q-item--clickable')
        expect(target.attributes('role')).toBeUndefined()
        expect(target.attributes('tabindex')).toBeUndefined()
      })
    })

    describe('[(prop)dense]', () => {
      test('type Boolean has effect', async () => {
        const wrapper = mount(QItem)
        const target = wrapper.get('.q-item')

        expect(target.classes()).not.toContain('q-item--dense')

        await wrapper.setProps({ dense: true })

        expect(target.classes()).toContain('q-item--dense')
      })
    })

    describe('[(prop)inset-level]', () => {
      test('type Number has effect', async () => {
        const wrapper = mount(QItem)
        const target = wrapper.get('.q-item')

        expect(target.$style('padding-left')).toBe('')

        await wrapper.setProps({ insetLevel: 1 })

        expect(target.$style('padding-left')).toBe('72px')
      })
    })

    describe('[(prop)tabindex]', () => {
      test('type Number has effect', () => {
        const wrapper = mount(QItem, {
          props: {
            clickable: true,
            tabindex: 100
          }
        })

        expect(wrapper.get('.q-item').attributes('tabindex')).toBe('100')
      })

      test('type String has effect', () => {
        const wrapper = mount(QItem, {
          props: {
            clickable: true,
            tabindex: '-1'
          }
        })

        expect(wrapper.get('.q-item').attributes('tabindex')).toBe('-1')
      })
    })

    describe('[(prop)role]', () => {
      test('type String has effect', async () => {
        const wrapper = mount(QItem, {
          props: { clickable: true, role: 'menuitemcheckbox' }
        })

        const target = wrapper.get('.q-item')

        expect(target.attributes('role')).toBe('menuitemcheckbox')

        await wrapper.setProps({ role: 'option' })
        await flushPromises()

        expect(target.attributes('role')).toBe('option')
      })
    })

    describe('[(prop)tag]', () => {
      test('type String has effect', () => {
        const wrapper = mount(QItem, {
          props: { tag: 'section' }
        })

        expect(wrapper.get('.q-item').element.tagName).toBe('SECTION')
      })
    })

    describe('[(prop)manual-focus]', () => {
      test('type Boolean has effect', async () => {
        const wrapper = mount(QItem, {
          props: { clickable: true }
        })
        const target = wrapper.get('.q-item')

        expect(target.classes()).toContain('q-focusable')

        await wrapper.setProps({ manualFocus: true })

        expect(target.classes()).toContain('q-manual-focusable')
        expect(target.classes()).not.toContain('q-focusable')
      })
    })

    describe('[(prop)focused]', () => {
      test('type Boolean has effect', async () => {
        const wrapper = mount(QItem, {
          props: {
            clickable: true,
            manualFocus: true
          }
        })
        const target = wrapper.get('.q-item')

        expect(target.classes()).not.toContain('q-manual-focusable--focused')

        await wrapper.setProps({ focused: true })

        expect(target.classes()).toContain('q-manual-focusable--focused')
      })
    })
  })

  describe('[Slots]', () => {
    describe('[(slot)default]', () => {
      test('renders the content', () => {
        const slotContent = 'some-slot-content'
        const wrapper = mount(QItem, {
          slots: {
            default: () => slotContent
          }
        })

        expect(wrapper.html()).toContain(slotContent)
      })
    })
  })

  describe('[Events]', () => {
    describe('[(event)click]', () => {
      test('is emitting', async () => {
        const router = await getRouter('/destination')
        const onClick = vi.fn()
        const wrapper = mount(QItem, {
          props: { to: '/destination', onClick },
          global: { plugins: [router] }
        })

        await wrapper.trigger('click')

        expect(onClick).toHaveBeenCalledTimes(1)

        const [evt, go] = onClick.mock.calls[0]
        expect(evt).toBeInstanceOf(Event)
        expect(go).toBeTypeOf('function')
      })
    })
  })

  describe('[Accessibility]', () => {
    test('a non-interactive item carries no pointer listeners', async () => {
      const onClick = vi.fn()
      const wrapper = mount(QItem, {
        props: { clickable: false, onClick }
      })
      const target = wrapper.get('.q-item')

      // WCAG checkers flag click listeners on non-focusable elements,
      // so a non-clickable item must not react to activation
      await target.trigger('click')
      await target.trigger('keydown', { keyCode: 13 })
      await target.trigger('keyup', { keyCode: 13 })

      expect(onClick).not.toHaveBeenCalled()
      expect(target.attributes('tabindex')).toBeUndefined()

      // bubbled key events still reach the "keyup" emit contract
      expect(wrapper.emitted('keyup')).toHaveLength(1)
    })

    test('a clickable item activates through the keyboard', async () => {
      const onClick = vi.fn()
      const wrapper = mount(QItem, {
        props: { clickable: true, onClick },
        attachTo: document.body
      })
      const target = wrapper.get('.q-item')

      target.element.focus()
      await target.trigger('keyup', { keyCode: 13 })

      expect(onClick).toHaveBeenCalledTimes(1)
    })

    test('a leaving unmounted item ignores keyup activation', async () => {
      const errorHandler = vi.fn()
      const names = ref(['Alice', 'Bob'])
      const style = document.createElement('style')
      style.textContent =
        '.test-leaving-item-active { transition: opacity 50ms linear; }'
      document.head.append(style)

      try {
        const wrapper = mount(
          defineComponent({
            setup() {
              return () =>
                h(
                  TransitionGroup,
                  { name: 'test-leaving-item', tag: 'div' },
                  () =>
                    names.value.map(name =>
                      h(
                        QItem,
                        {
                          key: name,
                          clickable: true,
                          onKeydown: evt => {
                            if (evt.key === 'Enter') {
                              names.value = names.value.filter(
                                item => item !== name
                              )
                            }
                          }
                        },
                        () => name
                      )
                    )
                )
            }
          }),
          {
            global: {
              stubs: { transition: false, 'transition-group': false },
              config: { errorHandler }
            }
          }
        )

        const alice = wrapper.get('.q-item')
        alice.element.focus()
        await alice.trigger('keydown', { key: 'Enter', keyCode: 13 })
        await nextTick()

        const leaving = wrapper
          .findAll('.q-item')
          .find(item => item.text() === 'Alice')

        expect(leaving?.element).toBe(alice.element)

        await leaving.trigger('keyup', { key: 'Enter', keyCode: 13 })

        expect(errorHandler).not.toHaveBeenCalled()
      } finally {
        style.remove()
      }
    })

    test('derives its default ARIA role from the wrapping QList', () => {
      const mountInList = (listProps, itemProps) =>
        mount(QList, {
          props: listProps,
          slots: { default: () => h(QItem, itemProps) }
        }).get('.q-item')

      // the listitem role requires a list ancestor (WAI-ARIA),
      // so only a default-role QList grants it
      expect(mountInList({}, {}).attributes('role')).toBe('listitem')
      expect(mount(QItem).get('.q-item').attributes('role')).toBeUndefined()

      // role="menu" allows only menuitem* children (WAI-ARIA):
      // actionable items become menuitems, the rest stays generic
      const menu = { role: 'menu' }
      expect(mountInList(menu, { clickable: true }).attributes('role')).toBe(
        'menuitem'
      )
      expect(
        mountInList(menu, { clickable: true, disable: true }).attributes('role')
      ).toBe('menuitem')
      expect(
        mountInList(menu, { href: 'https://quasar.dev' }).attributes('role')
      ).toBe('menuitem')
      expect(mountInList(menu, {}).attributes('role')).toBeUndefined()

      // a per-item role always wins over the derived one
      expect(
        mountInList(menu, {
          clickable: true,
          role: 'menuitemradio'
        }).attributes('role')
      ).toBe('menuitemradio')

      // any other list role stops items from claiming a default role
      expect(
        mountInList({ role: 'listbox' }, {}).attributes('role')
      ).toBeUndefined()
    })
  })
})
