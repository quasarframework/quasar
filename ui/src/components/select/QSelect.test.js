import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive } from 'vue'

import langEn from '../../../lang/en-US.js'
import Platform from '../../plugins/platform/Platform.js'
import QDialog from '../dialog/QDialog.js'
import QMenu from '../menu/QMenu.js'
import QSelect from './QSelect.js'

enableAutoUnmount(afterEach)

const stringOptions = ['a', 'b', 'c']

const objectOptions = [
  { label: 'A', value: 1 },
  { label: 'B', value: 2 },
  { label: 'C', value: 3 }
]

function getOptions(count) {
  return Array.from({ length: count }, (_, i) => `option-${i}`)
}

function mountSelect(props = {}, options = {}) {
  return mount(QSelect, {
    props: {
      modelValue: null,
      options: stringOptions,
      ...props
    },
    ...options
  })
}

function nextFrame() {
  return new Promise(resolve => {
    requestAnimationFrame(resolve)
  })
}

// the validation debounce and the focusout handler are both timer based
function flushTimers() {
  return new Promise(resolve => {
    setTimeout(resolve, 0)
  })
}

// the virtual scroll only computes the rendered slice out of a (debounced)
// scroll event; scrollTo() does it right away, but the resulting range is
// committed over the next two animation frames, and the scroll event of
// the applied position re-slices after the 35ms debounce; waiting on
// those same clocks keeps the helper valid when a loaded runner
// stretches frames
async function settleSlice() {
  await nextFrame()
  await nextFrame()
  await new Promise(resolve => {
    setTimeout(resolve, 40)
  })
  await nextFrame()
  await flushPromises()
}

async function settleVirtualScroll(wrapper, toIndex, edge) {
  wrapper.vm.scrollTo(toIndex === void 0 ? 0 : toIndex, edge)
  await settleSlice()
}

// returns the portal holding the popup content (menu or dialog), scoped to
// the given wrapper so that concurrently mounted selects do not interfere
async function openPopup(wrapper, toIndex = 0) {
  wrapper.vm.showPopup()
  await flushPromises()
  await settleVirtualScroll(wrapper, toIndex)

  return wrapper.findComponent({ name: 'QPortal' })
}

function getOptionTexts(portal) {
  return portal.findAll('.q-item').map(el => el.text())
}

// the slice ratios only show up when the slice is aligned to the start of
// the scrolled-to item, and the base slice size has to be big enough for
// the ratios to change it
async function getSliceDetails(props) {
  const wrapper = mountSelect({
    options: getOptions(200),
    virtualScrollSliceSize: 60,
    onVirtualScroll: () => {},
    ...props
  })

  await openPopup(wrapper)
  await settleVirtualScroll(wrapper, 100, 'start-force')

  return wrapper.emitted('virtualScroll').at(-1)[0]
}

const maxThreeChars = val =>
  val.length <= 3 || 'Please use maximum 3 characters'

const anchorOrigins = [
  'top left',
  'top middle',
  'top right',
  'top start',
  'top end',
  'center left',
  'center middle',
  'center right',
  'center start',
  'center end',
  'bottom left',
  'bottom middle',
  'bottom right',
  'bottom start',
  'bottom end'
]

describe('[QSelect API]', () => {
  describe('[Props]', () => {
    describe('[(prop)name]', () => {
      test('type String has effect', () => {
        const unnamed = mountSelect({ modelValue: 'a' })
        expect(unnamed.find('select.hidden').exists()).toBe(false)

        const wrapper = mountSelect({ modelValue: 'a', name: 'car_id' })
        const formEl = wrapper.get('select.hidden')

        expect(formEl.attributes('name')).toBe('car_id')
        expect(
          formEl.findAll('option').map(el => el.attributes('value'))
        ).toEqual(['a'])
      })

      test('renders the form element even when there is no selection', () => {
        const nullModel = mountSelect({ modelValue: null, name: 'car_id' })
        const nullFormEl = nullModel.get('select.hidden')

        expect(nullFormEl.attributes('name')).toBe('car_id')
        expect(nullFormEl.findAll('option')).toHaveLength(0)

        const emptyMultiple = mountSelect({
          modelValue: [],
          multiple: true,
          name: 'car_ids'
        })

        expect(emptyMultiple.get('select.hidden').attributes('name')).toBe(
          'car_ids'
        )
      })

      test('keeps the selection while map-options has not resolved yet', () => {
        // mapOptions looks the model up in options; until they load there is
        // no match, and the raw model value has to survive into the form element
        const pending = mountSelect({
          modelValue: 'a',
          mapOptions: true,
          options: [],
          name: 'car_id'
        })

        expect(
          pending
            .get('select.hidden')
            .findAll('option')
            .map(el => el.attributes('value'))
        ).toEqual(['a'])

        const pendingMultiple = mountSelect({
          modelValue: ['a', 'b'],
          multiple: true,
          mapOptions: true,
          options: [],
          name: 'car_ids'
        })

        expect(
          pendingMultiple
            .get('select.hidden')
            .findAll('option')
            .map(el => el.attributes('value'))
        ).toEqual(['a', 'b'])
      })

      test('type String has no effect when disabled', () => {
        const wrapper = mountSelect({
          modelValue: 'a',
          name: 'car_id',
          disable: true
        })

        expect(wrapper.find('select.hidden').exists()).toBe(false)
      })
    })

    describe('[(prop)virtual-scroll-horizontal]', () => {
      test('type Boolean has effect', async () => {
        const vertical = mountSelect()
        const verticalPortal = await openPopup(vertical)

        expect(verticalPortal.get('.q-menu').classes()).not.toContain(
          'q-virtual-scroll--horizontal'
        )
        expect(
          verticalPortal.get('.q-virtual-scroll__padding').$style()
        ).toContain('--q-virtual-scroll-item-height')

        const wrapper = mountSelect({ virtualScrollHorizontal: true })
        const portal = await openPopup(wrapper)

        expect(portal.get('.q-menu').classes()).toContain(
          'q-virtual-scroll--horizontal'
        )
        // the padding is sized on the horizontal axis instead
        expect(portal.get('.q-virtual-scroll__padding').$style()).toContain(
          '--q-virtual-scroll-item-width'
        )
      })
    })

    describe('[(prop)virtual-scroll-slice-size]', () => {
      const options = getOptions(50)

      // the slice never gets smaller than what covers the real menu
      // viewport, so the requested size has to exceed that to show up
      test('type Number has effect', async () => {
        const wrapper = mountSelect({ options, virtualScrollSliceSize: 45 })
        const portal = await openPopup(wrapper)

        expect(portal.findAll('.q-item')).toHaveLength(45)
      })

      test('type String has effect', async () => {
        const wrapper = mountSelect({ options, virtualScrollSliceSize: '45' })
        const portal = await openPopup(wrapper)

        expect(portal.findAll('.q-item')).toHaveLength(45)
      })

      test('type null has effect', async () => {
        // null means "no minimum imposed", so it falls back to the default of 10
        const wrapper = mountSelect({ options, virtualScrollSliceSize: null })
        const portal = await openPopup(wrapper)

        const fallback = mountSelect({ options })
        const fallbackPortal = await openPopup(fallback)

        expect(portal.findAll('.q-item').length).toBe(
          fallbackPortal.findAll('.q-item').length
        )
        expect(portal.findAll('.q-item').length).toBeLessThan(options.length)
      })
    })

    describe('[(prop)virtual-scroll-slice-ratio-before]', () => {
      test('type Number has effect', async () => {
        const base = await getSliceDetails()
        const details = await getSliceDetails({
          virtualScrollSliceRatioBefore: 3
        })

        // more items get rendered ahead of the scrolled-to one
        expect(details.index - details.from).toBeGreaterThan(
          base.index - base.from
        )
      })

      test('type String has effect', async () => {
        const base = await getSliceDetails()
        const details = await getSliceDetails({
          virtualScrollSliceRatioBefore: '3'
        })

        expect(details.index - details.from).toBeGreaterThan(
          base.index - base.from
        )
      })
    })

    describe('[(prop)virtual-scroll-slice-ratio-after]', () => {
      test('type Number has effect', async () => {
        const base = await getSliceDetails()
        const details = await getSliceDetails({
          virtualScrollSliceRatioAfter: 3
        })

        // more items get rendered past the scrolled-to one
        expect(details.to - details.index).toBeGreaterThan(base.to - base.index)
      })

      test('type String has effect', async () => {
        const base = await getSliceDetails()
        const details = await getSliceDetails({
          virtualScrollSliceRatioAfter: '3'
        })

        expect(details.to - details.index).toBeGreaterThan(base.to - base.index)
      })
    })

    describe('[(prop)virtual-scroll-item-size]', () => {
      test('type Number has effect', async () => {
        const byDefault = mountSelect()
        const defaultPortal = await openPopup(byDefault)

        expect(
          defaultPortal.get('.q-virtual-scroll__padding').$style()
        ).toContain('--q-virtual-scroll-item-height: 48px')

        const wrapper = mountSelect({ virtualScrollItemSize: 100 })
        const portal = await openPopup(wrapper)

        expect(portal.get('.q-virtual-scroll__padding').$style()).toContain(
          '--q-virtual-scroll-item-height: 100px'
        )
      })

      test('type String has effect', async () => {
        const wrapper = mountSelect({ virtualScrollItemSize: '100' })
        const portal = await openPopup(wrapper)

        expect(portal.get('.q-virtual-scroll__padding').$style()).toContain(
          '--q-virtual-scroll-item-height: 100px'
        )
      })
    })

    describe('[(prop)virtual-scroll-sticky-size-start]', () => {
      // the sticky part at the start would cover the scrolled-to option,
      // so aligning an item to the start stops short by that size
      async function getStartAlignedScroll(props) {
        const wrapper = mountSelect({ options: getOptions(100), ...props })
        const portal = await openPopup(wrapper)

        await settleVirtualScroll(wrapper, 50, 'start-force')

        return portal.get('.q-menu').element.scrollTop
      }

      test('type Number has effect', async () => {
        const base = await getStartAlignedScroll()
        const scroll = await getStartAlignedScroll({
          virtualScrollStickySizeStart: 40
        })

        expect(base).toBeGreaterThan(40)
        expect(scroll).toBe(base - 40)
      })

      test('type String has effect', async () => {
        const base = await getStartAlignedScroll()
        const scroll = await getStartAlignedScroll({
          virtualScrollStickySizeStart: '40'
        })

        expect(scroll).toBe(base - 40)
      })
    })

    describe('[(prop)virtual-scroll-sticky-size-end]', () => {
      // the sticky part at the end shrinks the usable view, so aligning an
      // item to the end pushes the scroll position further by that size
      async function getEndAlignedScroll(props) {
        const wrapper = mountSelect({ options: getOptions(100), ...props })
        const portal = await openPopup(wrapper)

        await settleVirtualScroll(wrapper, 50, 'end-force')

        return portal.get('.q-menu').element.scrollTop
      }

      test('type Number has effect', async () => {
        const base = await getEndAlignedScroll()
        const scroll = await getEndAlignedScroll({
          virtualScrollStickySizeEnd: 20
        })

        expect(scroll).toBe(base + 20)
      })

      test('type String has effect', async () => {
        const base = await getEndAlignedScroll()
        const scroll = await getEndAlignedScroll({
          virtualScrollStickySizeEnd: '20'
        })

        expect(scroll).toBe(base + 20)
      })
    })

    describe('[(prop)table-colspan]', () => {
      // QSelect renders its option list out of plain divs, so there is no
      // table cell for the colspan to land on
      async function getPaddingEls(props) {
        const wrapper = mountSelect(props)
        const portal = await openPopup(wrapper)

        return portal.findAll('.q-virtual-scroll__padding')
      }

      test('type Number has effect', async () => {
        const paddingEls = await getPaddingEls({ tableColspan: 5 })

        expect(paddingEls).toHaveLength(2)
        paddingEls.forEach(el => {
          expect(el.element.tagName).toBe('DIV')
          expect(el.attributes('colspan')).toBeUndefined()
        })
      })

      test('type String has effect', async () => {
        const paddingEls = await getPaddingEls({ tableColspan: '5' })

        expect(paddingEls).toHaveLength(2)
        paddingEls.forEach(el => {
          expect(el.element.tagName).toBe('DIV')
          expect(el.attributes('colspan')).toBeUndefined()
        })
      })
    })

    describe('[(prop)model-value]', () => {
      test('type Any has effect', async () => {
        const wrapper = mountSelect({ modelValue: null, label: 'Car' })

        expect(wrapper.get('.q-field__native').text()).toBe('')
        expect(wrapper.classes()).not.toContain('q-field--float')

        await wrapper.setProps({ modelValue: 'b' })

        expect(wrapper.get('.q-field__native').text()).toBe('b')
        expect(wrapper.classes()).toContain('q-field--float')

        // an object model gets rendered through its label
        await wrapper.setProps({
          modelValue: objectOptions[1],
          options: objectOptions
        })

        expect(wrapper.get('.q-field__native').text()).toBe('B')
      })
    })

    describe('[(prop)error]', () => {
      test('type Boolean has effect', () => {
        const wrapper = mountSelect({ error: true })

        expect(wrapper.classes()).toContain('q-field--error')
        expect(wrapper.classes()).toContain('q-field--highlighted')
        expect(wrapper.get('.q-field__control').classes()).toContain(
          'text-negative'
        )
      })

      test('type null has effect', () => {
        // null is the "no opinion" value: it does not even reserve
        // the bottom slot, while an explicit false does
        const wrapper = mountSelect({ error: null })

        expect(wrapper.classes()).not.toContain('q-field--error')
        expect(wrapper.find('.q-field__bottom').exists()).toBe(false)

        const explicitFalse = mountSelect({ error: false })

        expect(explicitFalse.classes()).not.toContain('q-field--error')
        expect(explicitFalse.find('.q-field__bottom').exists()).toBe(true)
      })
    })

    describe('[(prop)error-message]', () => {
      test('type String has effect', () => {
        const propVal = 'Please select a car'
        const wrapper = mountSelect({ error: true, errorMessage: propVal })

        expect(wrapper.get('.q-field__messages [role="alert"]').text()).toBe(
          propVal
        )
      })
    })

    describe('[(prop)no-error-icon]', () => {
      test('type Boolean has effect', () => {
        const withIcon = mountSelect({ error: true })
        expect(withIcon.find('.q-field__append .q-icon').exists()).toBe(true)

        const wrapper = mountSelect({ error: true, noErrorIcon: true })
        expect(
          wrapper
            .findAll('.q-field__append .q-icon')
            .every(el => el.classes().includes('q-select__dropdown-icon'))
        ).toBe(true)
      })
    })

    describe('[(prop)rules]', () => {
      test('type Array has effect', async () => {
        const wrapper = mountSelect({
          modelValue: 'abcd',
          rules: [maxThreeChars]
        })

        expect(wrapper.classes()).not.toContain('q-field--error')

        expect(wrapper.vm.validate()).toBe(false)
        await flushPromises()

        expect(wrapper.classes()).toContain('q-field--error')
        expect(wrapper.get('.q-field__messages').text()).toBe(
          'Please use maximum 3 characters'
        )
      })
    })

    describe('[(prop)reactive-rules]', () => {
      test('type Boolean has effect', async () => {
        // lazy-rules keeps the model watcher from validating,
        // so only a rules change can trigger the validation below
        const props = {
          modelValue: 'ab',
          lazyRules: true,
          rules: [() => true]
        }

        const inert = mountSelect(props)
        await inert.setProps({ modelValue: 'abcd' })
        await inert.setProps({ rules: [maxThreeChars] })
        await flushTimers()
        await flushPromises()

        expect(inert.classes()).not.toContain('q-field--error')

        const wrapper = mountSelect({ ...props, reactiveRules: true })
        await wrapper.setProps({ modelValue: 'abcd' })
        await wrapper.setProps({ rules: [maxThreeChars] })
        await flushTimers()
        await flushPromises()

        expect(wrapper.classes()).toContain('q-field--error')
      })
    })

    describe('[(prop)lazy-rules]', () => {
      test('value true has effect', async () => {
        const wrapper = mountSelect({
          modelValue: 'ab',
          lazyRules: true,
          rules: [maxThreeChars]
        })

        // a model change alone does not validate...
        await wrapper.setProps({ modelValue: 'abcd' })
        await flushTimers()
        await flushPromises()

        expect(wrapper.classes()).not.toContain('q-field--error')

        // ...but losing the focus does
        const control = wrapper.get('.q-field__control')
        await control.trigger('focusin')
        await control.trigger('focusout')
        await flushTimers()
        await flushTimers()
        await flushPromises()

        expect(wrapper.classes()).toContain('q-field--error')
      })

      test('value false has effect', async () => {
        const wrapper = mountSelect({
          modelValue: 'ab',
          lazyRules: false,
          rules: [maxThreeChars]
        })

        await wrapper.setProps({ modelValue: 'abcd' })
        await flushTimers()
        await flushPromises()

        expect(wrapper.classes()).toContain('q-field--error')
      })

      test('value "ondemand" has effect', async () => {
        const wrapper = mountSelect({
          modelValue: 'abcd',
          lazyRules: 'ondemand',
          rules: [maxThreeChars]
        })

        // neither a model change nor a blur validates
        await wrapper.setProps({ modelValue: 'abcde' })

        const control = wrapper.get('.q-field__control')
        await control.trigger('focusin')
        await control.trigger('focusout')
        await flushTimers()
        await flushTimers()
        await flushPromises()

        expect(wrapper.classes()).not.toContain('q-field--error')

        expect(wrapper.vm.validate()).toBe(false)
        await flushPromises()

        expect(wrapper.classes()).toContain('q-field--error')
      })
    })

    describe('[(prop)label]', () => {
      test('type String has effect', () => {
        const wrapper = mountSelect({ label: 'Car' })

        expect(wrapper.classes()).toContain('q-field--labeled')
        expect(wrapper.get('.q-field__label').text()).toBe('Car')
        expect(
          wrapper.get('.q-select__focus-target').attributes('aria-label')
        ).toBe('Car')
      })
    })

    describe('[(prop)stack-label]', () => {
      test('type Boolean has effect', () => {
        const floating = mountSelect({ modelValue: null, label: 'Car' })
        expect(floating.classes()).not.toContain('q-field--float')

        const wrapper = mountSelect({
          modelValue: null,
          label: 'Car',
          stackLabel: true
        })
        expect(wrapper.classes()).toContain('q-field--float')
      })
    })

    describe('[(prop)hint]', () => {
      test('type String has effect', () => {
        const propVal = 'Pick one of the cars'
        const wrapper = mountSelect({ hint: propVal })

        expect(wrapper.get('.q-field__messages').text()).toBe(propVal)
      })
    })

    describe('[(prop)hide-hint]', () => {
      test('type Boolean has effect', async () => {
        const propVal = 'Pick one of the cars'
        const wrapper = mountSelect({ hint: propVal, hideHint: true })

        expect(wrapper.get('.q-field__messages').text()).toBe('')

        // the hint is still shown while the control is focused
        await wrapper.get('.q-field__control').trigger('focusin')

        expect(wrapper.get('.q-field__messages').text()).toBe(propVal)
      })
    })

    describe('[(prop)prefix]', () => {
      test('type String has effect', () => {
        const wrapper = mountSelect({ prefix: '$' })

        expect(wrapper.get('.q-field__prefix').text()).toBe('$')
      })
    })

    describe('[(prop)suffix]', () => {
      test('type String has effect', () => {
        const wrapper = mountSelect({ suffix: '@gmail.com' })

        expect(wrapper.get('.q-field__suffix').text()).toBe('@gmail.com')
      })
    })

    describe('[(prop)label-color]', () => {
      test('type String has effect', () => {
        const wrapper = mountSelect({ label: 'Car', labelColor: 'primary' })

        expect(wrapper.get('.q-field__label').classes()).toContain(
          'text-primary'
        )
      })
    })

    describe('[(prop)color]', () => {
      test('type String has effect', async () => {
        const wrapper = mountSelect({ modelValue: 'b', color: 'primary' })

        expect(wrapper.get('.q-field__control').classes()).toContain(
          'text-primary'
        )

        // it also becomes the default highlight of the selected option
        const portal = await openPopup(wrapper)

        expect(portal.findAll('.q-item')[1].classes()).toContain('text-primary')
      })
    })

    describe('[(prop)bg-color]', () => {
      test('type String has effect', () => {
        const wrapper = mountSelect({ bgColor: 'primary' })

        expect(wrapper.get('.q-field__control').classes()).toContain(
          'bg-primary'
        )
      })
    })

    describe('[(prop)dark]', () => {
      test('type Boolean has effect', () => {
        const wrapper = mountSelect({ dark: true })

        expect(wrapper.classes()).toContain('q-field--dark')
      })

      test('type null has effect', async () => {
        const wrapper = mountSelect({ dark: null })

        expect(wrapper.classes()).not.toContain('q-field--dark')

        try {
          wrapper.vm.$q.dark.set(true)
          await flushPromises()

          expect(wrapper.classes()).toContain('q-field--dark')
        } finally {
          wrapper.vm.$q.dark.set(false)
        }
      })
    })

    describe('[(prop)loading]', () => {
      test('type Boolean has effect', () => {
        const wrapper = mountSelect({ loading: true })

        expect(wrapper.find('.q-field__append .q-spinner').exists()).toBe(true)
        // the dropdown arrow makes room for the spinner
        expect(wrapper.find('.q-select__dropdown-icon').exists()).toBe(false)
      })
    })

    describe('[(prop)clearable]', () => {
      test('type Boolean has effect', async () => {
        const notClearable = mountSelect({ modelValue: 'a' })
        expect(notClearable.find('.q-field__focusable-action').exists()).toBe(
          false
        )

        const wrapper = mountSelect({ modelValue: 'a', clearable: true })
        await wrapper.get('.q-field__focusable-action').trigger('click')

        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([null])
      })
    })

    describe('[(prop)clear-icon]', () => {
      test('type String has effect', () => {
        const wrapper = mountSelect({
          modelValue: 'a',
          clearable: true,
          clearIcon: 'close'
        })

        expect(wrapper.get('.q-field__focusable-action').text()).toBe('close')
      })
    })

    describe('[(prop)filled]', () => {
      test('type Boolean has effect', () => {
        const wrapper = mountSelect({ filled: true })

        expect(wrapper.classes()).toContain('q-field--filled')
        expect(wrapper.classes()).not.toContain('q-field--standard')
      })
    })

    describe('[(prop)outlined]', () => {
      test('type Boolean has effect', async () => {
        const wrapper = mountSelect({ outlined: true })

        expect(wrapper.classes()).toContain('q-field--outlined')
        expect(wrapper.classes()).not.toContain('q-field--standard')

        // the menu follows the rounded shape of the control
        const portal = await openPopup(wrapper)

        expect(portal.get('.q-menu').classes()).not.toContain('q-menu--square')
      })
    })

    describe('[(prop)borderless]', () => {
      test('type Boolean has effect', () => {
        const wrapper = mountSelect({ borderless: true })

        expect(wrapper.classes()).toContain('q-field--borderless')
        expect(wrapper.classes()).not.toContain('q-field--standard')
      })
    })

    describe('[(prop)standout]', () => {
      test('type Boolean has effect', () => {
        const wrapper = mountSelect({ standout: true })

        expect(wrapper.classes()).toContain('q-field--standout')
        expect(wrapper.classes()).not.toContain('q-field--standard')
      })

      test('type String has effect', async () => {
        const wrapper = mountSelect({ standout: 'bg-primary text-white' })
        const control = wrapper.get('.q-field__control')

        expect(wrapper.classes()).toContain('q-field--standout')
        expect(control.classes()).not.toContain('bg-primary')

        // the supplied classes are applied while focused
        await control.trigger('focusin')

        expect(control.classes()).toContain('bg-primary')
        expect(control.classes()).toContain('text-white')
      })
    })

    describe('[(prop)label-slot]', () => {
      test('type Boolean has effect', () => {
        const slots = { label: () => 'Custom label' }

        const noLabel = mountSelect({}, { slots })
        expect(noLabel.find('.q-field__label').exists()).toBe(false)

        const wrapper = mountSelect({ labelSlot: true }, { slots })

        expect(wrapper.classes()).toContain('q-field--labeled')
        expect(wrapper.get('.q-field__label').text()).toBe('Custom label')
      })
    })

    describe('[(prop)bottom-slots]', () => {
      test('type Boolean has effect', () => {
        const noBottom = mountSelect()
        expect(noBottom.find('.q-field__bottom').exists()).toBe(false)

        const wrapper = mountSelect({ bottomSlots: true })
        expect(wrapper.find('.q-field__bottom').exists()).toBe(true)
      })
    })

    describe('[(prop)hide-bottom-space]', () => {
      test('type Boolean has effect', () => {
        const withSpace = mountSelect({ hint: 'Some hint' })
        expect(withSpace.classes()).toContain('q-field--with-bottom')
        expect(withSpace.get('.q-field__bottom').classes()).toContain(
          'q-field__bottom--animated'
        )

        const wrapper = mountSelect({
          hint: 'Some hint',
          hideBottomSpace: true
        })

        expect(wrapper.classes()).not.toContain('q-field--with-bottom')
        expect(wrapper.get('.q-field__bottom').classes()).toContain(
          'q-field__bottom--stale'
        )
      })
    })

    describe('[(prop)counter]', () => {
      test('type Boolean has effect', () => {
        const wrapper = mountSelect({
          modelValue: ['a', 'b'],
          multiple: true,
          counter: true
        })

        // it counts the selected options
        expect(wrapper.get('.q-field__counter').text()).toBe('2')
      })
    })

    describe('[(prop)rounded]', () => {
      test('type Boolean has effect', () => {
        const wrapper = mountSelect({ rounded: true })

        expect(wrapper.classes()).toContain('q-field--rounded')
      })
    })

    describe('[(prop)square]', () => {
      test('type Boolean has effect', () => {
        const wrapper = mountSelect({ square: true })

        expect(wrapper.classes()).toContain('q-field--square')
      })
    })

    describe('[(prop)dense]', () => {
      test('type Boolean has effect', () => {
        const wrapper = mountSelect({ dense: true })

        expect(wrapper.classes()).toContain('q-field--dense')
      })
    })

    describe('[(prop)item-aligned]', () => {
      test('type Boolean has effect', () => {
        const wrapper = mountSelect({ itemAligned: true })

        expect(wrapper.classes()).toContain('q-field--item-aligned')
        expect(wrapper.classes()).toContain('q-item-type')
      })
    })

    describe('[(prop)disable]', () => {
      test('type Boolean has effect', async () => {
        const wrapper = mountSelect({ disable: true })

        expect(wrapper.classes()).toContain('q-field--disabled')
        expect(wrapper.attributes('aria-disabled')).toBe('true')
        // the control is still rendered - and still owns the label's "for" -
        // but the native attribute takes it out of the tab order
        const target = wrapper.get('.q-select__focus-target')
        expect(target.attributes('disabled')).toBeDefined()
        expect(target.attributes('tabindex')).toBeUndefined()

        wrapper.vm.showPopup()
        await flushPromises()

        expect(wrapper.findComponent({ name: 'QPortal' }).exists()).toBe(false)
      })
    })

    describe('[(prop)readonly]', () => {
      test('type Boolean has effect', async () => {
        const wrapper = mountSelect({ readonly: true })

        expect(wrapper.classes()).toContain('q-field--readonly')
        // unlike "disable", a readonly control stays focusable and keeps
        // exposing its value - only the popup is out of reach
        expect(wrapper.get('.q-select__focus-target').exists()).toBe(true)

        wrapper.vm.showPopup()
        await flushPromises()

        expect(wrapper.findComponent({ name: 'QPortal' }).exists()).toBe(false)
      })
    })

    describe('[(prop)autofocus]', () => {
      test('type Boolean has effect', () => {
        const wrapper = mountSelect(
          { autofocus: true },
          { attachTo: document.body }
        )
        const target = wrapper.get('.q-select__focus-target')

        expect(target.attributes('data-autofocus')).toBeDefined()
        expect(document.activeElement).toBe(target.element)

        wrapper.unmount()
      })
    })

    describe('[(prop)for]', () => {
      test('type String has effect', () => {
        const wrapper = mountSelect({ modelValue: 'a', for: 'myFieldsId' })

        expect(wrapper.get('.q-select__focus-target').attributes('id')).toBe(
          'myFieldsId'
        )
        expect(wrapper.attributes('for')).toBe('myFieldsId')
        // it also acts as fallback for the "name" prop
        expect(wrapper.get('select.hidden').attributes('name')).toBe(
          'myFieldsId'
        )
      })
    })

    describe('[(prop)multiple]', () => {
      test('type Boolean has effect', async () => {
        const single = mountSelect({ modelValue: 'a' })
        single.vm.toggleOption('b')
        await flushPromises()

        expect(single.classes()).toContain('q-select--single')
        expect(single.emitted('update:modelValue').at(-1)).toEqual(['b'])

        const wrapper = mountSelect({ modelValue: ['a'], multiple: true })
        wrapper.vm.toggleOption('b')
        await flushPromises()

        expect(wrapper.classes()).toContain('q-select--multiple')
        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([
          ['a', 'b']
        ])

        const portal = await openPopup(wrapper)
        expect(portal.get('[role="listbox"]').attributes()).toHaveProperty(
          'aria-multiselectable',
          'true'
        )
      })
    })

    describe('[(prop)display-value]', () => {
      test('type Number has effect', () => {
        const wrapper = mountSelect({ modelValue: 'a', displayValue: 10 })

        expect(wrapper.get('.q-field__native').text()).toBe('10')
      })

      test('type String has effect', () => {
        const byDefault = mountSelect({ modelValue: 'a' })
        expect(byDefault.get('.q-field__native').text()).toBe('a')

        const wrapper = mountSelect({
          modelValue: 'a',
          displayValue: 'Whatever'
        })

        expect(wrapper.get('.q-field__native').text()).toBe('Whatever')
      })
    })

    describe('[(prop)display-value-html]', () => {
      test('type Boolean has effect', () => {
        const escaped = mountSelect({
          modelValue: 'a',
          displayValue: '<b>Bold</b>'
        })
        expect(escaped.find('.q-field__native b').exists()).toBe(false)
        expect(escaped.get('.q-field__native').text()).toBe('<b>Bold</b>')

        const wrapper = mountSelect({
          modelValue: 'a',
          displayValue: '<b>Bold</b>',
          displayValueHtml: true
        })

        expect(wrapper.get('.q-field__native b').text()).toBe('Bold')
      })
    })

    describe('[(prop)options]', () => {
      test('type Array has effect', async () => {
        const wrapper = mountSelect({ options: [] })

        // with nothing to show there is no popup at all
        wrapper.vm.showPopup()
        await flushPromises()

        expect(wrapper.findComponent({ name: 'QPortal' }).exists()).toBe(false)

        await wrapper.setProps({ options: ['x', 'y'] })
        const portal = await openPopup(wrapper)

        expect(getOptionTexts(portal)).toEqual(['x', 'y'])
      })
    })

    describe('[(prop)option-value]', () => {
      const options = [
        { id: 1, label: 'A' },
        { id: 2, label: 'B' }
      ]

      test('type Function has effect', async () => {
        const wrapper = mountSelect({
          modelValue: null,
          options,
          emitValue: true,
          optionValue: opt => opt.id
        })

        wrapper.vm.toggleOption(options[1])
        await flushPromises()

        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([2])
      })

      test('type String has effect', async () => {
        const wrapper = mountSelect({
          modelValue: null,
          options,
          emitValue: true,
          optionValue: 'id'
        })

        wrapper.vm.toggleOption(options[1])
        await flushPromises()

        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([2])
      })
    })

    describe('[(prop)option-label]', () => {
      const options = [
        { value: 1, text: 'One' },
        { value: 2, text: 'Two' }
      ]

      test('type Function has effect', async () => {
        const wrapper = mountSelect({
          modelValue: options[0],
          options,
          optionLabel: opt => opt.text
        })

        expect(wrapper.get('.q-field__native').text()).toBe('One')

        const portal = await openPopup(wrapper)
        expect(getOptionTexts(portal)).toEqual(['One', 'Two'])
      })

      test('type String has effect', async () => {
        const wrapper = mountSelect({
          modelValue: options[0],
          options,
          optionLabel: 'text'
        })

        expect(wrapper.get('.q-field__native').text()).toBe('One')

        const portal = await openPopup(wrapper)
        expect(getOptionTexts(portal)).toEqual(['One', 'Two'])
      })
    })

    describe('[(prop)option-disable]', () => {
      const options = [
        { label: 'A', value: 1, off: false },
        { label: 'B', value: 2, off: true }
      ]

      test('type Function has effect', async () => {
        const wrapper = mountSelect({
          modelValue: null,
          options,
          optionDisable: opt => opt.off
        })

        const portal = await openPopup(wrapper)

        expect(portal.findAll('.q-item')[1].classes()).toContain('disabled')
        expect(wrapper.vm.isOptionDisabled(options[1])).toBe(true)
      })

      test('type String has effect', async () => {
        const wrapper = mountSelect({
          modelValue: null,
          options,
          optionDisable: 'off'
        })

        const portal = await openPopup(wrapper)

        expect(portal.findAll('.q-item')[1].classes()).toContain('disabled')
        expect(wrapper.vm.isOptionDisabled(options[1])).toBe(true)
      })

      test('shields a disabled option from Backspace removal (#15645)', async () => {
        const wrapper = mountSelect({
          modelValue: [options[0], options[1]],
          options,
          optionDisable: 'off',
          multiple: true,
          useInput: true,
          useChips: true
        })

        // the disabled option's chip has no remove icon, so Backspace
        // must not remove it either
        expect(wrapper.findAll('.q-chip__icon--remove')).toHaveLength(1)

        await wrapper.get('input').trigger('keydown', { keyCode: 8 })
        expect(wrapper.emitted('update:modelValue')).toBeUndefined()

        // clearable's Backspace clears regardless, like its clear icon
        await wrapper.setProps({ clearable: true })
        await wrapper.get('input').trigger('keydown', { keyCode: 8 })
        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([
          [options[0]]
        ])
      })
    })

    describe('[(prop)hide-selected]', () => {
      test('type Boolean has effect', () => {
        const shown = mountSelect({ modelValue: 'a' })
        expect(shown.get('.q-field__native').text()).toBe('a')

        const wrapper = mountSelect({ modelValue: 'a', hideSelected: true })

        expect(wrapper.get('.q-field__native').text()).toBe('')
        // the value is still exposed to assistive technology
        expect(wrapper.get('.q-select__focus-target').element.value).toBe('a')
      })
    })

    describe('[(prop)hide-dropdown-icon]', () => {
      test('type Boolean has effect', () => {
        const shown = mountSelect()
        expect(shown.find('.q-select__dropdown-icon').exists()).toBe(true)

        const wrapper = mountSelect({ hideDropdownIcon: true })
        expect(wrapper.find('.q-select__dropdown-icon').exists()).toBe(false)
      })

      test('suppresses the default loading spinner (#17375)', () => {
        // there is no dropdown icon for the spinner to swap with, so
        // rendering it would make the field's width jump
        const wrapper = mountSelect({ hideDropdownIcon: true, loading: true })
        expect(wrapper.find('.q-spinner').exists()).toBe(false)
      })

      test('an explicit loading slot still renders', () => {
        const wrapper = mountSelect(
          { hideDropdownIcon: true, loading: true },
          { slots: { loading: () => 'some-slot-content' } }
        )

        expect(wrapper.get('.q-field__append').text()).toContain(
          'some-slot-content'
        )
      })

      test('keeps the clearable icon while loading', () => {
        const wrapper = mountSelect({
          hideDropdownIcon: true,
          clearable: true,
          modelValue: 'a',
          loading: true
        })

        expect(wrapper.find('.q-field__focusable-action').exists()).toBe(true)
      })
    })

    describe('[(prop)dropdown-icon]', () => {
      test('type String has effect', () => {
        const byDefault = mountSelect()
        expect(byDefault.get('.q-select__dropdown-icon').text()).toBe(
          'arrow_drop_down'
        )

        const wrapper = mountSelect({ dropdownIcon: 'expand_more' })
        expect(wrapper.get('.q-select__dropdown-icon').text()).toBe(
          'expand_more'
        )
      })
    })

    describe('[(prop)max-values]', () => {
      async function toggleExtraOption(props) {
        const wrapper = mountSelect({
          modelValue: ['a'],
          multiple: true,
          ...props
        })

        wrapper.vm.toggleOption('b')
        await flushPromises()

        return wrapper
      }

      test('type Number has effect', async () => {
        const unlimited = await toggleExtraOption()
        expect(unlimited.emitted('update:modelValue').at(-1)).toEqual([
          ['a', 'b']
        ])

        const wrapper = await toggleExtraOption({ maxValues: 1 })
        expect(wrapper.emitted('update:modelValue')).toBeUndefined()
        expect(wrapper.emitted('add')).toBeUndefined()
      })

      test('type String has effect', async () => {
        const wrapper = await toggleExtraOption({ maxValues: '1' })

        expect(wrapper.emitted('update:modelValue')).toBeUndefined()
        expect(wrapper.emitted('add')).toBeUndefined()
      })
    })

    describe('[(prop)options-dense]', () => {
      test('type Boolean has effect', async () => {
        const byDefault = mountSelect()
        const defaultPortal = await openPopup(byDefault)

        expect(defaultPortal.get('.q-item').classes()).not.toContain(
          'q-item--dense'
        )

        const wrapper = mountSelect({ optionsDense: true })
        const portal = await openPopup(wrapper)

        expect(portal.get('.q-item').classes()).toContain('q-item--dense')
        // the default virtual scroll item size follows the denser options
        expect(portal.get('.q-virtual-scroll__padding').$style()).toContain(
          '--q-virtual-scroll-item-height: 24px'
        )
      })
    })

    describe('[(prop)options-dark]', () => {
      test('type Boolean has effect', async () => {
        const wrapper = mountSelect({ optionsDark: true })
        const portal = await openPopup(wrapper)

        expect(portal.get('.q-menu').classes()).toContain('q-menu--dark')
        expect(wrapper.classes()).not.toContain('q-field--dark')
      })

      test('type null has effect', async () => {
        // null means it follows the dark state of the field itself
        const wrapper = mountSelect({ optionsDark: null })
        const portal = await openPopup(wrapper)

        expect(portal.get('.q-menu').classes()).not.toContain('q-menu--dark')

        const darkWrapper = mountSelect({ optionsDark: null, dark: true })
        const darkPortal = await openPopup(darkWrapper)

        expect(darkPortal.get('.q-menu').classes()).toContain('q-menu--dark')
      })
    })

    describe('[(prop)options-selected-class]', () => {
      test('type String has effect', async () => {
        const byDefault = mountSelect({ modelValue: 'b', color: 'primary' })
        const defaultPortal = await openPopup(byDefault)

        expect(defaultPortal.findAll('.q-item')[1].classes()).toContain(
          'text-primary'
        )

        const wrapper = mountSelect({
          modelValue: 'b',
          color: 'primary',
          optionsSelectedClass: 'text-deep-orange'
        })
        const portal = await openPopup(wrapper)
        const selected = portal.findAll('.q-item')[1]

        expect(selected.classes()).toContain('text-deep-orange')
        expect(selected.classes()).not.toContain('text-primary')
      })
    })

    describe('[(prop)options-html]', () => {
      const options = [{ label: '<b>Bold</b>', value: 1 }]

      test('type Boolean has effect', async () => {
        const escaped = mountSelect({ modelValue: options[0], options })
        const escapedPortal = await openPopup(escaped)

        expect(escapedPortal.find('.q-item b').exists()).toBe(false)
        expect(escaped.find('.q-field__native b').exists()).toBe(false)

        const wrapper = mountSelect({
          modelValue: options[0],
          options,
          optionsHtml: true
        })
        const portal = await openPopup(wrapper)

        expect(portal.get('.q-item b').text()).toBe('Bold')
        // the selection is rendered as HTML as well
        expect(wrapper.get('.q-field__native b').text()).toBe('Bold')
      })
    })

    describe('[(prop)options-cover]', () => {
      test('type Boolean has effect', async () => {
        const byDefault = mountSelect()
        expect(byDefault.getComponent(QMenu).props('cover')).toBe(false)
        expect(byDefault.getComponent(QMenu).props('square')).toBe(true)

        const wrapper = mountSelect({ optionsCover: true })

        expect(wrapper.getComponent(QMenu).props('cover')).toBe(true)
        // a covering menu keeps the rounded shape of the control
        expect(wrapper.getComponent(QMenu).props('square')).toBe(false)

        const portal = await openPopup(wrapper)
        expect(portal.get('.q-menu').classes()).not.toContain('q-menu--square')
      })
    })

    describe('[(prop)no-option-label]', () => {
      test('type String has effect', async () => {
        const byDefault = mountSelect({ options: [] })

        // without it (and without a no-option slot) there is nothing
        // to display, so the popup does not show up at all
        byDefault.vm.showPopup()
        await flushPromises()
        expect(byDefault.findComponent({ name: 'QPortal' }).exists()).toBe(
          false
        )

        const wrapper = mountSelect({
          options: [],
          noOptionLabel: 'nothing-to-show'
        })

        wrapper.vm.showPopup()
        await flushPromises()

        const item = wrapper
          .findComponent({ name: 'QPortal' })
          .get('.q-menu .q-item')

        expect(item.text()).toBe('nothing-to-show')
        expect(item.get('.q-item__section').classes()).toContain('text-grey')
      })

      test('is overridden by the no-option slot', async () => {
        const wrapper = mountSelect(
          { options: [], noOptionLabel: 'nothing-to-show' },
          { slots: { 'no-option': () => 'slot-content' } }
        )

        wrapper.vm.showPopup()
        await flushPromises()

        const menu = wrapper.findComponent({ name: 'QPortal' }).get('.q-menu')
        expect(menu.text()).toBe('slot-content')
      })
    })

    describe('[(prop)menu-shrink]', () => {
      test('type Boolean has effect', () => {
        const byDefault = mountSelect()
        // by default the menu is fit to the width of the control
        expect(byDefault.getComponent(QMenu).props('fit')).toBe(true)

        const wrapper = mountSelect({ menuShrink: true })
        expect(wrapper.getComponent(QMenu).props('fit')).toBe(false)
      })
    })

    describe('[(prop)menu-anchor]', () => {
      // the anchor origin is consumed by the underlying QMenu, which cannot
      // be positioned in a layout-less environment
      test.each(anchorOrigins.map(value => [value]))(
        'value "%s" has effect',
        propVal => {
          const byDefault = mountSelect()
          expect(byDefault.getComponent(QMenu).props('anchor')).toBeUndefined()

          const wrapper = mountSelect({ menuAnchor: propVal })
          expect(wrapper.getComponent(QMenu).props('anchor')).toBe(propVal)
        }
      )
    })

    describe('[(prop)menu-self]', () => {
      test.each(anchorOrigins.map(value => [value]))(
        'value "%s" has effect',
        propVal => {
          const byDefault = mountSelect()
          expect(byDefault.getComponent(QMenu).props('self')).toBeUndefined()

          const wrapper = mountSelect({ menuSelf: propVal })
          expect(wrapper.getComponent(QMenu).props('self')).toBe(propVal)
        }
      )
    })

    describe('[(prop)menu-offset]', () => {
      test('type Array has effect', () => {
        const propVal = [10, 20]

        const byDefault = mountSelect()
        expect(byDefault.getComponent(QMenu).props('offset')).toBeUndefined()

        const wrapper = mountSelect({ menuOffset: propVal })
        expect(wrapper.getComponent(QMenu).props('offset')).toEqual(propVal)
      })
    })

    describe('[(prop)popup-content-class]', () => {
      test('type String has effect', async () => {
        const wrapper = mountSelect({ popupContentClass: 'my-special-class' })
        const portal = await openPopup(wrapper)

        expect(portal.get('.q-menu').classes()).toContain('my-special-class')
      })
    })

    describe('[(prop)popup-content-style]', () => {
      async function getMenuColor(propVal) {
        const wrapper = mountSelect({ popupContentStyle: propVal })
        const portal = await openPopup(wrapper)

        return portal.get('.q-menu').$style('background-color')
      }

      test('type String has effect', async () => {
        expect(await getMenuColor('background-color: #ff0000')).toBe(
          'rgb(255, 0, 0)'
        )
      })

      test('type Array has effect', async () => {
        expect(await getMenuColor([{ backgroundColor: '#ff0000' }])).toBe(
          'rgb(255, 0, 0)'
        )
      })

      test('type Object has effect', async () => {
        expect(await getMenuColor({ backgroundColor: '#ff0000' })).toBe(
          'rgb(255, 0, 0)'
        )
      })
    })

    describe('[(prop)popup-no-route-dismiss]', () => {
      test('type Boolean has effect', () => {
        const byDefault = mountSelect()
        expect(byDefault.getComponent(QMenu).props('noRouteDismiss')).toBe(
          false
        )

        const wrapper = mountSelect({ popupNoRouteDismiss: true })
        expect(wrapper.getComponent(QMenu).props('noRouteDismiss')).toBe(true)
      })
    })

    describe('[(prop)use-chips]', () => {
      test('type Boolean has effect', async () => {
        const plain = mountSelect({ modelValue: ['a'], multiple: true })
        expect(plain.find('.q-chip').exists()).toBe(false)
        expect(plain.classes()).toContain('q-select--without-chips')

        const wrapper = mountSelect({
          modelValue: ['a', 'b'],
          multiple: true,
          useChips: true
        })

        expect(wrapper.classes()).toContain('q-select--with-chips')
        expect(
          wrapper.findAll('.q-chip__content').map(el => el.text())
        ).toEqual(['a', 'b'])

        // each chip removes its own value from the model
        await wrapper.get('.q-chip__icon--remove').trigger('click')

        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([['b']])
      })
    })

    describe('[(prop)use-input]', () => {
      test('type Boolean has effect', () => {
        const readOnlyTarget = mountSelect()
        expect(readOnlyTarget.classes()).toContain('q-select--without-input')
        expect(readOnlyTarget.find('input.q-field__input').exists()).toBe(false)

        const wrapper = mountSelect({ useInput: true })
        const input = wrapper.get('input.q-field__input')

        expect(wrapper.classes()).toContain('q-select--with-input')
        expect(input.attributes('aria-autocomplete')).toBe('list')
        expect(input.attributes('readonly')).toBeUndefined()
      })

      test('preventing keydown cancels the internal keyboard handling', async () => {
        const defaultWrapper = mountSelect({ useInput: true })

        await defaultWrapper.get('input').trigger('keydown', { keyCode: 13 })
        await flushPromises()

        expect(defaultWrapper.get('input').attributes('aria-expanded')).toBe(
          'true'
        )

        const wrapper = mountSelect({
          useInput: true,
          onKeydown: evt => evt.preventDefault()
        })

        await wrapper.get('input').trigger('keydown', { keyCode: 13 })
        await flushPromises()

        expect(wrapper.emitted('keydown')).toHaveLength(1)
        expect(wrapper.get('input').attributes('aria-expanded')).toBe('false')

        wrapper.vm.showPopup()
        await flushPromises()
        wrapper.vm.setOptionIndex(1)

        await wrapper.get('input').trigger('keydown', { keyCode: 13 })
        await flushPromises()

        expect(wrapper.emitted('update:modelValue')).toBeUndefined()
        expect(wrapper.vm.getOptionIndex()).toBe(1)
        expect(wrapper.get('input').attributes('aria-expanded')).toBe('true')
      })

      test('resets the input when focus leaves through the popup content', async () => {
        const wrapper = mountSelect(
          {
            useInput: true,
            inputDebounce: 0,
            options: [],
            onFilter: (val, update) => {
              update(() => {})
            }
          },
          { slots: { 'no-option': () => 'no-results' } }
        )
        const input = wrapper.get('input')

        input.element.focus()
        await flushPromises()

        input.element.value = 'abc'
        await input.trigger('input')
        await flushPromises()
        await flushTimers()

        const menuEl = document.querySelector('.q-menu')
        expect(menuEl.textContent).toBe('no-results')

        // clicking the non-focusable no-option content moves focus off
        // the input while the popup is still open
        menuEl.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
        input.element.blur()
        menuEl.dispatchEvent(new MouseEvent('click', { bubbles: true }))
        await flushPromises()
        await flushTimers()

        // ...and only then does clicking outside close the popup
        document.body.dispatchEvent(
          new MouseEvent('mousedown', { bubbles: true })
        )
        await flushPromises()
        await flushTimers()

        expect(document.querySelector('.q-menu')).toBeNull()
        expect(wrapper.emitted('blur')).toHaveLength(1)
        expect(input.element.value).toBe('')
      })
    })

    describe('[(prop)maxlength]', () => {
      test('type String has effect', () => {
        const wrapper = mountSelect({ useInput: true, maxlength: '20' })

        expect(wrapper.get('input').attributes('maxlength')).toBe('20')
      })

      test('type Number has effect', () => {
        const wrapper = mountSelect({
          useInput: true,
          maxlength: 20,
          counter: true
        })

        expect(wrapper.get('input').attributes('maxlength')).toBe('20')
        expect(wrapper.get('.q-field__counter').text()).toBe('0 / 20')
      })
    })

    describe('[(prop)fill-input]', () => {
      test('type Boolean has effect', async () => {
        const empty = mountSelect({ modelValue: 'b', useInput: true })
        await flushPromises()

        expect(empty.get('input').element.value).toBe('')

        const wrapper = mountSelect({
          modelValue: 'b',
          useInput: true,
          fillInput: true
        })
        await flushPromises()

        expect(wrapper.get('input').element.value).toBe('b')
      })

      test('displays falsy (but non-null) selected values', async () => {
        const wrapper = mountSelect({
          modelValue: 0,
          options: [0, 1, 2],
          useInput: true,
          fillInput: true
        })
        await flushPromises()

        expect(wrapper.get('input').element.value).toBe('0')

        const boolWrapper = mountSelect({
          modelValue: false,
          options: [true, false],
          useInput: true,
          fillInput: true
        })
        await flushPromises()

        expect(boolWrapper.get('input').element.value).toBe('false')
      })
    })

    describe('[(prop)new-value-mode]', () => {
      async function typeAndConfirm(props) {
        const wrapper = mountSelect({
          modelValue: ['a'],
          multiple: true,
          useInput: true,
          ...props
        })

        const input = wrapper.get('input')
        input.element.value = 'a'
        await input.trigger('input')
        await flushPromises()

        await input.trigger('keydown', { keyCode: 13 })
        await flushPromises()

        return wrapper
      }

      test('value "add" has effect', async () => {
        const wrapper = await typeAndConfirm({ newValueMode: 'add' })

        // duplicates are accepted
        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([
          ['a', 'a']
        ])
      })

      test('value "add-unique" has effect', async () => {
        const wrapper = await typeAndConfirm({ newValueMode: 'add-unique' })

        // an already selected value is left alone
        expect(wrapper.emitted('update:modelValue')).toBeUndefined()

        const fresh = await typeAndConfirm({
          modelValue: ['b'],
          newValueMode: 'add-unique'
        })

        expect(fresh.emitted('update:modelValue').at(-1)).toEqual([['b', 'a']])
      })

      test('value "toggle" has effect', async () => {
        const wrapper = await typeAndConfirm({ newValueMode: 'toggle' })

        // an already selected value gets removed
        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([[]])
      })

      test('typed text wins over the highlight mirroring the model', async () => {
        const wrapper = mountSelect({
          modelValue: 'b',
          useInput: true,
          newValueMode: 'add-unique'
        })
        const input = wrapper.get('input')

        await openPopup(wrapper)

        // opening highlights the current value (#16514)
        expect(wrapper.vm.getOptionIndex()).toBe(1)

        input.element.value = 'new'
        await input.trigger('input')
        await flushPromises()

        await input.trigger('keydown', { keyCode: 13 })
        await flushPromises()

        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['new'])
      })

      test('typed text wins over the highlight restored by a filter', async () => {
        const wrapper = mountSelect({
          modelValue: 'b',
          useInput: true,
          inputDebounce: 0,
          newValueMode: 'add-unique',
          onFilter: (val, update) => {
            update(() => {})
          }
        })
        const input = wrapper.get('input')

        input.element.focus()
        await openPopup(wrapper)

        input.element.value = 'new'
        await input.trigger('input')
        await flushPromises()
        await flushTimers()

        // the filter re-highlighted the current value
        expect(wrapper.vm.getOptionIndex()).toBe(1)

        await input.trigger('keydown', { keyCode: 13 })
        await flushPromises()

        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['new'])
      })

      test('an option the user navigated to still wins over typed text', async () => {
        const wrapper = mountSelect({
          modelValue: 'b',
          useInput: true,
          newValueMode: 'add-unique'
        })
        const input = wrapper.get('input')

        await openPopup(wrapper)

        input.element.value = 'new'
        await input.trigger('input')
        await flushPromises()

        await input.trigger('keydown', { keyCode: 40 })
        await flushPromises()
        expect(wrapper.vm.getOptionIndex()).toBe(2)

        await input.trigger('keydown', { keyCode: 13 })
        await flushPromises()

        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['c'])
      })

      test('the filled-in label of the current value does not count as typed text', async () => {
        const wrapper = mountSelect({
          modelValue: 'b',
          useInput: true,
          fillInput: true,
          newValueMode: 'add'
        })
        const input = wrapper.get('input')

        await openPopup(wrapper)
        expect(input.element.value).toBe('b')

        await input.trigger('keydown', { keyCode: 13 })
        await flushPromises()

        // the highlighted option is re-selected, no duplicate is added
        expect(wrapper.emitted('update:modelValue')).toBeUndefined()
        expect(wrapper.emitted('newValue')).toBeUndefined()
      })
    })

    describe('[(prop)map-options]', () => {
      test('type Boolean has effect', () => {
        const raw = mountSelect({ modelValue: 2, options: objectOptions })
        expect(raw.get('.q-field__native').text()).toBe('2')

        const wrapper = mountSelect({
          modelValue: 2,
          options: objectOptions,
          mapOptions: true
        })

        // the model value is looked up in the options to get its label
        expect(wrapper.get('.q-field__native').text()).toBe('B')
      })

      test('asks the filter handler for lazy loaded options (#17983)', async () => {
        const onFilter = vi.fn()
        const wrapper = mountSelect({
          modelValue: 2,
          options: [],
          mapOptions: true,
          emitValue: true,
          onFilter
        })

        await flushPromises()

        // there is nothing to map the model against yet, so the options
        // get requested right away, with the menu kept closed
        expect(onFilter).toHaveBeenCalledOnce()
        expect(onFilter.mock.calls[0][0]).toBe('')
        expect(wrapper.findComponent({ name: 'QPortal' }).exists()).toBe(false)

        await wrapper.setProps({ options: objectOptions })
        onFilter.mock.calls[0][1]()
        await flushPromises()

        expect(wrapper.get('.q-field__native').text()).toBe('B')
        expect(wrapper.findComponent({ name: 'QPortal' }).exists()).toBe(false)
      })

      test('only asks for options it cannot map', async () => {
        const onFilter = vi.fn()

        // the options are already loaded
        mountSelect({
          modelValue: 2,
          options: objectOptions,
          mapOptions: true,
          emitValue: true,
          onFilter
        })

        // there is no model value to map
        mountSelect({
          modelValue: null,
          options: [],
          mapOptions: true,
          emitValue: true,
          onFilter
        })

        // no mapping was asked for
        mountSelect({
          modelValue: 2,
          options: [],
          emitValue: true,
          onFilter
        })

        // the model holds whole options, which carry their own labels
        mountSelect({
          modelValue: objectOptions[1],
          options: [],
          mapOptions: true,
          onFilter
        })

        await flushPromises()

        expect(onFilter).not.toHaveBeenCalled()
      })

      test('maps a model value that arrives after mounting', async () => {
        const onFilter = vi.fn()
        const wrapper = mountSelect({
          modelValue: null,
          options: [],
          mapOptions: true,
          emitValue: true,
          onFilter
        })

        await flushPromises()

        expect(onFilter).not.toHaveBeenCalled()

        await wrapper.setProps({ modelValue: 2 })
        await flushPromises()

        expect(onFilter).toHaveBeenCalledOnce()

        // a value the loaded options do not hold must not keep asking
        await wrapper.setProps({ modelValue: 4 })
        await flushPromises()

        expect(onFilter).toHaveBeenCalledOnce()
      })

      test('fills the input with the mapped label', async () => {
        const onFilter = vi.fn()
        const wrapper = mountSelect({
          modelValue: 2,
          options: [],
          mapOptions: true,
          emitValue: true,
          useInput: true,
          fillInput: true,
          hideSelected: true,
          onFilter
        })

        await flushPromises()

        expect(wrapper.get('input').element.value).toBe('2')

        await wrapper.setProps({ options: objectOptions })
        onFilter.mock.calls[0][1]()
        await flushPromises()

        expect(wrapper.get('input').element.value).toBe('B')
      })
    })

    describe('[(prop)disable-tab-selection]', () => {
      async function tabOverFocusedOption(props) {
        const wrapper = mountSelect({ modelValue: null, ...props })
        const target = wrapper.get('.q-select__focus-target')

        // first press opens the menu, second one focuses the first option
        await target.trigger('keydown', { keyCode: 40 })
        await flushPromises()
        await target.trigger('keydown', { keyCode: 40 })
        await flushPromises()

        await target.trigger('keydown', { keyCode: 9 })
        await flushPromises()

        return wrapper
      }

      test('type Boolean has effect', async () => {
        const byDefault = await tabOverFocusedOption()
        expect(byDefault.emitted('update:modelValue').at(-1)).toEqual(['a'])

        const wrapper = await tabOverFocusedOption({
          disableTabSelection: true
        })
        expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      })
    })

    describe('[(prop)emit-value]', () => {
      test('type Boolean has effect', async () => {
        const whole = mountSelect({
          modelValue: null,
          options: objectOptions
        })
        whole.vm.toggleOption(objectOptions[1])
        await flushPromises()

        expect(whole.emitted('update:modelValue').at(-1)).toEqual([
          objectOptions[1]
        ])

        const wrapper = mountSelect({
          modelValue: null,
          options: objectOptions,
          emitValue: true
        })
        wrapper.vm.toggleOption(objectOptions[1])
        await flushPromises()

        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([2])
      })
    })

    describe('[(prop)input-debounce]', () => {
      async function typeWithDebounce(inputDebounce) {
        const onFilter = vi.fn((val, update) => {
          update()
        })
        const wrapper = mountSelect({ useInput: true, inputDebounce, onFilter })

        await wrapper.get('.q-field__control').trigger('focusin')

        const input = wrapper.get('input')
        input.element.value = 'b'
        await input.trigger('input')

        return { onFilter, wrapper }
      }

      test('type Number has effect', async () => {
        vi.useFakeTimers()

        try {
          const { onFilter } = await typeWithDebounce(300)

          vi.advanceTimersByTime(299)
          expect(onFilter).not.toHaveBeenCalled()

          vi.advanceTimersByTime(1)
          expect(onFilter).toHaveBeenCalledOnce()
          expect(onFilter.mock.calls[0][0]).toBe('b')
        } finally {
          vi.useRealTimers()
        }
      })

      test('type String has effect', async () => {
        vi.useFakeTimers()

        try {
          const { onFilter } = await typeWithDebounce('300')

          vi.advanceTimersByTime(299)
          expect(onFilter).not.toHaveBeenCalled()

          vi.advanceTimersByTime(1)
          expect(onFilter).toHaveBeenCalledOnce()
        } finally {
          vi.useRealTimers()
        }
      })
    })

    describe('[(prop)input-class]', () => {
      test('type String has effect', () => {
        const wrapper = mountSelect({
          useInput: true,
          inputClass: 'my-special-class'
        })

        expect(wrapper.get('input').classes()).toContain('my-special-class')
      })

      test('type Array has effect', () => {
        const wrapper = mountSelect({
          useInput: true,
          inputClass: ['my-special-class']
        })

        expect(wrapper.get('input').classes()).toContain('my-special-class')
      })

      test('type Object has effect', () => {
        const wrapper = mountSelect({
          useInput: true,
          inputClass: { 'my-special-class': true }
        })

        expect(wrapper.get('input').classes()).toContain('my-special-class')
      })
    })

    describe('[(prop)input-style]', () => {
      test('type String has effect', () => {
        const wrapper = mountSelect({
          useInput: true,
          inputStyle: 'background-color: #ff0000'
        })

        expect(wrapper.get('input').$style('background-color')).toBe(
          'rgb(255, 0, 0)'
        )
      })

      test('type Array has effect', () => {
        const wrapper = mountSelect({
          useInput: true,
          inputStyle: [{ backgroundColor: '#ff0000' }]
        })

        expect(wrapper.get('input').$style('background-color')).toBe(
          'rgb(255, 0, 0)'
        )
      })

      test('type Object has effect', () => {
        const wrapper = mountSelect({
          useInput: true,
          inputStyle: { backgroundColor: '#ff0000' }
        })

        expect(wrapper.get('input').$style('background-color')).toBe(
          'rgb(255, 0, 0)'
        )
      })
    })

    describe('[(prop)tabindex]', () => {
      test('type Number has effect', () => {
        const byDefault = mountSelect()
        expect(
          byDefault.get('.q-select__focus-target').attributes('tabindex')
        ).toBe('0')

        const wrapper = mountSelect({ tabindex: 5 })
        expect(
          wrapper.get('.q-select__focus-target').attributes('tabindex')
        ).toBe('5')
      })

      test('type String has effect', () => {
        const wrapper = mountSelect({ tabindex: '5' })

        expect(
          wrapper.get('.q-select__focus-target').attributes('tabindex')
        ).toBe('5')
      })
    })

    describe('[(prop)autocomplete]', () => {
      test('type String has effect', () => {
        const byDefault = mountSelect()
        expect(byDefault.find('.q-select__autocomplete-input').exists()).toBe(
          false
        )

        // without an editable input a dedicated one is rendered for the
        // browser autofill to work with
        const wrapper = mountSelect({ autocomplete: 'name' })
        expect(
          wrapper
            .get('.q-select__autocomplete-input')
            .attributes('autocomplete')
        ).toBe('name')

        // with use-input it lands on the input itself
        const withInput = mountSelect({ autocomplete: 'name', useInput: true })
        expect(withInput.find('.q-select__autocomplete-input').exists()).toBe(
          false
        )
        expect(withInput.get('input').attributes('autocomplete')).toBe('name')

        // a readonly select still renders its focus target, but autofill has
        // nothing to fill there and its handler would write the model
        const readonly = mountSelect({ autocomplete: 'name', readonly: true })
        expect(readonly.find('.q-select__focus-target').exists()).toBe(true)
        expect(readonly.find('.q-select__autocomplete-input').exists()).toBe(
          false
        )
      })
    })

    describe('[(prop)transition-show]', () => {
      test('type String has effect', async () => {
        const wrapper = mountSelect({ transitionShow: 'flip' })
        const portal = await openPopup(wrapper)

        expect(portal.get('transition-stub').attributes('enterfromclass')).toBe(
          'q-transition--flip-enter-from'
        )
      })
    })

    describe('[(prop)transition-hide]', () => {
      test('type String has effect', async () => {
        const wrapper = mountSelect({ transitionHide: 'flip' })
        const portal = await openPopup(wrapper)

        expect(portal.get('transition-stub').attributes('leavetoclass')).toBe(
          'q-transition--flip-leave-to'
        )
      })
    })

    describe('[(prop)transition-duration]', () => {
      test('type String has effect', async () => {
        const wrapper = mountSelect({ transitionDuration: '123' })
        const portal = await openPopup(wrapper)

        expect(portal.get('.q-menu').$style()).toContain(
          '--q-transition-duration: 123ms'
        )
      })

      test('type Number has effect', async () => {
        const byDefault = mountSelect()
        const defaultPortal = await openPopup(byDefault)

        expect(defaultPortal.get('.q-menu').$style()).toContain(
          '--q-transition-duration: 300ms'
        )

        const wrapper = mountSelect({ transitionDuration: 123 })
        const portal = await openPopup(wrapper)

        expect(portal.get('.q-menu').$style()).toContain(
          '--q-transition-duration: 123ms'
        )
      })
    })

    describe('[(prop)behavior]', () => {
      async function getPopup(behavior) {
        const wrapper = mountSelect({ behavior })

        wrapper.vm.showPopup()
        await flushPromises()

        return wrapper.findComponent({ name: 'QPortal' })
      }

      test('value "default" has effect', async () => {
        // desktop is detected in this environment, so it resolves to a menu
        const portal = await getPopup('default')

        expect(portal.find('.q-menu').exists()).toBe(true)
        expect(portal.find('.q-select__dialog').exists()).toBe(false)
      })

      test('value "menu" has effect', async () => {
        const portal = await getPopup('menu')

        expect(portal.find('.q-menu').exists()).toBe(true)
        expect(portal.find('.q-select__dialog').exists()).toBe(false)
      })

      test('value "dialog" has effect', async () => {
        const portal = await getPopup('dialog')

        expect(portal.find('.q-menu').exists()).toBe(false)
        expect(portal.find('.q-select__dialog').exists()).toBe(true)
      })

      test('value "dialog" hands focus from the control to the dialog (#16196)', async () => {
        const wrapper = mountSelect(
          { behavior: 'dialog', transitionDuration: 0 },
          { attachTo: document.body }
        )
        const control = wrapper.get('.q-field__control')

        control.element.dispatchEvent(
          new MouseEvent('click', { bubbles: true })
        )

        // the control is focused synchronously inside the opening
        // interaction, or iOS never raises its software keyboard
        expect(document.activeElement).toBe(
          wrapper.get('.q-select__focus-target').element
        )

        await flushPromises()
        await flushTimers()
        await flushPromises()

        // after the show transition the focus has moved on to the
        // control rendered inside the dialog
        const portal = wrapper.findComponent({ name: 'QPortal' })
        const dialog = portal.get('.q-select__dialog')

        expect(dialog.element.contains(document.activeElement)).toBe(true)

        wrapper.unmount()
      })

      test('value "dialog" opens when typing on the closed control (#15976)', async () => {
        const onFilter = vi.fn()
        const wrapper = mountSelect(
          {
            behavior: 'dialog',
            useInput: true,
            autofocus: true,
            transitionDuration: 0,
            onFilter
          },
          { attachTo: document.body }
        )

        await flushPromises()

        // autofocus alone must NOT open the dialog
        expect(wrapper.findComponent({ name: 'QPortal' }).exists()).toBe(false)

        const input = wrapper.get('input')
        input.element.value = 'b'
        await input.trigger('input')
        await flushPromises()
        await flushTimers()
        await flushPromises()

        const portal = wrapper.findComponent({ name: 'QPortal' })
        const dialog = portal.get('.q-select__dialog')

        // the dialog opened and filtered with the typed text right away,
        // without waiting for the input debounce
        expect(onFilter).toHaveBeenCalledOnce()
        expect(onFilter.mock.calls[0][0]).toBe('b')

        // the typed text carried over to the in-dialog control
        expect(dialog.get('input').element.value).toBe('b')

        wrapper.unmount()
      })

      test('value "dialog" renders a close button that dismisses the dialog (#6858)', async () => {
        const wrapper = mountSelect({
          behavior: 'dialog',
          transitionDuration: 0
        })

        wrapper.vm.showPopup()
        await flushPromises()

        const portal = wrapper.findComponent({ name: 'QPortal' })
        const closeBtn = portal.get('.q-select__dialog-close')

        // a native button inside the in-dialog control, so it sits in
        // the natural tab order and never below the software keyboard
        expect(closeBtn.element.tagName).toBe('BUTTON')
        expect(closeBtn.text()).toBe(langEn.label.close)

        // it follows the component's color
        await wrapper.setProps({ color: 'orange' })
        expect(portal.get('.q-select__dialog-close').classes()).toContain(
          'text-orange'
        )

        await closeBtn.trigger('click')
        await flushPromises()
        await flushTimers()
        await flushPromises()

        expect(wrapper.find('.q-select__dialog').exists()).toBe(false)
        expect(wrapper.emitted('popupHide')).toHaveLength(1)
      })
    })

    describe('[(prop)hover]', () => {
      function getControl(wrapper) {
        return wrapper.get('.q-field__control')
      }

      function hoverEnter(wrapper) {
        return getControl(wrapper).trigger('pointerenter', {
          pointerType: 'mouse'
        })
      }

      function hoverLeave(wrapper, relatedTarget = null) {
        getControl(wrapper).element.dispatchEvent(
          new PointerEvent('pointerleave', {
            pointerType: 'mouse',
            relatedTarget
          })
        )
        return flushPromises()
      }

      function getMenuContent(wrapper) {
        const portal = wrapper.findComponent({ name: 'QPortal' })
        if (!portal.exists()) return null

        const menu = portal.find('.q-menu')
        return menu.exists() ? menu.element : null
      }

      test('type Boolean has effect', async () => {
        const wrapper = mountSelect({
          hover: true,
          hoverHideDelay: 0,
          transitionDuration: 0
        })

        await hoverEnter(wrapper)
        expect(getMenuContent(wrapper)).not.toBeNull()

        await hoverLeave(wrapper)
        await flushTimers()
        await flushPromises()

        expect(getMenuContent(wrapper)).toBeNull()

        // without the prop, hovering must not open the options
        await wrapper.setProps({ hover: false })
        await hoverEnter(wrapper)

        expect(getMenuContent(wrapper)).toBeNull()
      })

      test('a touch pointer does not trigger it', async () => {
        const wrapper = mountSelect({ hover: true, transitionDuration: 0 })

        await getControl(wrapper).trigger('pointerenter', {
          pointerType: 'touch'
        })

        expect(getMenuContent(wrapper)).toBeNull()
      })

      test('does not steal focus, nor emit @focus, when opening', async () => {
        const button = document.createElement('button')
        document.body.append(button)

        try {
          const wrapper = mountSelect(
            { hover: true, transitionDuration: 0 },
            { attachTo: document.body }
          )

          button.focus()
          await hoverEnter(wrapper)
          await flushTimers()
          await flushPromises()

          expect(getMenuContent(wrapper)).not.toBeNull()
          expect(document.activeElement).toBe(button)
          expect(wrapper.emitted('focus')).toBeUndefined()
          expect(wrapper.get('.q-field').classes()).not.toContain(
            'q-field--focused'
          )

          wrapper.unmount()
        } finally {
          button.remove()
        }
      })

      test('moving the pointer into the options menu keeps it open', async () => {
        const wrapper = mountSelect({
          hover: true,
          hoverHideDelay: 0,
          transitionDuration: 0
        })

        await hoverEnter(wrapper)

        const menuContent = getMenuContent(wrapper)
        expect(menuContent).not.toBeNull()

        // the relatedTarget of a real crossing is the element entered
        await hoverLeave(wrapper, menuContent)
        await flushTimers()
        await flushPromises()

        expect(getMenuContent(wrapper)).not.toBeNull()

        // leaving the menu for a foreign target closes it
        menuContent.dispatchEvent(
          new PointerEvent('pointerleave', { pointerType: 'mouse' })
        )
        await flushTimers()
        await flushPromises()

        expect(getMenuContent(wrapper)).toBeNull()
      })

      test('clicking the control of a fully shown hover menu toggles it closed', async () => {
        const wrapper = mountSelect(
          { hover: true, transitionDuration: 0 },
          { attachTo: document.body }
        )

        await hoverEnter(wrapper)
        expect(getMenuContent(wrapper)).not.toBeNull()

        // with transition-duration 0 the show is never "still animating"
        await getControl(wrapper).trigger('click')
        await flushPromises()

        expect(getMenuContent(wrapper)).toBeNull()

        wrapper.unmount()
      })

      test('a click while the menu still animates in upgrades to a focused open', async () => {
        vi.useFakeTimers()

        try {
          const wrapper = mountSelect(
            { hover: true, transitionDuration: 300 },
            { attachTo: document.body }
          )

          await hoverEnter(wrapper)
          expect(getMenuContent(wrapper)).not.toBeNull()

          // the move-and-click gesture's click lands right after the
          // pointerenter, while the menu is still animating into view
          await getControl(wrapper).trigger('click')

          expect(getMenuContent(wrapper)).not.toBeNull()

          // the deferred focus lands once the show transition settles
          await vi.runAllTimersAsync()
          await flushPromises()

          expect(getMenuContent(wrapper)).not.toBeNull()
          expect(wrapper.emitted('focus')).toHaveLength(1)
          expect(document.activeElement).toBe(
            wrapper.get('.q-select__focus-target').element
          )

          // once upgraded, the pointer leaving must not close it anymore
          await hoverLeave(wrapper)
          await vi.runAllTimersAsync()
          await flushPromises()

          expect(getMenuContent(wrapper)).not.toBeNull()

          wrapper.unmount()
        } finally {
          vi.useRealTimers()
        }
      })

      test('runs the filter of an unfocused select', async () => {
        const onFilter = vi.fn((val, update) => {
          update(() => {})
        })
        const wrapper = mountSelect({
          hover: true,
          transitionDuration: 0,
          onFilter
        })

        await hoverEnter(wrapper)
        await flushPromises()

        expect(onFilter).toHaveBeenCalledOnce()
        expect(getMenuContent(wrapper)).not.toBeNull()
        expect(wrapper.emitted('focus')).toBeUndefined()
      })

      test('has no effect with behavior "dialog"', async () => {
        const wrapper = mountSelect({
          hover: true,
          behavior: 'dialog',
          transitionDuration: 0
        })

        await hoverEnter(wrapper)
        await flushTimers()
        await flushPromises()

        expect(wrapper.findComponent({ name: 'QPortal' }).exists()).toBe(false)
      })
    })

    describe('[(prop)hover-delay]', () => {
      test('type Number has effect', async () => {
        vi.useFakeTimers()

        try {
          const wrapper = mountSelect({
            hover: true,
            hoverDelay: 300,
            transitionDuration: 0
          })

          await wrapper.get('.q-field__control').trigger('pointerenter', {
            pointerType: 'mouse'
          })

          vi.advanceTimersByTime(299)
          await flushPromises()
          expect(wrapper.findComponent({ name: 'QPortal' }).exists()).toBe(
            false
          )

          vi.advanceTimersByTime(1)
          await flushPromises()
          expect(
            wrapper.findComponent({ name: 'QPortal' }).find('.q-menu').exists()
          ).toBe(true)
        } finally {
          vi.useRealTimers()
        }
      })
    })

    describe('[(prop)hover-hide-delay]', () => {
      test('type Number has effect', async () => {
        vi.useFakeTimers()

        try {
          const wrapper = mountSelect({
            hover: true,
            hoverHideDelay: 300,
            transitionDuration: 0
          })

          const control = wrapper.get('.q-field__control')

          await control.trigger('pointerenter', { pointerType: 'mouse' })
          expect(
            wrapper.findComponent({ name: 'QPortal' }).find('.q-menu').exists()
          ).toBe(true)

          control.element.dispatchEvent(
            new PointerEvent('pointerleave', { pointerType: 'mouse' })
          )

          // the grace period keeps it up...
          vi.advanceTimersByTime(299)
          await flushPromises()
          expect(
            wrapper.findComponent({ name: 'QPortal' }).find('.q-menu').exists()
          ).toBe(true)

          // ...and re-entering within it cancels the hide
          await control.trigger('pointerenter', { pointerType: 'mouse' })
          await vi.runAllTimersAsync()
          await flushPromises()
          expect(
            wrapper.findComponent({ name: 'QPortal' }).find('.q-menu').exists()
          ).toBe(true)

          control.element.dispatchEvent(
            new PointerEvent('pointerleave', { pointerType: 'mouse' })
          )
          vi.advanceTimersByTime(300)
          await vi.runAllTimersAsync()
          await flushPromises()
          expect(wrapper.findComponent({ name: 'QPortal' }).exists()).toBe(
            false
          )
        } finally {
          vi.useRealTimers()
        }
      })
    })

    describe('[(prop)no-chip-remove]', () => {
      test('type Boolean has effect', async () => {
        const wrapper = mountSelect({
          modelValue: ['a', 'b'],
          multiple: true,
          useInput: true,
          useChips: true
        })

        expect(wrapper.find('.q-chip__icon--remove').exists()).toBe(true)

        await wrapper.get('input').trigger('keydown', { keyCode: 8 })
        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([['a']])

        await wrapper.setProps({ noChipRemove: true })
        await flushPromises()

        expect(wrapper.find('.q-chip__icon--remove').exists()).toBe(false)

        await wrapper.get('input').trigger('keydown', { keyCode: 8 })
        expect(wrapper.emitted('update:modelValue')).toHaveLength(1)

        // it only targets the chip affordances; 'clearable' keeps
        // its own Backspace behavior
        await wrapper.setProps({ clearable: true })
        await wrapper.get('input').trigger('keydown', { keyCode: 8 })
        expect(wrapper.emitted('update:modelValue')).toHaveLength(2)
      })
    })

    describe('[(prop)no-option-prefetch]', () => {
      test('type Boolean has effect', async () => {
        const prefetchProps = {
          modelValue: 2,
          options: [],
          mapOptions: true,
          emitValue: true
        }

        const onFilter = vi.fn()
        mountSelect({ ...prefetchProps, onFilter })

        await flushPromises()

        // without the prop, the unmappable model value gets the options
        // requested right away (see the map-options tests)
        expect(onFilter).toHaveBeenCalledOnce()

        const onFilterOptOut = vi.fn()
        const wrapper = mountSelect({
          ...prefetchProps,
          noOptionPrefetch: true,
          onFilter: onFilterOptOut
        })

        await flushPromises()

        expect(onFilterOptOut).not.toHaveBeenCalled()
        expect(wrapper.get('.q-field__native').text()).toBe('2')

        // a model value arriving later must not request them either
        await wrapper.setProps({ modelValue: 3 })
        await flushPromises()

        expect(onFilterOptOut).not.toHaveBeenCalled()
      })
    })

    describe('[(prop)hide-dialog-close]', () => {
      test('type Boolean has effect', async () => {
        const wrapper = mountSelect({
          behavior: 'dialog',
          transitionDuration: 0
        })

        wrapper.vm.showPopup()
        await flushPromises()

        const portal = wrapper.findComponent({ name: 'QPortal' })
        expect(portal.find('.q-select__dialog-close').exists()).toBe(true)

        await wrapper.setProps({ hideDialogClose: true })
        await flushPromises()

        expect(portal.find('.q-select__dialog-close').exists()).toBe(false)
      })
    })
  })

  describe('[Slots]', () => {
    describe('[(slot)default]', () => {
      test('renders the content', () => {
        const wrapper = mountSelect(
          {},
          { slots: { default: () => 'some-slot-content' } }
        )

        expect(wrapper.get('.q-field__control-container').text()).toContain(
          'some-slot-content'
        )
      })
    })

    describe('[(slot)prepend]', () => {
      test('renders the content', () => {
        const wrapper = mountSelect(
          {},
          { slots: { prepend: () => 'some-slot-content' } }
        )

        expect(wrapper.get('.q-field__prepend').text()).toBe(
          'some-slot-content'
        )
      })
    })

    describe('[(slot)append]', () => {
      test('renders the content', () => {
        const wrapper = mountSelect(
          {},
          { slots: { append: () => 'some-slot-content' } }
        )

        expect(wrapper.get('.q-field__append').text()).toContain(
          'some-slot-content'
        )
      })
    })

    describe('[(slot)before]', () => {
      test('renders the content', () => {
        const wrapper = mountSelect(
          {},
          { slots: { before: () => 'some-slot-content' } }
        )

        expect(wrapper.get('.q-field__before').text()).toBe('some-slot-content')
      })
    })

    describe('[(slot)after]', () => {
      test('renders the content', () => {
        const wrapper = mountSelect(
          {},
          { slots: { after: () => 'some-slot-content' } }
        )

        expect(wrapper.get('.q-field__after').text()).toBe('some-slot-content')
      })
    })

    describe('[(slot)label]', () => {
      test('renders the content', () => {
        const wrapper = mountSelect(
          { labelSlot: true },
          { slots: { label: () => 'some-slot-content' } }
        )

        expect(wrapper.get('.q-field__label').text()).toBe('some-slot-content')
      })
    })

    describe('[(slot)error]', () => {
      test('renders the content', () => {
        const wrapper = mountSelect(
          { error: true },
          { slots: { error: () => 'some-slot-content' } }
        )

        expect(wrapper.get('.q-field__messages').text()).toBe(
          'some-slot-content'
        )
      })
    })

    describe('[(slot)hint]', () => {
      test('renders the content', () => {
        const wrapper = mountSelect(
          { bottomSlots: true },
          { slots: { hint: () => 'some-slot-content' } }
        )

        expect(wrapper.get('.q-field__messages').text()).toBe(
          'some-slot-content'
        )
      })
    })

    describe('[(slot)counter]', () => {
      test('renders the content', () => {
        const wrapper = mountSelect(
          { bottomSlots: true },
          { slots: { counter: () => 'some-slot-content' } }
        )

        expect(wrapper.get('.q-field__counter').text()).toBe(
          'some-slot-content'
        )
      })
    })

    describe('[(slot)loading]', () => {
      test('renders the content', () => {
        const wrapper = mountSelect(
          { loading: true },
          { slots: { loading: () => 'some-slot-content' } }
        )

        expect(wrapper.get('.q-field__append').text()).toContain(
          'some-slot-content'
        )
        expect(wrapper.find('.q-spinner').exists()).toBe(false)
      })
    })

    describe('[(slot)selected]', () => {
      test('renders the content', () => {
        const wrapper = mountSelect(
          { modelValue: 'a' },
          { slots: { selected: () => 'some-slot-content' } }
        )

        // it replaces the whole rendering of the selection
        expect(wrapper.get('.q-field__native').text()).toBe('some-slot-content')
      })
    })

    describe('[(slot)before-options]', () => {
      test('renders the content', async () => {
        const wrapper = mountSelect(
          {},
          { slots: { 'before-options': () => 'some-slot-content' } }
        )
        const portal = await openPopup(wrapper)

        expect(portal.get('.q-menu').text()).toBe('some-slot-contentabc')
      })
    })

    describe('[(slot)after-options]', () => {
      test('renders the content', async () => {
        const wrapper = mountSelect(
          {},
          { slots: { 'after-options': () => 'some-slot-content' } }
        )
        const portal = await openPopup(wrapper)

        expect(portal.get('.q-menu').text()).toBe('abcsome-slot-content')
      })
    })

    describe('[(slot)no-option]', () => {
      test('renders the content', async () => {
        let slotScope

        const wrapper = mountSelect(
          { options: [], useInput: true },
          {
            slots: {
              'no-option': scope => {
                slotScope = scope
                return 'some-slot-content'
              }
            }
          }
        )

        // it makes the popup show up even without any option
        wrapper.vm.showPopup()
        await flushPromises()

        const portal = wrapper.findComponent({ name: 'QPortal' })
        expect(portal.get('.q-menu').text()).toBe('some-slot-content')

        expect(slotScope).toStrictEqual({ inputValue: '' })

        const input = wrapper.get('input')
        input.element.value = 'zz'
        await input.trigger('input')
        await flushPromises()

        expect(slotScope).toStrictEqual({ inputValue: 'zz' })
      })
    })

    describe('[(slot)selected-item]', () => {
      test('renders the content', () => {
        const slotScopes = []

        const wrapper = mountSelect(
          { modelValue: ['a', 'b'], multiple: true },
          {
            slots: {
              'selected-item': scope => {
                slotScopes.push(scope)
                return `[${scope.opt}]`
              }
            }
          }
        )

        // it is called once per selected option
        expect(wrapper.get('.q-field__native').text()).toBe('[a][b]')

        expect(slotScopes).toHaveLength(2)
        expect(slotScopes[1]).toStrictEqual({
          index: 1,
          opt: 'b',
          selected: true,
          html: false,
          removeAtIndex: expect.any(Function),
          toggleOption: expect.any(Function),
          tabindex: expect.$any([0, -1])
        })
      })
    })

    describe('[(slot)option]', () => {
      test('renders the content', async () => {
        const slotScopes = []

        const wrapper = mountSelect(
          { modelValue: 'b' },
          {
            slots: {
              option: scope => {
                slotScopes.push(scope)
                return `<${scope.label}>`
              }
            }
          }
        )
        const portal = await openPopup(wrapper)

        expect(portal.get('.q-menu').text()).toBe('<a><b><c>')

        expect(slotScopes.at(-1)).toStrictEqual({
          index: 2,
          opt: 'c',
          html: false,
          label: 'c',
          selected: false,
          focused: false,
          toggleOption: expect.any(Function),
          setOptionIndex: expect.any(Function),
          itemProps: expect.any(Object)
        })

        // the selected option is flagged as such
        expect(slotScopes.find(scope => scope.index === 1).selected).toBe(true)
      })
    })
  })

  describe('[Events]', () => {
    describe('[(event)virtual-scroll]', () => {
      test('is emitting', async () => {
        const wrapper = mountSelect({
          options: getOptions(100),
          onVirtualScroll: () => {}
        })

        await openPopup(wrapper)
        await settleVirtualScroll(wrapper, 50)

        const eventList = wrapper.emitted()
        expect(eventList).toHaveProperty('virtualScroll')

        const [details] = eventList.virtualScroll.at(-1)
        expect(details).toStrictEqual({
          index: 50,
          from: expect.any(Number),
          to: expect.any(Number),
          direction: 'increase',
          ref: wrapper.vm
        })
        expect(details.from).toBeLessThanOrEqual(details.index)
        expect(details.to).toBeGreaterThanOrEqual(details.index)
      })
    })

    describe('[(event)update:model-value]', () => {
      test('is emitting', async () => {
        const wrapper = mountSelect({ modelValue: null })
        const portal = await openPopup(wrapper)

        await portal.findAll('.q-item')[1].trigger('click')

        const eventList = wrapper.emitted()
        expect(eventList).toHaveProperty('update:modelValue')
        expect(eventList['update:modelValue']).toHaveLength(1)

        const [value] = eventList['update:modelValue'][0]
        expect(value).toBe('b')
      })
    })

    describe('[(event)focus]', () => {
      test('is emitting', async () => {
        const wrapper = mountSelect()

        await wrapper.get('.q-field__control').trigger('focusin')

        const eventList = wrapper.emitted()
        expect(eventList).toHaveProperty('focus')
        expect(eventList.focus).toHaveLength(1)

        const [evt] = eventList.focus[0]
        expect(evt).toBeInstanceOf(Event)
      })
    })

    describe('[(event)blur]', () => {
      test('is emitting', async () => {
        const wrapper = mountSelect()
        const control = wrapper.get('.q-field__control')

        await control.trigger('focusin')
        await control.trigger('focusout')
        await flushTimers()

        const eventList = wrapper.emitted()
        expect(eventList).toHaveProperty('blur')
        expect(eventList.blur).toHaveLength(1)

        const [evt] = eventList.blur[0]
        expect(evt).toBeInstanceOf(Event)
      })
    })

    describe('[(event)clear]', () => {
      test('is emitting', async () => {
        const wrapper = mountSelect({ modelValue: 'a', clearable: true })

        await wrapper.get('.q-field__focusable-action').trigger('click')

        const eventList = wrapper.emitted()
        expect(eventList).toHaveProperty('clear')
        expect(eventList.clear).toHaveLength(1)

        // it carries the value that has been cleared
        const [value] = eventList.clear[0]
        expect(value).toBe('a')
      })
    })

    describe('[(event)input-value]', () => {
      test('is emitting', async () => {
        const wrapper = mountSelect({ useInput: true, inputDebounce: 0 })
        const input = wrapper.get('input')

        input.element.value = 'zz'
        await input.trigger('input')

        const eventList = wrapper.emitted()
        expect(eventList).toHaveProperty('inputValue')

        const [value] = eventList.inputValue.at(-1)
        expect(value).toBe('zz')
      })
    })

    describe('[(event)remove]', () => {
      test('is emitting', async () => {
        const wrapper = mountSelect({
          modelValue: ['a', 'b'],
          multiple: true
        })

        wrapper.vm.toggleOption('a')
        await flushPromises()

        const eventList = wrapper.emitted()
        expect(eventList).toHaveProperty('remove')
        expect(eventList.remove).toHaveLength(1)

        const [details] = eventList.remove[0]
        expect(details).toStrictEqual({ index: 0, value: 'a' })
      })
    })

    describe('[(event)add]', () => {
      test('is emitting', async () => {
        const wrapper = mountSelect({ modelValue: ['a'], multiple: true })

        wrapper.vm.toggleOption('c')
        await flushPromises()

        const eventList = wrapper.emitted()
        expect(eventList).toHaveProperty('add')
        expect(eventList.add).toHaveLength(1)

        const [details] = eventList.add[0]
        expect(details).toStrictEqual({ index: 1, value: 'c' })
      })
    })

    describe('[(event)new-value]', () => {
      test('is emitting', async () => {
        const wrapper = mountSelect({
          modelValue: [],
          multiple: true,
          useInput: true,
          onNewValue: (val, done) => {
            done(val.toUpperCase(), 'add')
          }
        })

        const input = wrapper.get('input')
        input.element.value = 'zz'
        await input.trigger('input')
        await flushPromises()

        await input.trigger('keydown', { keyCode: 13 })
        await flushPromises()

        const eventList = wrapper.emitted()
        expect(eventList).toHaveProperty('newValue')
        expect(eventList.newValue).toHaveLength(1)

        const [inputValue, doneFn] = eventList.newValue[0]
        expect(inputValue).toBe('zz')
        expect(doneFn).toBeTypeOf('function')

        // the done() callback decides what actually lands in the model
        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([['ZZ']])
      })
    })

    describe('[(event)filter]', () => {
      test('is emitting', async () => {
        const wrapper = mountSelect({
          useInput: true,
          inputDebounce: 0,
          onFilter: () => {}
        })

        await wrapper.get('.q-field__control').trigger('focusin')

        const input = wrapper.get('input')
        input.element.value = 'b'
        await input.trigger('input')
        await flushTimers()
        await flushPromises()

        const eventList = wrapper.emitted()
        expect(eventList).toHaveProperty('filter')
        expect(eventList.filter).toHaveLength(1)

        const [inputValue, doneFn, abortFn] = eventList.filter[0]
        expect(inputValue).toBe('b')
        expect(doneFn).toBeTypeOf('function')
        expect(abortFn).toBeTypeOf('function')
      })
    })

    describe('[(event)filter-abort]', () => {
      test('is emitting', async () => {
        const wrapper = mountSelect({
          useInput: true,
          inputDebounce: 0,
          // never call the update function, so the filtering stays pending
          onFilter: () => {}
        })

        await wrapper.get('.q-field__control').trigger('focusin')

        const input = wrapper.get('input')
        input.element.value = 'b'
        await input.trigger('input')
        await flushTimers()
        await flushPromises()

        expect(wrapper.emitted('filterAbort')).toBeUndefined()

        // a second filtering request abandons the pending one
        input.element.value = 'bc'
        await input.trigger('input')
        await flushTimers()
        await flushPromises()

        const eventList = wrapper.emitted()
        expect(eventList).toHaveProperty('filterAbort')
        expect(eventList.filterAbort).toHaveLength(1)
        expect(eventList.filterAbort[0]).toEqual([])
      })
    })

    describe('[(event)popup-show]', () => {
      test('is emitting', async () => {
        const wrapper = mountSelect()

        wrapper.vm.showPopup()
        await flushPromises()

        const eventList = wrapper.emitted()
        expect(eventList).toHaveProperty('popupShow')
        expect(eventList.popupShow).toHaveLength(1)

        const [evt] = eventList.popupShow[0]
        expect(evt).$any([expect.any(Event), void 0])
      })

      test('carries the event of the opening interaction (#14678)', async () => {
        const wrapper = mountSelect()

        await wrapper.get('.q-field__control').trigger('click')
        await flushPromises()

        const eventList = wrapper.emitted()
        expect(eventList).toHaveProperty('popupShow')
        expect(eventList.popupShow).toHaveLength(1)

        const [evt] = eventList.popupShow[0]
        expect(evt).toBeInstanceOf(Event)
        expect(evt.type).toBe('click')
      })
    })

    describe('[(event)popup-hide]', () => {
      test('is emitting', async () => {
        const wrapper = mountSelect()

        wrapper.vm.showPopup()
        await flushPromises()

        expect(wrapper.emitted('popupHide')).toBeUndefined()

        wrapper.vm.hidePopup()
        await flushPromises()

        const eventList = wrapper.emitted()
        expect(eventList).toHaveProperty('popupHide')
        expect(eventList.popupHide).toHaveLength(1)

        const [evt] = eventList.popupHide[0]
        expect(evt).$any([expect.any(Event), void 0])
      })

      test('carries the event of the dismissing interaction (#14678)', async () => {
        const wrapper = mountSelect()
        const control = wrapper.get('.q-field__control')

        await control.trigger('click')
        await flushPromises()

        await control.trigger('click')
        await flushPromises()

        const eventList = wrapper.emitted()
        expect(eventList).toHaveProperty('popupHide')
        expect(eventList.popupHide).toHaveLength(1)

        const [evt] = eventList.popupHide[0]
        expect(evt).toBeInstanceOf(Event)
        expect(evt.type).toBe('click')
      })
    })
  })

  describe('[Methods]', () => {
    describe('[(method)scrollTo]', () => {
      test('should be callable', async () => {
        const wrapper = mountSelect({ options: getOptions(100) })
        const portal = await openPopup(wrapper)

        expect(getOptionTexts(portal)[0]).toBe('option-0')

        expect(wrapper.vm.scrollTo(50, 'start')).toBeUndefined()
        await settleSlice()

        // the rendered slice follows the requested index
        expect(getOptionTexts(portal)).toContain('option-50')
        expect(getOptionTexts(portal)).not.toContain('option-0')
      })
    })

    describe('[(method)reset]', () => {
      test('should be callable', async () => {
        // the estimated item size is deliberately bigger than the real
        // (48px) option height, so measuring visibly shrinks the padding
        const wrapper = mountSelect({
          options: getOptions(100),
          virtualScrollItemSize: 100
        })
        const portal = await openPopup(wrapper)

        const getPaddingHeight = () =>
          Number.parseFloat(
            portal.get('.q-virtual-scroll__padding').$style('height')
          )

        // scrolling around makes it remember the real sizes of the
        // options it rendered on the way
        await settleVirtualScroll(wrapper, 50)
        await settleVirtualScroll(wrapper, 90)

        const measuredPadding = getPaddingHeight()

        // it throws those measurements away and seeds every size from the
        // default item size again, so the padding grows back
        expect(wrapper.vm.reset()).toBeUndefined()
        await settleSlice()

        expect(getPaddingHeight()).toBeGreaterThan(measuredPadding)
        expect(getOptionTexts(portal)).toContain('option-90')
      })
    })

    describe('[(method)refresh]', () => {
      test('should be callable', async () => {
        const wrapper = mountSelect({ options: getOptions(100) })
        const portal = await openPopup(wrapper)

        await settleVirtualScroll(wrapper, 50)
        expect(getOptionTexts(portal)).not.toContain('option-0')

        expect(wrapper.vm.refresh(0)).toBeUndefined()
        await settleSlice()

        expect(getOptionTexts(portal)[0]).toBe('option-0')
      })
    })

    describe('[(method)resetValidation]', () => {
      test('should be callable', async () => {
        const wrapper = mountSelect({
          modelValue: 'abcd',
          rules: [maxThreeChars]
        })

        wrapper.vm.validate()
        await flushPromises()

        expect(wrapper.classes()).toContain('q-field--error')

        expect(wrapper.vm.resetValidation()).toBeUndefined()
        await flushPromises()

        expect(wrapper.classes()).not.toContain('q-field--error')
      })
    })

    describe('[(method)validate]', () => {
      test('should be callable', async () => {
        const wrapper = mountSelect({
          modelValue: 'ab',
          rules: [maxThreeChars]
        })

        expect(wrapper.vm.validate()).toBe(true)
        expect(wrapper.vm.validate('abcd')).toBe(false)

        // async rules make it return a Promise instead
        const asyncWrapper = mountSelect({
          modelValue: 'ab',
          rules: [() => Promise.resolve('Nope')]
        })

        const result = asyncWrapper.vm.validate()
        expect(result).toBeInstanceOf(Promise)

        await expect(result).resolves.toBe(false)
        await flushPromises()

        expect(asyncWrapper.get('.q-field__messages').text()).toBe('Nope')
      })
    })

    describe('[(method)focus]', () => {
      test('should be callable', () => {
        const wrapper = mountSelect({}, { attachTo: document.body })

        expect(wrapper.vm.focus()).toBeUndefined()
        expect(document.activeElement).toBe(
          wrapper.get('.q-select__focus-target').element
        )

        wrapper.unmount()
      })
    })

    describe('[(method)blur]', () => {
      test('should be callable', () => {
        const wrapper = mountSelect({}, { attachTo: document.body })
        const target = wrapper.get('.q-select__focus-target').element

        wrapper.vm.focus()
        expect(document.activeElement).toBe(target)

        expect(wrapper.vm.blur()).toBeUndefined()
        expect(document.activeElement).not.toBe(target)

        wrapper.unmount()
      })
    })

    describe('[(method)showPopup]', () => {
      test('should be callable', async () => {
        const wrapper = mountSelect()

        expect(wrapper.findComponent({ name: 'QPortal' }).exists()).toBe(false)

        expect(wrapper.vm.showPopup()).toBeUndefined()
        await flushPromises()

        expect(
          wrapper.findComponent({ name: 'QPortal' }).find('.q-menu').exists()
        ).toBe(true)
        expect(
          wrapper.get('.q-select__focus-target').attributes('aria-expanded')
        ).toBe('true')
      })
    })

    describe('[(method)hidePopup]', () => {
      test('should be callable', async () => {
        const wrapper = mountSelect()

        wrapper.vm.showPopup()
        await flushPromises()

        expect(wrapper.vm.hidePopup()).toBeUndefined()
        await flushPromises()

        expect(
          wrapper.findComponent({ name: 'QPortal' }).find('.q-menu').exists()
        ).toBe(false)
        expect(
          wrapper.get('.q-select__focus-target').attributes('aria-expanded')
        ).toBe('false')
      })
    })

    describe('[(method)removeAtIndex]', () => {
      test('should be callable', async () => {
        const wrapper = mountSelect({
          modelValue: ['a', 'b', 'c'],
          multiple: true
        })

        expect(wrapper.vm.removeAtIndex(1)).toBeUndefined()
        await flushPromises()

        expect(wrapper.emitted('remove').at(-1)).toEqual([
          { index: 1, value: 'b' }
        ])
        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([
          ['a', 'c']
        ])

        // an out of range index is a no-op
        expect(wrapper.vm.removeAtIndex(10)).toBeUndefined()
        await flushPromises()

        expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
      })
    })

    describe('[(method)add]', () => {
      test('should be callable', async () => {
        const wrapper = mountSelect({ modelValue: ['a'], multiple: true })

        expect(wrapper.vm.add('c')).toBeUndefined()
        await flushPromises()

        expect(wrapper.emitted('add').at(-1)).toEqual([
          { index: 1, value: 'c' }
        ])
        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([
          ['a', 'c']
        ])

        // the second parameter skips an already selected option
        expect(wrapper.vm.add('a', true)).toBeUndefined()
        await flushPromises()

        expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
      })
    })

    describe('[(method)toggleOption]', () => {
      test('should be callable', async () => {
        const wrapper = mountSelect({ modelValue: ['a'], multiple: true })

        expect(wrapper.vm.toggleOption('b')).toBeUndefined()
        await flushPromises()

        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([
          ['a', 'b']
        ])

        expect(wrapper.vm.toggleOption('a')).toBeUndefined()
        await flushPromises()

        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([[]])
      })
    })

    describe('[(method)getOptionIndex]', () => {
      test('should be callable', async () => {
        const wrapper = mountSelect({ modelValue: 'b' })

        // nothing is focused while the menu is closed
        expect(wrapper.vm.getOptionIndex()).toBe(-1)

        await openPopup(wrapper)

        // opening it focuses the currently selected option
        expect(wrapper.vm.getOptionIndex()).toBe(1)
      })
    })

    describe('[(method)setOptionIndex]', () => {
      test('should be callable', async () => {
        const wrapper = mountSelect()
        const portal = await openPopup(wrapper)

        expect(wrapper.vm.setOptionIndex(2)).toBeUndefined()
        await flushPromises()

        expect(wrapper.vm.getOptionIndex()).toBe(2)
        expect(portal.findAll('.q-item')[2].classes()).toContain(
          'q-manual-focusable--focused'
        )

        // an index outside of the list resets the focused option
        expect(wrapper.vm.setOptionIndex(10)).toBeUndefined()
        expect(wrapper.vm.getOptionIndex()).toBe(-1)
      })
    })

    describe('[(method)moveOptionSelection]', () => {
      test('should be callable', async () => {
        const wrapper = mountSelect()

        await openPopup(wrapper)
        expect(wrapper.vm.getOptionIndex()).toBe(-1)

        expect(wrapper.vm.moveOptionSelection(1)).toBeUndefined()
        expect(wrapper.vm.getOptionIndex()).toBe(0)

        expect(wrapper.vm.moveOptionSelection(2)).toBeUndefined()
        expect(wrapper.vm.getOptionIndex()).toBe(2)

        // it wraps around the ends of the list
        expect(wrapper.vm.moveOptionSelection(-1)).toBeUndefined()
        expect(wrapper.vm.getOptionIndex()).toBe(1)
      })
    })

    describe('[(method)filter]', () => {
      test('should be callable', async () => {
        const onFilter = vi.fn((val, update) => {
          update()
        })
        const wrapper = mountSelect({ useInput: true, onFilter })

        await wrapper.get('.q-field__control').trigger('focusin')

        expect(wrapper.vm.filter('zz')).toBeUndefined()
        await flushPromises()

        expect(onFilter).toHaveBeenCalledOnce()
        expect(onFilter.mock.calls[0][0]).toBe('zz')

        // it opens the popup once the filtering is done
        expect(
          wrapper.findComponent({ name: 'QPortal' }).find('.q-menu').exists()
        ).toBe(true)
      })
    })

    describe('[(method)updateMenuPosition]', () => {
      test('should be callable', async () => {
        const wrapper = mountSelect()
        const menu = wrapper.getComponent(QMenu)
        const spy = vi.spyOn(menu.vm, 'updatePosition')

        await openPopup(wrapper)
        spy.mockClear()

        expect(wrapper.vm.updateMenuPosition()).toBeUndefined()

        expect(spy).toHaveBeenCalledOnce()

        spy.mockRestore()
      })
    })

    describe('[(method)updateInputValue]', () => {
      test('should be callable', async () => {
        const onFilter = vi.fn((val, update) => {
          update()
        })
        const wrapper = mountSelect({
          useInput: true,
          inputDebounce: 0,
          onFilter
        })

        await wrapper.get('.q-field__control').trigger('focusin')

        expect(wrapper.vm.updateInputValue('zz')).toBeUndefined()
        await flushPromises()

        expect(wrapper.get('input').element.value).toBe('zz')
        expect(wrapper.emitted('inputValue').at(-1)).toEqual(['zz'])
        expect(onFilter.mock.calls.at(-1)[0]).toBe('zz')

        // the second parameter skips the filtering
        expect(wrapper.vm.updateInputValue('yy', true)).toBeUndefined()
        await flushPromises()

        expect(wrapper.get('input').element.value).toBe('yy')
        expect(onFilter).toHaveBeenCalledOnce()
      })
    })

    describe('[(method)isOptionSelected]', () => {
      test('should be callable', () => {
        const wrapper = mountSelect({
          modelValue: [objectOptions[1]],
          options: objectOptions,
          multiple: true
        })

        expect(wrapper.vm.isOptionSelected(objectOptions[1])).toBe(true)
        expect(wrapper.vm.isOptionSelected(objectOptions[0])).toBe(false)

        // the comparison is done on the option value, not on the reference
        expect(wrapper.vm.isOptionSelected({ label: 'Other', value: 2 })).toBe(
          true
        )
      })
    })

    describe('[(method)getEmittingOptionValue]', () => {
      test('should be callable', () => {
        const wrapper = mountSelect({ options: objectOptions })

        // without emit-value the whole option is what gets emitted
        expect(wrapper.vm.getEmittingOptionValue(objectOptions[1])).toBe(
          objectOptions[1]
        )

        const emitValue = mountSelect({
          options: objectOptions,
          emitValue: true
        })

        expect(emitValue.vm.getEmittingOptionValue(objectOptions[1])).toBe(2)
      })
    })

    describe('[(method)getOptionValue]', () => {
      test('should be callable', () => {
        const wrapper = mountSelect({ options: objectOptions })

        expect(wrapper.vm.getOptionValue(objectOptions[1])).toBe(2)
        // a primitive option is its own value
        expect(wrapper.vm.getOptionValue('a')).toBe('a')

        const custom = mountSelect({ optionValue: 'id' })
        expect(custom.vm.getOptionValue({ id: 7, value: 1 })).toBe(7)
      })
    })

    describe('[(method)getOptionLabel]', () => {
      test('should be callable', () => {
        const wrapper = mountSelect({ options: objectOptions })

        expect(wrapper.vm.getOptionLabel(objectOptions[1])).toBe('B')
        // a primitive option is its own label
        expect(wrapper.vm.getOptionLabel('a')).toBe('a')

        const custom = mountSelect({ optionLabel: opt => opt.text })
        expect(custom.vm.getOptionLabel({ text: 'Seven' })).toBe('Seven')
      })
    })

    describe('[(method)isOptionDisabled]', () => {
      test('should be callable', () => {
        const wrapper = mountSelect()

        expect(wrapper.vm.isOptionDisabled({ disable: true })).toBe(true)
        expect(wrapper.vm.isOptionDisabled({ disable: false })).toBe(false)
        // it must be strictly true, anything else counts as enabled
        expect(wrapper.vm.isOptionDisabled({ disable: 'yes' })).toBe(false)
        expect(wrapper.vm.isOptionDisabled('a')).toBe(false)

        const custom = mountSelect({ optionDisable: 'off' })
        expect(custom.vm.isOptionDisabled({ off: true })).toBe(true)
      })
    })
  })

  describe('[Computed props]', () => {
    describe('[(computedProp)hasError]', () => {
      test('should be exposed', async () => {
        const wrapper = mountSelect()
        expect(wrapper.vm.hasError).toBe(false)

        const withError = mountSelect({ error: true })
        expect(withError.vm.hasError).toBe(true)

        // a failed rule flags it as well
        const withRules = mountSelect({
          modelValue: 'abcd',
          rules: [maxThreeChars]
        })

        withRules.vm.validate()
        await flushPromises()

        expect(withRules.vm.hasError).toBe(true)
      })
    })
  })

  describe('[Generic]', () => {
    // the displayed value sits in a nowrap span.ellipsis, so the field's
    // min-content width is the whole text: it must not become a floor that
    // pushes the field past its parent instead of truncating (#18015)
    const longValue =
      'a selected value that is far too long to fit into a narrow parent'

    function mountInParent(parentClass) {
      return mount(
        defineComponent({
          render() {
            return h('div', { class: parentClass, style: { width: '200px' } }, [
              h(QSelect, { modelValue: longValue, options: [longValue] })
            ])
          }
        })
      )
    }

    test.each([
      ['row', 'main'],
      ['column', 'cross']
    ])('truncates a long value inside a .%s parent (%s axis)', parentClass => {
      const wrapper = mountInParent(parentClass)

      const parentWidth = wrapper.element.getBoundingClientRect().width
      const fieldWidth = wrapper
        .get('.q-select')
        .element.getBoundingClientRect().width
      const value = wrapper.get('.q-field__native > span.ellipsis').element

      expect(fieldWidth).toBeLessThanOrEqual(parentWidth)
      expect(value.scrollWidth).toBeGreaterThan(value.clientWidth)
    })

    // .ellipsis is an implementation detail; q-select__selected-value is the
    // stable hook user CSS may target to restyle the displayed value (#17973)
    test('displayed value carries the q-select__selected-value styling hook', () => {
      const wrapper = mountSelect({ modelValue: stringOptions[0] })
      const value = wrapper.get('.q-field__native > .q-select__selected-value')

      expect(value.text()).toBe(stringOptions[0])
      expect(value.classes()).toContain('ellipsis')
    })

    test('hover highlight follows mouse and pen pointers, but never touch', async () => {
      const wrapper = mountSelect()
      const portal = await openPopup(wrapper)
      const items = portal.findAll('.q-item')

      // test-utils' trigger cannot assign init-only PointerEvent fields,
      // so dispatch real events instead
      async function hoverWith(item, pointerType) {
        item.element.dispatchEvent(
          new PointerEvent('pointermove', { pointerType, bubbles: true })
        )
        await flushPromises()
      }

      await hoverWith(items[1], 'mouse')
      expect(wrapper.vm.getOptionIndex()).toBe(1)
      expect(items[1].classes()).toContain('q-manual-focusable--focused')

      // pen hover (hovering stylus) drives the highlight too
      await hoverWith(items[2], 'pen')
      expect(wrapper.vm.getOptionIndex()).toBe(2)

      // a touch contact's own pointermove must not move it, or taps
      // and scroll-drags would drag the highlight around on hybrids
      await hoverWith(items[0], 'touch')
      expect(wrapper.vm.getOptionIndex()).toBe(2)
    })

    test('drops the loading state when an unfocused filtering is aborted', async () => {
      const onFilter = vi.fn((val, update, abort) => {
        abort()
      })

      // mapping the model value triggers a filtering while the component
      // is not focused; aborting it has to clear the loading indicator
      const wrapper = mountSelect({
        modelValue: 2,
        options: [],
        mapOptions: true,
        emitValue: true,
        onFilter
      })

      await flushPromises()

      expect(onFilter).toHaveBeenCalledOnce()
      expect(wrapper.find('.q-field__append .q-spinner').exists()).toBe(false)
    })
  })

  describe('[Accessibility]', () => {
    test.each([
      ['focus target', false],
      ['use-input control', true]
    ])('marks the %s invalid while in error state', (_, useInput) => {
      const wrapper = mountSelect({ useInput, error: true })

      expect(
        wrapper.get('input[role="combobox"]').attributes('aria-invalid')
      ).toBe('true')

      const noError = mountSelect({ useInput })

      expect(
        noError.get('input[role="combobox"]').attributes('aria-invalid')
      ).toBeUndefined()
    })

    test.each([
      ['focus target', false],
      ['use-input control', true]
    ])('links the %s to the error message', (_, useInput) => {
      const wrapper = mountSelect({
        useInput,
        error: true,
        errorMessage: 'Please select a car'
      })

      const input = wrapper.get('input[role="combobox"]')
      const messageId = wrapper.get('.q-field__messages').attributes('id')

      expect(messageId).toBeTruthy()
      expect(input.attributes('aria-errormessage')).toBe(messageId)
      expect(input.attributes('aria-describedby')).toBe(messageId)
    })

    test('preserves externally supplied ARIA references', () => {
      const wrapper = mountSelect(
        { error: true, errorMessage: 'Please select a car' },
        {
          attrs: {
            'aria-describedby': 'external-help',
            // ARIA defines aria-errormessage as a single id reference,
            // so an explicit value is kept instead of being concatenated
            'aria-errormessage': 'external-error'
          }
        }
      )

      const input = wrapper.get('input[role="combobox"]')
      const messageId = wrapper.get('.q-field__messages').attributes('id')

      expect(input.attributes('aria-errormessage')).toBe('external-error')
      expect(input.attributes('aria-describedby')).toBe(
        `external-help ${messageId}`
      )
    })

    test.each([
      ['focus target', false],
      ['use-input control', true]
    ])(
      'applies a fall-through aria-label to the %s, overriding the label prop',
      (_, useInput) => {
        const wrapper = mountSelect(
          { useInput, label: 'Car' },
          { attrs: { 'aria-label': 'Preferred car' } }
        )

        expect(
          wrapper.get('input[role="combobox"]').attributes('aria-label')
        ).toBe('Preferred car')

        // on the target only: a copy on the wrapper div breaks
        // getByLabel-style strict queries and is invalid ARIA on
        // its role=generic (#18519)
        expect(wrapper.findAll('[aria-label="Preferred car"]')).toHaveLength(1)
      }
    )

    test('references the listbox only while it exists, with the listbox wrapping only the options', async () => {
      const wrapper = mountSelect(
        {},
        {
          slots: {
            'before-options': () =>
              h('div', { class: 'before-opts' }, 'Select all'),
            'after-options': () => h('div', { class: 'after-opts' }, 'Footer')
          }
        }
      )
      const target = wrapper.get('input[role="combobox"]')

      expect(target.attributes('aria-expanded')).toBe('false')
      expect(target.attributes('aria-controls')).toBeUndefined()

      const portal = await openPopup(wrapper)
      const listbox = portal.get('[role="listbox"]')

      expect(target.attributes('aria-expanded')).toBe('true')
      expect(target.attributes('aria-controls')).toBe(listbox.attributes('id'))

      // the listbox contains all the options...
      expect(listbox.findAll('[role="option"]').length).toBe(
        stringOptions.length
      )

      // ...while slot content and the virtual scroll padding are
      // rendered in the popup, but outside of the listbox
      expect(listbox.find('.before-opts').exists()).toBe(false)
      expect(listbox.find('.after-opts').exists()).toBe(false)
      expect(listbox.find('.q-virtual-scroll__padding').exists()).toBe(false)
      expect(portal.find('.before-opts').exists()).toBe(true)
      expect(portal.find('.after-opts').exists()).toBe(true)
    })

    test('sizes the option set from all options, not the rendered slice', async () => {
      const total = 100
      const wrapper = mountSelect({ options: getOptions(total) })
      const portal = await openPopup(wrapper)
      const options = portal.findAll('[role="option"]')

      expect(options.length).toBeGreaterThan(0)
      expect(options.length).toBeLessThan(total)

      options.forEach((opt, i) => {
        expect(opt.attributes('aria-setsize')).toBe(String(total))
        expect(opt.attributes('aria-posinset')).toBe(String(i + 1))
      })
    })

    test.each([
      ['focus target', false],
      ['use-input control', true]
    ])('exposes a readonly select through its %s', async (_, useInput) => {
      const wrapper = mountSelect({ useInput, readonly: true, modelValue: 'a' })
      const target = wrapper.get('input[role="combobox"]')

      expect(target.attributes('aria-readonly')).toBe('true')
      // the label's "for" has to resolve, so the id stays on a real element
      expect(target.attributes('id')).toBe(wrapper.attributes('for'))
      // readonly keeps it in the tab order; only "disable" leaves it
      expect(target.attributes('tabindex')).toBe('0')

      await target.trigger('keydown', { keyCode: 40 })
      await flushPromises()

      expect(target.attributes('aria-expanded')).toBe('false')
      expect(wrapper.findComponent({ name: 'QPortal' }).exists()).toBe(false)
    })

    test.each([
      ['focus target', false],
      ['use-input control', true]
    ])('keeps a disabled select in the tree through its %s', (_, useInput) => {
      const wrapper = mountSelect({ useInput, disable: true, modelValue: 'a' })
      const target = wrapper.get('input[role="combobox"]')

      // exposed (announced as unavailable) rather than missing, so the label's
      // "for" still resolves - but never focusable
      expect(target.attributes('id')).toBe(wrapper.attributes('for'))
      expect(target.attributes('disabled')).toBeDefined()
      expect(target.attributes('tabindex')).toBeUndefined()
    })

    test.each([
      ['ArrowDown', 40],
      ['ArrowUp', 38]
    ])('opens the popup on %s', async (_, keyCode) => {
      const wrapper = mountSelect()
      const target = wrapper.get('.q-select__focus-target')

      await target.trigger('keydown', { keyCode })
      await flushPromises()

      expect(target.attributes('aria-expanded')).toBe('true')
    })

    test('wraps typeahead to the first matching option when typing U', async () => {
      const wrapper = mountSelect({
        options: ['Uganda', 'Uruguay', 'Zambia'],
        modelValue: 'Zambia'
      })
      const target = wrapper.get('input[role="combobox"]')
      await openPopup(wrapper)

      await target.trigger('keydown', { key: 'u', keyCode: 85 })
      await flushPromises()

      expect(target.attributes('aria-activedescendant')).toBe(
        `${target.attributes('id')}_0`
      )
      await target.trigger('keydown', { keyCode: 13 })
      expect(wrapper.emitted('update:modelValue')).toEqual([['Uganda']])
    })

    test.each([
      ['Zambia', -1, 'no match'],
      ['Uruguay', 0, 'match'],
      ['Uruguay', -1, 'close'],
      ['Uruguay', -1, 'clear'],
      ['Uruguay', -1, 'replace'],
      ['Uruguay', -1, 'disable']
    ])(
      'after shrinking to %s, typeahead ends at index %i (%s)',
      async (remaining, expected, action) => {
        const options = reactive([
          { label: remaining, value: 1, disable: false },
          'Canada',
          'Uganda'
        ])
        let visits = 0
        let scanning = false
        const wrapper = mountSelect({
          options,
          modelValue: 'Uganda',
          optionLabel(opt) {
            // End a second pass with a match so a regression fails the
            // assertion below instead of blocking the browser.
            if (scanning && ++visits > options.length) return 'Uganda'
            return opt?.label ?? opt
          }
        })
        const target = wrapper.get('input[role="combobox"]')
        await openPopup(wrapper)
        await target.trigger('keydown', { key: 'u', keyCode: 85 })
        await flushPromises()
        expect(wrapper.vm.getOptionIndex()).toBe(2)

        // Repeat U before the pending menu update resets the highlight.
        options.splice(1)
        scanning = true
        const pending = target.trigger('keydown', { key: 'u', keyCode: 85 })
        scanning = false
        expect(visits).toBe(0)

        if (action === 'close') wrapper.vm.hidePopup()
        if (action === 'clear') options.splice(0)
        if (action === 'replace') options[0] = 'Zambia'
        if (action === 'disable') options[0].disable = true

        // The deferred search runs between rendering the shortened list
        // and rendering the new highlight. Both renders also read labels.
        await nextTick()
        scanning = true
        await nextTick()
        scanning = false
        await pending
        await flushPromises()

        const skipsLabel = ['close', 'clear', 'disable'].includes(action)
        expect(visits).toBe(skipsLabel ? 0 : 1)
        expect(wrapper.vm.getOptionIndex()).toBe(expected)
        expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      }
    )

    test('skips a disabled selection when typing its first letter', async () => {
      const wrapper = mountSelect({
        options: [
          { label: 'Uganda', value: 0, disable: true },
          { label: 'Uruguay', value: 1 }
        ],
        modelValue: 0,
        mapOptions: true,
        emitValue: true
      })
      const target = wrapper.get('input[role="combobox"]')
      await openPopup(wrapper)
      await target.trigger('keydown', { key: 'u', keyCode: 85 })
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      await target.trigger('keydown', { keyCode: 13 })
      expect(wrapper.emitted('update:modelValue')).toEqual([[1]])
    })

    test('keeps keyboard option navigation working on mobile platforms', async () => {
      // hardware keyboards exist on mobile devices too (BT keyboards,
      // DPAD, desktop-mode webviews), so option focus must follow the
      // arrow keys there as well (#16599)
      const original = {
        mobile: Platform.is.mobile,
        desktop: Platform.is.desktop
      }
      Object.assign(Platform.is, { mobile: true, desktop: false })

      try {
        // "menu" behavior keeps the keydown target in the field; the
        // handling is shared with the dialog's in-portal focus target
        const wrapper = mountSelect({ behavior: 'menu' })
        const target = wrapper.get('.q-select__focus-target')

        // first press opens the menu, second one focuses the first option
        await target.trigger('keydown', { keyCode: 40 })
        await flushPromises()
        await target.trigger('keydown', { keyCode: 40 })
        await flushPromises()

        expect(target.attributes('aria-activedescendant')).toBe(
          `${target.attributes('id')}_0`
        )

        const portal = wrapper.findComponent({ name: 'QPortal' })
        const focusedItem = portal.findAll('.q-item')[0]
        expect(focusedItem.classes()).toContain('q-manual-focusable--focused')

        // the focused state must also PAINT under a mobile body class,
        // where hover/:focus feedback is deliberately suppressed
        const hadDesktop = document.body.classList.contains('desktop')
        document.body.classList.remove('desktop')
        document.body.classList.add('mobile')

        try {
          const helper = focusedItem.element.querySelector('.q-focus-helper')
          // snap past the opacity transition so the computed value is final
          helper.style.transition = 'none'

          expect(getComputedStyle(helper).opacity).toBe('0.22')
        } finally {
          document.body.classList.remove('mobile')
          if (hadDesktop) document.body.classList.add('desktop')
        }

        await target.trigger('keydown', { keyCode: 13 })
        await flushPromises()

        expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['a'])
      } finally {
        Object.assign(Platform.is, original)
      }
    })

    test('keeps the popup inside a modal dialog for assistive tech', async () => {
      const wrapper = mount(
        defineComponent({
          setup() {
            return () =>
              h(QDialog, { modelValue: true }, () =>
                h(QSelect, { modelValue: null, options: stringOptions })
              )
          }
        }),
        { attachTo: document.body }
      )

      await flushPromises()

      wrapper.findComponent(QSelect).vm.showPopup()
      await flushPromises()

      const dialogEl = document.querySelector('[role="dialog"]')
      const listboxEl = document.querySelector('[role="listbox"]')

      expect(dialogEl.getAttribute('aria-modal')).toBe('true')
      expect(listboxEl).not.toBeNull()
      // an aria-modal dialog makes assistive tech ignore everything
      // outside of the dialog's element, listbox included (#17078)
      expect(dialogEl.contains(listboxEl)).toBe(true)
    })

    test.each([
      ['focus target', false],
      ['use-input control', true]
    ])(
      'reflects focus on a readonly select through its %s',
      async (_, useInput) => {
        // readonly keeps the control in the tab order, so the field shows
        // the keyboard focus like any other; the popup stays out of reach
        const wrapper = mountSelect({
          useInput,
          readonly: true,
          modelValue: 'a'
        })
        const target = wrapper.get('input[role="combobox"]')

        target.element.focus()
        await flushPromises()

        expect(wrapper.classes()).toContain('q-field--focused')
        expect(wrapper.emitted('focus')).toHaveLength(1)
        expect(target.attributes('aria-expanded')).toBe('false')
        expect(wrapper.findComponent({ name: 'QPortal' }).exists()).toBe(false)

        target.element.blur()
        await flushTimers()
        await flushPromises()

        expect(wrapper.classes()).not.toContain('q-field--focused')
        expect(wrapper.emitted('blur')).toHaveLength(1)
      }
    )
  })
})
