import {
  Fragment,
  computed,
  getCurrentInstance,
  h,
  shallowRef,
  watch
} from 'vue'

import QTh from './QTh.js'

import QSeparator from '../separator/QSeparator.js'
import QIcon from '../icon/QIcon.js'
import QVirtualScroll from '../virtual-scroll/QVirtualScroll.js'
import QSelect from '../select/QSelect.js'
import QLinearProgress from '../linear-progress/QLinearProgress.js'
import QCheckbox from '../checkbox/QCheckbox.js'
import QBtn from '../btn/QBtn.js'

import getTableMiddle from './get-table-middle.js'

import useQuasar from '../../composables/use-quasar/use-quasar.js'
import useDark, {
  useDarkProps
} from '../../composables/private.use-dark/use-dark.js'
import { commonVirtScrollPropsList } from '../virtual-scroll/use-virtual-scroll.js'
import useInternalFullscreen, {
  useFullscreenEmits,
  useFullscreenProps
} from '../../composables/private.use-internal-fullscreen/use-internal-fullscreen.js'

import { useTableSort, useTableSortProps } from './table-sort.js'
import { useTableFilter, useTableFilterProps } from './table-filter.js'
import {
  useTablePagination,
  useTablePaginationProps,
  useTablePaginationState
} from './table-pagination.js'
import {
  useTableRowSelection,
  useTableRowSelectionEmits,
  useTableRowSelectionProps
} from './table-row-selection.js'
import {
  useTableRowExpand,
  useTableRowExpandEmits,
  useTableRowExpandProps
} from './table-row-expand.js'
import {
  useTableColumnSelection,
  useTableColumnSelectionProps
} from './table-column-selection.js'

import {
  injectMultipleProps,
  injectScopeProps,
  scopeOwnerKey
} from '../../utils/private.inject-obj-prop/inject-obj-prop.js'
import { createComponent } from '../../utils/private.create/create.js'

const bottomClass = 'q-table__bottom row items-center'

const virtScrollPassthroughProps = {}
commonVirtScrollPropsList.forEach(p => {
  virtScrollPassthroughProps[p] = {}
})

function getCellValue(col, row) {
  const val = typeof col.field === 'function' ? col.field(row) : row[col.field]
  return col.format !== void 0 ? col.format(val, row) : val
}

// slot scope accessors, shared by all QTable instances
// (see injectScopeProps() for the reason)

const expandDescriptor = {
  enumerable: true,
  get() {
    return this[scopeOwnerKey].isRowExpanded(this.key)
  },
  set(adding) {
    this[scopeOwnerKey].updateExpanded(this.key, adding)
  }
}

const bodyScopeDescriptors = { expand: expandDescriptor }

const bodySelectionScopeDescriptors = {
  selected: {
    enumerable: true,
    get() {
      return this[scopeOwnerKey].isRowSelected(this.key)
    },
    set(adding, evt) {
      this[scopeOwnerKey].updateSelection([this.key], [this.row], adding, evt)
    }
  },
  expand: expandDescriptor
}

const headerSelectionScopeDescriptors = {
  selected: {
    enumerable: true,
    get() {
      return this[scopeOwnerKey].headerSelectedValue.value
    },
    set(val) {
      this[scopeOwnerKey].onMultipleSelectionSet(val)
    }
  }
}

const bodyCellValueDescriptor = {
  enumerable: true,
  get() {
    return getCellValue(this.col, this.row)
  }
}

// owner: the body scope that the col belongs to
const bodyColScopeDescriptors = {
  value: {
    enumerable: true,
    get() {
      return getCellValue(this, this[scopeOwnerKey].row)
    }
  }
}

export default /*#__PURE__*/ createComponent({
  name: 'QTable',

  props: {
    rows: {
      type: Array,
      required: true
    },
    rowKey: {
      type: [String, Function],
      default: 'id'
    },

    columns: Array,
    loading: Boolean,

    iconFirstPage: String,
    iconPrevPage: String,
    iconNextPage: String,
    iconLastPage: String,

    title: String,

    hideHeader: Boolean,

    grid: Boolean,
    gridHeader: Boolean,

    dense: Boolean,
    flat: Boolean,
    bordered: Boolean,
    square: Boolean,
    separator: {
      type: String,
      default: 'horizontal',
      validator: v => ['horizontal', 'vertical', 'cell', 'none'].includes(v)
    },
    wrapCells: Boolean,

    virtualScroll: Boolean,
    virtualScrollTarget: {},
    ...virtScrollPassthroughProps,

    noDataLabel: String,
    noResultsLabel: String,
    loadingLabel: String,
    selectedRowsLabel: Function,
    rowsPerPageLabel: String,
    paginationLabel: Function,

    color: {
      type: String,
      default: 'grey-8'
    },

    titleClass: [String, Array, Object],
    tableStyle: [String, Array, Object],
    tableClass: [String, Array, Object],
    tableHeaderStyle: [String, Array, Object],
    tableHeaderClass: [String, Array, Object],
    tableRowStyleFn: Function,
    tableRowClassFn: Function,
    cardContainerClass: [String, Array, Object],
    cardContainerStyle: [String, Array, Object],
    cardStyle: [String, Array, Object],
    cardClass: [String, Array, Object],
    cardStyleFn: Function,
    cardClassFn: Function,

    hideBottom: Boolean,
    hideSelectedBanner: Boolean,
    hideNoData: Boolean,
    hidePagination: Boolean,

    onRowClick: Function,
    onRowDblclick: Function,
    onRowContextmenu: Function,

    ...useDarkProps,
    ...useFullscreenProps,

    ...useTableColumnSelectionProps,
    ...useTableFilterProps,
    ...useTablePaginationProps,
    ...useTableRowExpandProps,
    ...useTableRowSelectionProps,
    ...useTableSortProps
  },

  emits: [
    'request',
    'virtualScroll',
    ...useFullscreenEmits,
    ...useTableRowExpandEmits,
    ...useTableRowSelectionEmits
  ],

  setup(props, { slots, emit }) {
    const vm = getCurrentInstance()
    const $q = useQuasar()

    const isDark = useDark(props, $q)
    const { inFullscreen, toggleFullscreen } = useInternalFullscreen()

    const getRowKey = computed(() =>
      typeof props.rowKey === 'function'
        ? props.rowKey
        : row => row[props.rowKey]
    )

    const rootRef = shallowRef(null)
    const virtScrollRef = shallowRef(null)
    const hasVirtScroll = computed(() => !props.grid && props.virtualScroll)

    const cardDefaultClass = computed(
      () =>
        ' q-table__card' +
        (isDark() ? ' q-table__card--dark q-dark' : '') +
        (props.square ? ' q-table--square' : '') +
        (props.flat ? ' q-table--flat' : '') +
        (props.bordered ? ' q-table--bordered' : '')
    )

    const containerClass = computed(
      () =>
        `q-table__container q-table--${props.separator}-separator column no-wrap` +
        (props.grid ? ' q-table--grid' : cardDefaultClass.value) +
        (isDark() ? ' q-table--dark' : '') +
        (props.dense ? ' q-table--dense' : '') +
        (props.wrapCells ? '' : ' q-table--no-wrap') +
        (inFullscreen.value ? ' fullscreen scroll' : '')
    )

    const rootContainerClass = computed(
      () => containerClass.value + (props.loading ? ' q-table--loading' : '')
    )

    watch(
      [
        () => props.tableStyle,
        () => props.tableClass,
        () => props.tableHeaderStyle,
        () => props.tableHeaderClass,
        containerClass
      ],
      () => {
        if (hasVirtScroll.value) virtScrollRef.value?.reset()
      },
      { deep: true }
    )

    const {
      computedPagination,
      isServerSide,

      requestServerInteraction,
      setPagination
    } = useTablePaginationState(vm, getCellValue)

    const { computedFilterMethod } = useTableFilter(props, setPagination)
    const { isRowExpanded, setExpanded, updateExpanded } = useTableRowExpand(
      props,
      emit
    )

    const filteredSortedRows = computed(() => {
      let rows = props.rows

      if (isServerSide.value || rows.length === 0) {
        return rows
      }

      const { sortBy, descending } = computedPagination.value

      if (props.filter) {
        rows = computedFilterMethod.value(
          rows,
          props.filter,
          computedCols.value,
          getCellValue
        )
      }

      if (columnToSort.value !== null) {
        rows = computedSortMethod.value(
          props.rows === rows ? [...rows] : rows,
          sortBy,
          descending
        )
      }

      return rows
    })

    const filteredSortedRowsNumber = computed(
      () => filteredSortedRows.value.length
    )

    const computedRows = computed(() => {
      let rows = filteredSortedRows.value

      if (isServerSide.value) return rows

      const { rowsPerPage } = computedPagination.value

      if (rowsPerPage !== 0) {
        if (firstRowIndex.value === 0 && props.rows !== rows) {
          if (rows.length > lastRowIndex.value) {
            rows = rows.slice(0, lastRowIndex.value)
          }
        } else {
          rows = rows.slice(firstRowIndex.value, lastRowIndex.value)
        }
      }

      return rows
    })

    const {
      hasSelectionMode,
      singleSelection,
      multipleSelection,
      allRowsSelected,
      someRowsSelected,
      rowsSelectedNumber,

      isRowSelected,
      clearSelection,
      updateSelection
    } = useTableRowSelection(props, emit, computedRows, getRowKey)

    const { colList, computedCols, computedColsMap, computedColspan } =
      useTableColumnSelection(props, computedPagination, hasSelectionMode)

    const { columnToSort, computedSortMethod, sort } = useTableSort(
      props,
      computedPagination,
      colList,
      setPagination
    )

    const {
      firstRowIndex,
      lastRowIndex,
      isFirstPage,
      isLastPage,
      pagesNumber,
      computedRowsPerPageOptions,
      computedRowsNumber,

      firstPage,
      prevPage,
      nextPage,
      lastPage
    } = useTablePagination(
      vm,
      computedPagination,
      isServerSide,
      setPagination,
      filteredSortedRowsNumber
    )

    const nothingToDisplay = computed(() => computedRows.value.length === 0)

    const virtProps = computed(() => {
      const acc = {}

      commonVirtScrollPropsList.forEach(p => {
        acc[p] = props[p]
      })

      if (acc.virtualScrollItemSize === void 0) {
        acc.virtualScrollItemSize = props.dense ? 28 : 48
      }

      return acc
    })

    function resetVirtualScroll() {
      if (hasVirtScroll.value) virtScrollRef.value.reset()
    }

    function getBody() {
      if (props.grid) return getGridBody()

      const header = props.hideHeader ? null : getTHead

      if (hasVirtScroll.value) {
        const topRow = slots['top-row']
        const bottomRow = slots['bottom-row']
        const footer = slots.footer

        const virtSlots = {
          default: slotProps =>
            getTBodyTR(slotProps.item, slots.body, slotProps.index)
        }

        if (topRow !== void 0) {
          const topContent = h('tbody', topRow({ cols: computedCols.value }))
          virtSlots.before =
            header === null ? () => topContent : () => [header(), topContent]
        } else if (header !== null) {
          virtSlots.before = header
        }

        if (bottomRow !== void 0 || footer !== void 0) {
          virtSlots.after = () => {
            const acc = []

            if (bottomRow !== void 0) {
              acc.push(h('tbody', bottomRow({ cols: computedCols.value })))
            }
            if (footer !== void 0) {
              acc.push(h('tfoot', footer({ cols: computedCols.value })))
            }

            return acc
          }
        }

        return h(
          QVirtualScroll,
          {
            ref: virtScrollRef,
            class: props.tableClass,
            style: props.tableStyle,
            ...virtProps.value,
            scrollTarget: props.virtualScrollTarget,
            items: computedRows.value,
            type: '__qtable',
            tableColspan: computedColspan.value,
            onVirtualScroll: onVScroll
          },
          virtSlots
        )
      }

      const child = [getTBody()]

      if (header !== null) {
        child.unshift(header())
      }

      if (slots.footer !== void 0) {
        child.push(h('tfoot', slots.footer({ cols: computedCols.value })))
      }

      return getTableMiddle(
        {
          class: ['q-table__middle scroll', props.tableClass],
          // horizontally scrollable region: keyboard users need a way in
          // (WCAG 2.1.1)
          tabindex: 0,
          style: props.tableStyle
        },
        child
      )
    }

    function scrollTo(toIndex, edge) {
      if (virtScrollRef.value !== null) {
        virtScrollRef.value.scrollTo(toIndex, edge)
        return
      }

      // sanitize the same way as the virtual scroll branch does
      // (a NaN would make an invalid selector below, which throws)
      toIndex = Math.max(0, Number.parseInt(toIndex, 10) || 0)
      // A slot can contain another table with its own scroll area and rows.
      const scrollTarget = rootRef.value.querySelector(
        ':scope > .q-table__middle.scroll'
      )
      const rowEl = scrollTarget?.querySelector(
        `:scope > table > tbody > tr:nth-of-type(${toIndex + 1})`
      )

      if (rowEl) {
        // the passthrough prop declaration has no default (so that the
        // virtual scroll branch can detect a missing value), hence the fallback
        const offsetTop =
          rowEl.offsetTop - (props.virtualScrollStickySizeStart || 0)
        const direction =
          offsetTop < scrollTarget.scrollTop ? 'decrease' : 'increase'

        scrollTarget.scrollTop = offsetTop

        emit('virtualScroll', {
          index: toIndex,
          from: 0,
          to: computedRows.value.length - 1,
          direction
        })
      }
    }

    function onVScroll(info) {
      emit('virtualScroll', info)
    }

    function getProgress() {
      return [
        h(QLinearProgress, {
          class: 'q-table__linear-progress',
          color: props.color,
          dark: isDark(),
          indeterminate: true,
          trackColor: 'transparent',
          // internal progressbar: the consumer has no way to name it
          'aria-label': $q.lang.table.loading
        })
      ]
    }

    function getTBodyTR(row, bodySlot, pageIndex) {
      const key = getRowKey.value(row),
        selected = isRowSelected(key)

      if (bodySlot !== void 0) {
        const cls = props.tableRowClassFn?.(row)
        return bodySlot(
          getBodyScope({
            key,
            row,
            pageIndex,
            __trStyle: props.tableRowStyleFn?.(row),
            __trClass: (cls ? ` ${cls}` : '') + (selected ? ' selected' : '')
          })
        )
      }

      const bodyCell = slots['body-cell'],
        child = computedCols.value.map(col => {
          const bodyCellCol = slots[`body-cell-${col.name}`],
            slot = bodyCellCol !== void 0 ? bodyCellCol : bodyCell

          // key by column so that cell vnodes produced by different
          // slot templates never get patched against each other
          // (their patchFlags are only valid within their own template)
          return slot !== void 0
            ? h(
                Fragment,
                { key: col.name },
                slot(getBodyCellScope({ key, row, pageIndex, col }))
              )
            : h(
                'td',
                {
                  key: col.name,
                  class: col.__tdClass(row),
                  style: col.__tdStyle(row)
                },
                getCellValue(col, row)
              )
        })

      if (hasSelectionMode.value) {
        const slot = slots['body-selection']
        const content =
          slot !== void 0
            ? slot(getBodyRowScope({ key, row, pageIndex }))
            : [
                h(QCheckbox, {
                  modelValue: selected,
                  color: props.color,
                  dark: isDark(),
                  dense: props.dense,
                  'aria-label': $q.lang.table.selectRow,
                  'onUpdate:modelValue': (adding, evt) => {
                    updateSelection([key], [row], adding, evt)
                  }
                })
              ]

        child.unshift(h('td', { class: 'q-table--col-auto-width' }, content))
      }

      const data = {
        key,
        class: { selected },
        style: props.tableRowStyleFn?.(row)
      }

      if (props.onRowClick !== void 0) {
        data.class['cursor-pointer'] = true
        data.onClick = evt => {
          emit('rowClick', evt, row, pageIndex)
        }
      }

      if (props.onRowDblclick !== void 0) {
        data.class['cursor-pointer'] = true
        data.onDblclick = evt => {
          emit('rowDblclick', evt, row, pageIndex)
        }
      }

      if (props.onRowContextmenu !== void 0) {
        data.class['cursor-pointer'] = true
        data.onContextmenu = evt => {
          emit('rowContextmenu', evt, row, pageIndex)
        }
      }

      const rowCls = props.tableRowClassFn?.(row)
      if (rowCls) {
        data.class[rowCls] = true
      }

      const tr = h('tr', data, child)

      const bodyExpand = slots['body-expand']
      if (bodyExpand === void 0) return tr

      // the slot renders the extra row itself (a QTr with the
      // "expandable" prop); keyed together with its data row so the
      // pair is patched as one
      return h(Fragment, { key }, [
        tr,
        ...bodyExpand(
          getBodyRowScope({
            key,
            row,
            pageIndex,
            __trStyle: data.style,
            __trClass:
              (rowCls ? ` ${rowCls}` : '') + (selected ? ' selected' : '')
          })
        )
      ])
    }

    function getTBody() {
      const body = slots.body,
        topRow = slots['top-row'],
        bottomRow = slots['bottom-row']

      const child = computedRows.value.map((row, pageIndex) =>
        getTBodyTR(row, body, pageIndex)
      )

      // keyed so that when the row list shrinks/grows, the body rows
      // never get patched against these slots' rows (see the body cells)
      return h(
        'tbody',
        [
          topRow !== void 0
            ? h(
                Fragment,
                { key: 'top-row' },
                topRow({ cols: computedCols.value })
              )
            : null,
          ...child,
          bottomRow !== void 0
            ? h(
                Fragment,
                { key: 'bottom-row' },
                bottomRow({ cols: computedCols.value })
              )
            : null
        ].flat()
      )
    }

    function getBodyScope(data) {
      injectBodyCommonScope(data)

      data.cols = data.cols.map(col =>
        injectScopeProps({ ...col }, data, bodyColScopeDescriptors)
      )

      return data
    }

    function getBodyCellScope(data) {
      injectBodyCommonScope(data)
      Object.defineProperty(data, 'value', bodyCellValueDescriptor)
      return data
    }

    function getBodyRowScope(data) {
      injectBodyCommonScope(data)
      return data
    }

    function injectBodyCommonScope(data) {
      Object.assign(data, {
        cols: computedCols.value,
        colsMap: computedColsMap.value,
        sort,
        rowIndex: firstRowIndex.value + data.pageIndex,
        color: props.color,
        dark: isDark(),
        dense: props.dense
      })

      injectScopeProps(
        data,
        scopeOwner,
        hasSelectionMode.value
          ? bodySelectionScopeDescriptors
          : bodyScopeDescriptors
      )
    }

    const marginalsScope = computed(() => ({
      pagination: computedPagination.value,
      pagesNumber: pagesNumber.value,
      isFirstPage: isFirstPage.value,
      isLastPage: isLastPage.value,
      firstPage,
      prevPage,
      nextPage,
      lastPage,

      inFullscreen: inFullscreen.value,
      toggleFullscreen
    }))

    function getTopDiv() {
      const top = slots.top,
        topLeft = slots['top-left'],
        topRight = slots['top-right'],
        topSelection = slots['top-selection'],
        hasSelection =
          hasSelectionMode.value &&
          topSelection !== void 0 &&
          rowsSelectedNumber.value > 0,
        topClass = 'q-table__top relative-position row items-center'

      if (top !== void 0) {
        return h('div', { class: topClass }, [top(marginalsScope.value)])
      }

      let child

      if (hasSelection) {
        // keyed so that toggling the selection cannot patch this slot's
        // content against the top-left/title controls (see the body cells)
        child = [
          h(
            Fragment,
            { key: 'top-selection' },
            topSelection(marginalsScope.value)
          )
        ]
      } else {
        child = []

        if (topLeft !== void 0) {
          child.push(
            h('div', { class: 'q-table__control' }, [
              topLeft(marginalsScope.value)
            ])
          )
        } else if (props.title) {
          child.push(
            h('div', { class: 'q-table__control' }, [
              h(
                'div',
                {
                  class: ['q-table__title', props.titleClass]
                },
                props.title
              )
            ])
          )
        }
      }

      if (topRight !== void 0) {
        child.push(
          h('div', { class: 'q-table__separator col' }),
          h('div', { class: 'q-table__control' }, [
            topRight(marginalsScope.value)
          ])
        )
      }

      if (child.length === 0) return
      return h('div', { class: topClass }, child)
    }

    const headerSelectedValue = computed(() =>
      someRowsSelected.value ? null : allRowsSelected.value
    )

    // what the (shared) slot scope accessors need from this instance
    const scopeOwner = {
      isRowExpanded,
      updateExpanded,
      isRowSelected,
      updateSelection,
      headerSelectedValue,
      onMultipleSelectionSet
    }

    function getTHead() {
      const child = getTHeadTR()

      if (props.loading && slots.loading === void 0) {
        child.push(
          h('tr', { class: 'q-table__progress' }, [
            h(
              'th',
              {
                class: 'relative-position',
                colspan: computedColspan.value
              },
              getProgress()
            )
          ])
        )
      }

      return h('thead', child)
    }

    function getTHeadTR() {
      const header = slots.header,
        headerCell = slots['header-cell']

      if (header !== void 0) {
        return [header(getHeaderScope({ header: true }))].flat()
      }

      const child = computedCols.value.map(col => {
        const headerCellCol = slots[`header-cell-${col.name}`],
          slot = headerCellCol !== void 0 ? headerCellCol : headerCell,
          slotProps = getHeaderScope({ col })

        // keyed for the same reason as the body cells
        return slot !== void 0
          ? h(Fragment, { key: col.name }, slot(slotProps))
          : h(
              QTh,
              {
                key: col.name,
                props: slotProps
              },
              () => col.label
            )
      })

      if (singleSelection.value && !props.grid) {
        child.unshift(h('th', { class: 'q-table--col-auto-width' }, ' '))
      } else if (multipleSelection.value) {
        const slot = slots['header-selection']
        const content =
          slot !== void 0
            ? slot(getHeaderScope({}))
            : [
                h(QCheckbox, {
                  color: props.color,
                  modelValue: headerSelectedValue.value,
                  dark: isDark(),
                  dense: props.dense,
                  'aria-label': $q.lang.table.selectAllRows,
                  'onUpdate:modelValue': onMultipleSelectionSet
                })
              ]

        child.unshift(
          h(
            'th',
            {
              class: 'q-table--col-auto-width',
              // the cell holds only a checkbox, so it has no text of its own
              'aria-label': $q.lang.table.selectAllRows
            },
            content
          )
        )
      }

      return [
        h(
          'tr',
          {
            class: props.tableHeaderClass,
            style: props.tableHeaderStyle
          },
          child
        )
      ]
    }

    function getHeaderScope(data) {
      Object.assign(data, {
        cols: computedCols.value,
        sort,
        colsMap: computedColsMap.value,
        color: props.color,
        dark: isDark(),
        dense: props.dense
      })

      if (multipleSelection.value) {
        injectScopeProps(data, scopeOwner, headerSelectionScopeDescriptors)
      }

      return data
    }

    function onMultipleSelectionSet(val) {
      if (someRowsSelected.value) val = false

      updateSelection(
        computedRows.value.map(getRowKey.value),
        computedRows.value,
        val
      )
    }

    const navIcon = computed(() => {
      const ico = [
        props.iconFirstPage || $q.iconSet.table.firstPage,
        props.iconPrevPage || $q.iconSet.table.prevPage,
        props.iconNextPage || $q.iconSet.table.nextPage,
        props.iconLastPage || $q.iconSet.table.lastPage
      ]
      return $q.lang.rtl ? ico.reverse() : ico
    })

    function getBottomDiv() {
      if (props.hideBottom) return

      if (nothingToDisplay.value) {
        if (props.hideNoData) return

        const message = props.loading
          ? props.loadingLabel || $q.lang.table.loading
          : props.filter
            ? props.noResultsLabel || $q.lang.table.noResults
            : props.noDataLabel || $q.lang.table.noData

        const noData = slots['no-data']
        // keyed so that a filter/rows change cannot patch this slot's
        // content against the bottom slot's (see the body cells)
        const children =
          noData !== void 0
            ? [
                h(
                  Fragment,
                  { key: 'no-data' },
                  noData({
                    message,
                    icon: $q.iconSet.table.warning,
                    filter: props.filter
                  })
                )
              ]
            : [
                h(QIcon, {
                  class: 'q-table__bottom-nodata-icon',
                  name: $q.iconSet.table.warning
                }),
                message
              ]

        return h(
          'div',
          { class: bottomClass + ' q-table__bottom--nodata' },
          children
        )
      }

      const bottom = slots.bottom

      if (bottom !== void 0) {
        return h('div', { class: bottomClass }, [
          h(Fragment, { key: 'bottom' }, bottom(marginalsScope.value))
        ])
      }

      const child =
        !props.hideSelectedBanner &&
        hasSelectionMode.value &&
        rowsSelectedNumber.value > 0
          ? [
              h('div', { class: 'q-table__control' }, [
                h('div', [
                  (props.selectedRowsLabel || $q.lang.table.selectedRecords)(
                    rowsSelectedNumber.value
                  )
                ])
              ])
            ]
          : []

      if (!props.hidePagination) {
        return h(
          'div',
          {
            class: bottomClass + ' justify-end'
          },
          getPaginationDiv(child)
        )
      }

      if (child.length !== 0) {
        return h('div', { class: bottomClass }, child)
      }
    }

    function onPagSelection(pag) {
      setPagination({
        page: 1,
        rowsPerPage: pag.value
      })
    }

    function getPaginationDiv(child) {
      let control
      const { rowsPerPage } = computedPagination.value,
        paginationLabel = props.paginationLabel || $q.lang.table.pagination,
        paginationSlot = slots.pagination,
        hasOpts = props.rowsPerPageOptions.length > 1

      child.push(h('div', { class: 'q-table__separator col' }))

      if (hasOpts) {
        const recordsPerPageLabel =
          props.rowsPerPageLabel || $q.lang.table.recordsPerPage

        child.push(
          h('div', { class: 'q-table__control' }, [
            h('span', { class: 'q-table__bottom-item' }, [recordsPerPageLabel]),
            h(QSelect, {
              class: 'q-table__select inline q-table__bottom-item',
              color: props.color,
              modelValue: rowsPerPage,
              'aria-label': recordsPerPageLabel,
              options: computedRowsPerPageOptions.value,
              displayValue:
                rowsPerPage === 0 ? $q.lang.table.allRows : rowsPerPage,
              dark: isDark(),
              borderless: true,
              dense: true,
              optionsDense: true,
              optionsCover: true,
              'onUpdate:modelValue': onPagSelection
            })
          ])
        )
      }

      if (paginationSlot !== void 0) {
        control = paginationSlot(marginalsScope.value)
      } else {
        control = [
          h(
            'span',
            rowsPerPage !== 0 ? { class: 'q-table__bottom-item' } : {},
            [
              rowsPerPage
                ? paginationLabel(
                    firstRowIndex.value + 1,
                    Math.min(lastRowIndex.value, computedRowsNumber.value),
                    computedRowsNumber.value
                  )
                : paginationLabel(
                    1,
                    filteredSortedRowsNumber.value,
                    computedRowsNumber.value
                  )
            ]
          )
        ]

        if (rowsPerPage !== 0 && pagesNumber.value > 1) {
          const btnProps = {
            color: props.color,
            round: true,
            dense: true,
            flat: true
          }

          if (props.dense) {
            btnProps.size = 'sm'
          }

          if (pagesNumber.value > 2) {
            control.push(
              h(QBtn, {
                key: 'pgFirst',
                ...btnProps,
                icon: navIcon.value[0],
                disable: isFirstPage.value,
                'aria-label': $q.lang.pagination.first,
                onClick: firstPage
              })
            )
          }

          control.push(
            h(QBtn, {
              key: 'pgPrev',
              ...btnProps,
              icon: navIcon.value[1],
              disable: isFirstPage.value,
              'aria-label': $q.lang.pagination.prev,
              onClick: prevPage
            }),

            h(QBtn, {
              key: 'pgNext',
              ...btnProps,
              icon: navIcon.value[2],
              disable: isLastPage.value,
              'aria-label': $q.lang.pagination.next,
              onClick: nextPage
            })
          )

          if (pagesNumber.value > 2) {
            control.push(
              h(QBtn, {
                key: 'pgLast',
                ...btnProps,
                icon: navIcon.value[3],
                disable: isLastPage.value,
                'aria-label': $q.lang.pagination.last,
                onClick: lastPage
              })
            )
          }
        }
      }

      child.push(h('div', { class: 'q-table__control' }, control))

      return child
    }

    function getGridHeader() {
      const child = props.gridHeader
        ? [h('table', { class: 'q-table' }, [getTHead(h)])]
        : props.loading && slots.loading === void 0
          ? getProgress(h)
          : void 0

      return h('div', { class: 'q-table__middle' }, child)
    }

    function getGridBody() {
      const item =
        slots.item !== void 0
          ? slots.item
          : scope => {
              const child = scope.cols.map(col =>
                h('div', { class: 'q-table__grid-item-row' }, [
                  h('div', { class: 'q-table__grid-item-title' }, [col.label]),
                  h('div', { class: 'q-table__grid-item-value' }, [col.value])
                ])
              )

              if (hasSelectionMode.value) {
                const slot = slots['body-selection']
                const content =
                  slot !== void 0
                    ? slot(scope)
                    : [
                        h(QCheckbox, {
                          modelValue: scope.selected,
                          color: props.color,
                          dark: isDark(),
                          dense: props.dense,
                          'aria-label': $q.lang.table.selectRow,
                          'onUpdate:modelValue': (adding, evt) => {
                            updateSelection(
                              [scope.key],
                              [scope.row],
                              adding,
                              evt
                            )
                          }
                        })
                      ]

                child.unshift(
                  h('div', { class: 'q-table__grid-item-row' }, content),
                  h(QSeparator, { dark: isDark() })
                )
              }

              const data = {
                class: [
                  'q-table__grid-item-card' + cardDefaultClass.value,
                  props.cardClass
                ],
                style: props.cardStyle
              }

              if (props.cardStyleFn !== void 0) {
                data.style = [data.style, props.cardStyleFn(scope.row)]
              }

              if (props.cardClassFn !== void 0) {
                const cls = props.cardClassFn(scope.row)
                if (cls) {
                  data.class[0] += ` ${cls}`
                }
              }

              if (
                props.onRowClick !== void 0 ||
                props.onRowDblclick !== void 0 ||
                props.onRowContextmenu !== void 0
              ) {
                data.class[0] += ' cursor-pointer'

                if (props.onRowClick !== void 0) {
                  data.onClick = evt => {
                    emit('rowClick', evt, scope.row, scope.pageIndex)
                  }
                }

                if (props.onRowDblclick !== void 0) {
                  data.onDblclick = evt => {
                    emit('rowDblclick', evt, scope.row, scope.pageIndex)
                  }
                }

                if (props.onRowContextmenu !== void 0) {
                  data.onContextmenu = evt => {
                    emit('rowContextmenu', evt, scope.row, scope.pageIndex)
                  }
                }
              }

              return h(
                'div',
                {
                  class:
                    'q-table__grid-item col-xs-12 col-sm-6 col-md-4 col-lg-3' +
                    (scope.selected ? ' q-table__grid-item--selected' : '')
                },
                [h('div', data, child)]
              )
            }

      return h(
        'div',
        {
          class: ['q-table__grid-content row', props.cardContainerClass],
          style: props.cardContainerStyle
        },
        computedRows.value.flatMap((row, pageIndex) =>
          item(
            getBodyScope({
              key: getRowKey.value(row),
              row,
              pageIndex
            })
          )
        )
      )
    }

    // expose public methods and needed computed props
    Object.assign(vm.proxy, {
      requestServerInteraction,
      setPagination,
      firstPage,
      prevPage,
      nextPage,
      lastPage,
      isRowSelected,
      clearSelection,
      isRowExpanded,
      setExpanded,
      sort,
      resetVirtualScroll,
      scrollTo,
      getCellValue: (colName, row) => {
        const col = computedColsMap.value[colName]
        if (col !== void 0) {
          return getCellValue(col, row)
        }
      }
    })

    injectMultipleProps(vm.proxy, {
      filteredSortedRows: () => filteredSortedRows.value,
      computedRows: () => computedRows.value,
      computedRowsNumber: () => computedRowsNumber.value
    })

    return () => {
      const child = [getTopDiv()]
      const data = { ref: rootRef, class: rootContainerClass.value }

      if (props.grid) {
        child.push(getGridHeader())
      } else {
        Object.assign(data, {
          class: [data.class, props.cardClass],
          style: props.cardStyle
        })
      }

      child.push(getBody(), getBottomDiv())

      if (props.loading && slots.loading !== void 0) {
        child.push(slots.loading())
      }

      return h('div', data, child)
    }
  }
})
