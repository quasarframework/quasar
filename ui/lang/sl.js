function plurals(n, opts) {
  const mod = n % 100
  return opts[mod === 1 ? 0 : mod === 2 ? 1 : mod === 3 || mod === 4 ? 2 : 3]
}

export default {
  isoName: 'sl',
  nativeName: 'Slovenski Jezik',
  label: {
    clear: 'Počisti',
    ok: 'V redu',
    cancel: 'Prekliči',
    close: 'Zapri',
    set: 'Postavi',
    select: 'Izberi',
    reset: 'Obnovi',
    remove: 'Odstrani',
    update: 'Posodobi',
    create: 'Ustvari',
    search: 'Išči',
    filter: 'Filtriraj',
    refresh: 'Ponovno naloži',
    minimum: 'Minimum',
    maximum: 'Maksimum',
    range: 'Razpon',
    noValue: 'Brez vrednosti',
    resize: 'Spremeni velikost',
    expand: label => (label ? `Razširi "${label}"` : 'Razširi'),
    collapse: label => (label ? `Strni "${label}"` : 'Strni')
  },
  date: {
    days: 'Nedelja_Ponedeljek_Torek_Sreda_Četrtek_Petek_Sobota'.split('_'),
    daysShort: 'Ned_Pon_Tor_Sre_Čet_Pet_Sob'.split('_'),
    months:
      'Januar_Februar_Marec_April_Maj_Junij_Julij_Avgust_September_Oktober_November_December'.split(
        '_'
      ),
    monthsShort: 'Jan_Feb_Mar_Apr_Maj_Jun_Jul_Avg_Sep_Okt_Nov_Dec'.split('_'),
    firstDayOfWeek: 1, // 0-6, 0 - Nedelja, 1 Ponedeljek, ...
    format24h: true,
    pluralDay: 'dni',
    prevMonth: 'Prejšnji mesec',
    nextMonth: 'Naslednji mesec',
    prevYear: 'Prejšnje leto',
    nextYear: 'Naslednje leto',
    today: 'Danes',
    prevRangeYears: range => `Prejšnjih ${range} let`,
    nextRangeYears: range => `Naslednjih ${range} let`,
    hour: 'Ura',
    minute: 'Minuta',
    second: 'Sekunda',
    now: 'Trenutni čas'
  },
  table: {
    noData: 'Ni dosegljivih podatkov',
    noResults: 'Ne najdem ustreznic',
    loading: 'Nalagam...',
    selectedRecords: rows =>
      rows > 0
        ? rows +
          ' ' +
          plurals(rows, [
            'izbrana vrstica',
            'izbrani vrstici',
            'izbrane vrstice',
            'izbranih vrstic'
          ]) +
          '.'
        : 'Ni izbranih vrstic.',
    recordsPerPage: 'Vrstic na stran:',
    allRows: 'Vse',
    pagination: (start, end, total) => start + '-' + end + ' od ' + total,
    columns: 'Stolpci',
    selectAllRows: 'Izberi vse vrstice',
    selectRow: 'Izberi vrstico'
  },
  pagination: {
    label: 'Oštevilčenje strani',
    first: 'Prva stran',
    prev: 'Prejšnja stran',
    next: 'Naslednja stran',
    last: 'Zadnja stran'
  },
  carousel: {
    prevSlide: 'Prejšnji diapozitiv',
    nextSlide: 'Naslednji diapozitiv'
  },
  colorPicker: {
    spectrum: 'Spekter',
    tune: 'Uravnavanje',
    palette: 'Paleta',
    value: 'Vrednost barve',
    hue: 'Odtenek',
    alpha: 'Prekrivnost',
    saturation: 'Nasičenost',
    brightness: 'Svetlost'
  },
  uploader: {
    addFiles: 'Izberi datoteke',
    upload: 'Naloži datoteke',
    abort: 'Prekini nalaganje',
    removeQueued: 'Odstrani čakajoče datoteke',
    removeUploaded: 'Odstrani naložene datoteke',
    removeFile: 'Odstrani datoteko'
  },
  editor: {
    toolbar: 'Orodna vrstica urejevalnika',
    url: 'URL',
    bold: 'Krepko',
    italic: 'Ležeče',
    strikethrough: 'Prečrtano',
    underline: 'Podčrtaj',
    unorderedList: 'Neoštevilčen seznam',
    orderedList: 'Oštevilčen seznam',
    subscript: 'Podpisano',
    superscript: 'Nadpisano',
    hyperlink: 'Hiper povezava',
    toggleFullscreen: 'Preklopi celoten zaslon',
    quote: 'Citat',
    left: 'Poravnaj levo',
    center: 'Poravnaj na sredino',
    right: 'Poravnaj desno',
    justify: 'Obojestranska poravnava',
    print: 'Natisni',
    outdent: 'Zmanjšaj zamik',
    indent: 'Povečaj zamik',
    removeFormat: 'Odstrani formatiranje',
    formatting: 'Formatiranje',
    fontSize: 'Velikost pisave',
    align: 'Poravnava',
    hr: 'Vstavi horizontalno pravilo',
    undo: 'Razveljavi',
    redo: 'Uveljavi',
    heading1: 'Naslov 1',
    heading2: 'Naslov 2',
    heading3: 'Naslov 3',
    heading4: 'Naslov 4',
    heading5: 'Naslov 5',
    heading6: 'Naslov 6',
    paragraph: 'Odstavek',
    code: 'Koda',
    size1: 'Najmanjše',
    size2: 'Manjše',
    size3: 'Običajna velikost',
    size4: 'Srednje veliko',
    size5: 'Veliko',
    size6: 'Večje',
    size7: 'Največje',
    defaultFont: 'Privzeta pisava',
    viewSource: 'Prikaži vir'
  },
  tree: {
    noNodes: 'Ni dosegljivih vozlišč',
    noResults: 'Ne najdem ustreznih vozlišč'
  }
}
