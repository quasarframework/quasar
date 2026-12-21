export default {
  isoName: 'ms-MY',
  nativeName: 'Bahasa Melayu (Malaysia)',
  label: {
    clear: 'Semula',
    ok: 'OK',
    cancel: 'Batal',
    close: 'Tutup',
    set: 'Set',
    select: 'Pilih',
    reset: 'Reset',
    remove: 'Keluarkan',
    update: 'Kemaskini',
    create: 'Cipta',
    search: 'Cari',
    filter: 'Saring',
    refresh: 'Muat semula',
    minimum: 'Minimum',
    maximum: 'Maksimum',
    range: 'Julat',
    noValue: 'Tiada nilai',
    resize: 'Ubah saiz',
    expand: label => (label ? `Kembangkan "${label}"` : 'Kembangkan'),
    collapse: label => (label ? `Runtuhkan "${label}"` : 'Runtuhkan')
  },
  date: {
    days: 'Ahad_Isnin_Selasa_Rabu_Khamis_Jumaat_Sabtu'.split('_'),
    daysShort: 'Aha_Isn_Sel_Rab_Kha_Jum_Sab'.split('_'),
    months:
      'Januari_Februari_Mac_April_Mei_Jun_Julai_Ogos_September_Oktober_November_Disember'.split(
        '_'
      ),
    monthsShort: 'Jan_Feb_Mac_Apr_Mei_Jun_Jul_Ogo_Sep_Okt_Nov_Dis'.split('_'),
    headerTitle: date =>
      new Intl.DateTimeFormat('ms-MY', {
        weekday: 'short',
        month: 'short',
        day: 'numeric'
      }).format(date),
    firstDayOfWeek: 1, // 0-6, 0 - Sunday, 1 Monday, ...
    format24h: false,
    pluralDay: 'hari',
    prevMonth: 'Bulan sebelumnya',
    nextMonth: 'Bulan depan',
    prevYear: 'Tahun sebelumnya',
    nextYear: 'Tahun depan',
    today: 'Hari ini',
    prevRangeYears: range => `${range} tahun sebelumnya`,
    nextRangeYears: range => `${range} tahun seterusnya`,
    hour: 'Jam',
    minute: 'Minit',
    second: 'Saat',
    now: 'Masa semasa'
  },
  table: {
    noData: 'Tiada data tersedia',
    noResults: 'Tiada rekod yang sepadan ditemui',
    loading: 'Dalam proses...',
    selectedRecords: rows =>
      rows > 1
        ? rows + ' rekod terpilih.'
        : (rows === 0 ? 'tiada' : '1') + ' rekod terpilih.',
    recordsPerPage: 'Rekod setiap halaman:',
    allRows: 'Semua',
    pagination: (start, end, total) => start + '-' + end + ' / ' + total,
    columns: 'Senaraikan',
    selectAllRows: 'Pilih semua baris',
    selectRow: 'Pilih baris'
  },
  pagination: {
    label: 'Penomboran halaman',
    first: 'Halaman pertama',
    prev: 'Halaman sebelumnya',
    next: 'Halaman seterusnya',
    last: 'Halaman terakhir'
  },
  carousel: {
    prevSlide: 'Slaid sebelumnya',
    nextSlide: 'Slaid seterusnya'
  },
  colorPicker: {
    spectrum: 'Spektrum',
    tune: 'Pelarasan',
    palette: 'Palet',
    value: 'Nilai warna',
    hue: 'Rona',
    alpha: 'Kelegapan',
    saturation: 'Ketepuan',
    brightness: 'Kecerahan'
  },
  uploader: {
    addFiles: 'Pilih fail',
    upload: 'Muat naik fail',
    abort: 'Batalkan muat naik',
    removeQueued: 'Buang fail dalam giliran',
    removeUploaded: 'Buang fail yang dimuat naik',
    removeFile: 'Buang fail'
  },
  editor: {
    toolbar: 'Bar alat penyunting',
    url: 'URL',
    bold: 'Tebal',
    italic: 'Italik',
    strikethrough: 'Garis Tengah',
    underline: 'Garis Bawah',
    unorderedList: 'Senarai Tidak Teratur',
    orderedList: 'Senarai Teratur',
    subscript: 'Subskrip',
    superscript: 'Superskrip',
    hyperlink: 'Hyperlink',
    toggleFullscreen: 'Togol Skrin Penuh',
    quote: 'Petikan',
    left: 'Jajar ke Kiri',
    center: 'Penjajaran Tengah',
    right: 'Sejajar ke kanan',
    justify: 'Wajar',
    print: 'Cetak',
    outdent: 'Mengurangkan Lekukan',
    indent: 'Tambah Indentasi',
    removeFormat: 'Buang Format',
    formatting: 'Format',
    fontSize: 'Saiz Huruf',
    align: 'Selaraskan',
    hr: 'Masukkan Garisan Mendatar',
    undo: 'Buat asal',
    redo: 'Buat semula',
    heading1: 'Tajuk 1',
    heading2: 'Tajuk 2',
    heading3: 'Tajuk 3',
    heading4: 'Tajuk 4',
    heading5: 'Tajuk 5',
    heading6: 'Tajuk 6',
    paragraph: 'Perenggan',
    code: 'Kod',
    size1: 'Paling Kecil',
    size2: 'Agak Kecil',
    size3: 'Normal',
    size4: 'Sederhana',
    size5: 'Besar',
    size6: 'Paling Besar',
    size7: 'Maksimum',
    defaultFont: 'Tulisan Asal',
    viewSource: 'Lihat Sumber'
  },
  tree: {
    noNodes: 'Tiada nod tersedia',
    noResults: 'Tiada nod yang sepadan dijumpai'
  }
}
