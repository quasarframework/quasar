function plurals(n, opts) {
  return opts[
    n === 1
      ? 0
      : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)
        ? 1
        : 2
  ]
}

export default {
  isoName: 'pl',
  nativeName: 'Polski',
  label: {
    clear: 'Wyczyść',
    ok: 'OK',
    cancel: 'Anuluj',
    close: 'Zamknij',
    set: 'Ustaw',
    select: 'Wybierz',
    reset: 'Zresetuj',
    remove: 'Usuń',
    update: 'Zaktualizuj',
    create: 'Utwórz',
    search: 'Szukaj',
    filter: 'Filtruj',
    refresh: 'Odśwież',
    minimum: 'Minimum',
    maximum: 'Maksimum',
    range: 'Zakres',
    noValue: 'Brak wartości',
    resize: 'Zmień rozmiar',
    expand: label => (label ? `Rozwiń "${label}"` : 'Rozwiń'),
    collapse: label => (label ? `Zwiń "${label}"` : 'Zwiń')
  },
  date: {
    days: 'Niedziela_Poniedziałek_Wtorek_Środa_Czwartek_Piątek_Sobota'.split(
      '_'
    ),
    daysShort: 'Nd_Pon_Wt_Śr_Czw_Ptk_Sob'.split('_'),
    months:
      'Styczeń_Luty_Marzec_Kwiecień_Maj_Czerwiec_Lipiec_Sierpień_Wrzesień_Październik_Listopad_Grudzień'.split(
        '_'
      ),
    monthsShort: 'Sty_Lut_Mar_Kwi_Maj_Cze_Lip_Sie_Wrz_Paź_Lis_Gru'.split('_'),
    firstDayOfWeek: 1, // 0-6, 0 - Sunday, 1 Monday, ...
    format24h: true,
    pluralDay: 'dni',
    prevMonth: 'Poprzedni miesiąc',
    nextMonth: 'Następny miesiąc',
    prevYear: 'Poprzedni rok',
    nextYear: 'Następny rok',
    today: 'Dzisiaj',
    prevRangeYears: range => `Poprzednie ${range} lat`,
    nextRangeYears: range => `Następne ${range} lat`,
    hour: 'Godzina',
    minute: 'Minuta',
    second: 'Sekunda',
    now: 'Bieżący czas'
  },
  table: {
    noData: 'Brak dostępnych danych',
    noResults: 'Nie znaleziono pasujących wpisów',
    loading: 'Ładowanie...',
    selectedRecords: rows =>
      rows > 0
        ? rows +
          ' ' +
          plurals(rows, [
            'zaznaczony wiersz',
            'zaznaczone wiersze',
            'zaznaczonych wierszy'
          ]) +
          '.'
        : 'Brak zaznaczonych wierszy.',
    recordsPerPage: 'Wierszy na stronę:',
    allRows: 'Wszystkie',
    pagination: (start, end, total) => start + '-' + end + ' z ' + total,
    columns: 'Kolumny',
    selectAllRows: 'Zaznacz wszystkie wiersze',
    selectRow: 'Zaznacz wiersz'
  },
  pagination: {
    label: 'Paginacja',
    first: 'Pierwsza strona',
    prev: 'Poprzednia strona',
    next: 'Następna strona',
    last: 'Ostatnia strona'
  },
  carousel: {
    prevSlide: 'Poprzedni slajd',
    nextSlide: 'Następny slajd'
  },
  colorPicker: {
    spectrum: 'Widmo',
    tune: 'Dostrajanie',
    palette: 'Paleta',
    value: 'Wartość koloru',
    hue: 'Odcień',
    alpha: 'Krycie',
    saturation: 'Nasycenie',
    brightness: 'Jasność'
  },
  uploader: {
    addFiles: 'Wybierz pliki',
    upload: 'Wyślij pliki',
    abort: 'Przerwij wysyłanie',
    removeQueued: 'Usuń pliki z kolejki',
    removeUploaded: 'Usuń wysłane pliki',
    removeFile: 'Usuń plik'
  },
  editor: {
    toolbar: 'Pasek narzędzi edytora',
    url: 'URL',
    bold: 'Pogrubienie',
    italic: 'Kursywa',
    strikethrough: 'Przekreślenie',
    underline: 'Podkreślenie',
    unorderedList: 'Nieuporządkowana lista',
    orderedList: 'Uporządkowana lista',
    subscript: 'Indeks dolny',
    superscript: 'Indeks górny',
    hyperlink: 'Hiperłącze',
    toggleFullscreen: 'Przełącz na tryb pełnoekranowy',
    quote: 'Zacytuj',
    left: 'Wyrównaj do lewej',
    center: 'Wyrównaj do środka',
    right: 'Wyrównaj do prawej',
    justify: 'Wyjustuj',
    print: 'Drukuj',
    outdent: 'Zmniejsz wcięcie',
    indent: 'Zwiększ wcięcie',
    removeFormat: 'Usuń formatowanie',
    formatting: 'Formatowanie',
    fontSize: 'Rozmiar czcionki',
    align: 'Wyrównanie',
    hr: 'Wstaw poziomą linię',
    undo: 'Cofnij',
    redo: 'Przywróć',
    heading1: 'Nagłówek 1',
    heading2: 'Nagłówek 2',
    heading3: 'Nagłówek 3',
    heading4: 'Nagłówek 4',
    heading5: 'Nagłówek 5',
    heading6: 'Nagłówek 6',
    paragraph: 'Paragraf',
    code: 'Kod',
    size1: 'Bardzo mała',
    size2: 'Mała',
    size3: 'Normalna',
    size4: 'Średnio-duża',
    size5: 'Duża',
    size6: 'Bardzo duża',
    size7: 'Maksymalna',
    defaultFont: 'Domyślna czcionka',
    viewSource: 'Pokaż źródło'
  },
  tree: {
    noNodes: 'Brak dostępnych gałęzi',
    noResults: 'Nie znaleziono pasujących gałęzi'
  }
}
