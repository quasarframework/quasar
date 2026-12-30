export default {
  isoName: 'pt-BR',
  nativeName: 'Português (BR)',
  label: {
    clear: 'Limpar',
    ok: 'OK',
    cancel: 'Cancelar',
    close: 'Fechar',
    set: 'Escolher',
    select: 'Selecionar',
    reset: 'Redefinir',
    remove: 'Remover',
    update: 'Atualizar',
    create: 'Criar',
    search: 'Buscar',
    filter: 'Filtrar',
    refresh: 'Recarregar',
    minimum: 'Mínimo',
    maximum: 'Máximo',
    range: 'Intervalo',
    noValue: 'Sem valor',
    resize: 'Redimensionar',
    expand: label => (label ? `Expandir "${label}"` : 'Expandir'),
    collapse: label => (label ? `Recolher "${label}"` : 'Recolher')
  },
  date: {
    days: 'Domingo_Segunda-feira_Terça-feira_Quarta-feira_Quinta-feira_Sexta-feira_Sábado'.split(
      '_'
    ),
    daysShort: 'Dom_Seg_Ter_Qua_Qui_Sex_Sáb'.split('_'),
    months:
      'Janeiro_Fevereiro_Março_Abril_Maio_Junho_Julho_Agosto_Setembro_Outubro_Novembro_Dezembro'.split(
        '_'
      ),
    monthsShort: 'Jan_Fev_Mar_Abr_Mai_Jun_Jul_Ago_Set_Out_Nov_Dez'.split('_'),
    firstDayOfWeek: 0, // 0-6, 0 - Sunday, 1 Monday, ...
    format24h: true,
    pluralDay: 'dias',
    prevMonth: 'Mês anterior',
    nextMonth: 'Próximo mês',
    prevYear: 'Ano anterior',
    nextYear: 'Próximo ano',
    today: 'Hoje',
    prevRangeYears: range => `${range} anos anteriores`,
    nextRangeYears: range => `${range} anos seguintes`,
    hour: 'Hora',
    minute: 'Minuto',
    second: 'Segundo',
    now: 'Hora atual'
  },
  table: {
    noData: 'Sem dados disponíveis',
    noResults: 'Nenhum dado correspondente encontrado',
    loading: 'Carregando...',
    selectedRecords: rows =>
      rows > 0
        ? rows +
          ' registro' +
          (rows === 1 ? ' selecionado' : 's selecionados') +
          '.'
        : 'Nenhum registro selecionado.',
    recordsPerPage: 'Registros por página:',
    allRows: 'Todos',
    pagination: (start, end, total) => start + '-' + end + ' de ' + total,
    columns: 'Colunas',
    selectAllRows: 'Selecionar todas as linhas',
    selectRow: 'Selecionar linha'
  },
  pagination: {
    label: 'Paginação',
    first: 'Primeira página',
    prev: 'Página anterior',
    next: 'Próxima página',
    last: 'Última página'
  },
  carousel: {
    prevSlide: 'Slide anterior',
    nextSlide: 'Próximo slide'
  },
  colorPicker: {
    spectrum: 'Espectro',
    tune: 'Ajuste',
    palette: 'Paleta',
    value: 'Valor da cor',
    hue: 'Matiz',
    alpha: 'Opacidade',
    saturation: 'Saturação',
    brightness: 'Brilho'
  },
  uploader: {
    addFiles: 'Escolher arquivos',
    upload: 'Enviar arquivos',
    abort: 'Cancelar o envio',
    removeQueued: 'Remover arquivos na fila',
    removeUploaded: 'Remover arquivos enviados',
    removeFile: 'Remover arquivo'
  },
  editor: {
    toolbar: 'Barra de ferramentas do editor',
    url: 'URL',
    bold: 'Negrito',
    italic: 'Itálico',
    strikethrough: 'Riscado',
    underline: 'Sublinhado',
    unorderedList: 'Lista não ordenada',
    orderedList: 'Lista ordenada',
    subscript: 'Subscrito',
    superscript: 'Sobrescrito',
    hyperlink: 'Hyperlink',
    toggleFullscreen: 'Tela cheia',
    quote: 'Citação',
    left: 'Alinhado à esquerda',
    center: 'Alinhado ao centro',
    right: 'Alinhado à direita',
    justify: 'Justificado',
    print: 'Imprimir',
    outdent: 'Diminuir indentação',
    indent: 'Aumentar indentação',
    removeFormat: 'Remover formatação',
    formatting: 'Formatação',
    fontSize: 'Tamanho da fonte',
    align: 'Alinhar',
    hr: 'Inserir divisória horizontal',
    undo: 'Desfazer',
    redo: 'Refazer',
    heading1: 'Cabeçalho 1',
    heading2: 'Cabeçalho 2',
    heading3: 'Cabeçalho 3',
    heading4: 'Cabeçalho 4',
    heading5: 'Cabeçalho 5',
    heading6: 'Cabeçalho 6',
    paragraph: 'Parágrafo',
    code: 'Código',
    size1: 'Muito pequeno',
    size2: 'Pequeno',
    size3: 'Normal',
    size4: 'Médio',
    size5: 'Grande',
    size6: 'Enorme',
    size7: 'Máximo',
    defaultFont: 'Fonte padrão',
    viewSource: 'Exibir código-fonte'
  },
  tree: {
    noNodes: 'Sem nós disponíveis',
    noResults: 'Nenhum nó correspondente encontrado'
  }
}
