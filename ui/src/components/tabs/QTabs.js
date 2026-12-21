import {
  computed,
  getCurrentInstance,
  h,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  provide,
  ref,
  shallowRef,
  watch
} from 'vue'

import QIcon from '../icon/QIcon.js'

import useElementSize from '../../composables/use-element-size/use-element-size.js'
import useQuasar from '../../composables/use-quasar/use-quasar.js'
import useTick from '../../composables/use-tick/use-tick.js'
import useTimeout from '../../composables/use-timeout/use-timeout.js'

import { createComponent } from '../../utils/private.create/create.js'
import { hSlot } from '../../utils/private.render/render.js'
import { tabsKey } from '../../utils/private.symbols/symbols.js'

function getIndicatorClass(color, top, vertical) {
  const pos = vertical ? ['left', 'right'] : ['top', 'bottom']

  return `absolute-${top ? pos[0] : pos[1]}${color ? ` text-${color}` : ''}`
}

function hasQueryIncluded(targetQuery, matchingQuery) {
  for (const key in targetQuery) {
    if (targetQuery[key] !== matchingQuery[key]) {
      return false
    }
  }

  return true
}

const alignValues = ['left', 'center', 'right', 'justify']

export default /*#__PURE__*/ createComponent({
  name: 'QTabs',

  props: {
    modelValue: [Number, String],

    align: {
      type: String,
      default: 'center',
      validator: v => alignValues.includes(v)
    },
    breakpoint: {
      type: [String, Number],
      default: 600
    },

    vertical: Boolean,
    shrink: Boolean,
    stretch: Boolean,

    activeClass: String,
    activeColor: String,
    activeBgColor: String,
    indicatorColor: String,
    leftIcon: String,
    rightIcon: String,

    outsideArrows: Boolean,
    mobileArrows: Boolean,

    switchIndicator: Boolean,

    narrowIndicator: Boolean,
    inlineLabel: Boolean,
    noCaps: Boolean,

    dense: Boolean,

    contentClass: String,

    'onUpdate:modelValue': [Function, Array]
  },

  setup(props, { slots, emit }) {
    const { proxy } = getCurrentInstance()
    const $q = useQuasar()

    const { registerTick: registerScrollTick } = useTick()
    const { registerTick: registerUpdateArrowsTick } = useTick()
    const { registerTick: registerAnimateTick } = useTick()

    const {
      registerTimeout: registerFocusTimeout,
      removeTimeout: removeFocusTimeout
    } = useTimeout()
    const {
      registerTimeout: registerScrollToTabTimeout,
      removeTimeout: removeScrollToTabTimeout
    } = useTimeout()

    const rootRef = shallowRef(null)
    const contentRef = shallowRef(null)

    const currentModel = ref(props.modelValue)
    const scrollable = ref(false)
    const leftArrow = ref(true)
    const rightArrow = ref(false)
    const justify = ref(false)

    const tabDataList = []
    const tabDataListLen = ref(0)
    const hasFocus = ref(false)

    let animateTimer = null,
      scrollTimer = null,
      unwatchRoute

    const tabProps = computed(() => ({
      activeClass: props.activeClass,
      activeColor: props.activeColor,
      activeBgColor: props.activeBgColor,
      indicatorClass: getIndicatorClass(
        props.indicatorColor,
        props.switchIndicator,
        props.vertical
      ),
      narrowIndicator: props.narrowIndicator,
      inlineLabel: props.inlineLabel,
      noCaps: props.noCaps
    }))

    // the single Tab stop of the tablist (roving tabindex): the active
    // tab, or the first enabled one when no tab is active (or when the
    // active one is disabled); null while the tabs are not yet registered
    // (SSR / before mount), when each enabled tab acts as its own Tab stop
    const tabStopName = computed(() => {
      const len = tabDataListLen.value
      const val = currentModel.value
      let firstEnabled = null

      for (let i = 0; i < len; i++) {
        const tab = tabDataList[i]

        if (!tab.disable.value) {
          if (tab.name.value === val) return val
          if (firstEnabled === null) firstEnabled = tab.name.value
        }
      }

      return firstEnabled
    })

    const alignClass = computed(() => {
      const align = scrollable.value
        ? 'left'
        : justify.value
          ? 'justify'
          : props.align

      return `q-tabs__content--align-${align}`
    })

    const classes = computed(
      () =>
        'q-tabs row no-wrap items-center' +
        ` q-tabs--${scrollable.value ? '' : 'not-'}scrollable` +
        ` q-tabs--${props.vertical ? 'vertical' : 'horizontal'}` +
        ` q-tabs__arrows--${props.outsideArrows ? 'outside' : 'inside'}` +
        ` q-tabs--mobile-with${props.mobileArrows ? '' : 'out'}-arrows` +
        (props.dense ? ' q-tabs--dense' : '') +
        (props.shrink ? ' col-shrink' : '') +
        (props.stretch ? ' self-stretch' : '')
    )

    const innerClass = computed(
      () =>
        'q-tabs__content row no-wrap items-center self-stretch hide-scrollbar relative-position ' +
        alignClass.value +
        (props.contentClass !== void 0 ? ` ${props.contentClass}` : '')
    )

    const sizeProp = computed(() => (props.vertical ? 'height' : 'width'))

    const isRTL = computed(() => !props.vertical && $q.lang.rtl === true)

    watch(isRTL, updateArrows)

    watch(
      () => props.modelValue,
      name => {
        updateModel({ name, setCurrent: true, skipEmit: true })
      }
    )

    watch(() => props.outsideArrows, recalculateScroll)

    function updateModel({ name, setCurrent, skipEmit }) {
      if (currentModel.value === name) return

      if (!skipEmit && props['onUpdate:modelValue'] !== void 0) {
        emit('update:modelValue', name)
      }

      if (setCurrent || props['onUpdate:modelValue'] === void 0) {
        animate(currentModel.value, name)
        currentModel.value = name
      }
    }

    function recalculateScroll() {
      registerScrollTick(() => {
        if (rootRef.value) {
          updateContainer({
            width: rootRef.value.offsetWidth,
            height: rootRef.value.offsetHeight
          })
        }
      })
    }

    function updateContainer(domSize) {
      // it can be called faster than component being initialized
      // so we need to protect against that case
      // (one example of such case is the docs release notes page)
      if (contentRef.value === null) return

      // We measure the content as the sum of the children sizes rather than
      // reading scrollWidth/scrollHeight, because that only reports overflow
      // towards the end edge. When align is "right" (or "center") the content
      // overflows towards the start edge instead, and Blink and Gecko leave it
      // out of the scrollable overflow region, so scrollWidth collapses to the
      // client size and the arrows never show up (#17847). WebKit does report
      // it, hence the engine split. The sum also avoids the transiently
      // oversized scrollWidth that used to raise a phantom arrow (#7667).
      //
      // The children are measured with subpixel precision: offsetWidth
      // rounds each tab to a whole pixel, and a justified row of fractional
      // tabs then sums to a pixel more than the container it exactly fills,
      // which flipped scrollable on and dropped the justify stretch at every
      // third pixel of width (#18532). Overflow under a pixel is not visible,
      // so it is never treated as scrollable.
      //
      // Client rects include the ancestors' CSS transforms while the
      // container size is a layout size, so the sum is converted back to
      // layout pixels with the content's own rect-to-layout ratio. Otherwise
      // a QTabs mounted inside a scaling ancestor (a QDialog opening with its
      // default "scale" transition) measures its tabs too small and never
      // turns scrollable, as nothing measures again once the transition ends
      // (#18611). When the ancestor is scaled down to nothing there is no
      // ratio to use, so the computed (layout, subpixel) sizes are summed
      // instead, skipping children that have no layout box.
      const content = contentRef.value,
        layoutProp = props.vertical === true ? 'offsetHeight' : 'offsetWidth',
        contentRectSize = content.getBoundingClientRect()[sizeProp.value],
        rectToLayout =
          contentRectSize > 0 ? content[layoutProp] / contentRectSize : 0,
        size = domSize[sizeProp.value],
        scrollSize = Array.prototype.reduce.call(
          content.children,
          (acc, el) =>
            acc +
            (rectToLayout > 0
              ? el.getBoundingClientRect()[sizeProp.value] * rectToLayout
              : el.getClientRects().length === 0 // no layout box (display: none)
                ? 0
                : Number.parseFloat(getComputedStyle(el)[sizeProp.value]) || 0),
          0
        ),
        scroll = size > 0 && scrollSize - size > 1 // no tab -> size is 0 in Chrome

      scrollable.value = scroll

      // Arrows need to be updated even if the scroll status was already true
      if (scroll) registerUpdateArrowsTick(updateArrows)

      justify.value = size < Number.parseInt(props.breakpoint, 10)
    }

    useElementSize({ debounce: 100, onResize: updateContainer })

    function animate(oldName, newName) {
      const oldTab =
          oldName !== void 0 && oldName !== null && oldName !== ''
            ? tabDataList.find(tab => tab.name.value === oldName)
            : null,
        newTab =
          newName !== void 0 && newName !== null && newName !== ''
            ? tabDataList.find(tab => tab.name.value === newName)
            : null

      if (hadActivated) {
        // After the component has been re-activated
        // we should not animate the transition.
        // Consider it as if the component has just been mounted.
        hadActivated = false
      } else if (oldTab && newTab) {
        const oldEl = oldTab.tabIndicatorRef.value,
          newEl = newTab.tabIndicatorRef.value

        if (animateTimer !== null) {
          clearTimeout(animateTimer)
          animateTimer = null
        }

        oldEl.style.transition = 'none'
        oldEl.style.transform = 'none'
        newEl.style.transition = 'none'
        newEl.style.transform = 'none'

        const oldPos = oldEl.getBoundingClientRect(),
          newPos = newEl.getBoundingClientRect()

        newEl.style.transform = props.vertical
          ? `translateY(${oldPos.top - newPos.top}px) scaleY(${newPos.height ? oldPos.height / newPos.height : 1})`
          : `translateX(${oldPos.left - newPos.left}px) scaleX(${newPos.width ? oldPos.width / newPos.width : 1})`

        // allow scope updates to kick in (QRouteTab needs more time)
        registerAnimateTick(() => {
          animateTimer = setTimeout(() => {
            animateTimer = null
            newEl.style.transition = 'transform .25s cubic-bezier(.4, 0, .2, 1)'
            newEl.style.transform = 'none'
          }, 70)
        })
      }

      if (newTab && scrollable.value) {
        scrollToTabEl(newTab.rootRef.value)
      }
    }

    function scrollToTabEl(el) {
      const { left, width, top, height } =
          contentRef.value.getBoundingClientRect(),
        newPos = el.getBoundingClientRect()

      let offset = props.vertical ? newPos.top - top : newPos.left - left

      if (offset < 0) {
        contentRef.value[props.vertical ? 'scrollTop' : 'scrollLeft'] +=
          Math.floor(offset)
        updateArrows()
        return
      }

      offset += props.vertical ? newPos.height - height : newPos.width - width
      if (offset > 0) {
        contentRef.value[props.vertical ? 'scrollTop' : 'scrollLeft'] +=
          Math.ceil(offset)
        updateArrows()
      }
    }

    function updateArrows() {
      const content = contentRef.value
      if (content === null) return

      const rect = content.getBoundingClientRect(),
        pos = props.vertical ? content.scrollTop : Math.abs(content.scrollLeft)

      if (isRTL.value) {
        leftArrow.value = Math.ceil(pos + rect.width) < content.scrollWidth - 1
        rightArrow.value = pos > 0
      } else {
        leftArrow.value = pos > 0
        rightArrow.value = props.vertical
          ? Math.ceil(pos + rect.height) < content.scrollHeight
          : Math.ceil(pos + rect.width) < content.scrollWidth
      }
    }

    function animScrollTo(value) {
      if (scrollTimer !== null) clearInterval(scrollTimer)
      scrollTimer = setInterval(() => {
        if (scrollTowards(value)) stopAnimScroll()
      }, 5)
    }

    function scrollToStart() {
      animScrollTo(isRTL.value ? Number.MAX_SAFE_INTEGER : 0)
    }

    function scrollToEnd() {
      animScrollTo(isRTL.value ? 0 : Number.MAX_SAFE_INTEGER)
    }

    function stopAnimScroll() {
      if (scrollTimer !== null) {
        clearInterval(scrollTimer)
        scrollTimer = null
      }
    }

    function onKbdNavigate(keyCode, fromEl) {
      const tabs = Array.prototype.filter.call(
        contentRef.value.children,
        el => el === fromEl || el.matches?.('.q-tab.q-focusable')
      )

      const len = tabs.length
      if (len === 0) return

      if (keyCode === 36) {
        // Home
        scrollToTabEl(tabs[0])
        tabs[0].focus()
        return true
      }
      if (keyCode === 35) {
        // End
        scrollToTabEl(tabs[len - 1])
        tabs[len - 1].focus()
        return true
      }

      const dirPrev =
        keyCode === (props.vertical ? 38 /* ArrowUp */ : 37) /* ArrowLeft */
      const dirNext =
        keyCode === (props.vertical ? 40 /* ArrowDown */ : 39) /* ArrowRight */

      const dir = dirPrev ? -1 : dirNext ? 1 : void 0

      if (dir !== void 0) {
        const rtlDir = props.vertical !== true && isRTL.value ? -1 : 1
        const index = (tabs.indexOf(fromEl) + dir * rtlDir + len) % len

        scrollToTabEl(tabs[index])
        tabs[index].focus({ preventScroll: true })

        return true
      }
    }

    // let's speed up execution of time-sensitive scrollTowards()
    // with a computed variable by directly applying the minimal
    // number of instructions on get/set functions
    const posFn = computed(() =>
      isRTL.value
        ? {
            get: content => Math.abs(content.scrollLeft),
            set: (content, pos) => {
              content.scrollLeft = -pos
            }
          }
        : props.vertical
          ? {
              get: content => content.scrollTop,
              set: (content, pos) => {
                content.scrollTop = pos
              }
            }
          : {
              get: content => content.scrollLeft,
              set: (content, pos) => {
                content.scrollLeft = pos
              }
            }
    )

    function scrollTowards(value) {
      const content = contentRef.value,
        { get, set } = posFn.value

      let done = false,
        pos = get(content)

      const direction = value < pos ? -1 : 1

      pos += direction * 5

      if (pos < 0) {
        done = true
        pos = 0
      } else if (
        (direction === -1 && pos <= value) ||
        (direction === 1 && pos >= value)
      ) {
        done = true
        pos = value
      }

      set(content, pos)
      updateArrows()

      return done
    }

    // 1. Do not use directly; use verifyRouteModel() instead
    // 2. Should set hadActivated to false upon exit
    function updateActiveRoute() {
      let name = null,
        bestScore = { matchedLen: 0, queryDiff: 9999, hrefLen: 0 }

      const list = tabDataList.filter(
        tab => tab.routeData?.hasRouterLink.value === true
      )
      const { hash: currentHash, query: currentQuery } = proxy.$route
      const currentQueryLen = Object.keys(currentQuery).length

      // Vue Router does not keep account of hash & query when matching
      // so we're doing this as well

      for (const tab of list) {
        const exact = tab.routeData.exact.value === true

        if (
          !tab.routeData[exact ? 'linkIsExactActive' : 'linkIsActive'].value
        ) {
          // it cannot match anything as it's not active nor exact-active
          continue
        }

        const { hash, query, matched, href } = tab.routeData.resolvedLink.value
        const queryLen = Object.keys(query).length

        if (exact) {
          if (hash !== currentHash) {
            // it's set to exact but it doesn't matches the hash
            continue
          }

          if (
            queryLen !== currentQueryLen ||
            !hasQueryIncluded(currentQuery, query)
          ) {
            // it's set to exact but it doesn't matches the query
            continue
          }

          // yey, we found the perfect match (route + hash + query)
          name = tab.name.value
          break
        }

        if (hash !== '' && hash !== currentHash) {
          // it has hash and it doesn't matches
          continue
        }

        if (queryLen !== 0 && !hasQueryIncluded(query, currentQuery)) {
          // it has query and it doesn't includes the current one
          continue
        }

        const newScore = {
          matchedLen: matched.length,
          queryDiff: currentQueryLen - queryLen,
          hrefLen: href.length - hash.length
        }

        if (newScore.matchedLen > bestScore.matchedLen) {
          // it matches more routes so it's more specific so we set it as current champion
          name = tab.name.value
          bestScore = newScore
          continue
        } else if (newScore.matchedLen !== bestScore.matchedLen) {
          // it matches less routes than the current champion so we discard it
          continue
        }

        if (newScore.queryDiff < bestScore.queryDiff) {
          // query is closer to the current one so we set it as current champion
          name = tab.name.value
          bestScore = newScore
        } else if (newScore.queryDiff !== bestScore.queryDiff) {
          // it matches less routes than the current champion so we discard it
          continue
        }

        if (newScore.hrefLen > bestScore.hrefLen) {
          // href is lengthier so it's more specific so we set it as current champion
          name = tab.name.value
          bestScore = newScore
        }
      }

      if (
        name === null &&
        tabDataList.some(
          tab =>
            tab.routeData === void 0 && tab.name.value === currentModel.value
        )
      ) {
        // we shouldn't interfere if non-route tab is active
        hadActivated = false
        return
      }

      updateModel({ name, setCurrent: true })
    }

    function onFocusin(e) {
      removeFocusTimeout()

      if (
        !hasFocus.value &&
        rootRef.value !== null &&
        e.target &&
        typeof e.target.closest === 'function'
      ) {
        const tab = e.target.closest('.q-tab')

        // if the target is contained by a QTab/QRouteTab
        // (it might be other elements focused, like additional QBtn)
        if (tab && rootRef.value.contains(tab)) {
          hasFocus.value = true
          if (scrollable.value) scrollToTabEl(tab)
        }
      }
    }

    function onFocusout() {
      registerFocusTimeout(() => {
        hasFocus.value = false
      }, 30)
    }

    function verifyRouteModel() {
      if ($tabs.avoidRouteWatcher === false) {
        registerScrollToTabTimeout(updateActiveRoute)
      } else {
        removeScrollToTabTimeout()
      }
    }

    function watchRoute() {
      if (unwatchRoute === void 0) {
        const unwatch = watch(() => proxy.$route.fullPath, verifyRouteModel)
        unwatchRoute = () => {
          unwatch()
          unwatchRoute = void 0
        }
      }
    }

    function registerTab(tabData) {
      tabDataList.push(tabData)
      tabDataListLen.value++

      recalculateScroll()

      // if it's a QTab or we don't have Vue Router
      if (tabData.routeData === void 0 || proxy.$route === void 0) {
        // we should position to the currently active tab (if any)
        registerScrollToTabTimeout(() => {
          if (scrollable.value) {
            const value = currentModel.value
            const newTab =
              value !== void 0 && value !== null && value !== ''
                ? tabDataList.find(tab => tab.name.value === value)
                : null

            if (newTab) scrollToTabEl(newTab.rootRef.value)
          }
        })
      }
      // else if it's a QRouteTab with a valid link
      else {
        // start watching route
        watchRoute()

        if (tabData.routeData.hasRouterLink.value) {
          verifyRouteModel()
        }
      }
    }

    function unregisterTab(tabData) {
      tabDataList.splice(tabDataList.indexOf(tabData), 1)
      tabDataListLen.value--

      recalculateScroll()

      if (unwatchRoute !== void 0 && tabData.routeData !== void 0) {
        // unwatch route if we don't have any QRouteTabs left
        if (tabDataList.every(tab => tab.routeData === void 0)) {
          unwatchRoute()
        }

        // then update model
        verifyRouteModel()
      }
    }

    const $tabs = {
      currentModel,
      tabProps,
      hasFocus,
      tabStopName,

      registerTab,
      unregisterTab,

      verifyRouteModel,
      updateModel,
      onKbdNavigate,

      avoidRouteWatcher: false // false | string (uid)
    }

    provide(tabsKey, $tabs)

    function cleanup() {
      if (animateTimer !== null) clearTimeout(animateTimer)
      stopAnimScroll()
      unwatchRoute?.()
    }

    let hadRouteWatcher = false,
      hadActivated = false

    onBeforeUnmount(cleanup)

    onDeactivated(() => {
      hadRouteWatcher = unwatchRoute !== void 0
      cleanup()
    })

    onActivated(() => {
      if (hadRouteWatcher) {
        watchRoute()
        hadActivated = true
        verifyRouteModel()
      }

      recalculateScroll()
    })

    return () =>
      h(
        'div',
        {
          ref: rootRef,
          class: classes.value,
          role: 'tablist',
          'aria-orientation': props.vertical ? 'vertical' : 'horizontal',
          onFocusin,
          onFocusout
        },
        [
          h(
            'div',
            {
              ref: contentRef,
              class: innerClass.value,
              onScroll: updateArrows
            },
            hSlot(slots.default)
          ),

          h(QIcon, {
            class:
              'q-tabs__arrow q-tabs__arrow--left absolute q-tab__icon' +
              (leftArrow.value ? '' : ' q-tabs__arrow--faded'),
            name:
              props.leftIcon || $q.iconSet.tabs[props.vertical ? 'up' : 'left'],
            onMousedownPassive: scrollToStart,
            onTouchstartPassive: scrollToStart,
            onMouseupPassive: stopAnimScroll,
            onMouseleavePassive: stopAnimScroll,
            onTouchendPassive: stopAnimScroll
          }),

          h(QIcon, {
            class:
              'q-tabs__arrow q-tabs__arrow--right absolute q-tab__icon' +
              (rightArrow.value ? '' : ' q-tabs__arrow--faded'),
            name:
              props.rightIcon ||
              $q.iconSet.tabs[props.vertical ? 'down' : 'right'],
            onMousedownPassive: scrollToEnd,
            onTouchstartPassive: scrollToEnd,
            onMouseupPassive: stopAnimScroll,
            onMouseleavePassive: stopAnimScroll,
            onTouchendPassive: stopAnimScroll
          })
        ]
      )
  }
})
