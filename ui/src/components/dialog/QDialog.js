import {
  Transition,
  computed,
  getCurrentInstance,
  h,
  onBeforeUnmount,
  ref,
  shallowRef,
  watch
} from 'vue'

import useQuasar from '../../composables/use-quasar/use-quasar.js'
import useHistory from '../../composables/private.use-history/use-history.js'
import useTransitionEnd from '../../composables/private.use-transition-end/use-transition-end.js'
import useTick from '../../composables/use-tick/use-tick.js'
import useModelToggle, {
  useModelToggleEmits,
  useModelToggleProps
} from '../../composables/private.use-model-toggle/use-model-toggle.js'
import useTransition, {
  useTransitionProps
} from '../../composables/private.use-transition/use-transition.js'
import usePortal from '../../composables/private.use-portal/use-portal.js'
import usePortalRefocus from '../../composables/private.use-portal-refocus/use-portal-refocus.js'
import usePreventScroll from '../../composables/private.use-prevent-scroll/use-prevent-scroll.js'

import { createComponent } from '../../utils/private.create/create.js'
import { childHasFocus } from '../../utils/dom/dom.js'
import { listenOpts } from '../../utils/event/event.js'
import { hSlot } from '../../utils/private.render/render.js'
import {
  addEscapeKey,
  removeEscapeKey
} from '../../utils/private.keyboard/escape-key.js'
import {
  addFocusout,
  removeFocusout
} from '../../utils/private.focus/focusout.js'
import { addFocusFn } from '../../utils/private.focus/focus-manager.js'
import { focusIsInDetachedFullscreen } from '../../utils/private.focus/detached-fullscreen.js'

let maximizedModals = 0

const positionClass = {
  standard: 'fixed-full flex-center',
  top: 'fixed-top justify-center',
  bottom: 'fixed-bottom justify-center',
  right: 'fixed-right items-center',
  left: 'fixed-left items-center'
}

const defaultTransitions = {
  standard: ['scale', 'scale'],
  top: ['slide-down', 'slide-up'],
  bottom: ['slide-up', 'slide-down'],
  right: ['slide-left', 'slide-right'],
  left: ['slide-right', 'slide-left']
}

export default /*#__PURE__*/ createComponent({
  name: 'QDialog',

  inheritAttrs: false,

  props: {
    ...useModelToggleProps,
    ...useTransitionProps,

    transitionShow: String, // override useTransitionProps
    transitionHide: String, // override useTransitionProps

    persistent: Boolean,
    autoClose: Boolean,
    allowFocusOutside: Boolean,

    noEscDismiss: Boolean,
    noBackdropDismiss: Boolean,
    noRouteDismiss: Boolean,
    noRefocus: Boolean,
    noFocus: Boolean,
    noShake: Boolean,

    seamless: Boolean,

    maximized: Boolean,
    fullWidth: Boolean,
    fullHeight: Boolean,

    square: Boolean,

    backdropFilter: String,

    position: {
      type: String,
      default: 'standard',
      validator: val =>
        ['standard', 'top', 'bottom', 'left', 'right'].includes(val)
    }
  },

  emits: [...useModelToggleEmits, 'shake', 'click', 'escapeKey'],

  setup(props, { slots, emit, attrs }) {
    const vm = getCurrentInstance()
    const $q = useQuasar()

    const rootElRef = shallowRef(null)
    const innerRef = shallowRef(null)
    const showing = ref(false)
    const animating = ref(false)
    // iOS keeps position:fixed content attached to the layout viewport,
    // which the soft keyboard never shrinks: only the visual viewport gets
    // shorter (and scrolls within the layout one to reveal a field focused
    // by a user tap, never one focused programmatically, like autofocus).
    // While the keyboard is up, the inner element is inset to the visual
    // viewport so the dialog cannot end up under the keyboard.
    const viewportInset = ref(null)

    let shakeTimeout = null,
      isMaximized = false,
      avoidAutoClose = false,
      viewportTracked = false

    const hideOnRouteChange = computed(
      () => !props.persistent && !props.noRouteDismiss && !props.seamless
    )

    const { preventBodyScroll } = usePreventScroll()
    const { registerTransitionEnd } = useTransitionEnd(props)
    const { registerTick, removeTick } = useTick()

    const { transitionProps, transitionStyle } = useTransition(
      props,
      () => defaultTransitions[props.position][0],
      () => defaultTransitions[props.position][1]
    )

    const backdropStyle = computed(
      () =>
        transitionStyle() +
        (props.backdropFilter !== void 0
          ? // Safari requires the -webkit prefix
            `;backdrop-filter:${props.backdropFilter};-webkit-backdrop-filter:${props.backdropFilter}`
          : '')
    )

    const { showPortal, hidePortal, portalIsOpening, renderPortal } = usePortal(
      vm,
      innerRef,
      renderPortalContent,
      'dialog'
    )

    const {
      captureRefocusTarget,
      setRefocusTarget,
      clearRefocusTarget,
      restoreFocus,
      adoptRefocusTarget
    } = usePortalRefocus(props, () => !props.noFocus && portalIsOpening())

    const { hide } = useModelToggle({
      showing,
      hideOnRouteChange,
      handleShow,
      handleHide,
      handleRouteChange,
      processOnMount: true
    })

    const { addToHistory, removeFromHistory } = useHistory(
      showing,
      hide,
      hideOnRouteChange
    )

    const classes = computed(
      () =>
        'q-dialog__inner flex no-pointer-events' +
        ` q-dialog__inner--${props.maximized ? 'maximized' : 'minimized'}` +
        ` q-dialog__inner--${props.position} ${positionClass[props.position]}` +
        (animating.value ? ' q-dialog__inner--animating' : '') +
        (viewportInset.value !== null ? ' q-dialog__inner--keyboard' : '') +
        (props.fullWidth ? ' q-dialog__inner--fullwidth' : '') +
        (props.fullHeight ? ' q-dialog__inner--fullheight' : '') +
        (props.square ? ' q-dialog__inner--square' : '')
    )

    const useBackdrop = computed(() => showing.value && !props.seamless)

    const onEvents = computed(() =>
      props.autoClose ? { onClick: onAutoClose } : {}
    )

    const rootClasses = computed(
      () =>
        'q-dialog fullscreen no-pointer-events ' +
        `q-dialog--${useBackdrop.value ? 'modal' : 'seamless'}`
    )

    watch(
      () => props.maximized,
      state => {
        if (showing.value) updateMaximized(state)
      }
    )

    watch(useBackdrop, val => {
      preventBodyScroll(val)

      if (val) {
        addFocusout(onFocusChange)
        addEscapeKey(onEscapeKey)
      } else {
        removeFocusout(onFocusChange)
        removeEscapeKey(onEscapeKey)
      }
    })

    function updateViewportInset() {
      const { offsetTop, height, scale } = window.visualViewport
      const { innerHeight } = window

      // while pinch-zoomed the visual viewport is always shorter than the
      // layout one and iOS keeps the focused field in view by itself
      if (Math.abs(scale - 1) > 0.01 || innerHeight - height < 1) {
        viewportInset.value = null
        return
      }

      const top = Math.round(offsetTop)
      const bottom = Math.round(innerHeight - offsetTop - height)
      const current = viewportInset.value

      if (
        current === null ||
        current.top !== top ||
        current.bottom !== bottom
      ) {
        viewportInset.value = { top, bottom, height: Math.round(height) }
      }
    }

    function trackViewport(add) {
      const fn = add ? 'addEventListener' : 'removeEventListener'

      viewportTracked = add

      // no visualViewport (an iOS-simulating test environment) only
      // loses the keyboard inset
      window.visualViewport?.[fn](
        'resize',
        updateViewportInset,
        listenOpts.passive
      )
      window.visualViewport?.[fn](
        'scroll',
        updateViewportInset,
        listenOpts.passive
      )

      if (add && window.visualViewport !== void 0) updateViewportInset()
      else viewportInset.value = null
    }

    function getInnerStyle() {
      const inset = viewportInset.value

      if (inset === null) return transitionStyle()

      return (
        `${transitionStyle()};--q-dialog-viewport-height:${inset.height}px` +
        (props.position !== 'bottom' ? `;top:${inset.top}px` : '') +
        (props.position !== 'top' ? `;bottom:${inset.bottom}px` : '')
      )
    }

    function handleShow(evt) {
      addToHistory()

      captureRefocusTarget()

      updateMaximized(props.maximized)
      showPortal()
      animating.value = true

      if ($q.platform.is.ios) trackViewport(true)

      if (props.noFocus) removeTick()
      else {
        document.activeElement?.blur()
        registerTick(focus)
      }

      registerTransitionEnd(() => {
        if ($q.platform.is.ios) {
          if (!props.seamless && document.activeElement) {
            const { top, bottom } =
                document.activeElement.getBoundingClientRect(),
              { innerHeight } = window,
              height = window.visualViewport?.height ?? innerHeight

            if (top > 0 && bottom > height / 2) {
              document.scrollingElement.scrollTop = Math.min(
                document.scrollingElement.scrollHeight - height,
                bottom >= innerHeight
                  ? Infinity
                  : Math.ceil(
                      document.scrollingElement.scrollTop + bottom - height / 2
                    )
              )
            }

            document.activeElement.scrollIntoView()
          }

          // required in order to avoid the "double-tap needed" issue;
          // the content is not rendered yet when a <keep-alive> page
          // deactivation runs this ahead of time (#18635)
          if (innerRef.value !== null) {
            avoidAutoClose = true
            innerRef.value.click()
            avoidAutoClose = false
          }
        }

        showPortal(true) // done showing portal
        animating.value = false
        emit('show', evt)
      })
    }

    function handleHide(evt) {
      removeTick()
      removeFromHistory()
      cleanup(true)
      animating.value = true
      hidePortal()

      restoreFocus(evt)

      registerTransitionEnd(() => {
        hidePortal(true) // done hiding, now destroy
        animating.value = false
        emit('hide', evt)
      })
    }

    function handleRouteChange() {
      clearRefocusTarget()
    }

    function focus(selector) {
      addFocusFn(() => {
        let node = innerRef.value

        // the ref can hold a non-Element stub in non-browser test environments
        if (node === null || node.contains === void 0) return

        if (selector !== void 0) {
          const target = node.querySelector(selector)
          if (target !== null) {
            target.focus({ preventScroll: true })
            return
          }
        }

        if (!node.contains(document.activeElement)) {
          node =
            node.querySelector(
              '[autofocus][tabindex], [data-autofocus][tabindex]'
            ) ||
            node.querySelector(
              '[autofocus] [tabindex], [data-autofocus] [tabindex]'
            ) ||
            node.querySelector('[autofocus], [data-autofocus]') ||
            node

          node.focus({ preventScroll: true })
        }
      })
    }

    function shake(focusTarget) {
      if (focusTarget && typeof focusTarget.focus === 'function') {
        focusTarget.focus({ preventScroll: true })
      } else {
        focus()
      }

      emit('shake')

      const node = innerRef.value

      if (node !== null) {
        node.classList.remove('q-animate--scale')
        node.classList.add('q-animate--scale')
        if (shakeTimeout !== null) clearTimeout(shakeTimeout)
        shakeTimeout = setTimeout(() => {
          shakeTimeout = null
          if (innerRef.value !== null) {
            node.classList.remove('q-animate--scale')
            // some platforms (like desktop Chrome)
            // require calling focus() again
            focus()
          }
        }, 170)
      }
    }

    function onEscapeKey(evt) {
      if (!props.seamless) {
        if (props.persistent || props.noEscDismiss) {
          if (!props.maximized && !props.noShake) shake()
        } else {
          emit('escapeKey')
          hide(evt)
        }
      }
    }

    function cleanup(hiding) {
      if (shakeTimeout !== null) {
        clearTimeout(shakeTimeout)
        shakeTimeout = null
      }

      if (hiding || showing.value) {
        updateMaximized(false)

        if (viewportTracked) trackViewport(false)

        if (!props.seamless) {
          preventBodyScroll(false)
          removeFocusout(onFocusChange)
          removeEscapeKey(onEscapeKey)
        }
      }

      if (!hiding) {
        clearRefocusTarget()
      }
    }

    function updateMaximized(active) {
      if (active) {
        if (!isMaximized) {
          if (maximizedModals < 1) {
            document.body.classList.add('q-body--dialog')
          }
          maximizedModals++

          isMaximized = true
        }
      } else if (isMaximized) {
        if (maximizedModals < 2) {
          document.body.classList.remove('q-body--dialog')
        }

        maximizedModals--
        isMaximized = false
      }
    }

    function onAutoClose(e) {
      if (!avoidAutoClose) {
        hide(e)
        emit('click', e)
      }
    }

    function onBackdropPress(e) {
      // only the primary button dismisses (matching the click event
      // this used to rely on); a tap's compat mousedown reports button 0
      if (e.button !== 0) return

      if (!props.persistent && !props.noBackdropDismiss) {
        hide(e)
      } else if (!props.noShake) {
        shake()
      }
    }

    function onFocusChange(evt) {
      // the focus is not in a vue child component;
      // while opening, the autofocus has not landed yet. A hiding dialog
      // never gets here: handleHide removes this handler synchronously
      if (
        !props.allowFocusOutside &&
        !portalIsOpening() &&
        !childHasFocus(innerRef.value, evt.target) &&
        !focusIsInDetachedFullscreen(innerRef.value, evt.target)
      ) {
        focus('[tabindex]:not([tabindex="-1"])')
      }
    }

    Object.assign(vm.proxy, {
      // expose public methods
      focus,
      shake,

      // private but needed by QSelect
      __updateRefocusTarget: setRefocusTarget,

      // private but needed by usePortalRefocus
      __adoptRefocusTarget: adoptRefocusTarget,

      // private but needed by usePortal: while aria-modal is set,
      // assistive tech ignores content outside this element, so menu
      // portals anchored inside the dialog must render within it
      __getAriaModalEl: () => (useBackdrop.value ? rootElRef.value : null)
    })

    onBeforeUnmount(cleanup)

    function renderPortalContent() {
      return h(
        'div',
        {
          ref: rootElRef,
          role: 'dialog',
          'aria-modal': useBackdrop.value ? 'true' : 'false',
          ...attrs,
          // render-path merge: attrs is not reactive, so a computed
          // must not cache attrs.class (dynamic changes would go stale)
          class: [rootClasses.value, attrs.class]
        },
        [
          h(
            Transition,
            {
              name: 'q-transition--fade',
              appear: true
            },
            () =>
              useBackdrop.value
                ? h('div', {
                    class: 'q-dialog__backdrop fixed-full',
                    style: backdropStyle.value,
                    'aria-hidden': 'true',
                    onMousedown: onBackdropPress
                  })
                : null
          ),

          h(Transition, transitionProps(), () =>
            showing.value
              ? h(
                  'div',
                  {
                    ref: innerRef,
                    class: classes.value,
                    style: getInnerStyle(),
                    tabindex: -1,
                    ...onEvents.value
                  },
                  hSlot(slots.default)
                )
              : null
          )
        ]
      )
    }

    return renderPortal
  }
})
