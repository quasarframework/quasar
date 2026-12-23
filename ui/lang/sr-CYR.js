function plurals(n, opts) {
  return opts[
    n % 10 === 1 && n % 100 !== 11
      ? 0
      : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)
        ? 1
        : 2
  ]
}

export default {
  isoName: 'sr-Cyrl',
  nativeName: 'српски језик',
  label: {
    clear: 'Обриши',
    ok: 'У реду',
    cancel: 'Одустани',
    close: 'Затвори',
    set: 'Постави',
    select: 'Изабери',
    reset: 'Поништи',
    remove: 'Уклони',
    update: 'Ажурирај',
    create: 'Додај',
    search: 'Тражи',
    filter: 'Филтер',
    refresh: 'Освежи',
    minimum: 'Минимум',
    maximum: 'Максимум',
    range: 'Опсег',
    noValue: 'Без вредности',
    resize: 'Промени величину',
    expand: label => (label ? `Прошири "${label}"` : 'Проширити'),
    collapse: label => (label ? `Скупи "${label}"` : 'Скупити')
  },
  date: {
    days: 'Недеља_Понедељак_Уторак_Среда_Четвртак_Петак_Субота'.split('_'),
    daysShort: 'Нед_Пон_Уто_Сре_Чет_Пет_Суб'.split('_'),
    months:
      'Јануар_Фебруар_Март_Април_Мај_Јун_Јул_Август_Септембар_Октобар_Новембар_Децембар'.split(
        '_'
      ),
    monthsShort: 'Јан_Феб_Мар_Апр_Мај_Јун_Јул_Авг_Сеп_Окт_Нов_Дец'.split('_'),
    firstDayOfWeek: 1, // 0-6, 0 - Sunday, 1 Monday, ...
    format24h: true,
    pluralDay: 'дана',
    prevMonth: 'Претходни месец',
    nextMonth: 'Следећег месеца',
    prevYear: 'Претходне године',
    nextYear: 'Следеће године',
    today: 'данас',
    prevRangeYears: range => `Претходних ${range} година`,
    nextRangeYears: range => `Следећих ${range} година`,
    hour: 'Сат',
    minute: 'Минут',
    second: 'Секунда',
    now: 'Тренутно време'
  },
  table: {
    noData: 'Нема података',
    noResults: 'Нема одговарајућих записа',
    loading: 'Учитавање...',
    selectedRecords: rows =>
      rows > 0
        ? rows +
          ' ' +
          plurals(rows, ['изабрани ред', 'изабрана реда', 'изабраних редова']) +
          '.'
        : 'Нема изабраних редова.',
    recordsPerPage: 'Редова по страници:',
    allRows: 'Све',
    pagination: (start, end, total) => start + '-' + end + ' од ' + total,
    columns: 'Колоне',
    selectAllRows: 'Изабери све редове',
    selectRow: 'Изабери ред'
  },
  pagination: {
    label: 'Пагинација',
    first: 'Прва страница',
    prev: 'Претходна страница',
    next: 'Следећа страница',
    last: 'Последња страна'
  },
  carousel: {
    prevSlide: 'Претходни слајд',
    nextSlide: 'Следећи слајд'
  },
  colorPicker: {
    spectrum: 'Спектар',
    tune: 'Подешавање',
    palette: 'Палета',
    value: 'Вредност боје',
    hue: 'Нијанса',
    alpha: 'Непрозирност',
    saturation: 'Засићеност',
    brightness: 'Осветљеност'
  },
  uploader: {
    addFiles: 'Изабери датотеке',
    upload: 'Отпреми датотеке',
    abort: 'Прекини отпремање',
    removeQueued: 'Уклони датотеке на чекању',
    removeUploaded: 'Уклони отпремљене датотеке',
    removeFile: 'Уклони датотеку'
  },
  editor: {
    toolbar: 'Трака са алаткама уређивача',
    url: 'УРЛ',
    bold: 'Подебљано',
    italic: 'Накошено',
    strikethrough: 'Прецртано',
    underline: 'Подцртано',
    unorderedList: 'Означена листа',
    orderedList: 'Нумерисана листа',
    subscript: 'Подписано',
    superscript: 'Натписано',
    hyperlink: 'Хиперлинк',
    toggleFullscreen: 'Цео екран',
    quote: 'Цитат',
    left: 'Поравнати улево',
    center: 'Центрирати',
    right: 'Поравнати удесно',
    justify: 'Поравнати обострано',
    print: 'Штампа',
    outdent: 'Смањити увеличање',
    indent: 'Повећати увеличање',
    removeFormat: 'Уклонити форматирање',
    formatting: 'Форматирати',
    fontSize: 'Величина слова',
    align: 'Поравнати',
    hr: 'Убацити хоризонталну линију',
    undo: 'Поништити',
    redo: 'Вратити',
    heading1: 'Наслов 1',
    heading2: 'Наслов 2',
    heading3: 'Наслов 3',
    heading4: 'Наслов 4',
    heading5: 'Наслов 5',
    heading6: 'Наслов 6',
    paragraph: 'Параграф',
    code: 'Код',
    size1: 'Најмање',
    size2: 'Мање',
    size3: 'Нормално',
    size4: 'Средње велико',
    size5: 'Велико',
    size6: 'Веће',
    size7: 'Највеће',
    defaultFont: 'Подразумевани фонт',
    viewSource: 'Погледај извор'
  },
  tree: {
    noNodes: 'Нема ни једног чвора',
    noResults: 'Нема одговарајућих чворова'
  }
}
