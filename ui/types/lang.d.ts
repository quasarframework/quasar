import { StringDictionary } from "./ts-helpers";

/*
  `QuasarLanguageCodes` is a discriminated union of available languages iso codes.
  That list is generated at build-time based on `lang/index.json`
    (itself generated at build time, but before TS typings).
  We need its reference to be defined **before** build-time because
    it's used by the framework configuration.
  This empty interface is filled at build-time thanks to interface merging,
    it allows `QuasarLanguageCodes` to exist (with value `never`) before build
    and to have the right value when referenced by the end-user.
*/
export interface QuasarLanguageCodesHolder {}

export type QuasarLanguageCodes = keyof QuasarLanguageCodesHolder;

type QuasarLanguageGeneralLabel =
  | "clear"
  | "ok"
  | "cancel"
  | "close"
  | "set"
  | "select"
  | "reset"
  | "remove"
  | "update"
  | "create"
  | "search"
  | "filter"
  | "refresh";
type QuasarLanguageTableLabel =
  | "noData"
  | "noResults"
  | "loading"
  | "recordsPerPage"
  | "allRows"
  | "columns"
  | "selectAllRows"
  | "selectRow";
type QuasarLanguageEditorLabel =
  | "url"
  | "bold"
  | "italic"
  | "strikethrough"
  | "underline"
  | "unorderedList"
  | "orderedList"
  | "subscript"
  | "superscript"
  | "hyperlink"
  | "toggleFullscreen"
  | "quote"
  | "left"
  | "center"
  | "right"
  | "justify"
  | "print"
  | "outdent"
  | "indent"
  | "removeFormat"
  | "formatting"
  | "fontSize"
  | "align"
  | "hr"
  | "undo"
  | "redo"
  | "heading1"
  | "heading2"
  | "heading3"
  | "heading4"
  | "heading5"
  | "heading6"
  | "paragraph"
  | "code"
  | "size1"
  | "size2"
  | "size3"
  | "size4"
  | "size5"
  | "size6"
  | "size7"
  | "defaultFont"
  | "viewSource";

type QuasarLanguageTreeLabel = "noNodes" | "noResults";
type QuasarLanguageDayTuple = [
  string,
  string,
  string,
  string,
  string,
  string,
  string
];
type QuasarLanguageMonthTuple = [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string
];

type QuasarLanguageDateHeaderTitle = (
  date: Date,
  model: { year: number; month: number; day: number },
  // the resolved locale (pack merged with the locale prop and the
  // calendar block); read day/month names from it so custom names
  // show in the header too. Optional: direct callers may omit it
  locale?: {
    days: QuasarLanguageDayTuple;
    monthsShort: QuasarLanguageMonthTuple;
  }
) => string;

export interface QuasarLanguage {
  isoName: string;
  nativeName: string;
  rtl?: boolean;
  // receives the ASCII digit string a component would display
  // ("5", "05", "1403") and returns it in the locale's digits
  formatNumber?: (value: string) => string;
  label: StringDictionary<QuasarLanguageGeneralLabel> & {
    expand: (label?: string | undefined) => string;
    collapse: (label?: string | undefined) => string;
    // screen-reader names stay optional: a third-party pack written
    // before they existed must keep compiling
    minimum?: string;
    maximum?: string;
    range?: string;
    noValue?: string;
    resize?: string;
  };
  date: {
    days: QuasarLanguageDayTuple;
    daysShort: QuasarLanguageDayTuple;
    months: QuasarLanguageMonthTuple;
    monthsShort: QuasarLanguageMonthTuple;
    firstDayOfWeek: number;
    format24h: boolean;
    pluralDay: string;
    prevMonth?: string;
    nextMonth?: string;
    prevYear?: string;
    nextYear?: string;
    today?: string;
    prevRangeYears?: (range: number) => string;
    nextRangeYears?: (range: number) => string;
    hour?: string;
    minute?: string;
    second?: string;
    now?: string;
    headerTitle?: QuasarLanguageDateHeaderTitle;
    // the strings that differ on the Persian calendar (Jalali month
    // names); QDate/QTime with calendar="persian" merge them over the rest
    persian?: {
      months?: QuasarLanguageMonthTuple;
      monthsShort?: QuasarLanguageMonthTuple;
      headerTitle?: QuasarLanguageDateHeaderTitle;
    };
  };
  table: StringDictionary<QuasarLanguageTableLabel> & {
    selectedRecords: (rows: number) => string;
    pagination: (start: number, end: number, total: number) => string;
  };
  pagination?: {
    first?: string;
    prev?: string;
    next?: string;
    last?: string;
  };
  carousel?: {
    prevSlide?: string;
    nextSlide?: string;
  };
  colorPicker?: {
    spectrum?: string;
    tune?: string;
    palette?: string;
    value?: string;
    hue?: string;
    alpha?: string;
    saturation?: string;
    brightness?: string;
  };
  uploader?: {
    addFiles?: string;
    upload?: string;
    abort?: string;
    removeQueued?: string;
    removeUploaded?: string;
    removeFile?: string;
  };
  editor: StringDictionary<QuasarLanguageEditorLabel> & {
    toolbar?: string;
  };
  tree: StringDictionary<QuasarLanguageTreeLabel>;
}
