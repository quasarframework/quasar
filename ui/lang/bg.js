export default {
  isoName: 'bg',
  nativeName: 'български език',
  label: {
    clear: 'Изчисти',
    ok: 'OK',
    cancel: 'Отказ',
    close: 'Затвори',
    set: 'Задай',
    select: 'Избери',
    reset: 'Отначало',
    remove: 'Изтрий',
    update: 'Обнови',
    create: 'Създай',
    search: 'Търси',
    filter: 'Филтър',
    refresh: 'Презареди',
    minimum: 'Минимум',
    maximum: 'Максимум',
    range: 'Диапазон',
    noValue: 'Няма стойност',
    resize: 'Преоразмеряване',
    expand: label => (label ? `Разширете "${label}"` : 'Разширяване'),
    collapse: label => (label ? `Свиване на "${label}"` : 'Свиване')
  },
  date: {
    days: 'Неделя_Понеделник_Вторник_Сряда_Четвъртък_Петък_Събота'.split('_'),
    daysShort: 'Нд_Пн_Вт_Ср_Чт_Пт_Сб'.split('_'),
    months:
      'Януари_Февруари_Март_Април_Май_Юни_Юли_Август_Септември_Октомври_Ноември_Декември'.split(
        '_'
      ),
    monthsShort: 'Яну_Фев_Мар_Апр_Май_Юни_Юли_Авг_Сеп_Окт_Ное_Дек'.split('_'),
    firstDayOfWeek: 1, // 0-6, 0 - Sunday, 1 Monday, ...
    format24h: true,
    pluralDay: 'дни',
    prevMonth: 'Предишния месец',
    nextMonth: 'Следващия месец',
    prevYear: 'Предходната година',
    nextYear: 'Догодина',
    today: 'Днес',
    prevRangeYears: range => `Предишните ${range} години`,
    nextRangeYears: range => `Следващите ${range} години`,
    hour: 'Час',
    minute: 'Минута',
    second: 'Секунда',
    now: 'Текущо време'
  },
  table: {
    noData: 'Няма данни',
    noResults: 'Нищо не е намерено',
    loading: 'Зареждане...',
    selectedRecords: rows =>
      rows === 1
        ? '1 избран ред.'
        : rows === 0
          ? 'Няма избрани редове.'
          : rows + ' избрани реда.',
    recordsPerPage: 'Редове на страница:',
    allRows: 'Всички',
    pagination: (start, end, total) => start + '-' + end + ' от ' + total,
    columns: 'Колони',
    selectAllRows: 'Избери всички редове',
    selectRow: 'Избери реда'
  },
  pagination: {
    label: 'Странициране',
    first: 'Първа страница',
    prev: 'Предишна страница',
    next: 'Следваща страница',
    last: 'Последна страница'
  },
  carousel: {
    prevSlide: 'Предишен слайд',
    nextSlide: 'Следващ слайд'
  },
  colorPicker: {
    spectrum: 'Спектър',
    tune: 'Настройка',
    palette: 'Палитра',
    value: 'Стойност на цвета',
    hue: 'Нюанс',
    alpha: 'Непрозрачност',
    saturation: 'Наситеност',
    brightness: 'Яркост'
  },
  uploader: {
    addFiles: 'Избери файлове',
    upload: 'Качи файловете',
    abort: 'Прекрати качването',
    removeQueued: 'Премахни чакащите файлове',
    removeUploaded: 'Премахни качените файлове',
    removeFile: 'Премахни файла'
  },
  editor: {
    toolbar: 'Лента с инструменти на редактора',
    url: 'URL',
    bold: 'Удебелен',
    italic: 'Курсив',
    strikethrough: 'Задраскан',
    underline: 'Подчертан',
    unorderedList: 'Неподреден списък',
    orderedList: 'Номериран списък',
    subscript: 'Долен индекс',
    superscript: 'Горен индекс',
    hyperlink: 'Хипер-линк',
    toggleFullscreen: 'На цял екран',
    quote: 'Цитат',
    left: 'Ляво подравняване',
    center: 'Центриране',
    right: 'Дясно подравняване',
    justify: 'Подравняване по ширина',
    print: 'Отпечатване',
    outdent: 'Намали отстъпа',
    indent: 'Увеличи отстъпа',
    removeFormat: 'Без форматиране',
    formatting: 'Форматиране',
    fontSize: 'Размер на шрифта',
    align: 'Подравняване',
    hr: 'Вмъкни хоризонтална линия',
    undo: 'Отмени',
    redo: 'Повтори',
    heading1: 'Заглавие 1',
    heading2: 'Заглавие 2',
    heading3: 'Заглавие 3',
    heading4: 'Заглавие 4',
    heading5: 'Заглавие 5',
    heading6: 'Заглавие 6',
    paragraph: 'Параграф',
    code: 'Програмен код',
    size1: 'Много малък',
    size2: 'Малък',
    size3: 'Нормален',
    size4: 'Среден',
    size5: 'Голям',
    size6: 'Много голям',
    size7: 'Огромен',
    defaultFont: 'Шрифт по подразбиране',
    viewSource: 'Виж HTML кода'
  },
  tree: {
    noNodes: 'Няма повече възли',
    noResults: 'Нищо не е намерено'
  }
}
