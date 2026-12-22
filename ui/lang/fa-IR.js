const days = 'یکشنبه_دوشنبه_سه‌شنبه_چهارشنبه_پنجشنبه_جمعه_شنبه'.split('_')
const persianDigits = '۰۱۲۳۴۵۶۷۸۹'
const formatNumber = value =>
  value.replaceAll(/\d/g, digit => persianDigits[digit])
const months =
  'ژانویه_فوریه_مارس_آوریل_مه_ژوئن_ژوئیه_اوت_سپتامبر_اکتبر_نوامبر_دسامبر'.split(
    '_'
  )
const monthsJalali =
  'فروردین_اردیبهشت_خرداد_تیر_مرداد_شهریور_مهر_آبان_آذر_دی_بهمن_اسفند'.split(
    '_'
  )
// the resolved locale wins: custom day/month names (e.g. a locale
// prop overriding monthsShort) must show in the header too, not
// only in the navigation and month grid
const getHeaderTitle = monthNames => (date, model, locale) =>
  `${(locale?.days ?? days)[date.getDay()]}، ${formatNumber(String(model.day))} ${(locale?.monthsShort ?? monthNames)[model.month - 1]}`

export default {
  isoName: 'fa-IR',
  nativeName: 'فارسی',
  rtl: true,
  formatNumber,
  label: {
    clear: 'پاک‌سازی',
    ok: 'قبول',
    cancel: 'لغو',
    close: 'بستن',
    set: 'ثبت',
    select: 'انتخاب',
    reset: 'بازنشانی',
    remove: 'حذف',
    update: 'به‌روزرسانی',
    create: 'ساخت',
    search: 'جستجو',
    filter: 'فیلتر',
    refresh: 'تازه‌سازی',
    minimum: 'کمینه',
    maximum: 'بیشینه',
    range: 'بازه',
    noValue: 'بدون مقدار',
    resize: 'تغییر اندازه',
    expand: label => (label ? `باز کردن «${label}»` : 'باز کردن'),
    collapse: label => (label ? `جمع کردن «${label}»` : 'جمع کردن')
  },
  date: {
    days,
    daysShort: 'ی_د_س_چ_پ_ج_ش'.split('_'),
    months,
    monthsShort: months,
    headerTitle: getHeaderTitle(months),
    persian: {
      months: monthsJalali,
      monthsShort: monthsJalali,
      headerTitle: getHeaderTitle(monthsJalali)
    },
    firstDayOfWeek: 6,
    format24h: true,
    pluralDay: 'روز',
    prevMonth: 'ماه قبل',
    nextMonth: 'ماه بعد',
    prevYear: 'سال قبل',
    nextYear: 'سال بعد',
    today: 'امروز',
    prevRangeYears: range => `${range} سال قبلی`,
    nextRangeYears: range => `${range} سال بعدی`,
    hour: 'ساعت',
    minute: 'دقیقه',
    second: 'ثانیه',
    now: 'زمان کنونی'
  },
  table: {
    noData: 'اطلاعاتی موجود نیست',
    noResults: 'هیچ موردی یافت نشد',
    loading: 'در حال بارگذاری ...',
    selectedRecords: rows =>
      rows === 0 ? 'رکوردی انتخاب نشده' : rows + ' رکورد انتخاب شده',
    recordsPerPage: 'رکورد در صفحه:',
    allRows: 'همه',
    pagination: (start, end, total) => start + ' - ' + end + ' از ' + total,
    columns: 'ستون',
    selectAllRows: 'انتخاب همه ردیف‌ها',
    selectRow: 'انتخاب ردیف'
  },
  pagination: {
    label: 'صفحه‌بندی',
    first: 'صفحه اول',
    prev: 'صفحه قبلی',
    next: 'صفحه بعدی',
    last: 'صفحه آخر'
  },
  carousel: {
    prevSlide: 'اسلاید قبلی',
    nextSlide: 'اسلاید بعدی'
  },
  colorPicker: {
    spectrum: 'طیف',
    tune: 'تنظیم',
    palette: 'پالت',
    value: 'مقدار رنگ',
    hue: 'فام',
    alpha: 'کدری',
    saturation: 'اشباع',
    brightness: 'روشنایی'
  },
  uploader: {
    addFiles: 'انتخاب فایل‌ها',
    upload: 'بارگذاری فایل‌ها',
    abort: 'لغو بارگذاری',
    removeQueued: 'حذف فایل‌های در صف',
    removeUploaded: 'حذف فایل‌های بارگذاری‌شده',
    removeFile: 'حذف فایل'
  },
  editor: {
    toolbar: 'نوار ابزار ویرایشگر',
    url: 'آدرس',
    bold: 'پررنگ',
    italic: 'کج',
    strikethrough: 'خط‌خورده',
    underline: 'زیرخط',
    unorderedList: 'فهرست غیرترتیبی',
    orderedList: 'فهرست ترتیبی',
    subscript: 'زیرنویس',
    superscript: 'بالانویس',
    hyperlink: 'پیوند',
    toggleFullscreen: 'تغییر حالت تمام صفحه',
    quote: 'نقل قول',
    left: 'چپ‌چین',
    center: 'وسط‌چین',
    right: 'راست‌چین',
    justify: 'هم‌تراز',
    print: 'چاپ',
    outdent: 'کاهش تورفتگی',
    indent: 'افزایش تورفتگی',
    removeFormat: 'حذف قالب‌بندی',
    formatting: 'قالب‌بندی',
    fontSize: 'اندازه قلم',
    align: 'تراز',
    hr: 'درج خط افقی',
    undo: 'عمل قبلی',
    redo: 'عمل بعدی',
    heading1: 'سرفصل ۱',
    heading2: 'سرفصل ۲',
    heading3: 'سرفصل ۳',
    heading4: 'سرفصل ۴',
    heading5: 'سرفصل ۵',
    heading6: 'سرفصل ۶',
    paragraph: 'پاراگراف',
    code: 'کد',
    size1: 'خیلی کوچک',
    size2: 'کوچک',
    size3: 'معمولی',
    size4: 'متوسط-بزرگ',
    size5: 'بزرگ',
    size6: 'خیلی بزرگ',
    size7: 'بزرگ‌ترین',
    defaultFont: 'قلم پیش‌فرض',
    viewSource: 'مشاهده منبع'
  },
  tree: {
    noNodes: 'گره‌ای در دسترس نیست',
    noResults: 'گره‌ای یافت نشد'
  }
}
