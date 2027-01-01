// The icon follows the title: the reader sees both together, long before the text below.
// One list of words for every icon, in English and Russian, and one of endings for names from the code.

/** icon: [English, Russian], the beginnings of words. */
const WORDS = {
  'user-minus': ['(user|person|member)\\w* (was |is )?(removed|deleted)|remov\\w* (a |the )?(user|person|member)', '(человек|пользовател|участник|коллег)\\p{L}* (удал|убра)|(удал|убра)\\p{L}* (человек|пользовател|участник|коллег)'],
  'user-plus': ['(user|person|member)\\w* (was |is )?(added|created)|new (user|colleague|member)|add\\w* (a |the )?(user|person|member)|invit|upsert', '(человек|пользовател|участник|коллег)\\p{L}* (появ|добав|созда)|нов(ый|ого|ому) (коллег|пользовател|участник|человек)|приглаш|регистрац'],
  users: ['users|people|members', 'пользователи|люд|участник'], house: ['profile|home page', 'профил|главная страниц'], 'cloud-arrow-up': ['client of|external service|outside service', 'внешн(ий|его|ему) сервис'], flask: ['confirmed by running|experiment', 'проверено запуском|эксперимент'], code: ['read in the code', 'прочитано в коде'], 'door-open': ['open access|door', 'открыт(ый|ого) доступ|вход(ит|ят)? в( |$)'], cube: ['other modules?|another module', 'друг(ой|ого|ие|их) модул'], circle: ['not started|empty', 'пуст(о|ой|ая)'], 'device-mobile': ['phone app|mobile', 'мобильн'], info: ['notes?( |$)|remark', 'примечани'],
  user: ['user|buyer|person|customer|human|reader', 'пользовател|покупател|человек|люд'], 'users-three': ['team|group|members?|colleague', 'команд|групп|участник|коллег'],
  'identification-card': ['role', 'рол(ь|и|ью|ей|ям)'], crown: ['owner|admin', 'владел|администратор'], browser: ['website|web page|browser|site', 'сайт|браузер|веб-страниц'], monitor: ['screen', 'экран'], 'terminal-window': ['command|console', 'команд(а|у|ой) (запуск|сборк)|консол|терминал'],
  buildings: ['compan|organi[sz]ation|tenant', 'компани|организаци'], package: ['this module', 'этот модуль'], warehouse: ['stock( |$)|warehouse', 'склад'], cloud: ['external|outside service', 'внешн'],
  database: ['database|db( |$)|sql|storage|repositor|save[sd]?( |$)|tables', 'сохран|копи[яию] данных|таблицы|баз[аыеу]( |$)|хранилищ|репозитори'], table: ['tables?( |$)', 'таблиц'], files: ['files', 'файл(ы|ов|ам)'], 'file-text': ['document', 'документ'], 'file-code': ['source|class', 'класс'], 'folder-open': ['folder|where to start', 'папк|с чего начать|с каких файлов'],
  'brackets-curly': ['json|message body|payload', 'json|тело (запрос|ответ|сообщ)'], tray: ['inbox|outbox|listener|message', 'сообщени|inbox|outbox|входящ'], queue: ['queue', 'очеред'], key: ['keys?( |$)|identifier', 'ключ|идентификатор'], link: ['link|address|url', 'ссылк|адрес'], 'link-break': ['disconnect|not connected|broken link', 'отключ|нет подключ|не подключ'], tag: ['name|label|type', 'назван|метк|тип( |$|а|ы)'],
  'plugs-connected': ['endpoint|connection|connect(ed)?( |$)|requests( |$)', 'запрос(ы|ов)( |$)|эндпоинт|подключени|соединени'], plugs: ['interface|integration|connect', 'интерфейс|интеграци|подключ'], broadcast: ['event|webhook', 'событи|webhook|вебхук'], 'paper-plane-tilt': ['send|sent|request to', 'отправ'], 'git-fork': ['choice|choose|fork|branch', 'выбор|выбира|ветвлени|развилк'], 'arrows-split': ['dispatch|route', 'распредел|маршрут'],
  'envelope-simple': ['letter|e-?mail|mail|invit', 'e-?mail|приглаш|письм|почт'], 'bell-ringing': ['notif|alert|reminder', 'уведомл|оповещ|напомин'], 'gear-six': ['background|setting|cleanup', 'фонов|настройк|уборк|очистк'], 'sliders-horizontal': ['config|parameter', 'конфигур|параметр'], 'list-checks': ['steps|progress|tasks|checklist|list( |$)', 'спис(ок|ка|ке)|шаг(и|ов)|прогресс|задачи|чек-лист'], 'flow-arrow': ['process|workflow', 'процесс'],
  repeat: ['repeat|same request|twice|again', 'повтор|дважды|ещё раз'], 'arrows-clockwise': ['sync(?!hronous)|refresh|up to date|updat|copy of', 'копи|сверк|синхрониз|обновл'], calendar: ['schedule|every (night|day)|daily', 'раз в (день|час|недел)|расписани|кажд(ый|ую|ое) (день|ночь|час)'], 'rocket-launch': ['launch|release|deploy|start-up|creat', 'созда|запуск|релиз|выпуск|деплой'], funnel: ['filter', 'фильтр|отбор'], stack: ['layer|too many|limit', 'сло(и|й|ёв)|предел|лимит|слишком много'], cpu: ['agent|comput', 'агент|вычисл'],
  'cursor-click': ['click|press|button', 'клик|нажат|нажим|нажал|кнопк'], textbox: ['input|form|field', 'ввод|форм[аыуе]( |$)|пол(е|я|ей)( |$)'], 'pencil-simple': ['write|edit|change', 'запис|редактир|измен'], eye: ['read(s|ing)?( |$)|view|visible', 'чтени|чита|просмотр|видн'], trash: ['delet|remov', 'удал'], copy: ['copy|copies|duplicate|charged twice', 'копи|дубл'], 'sign-in': ['sign(ing|s)? in|log(s|ging)? ?in|authenti', 'вход( |$|а|ом)|логин|аутентиф'], 'sign-out': ['sign(ing)? out|log ?out|removed|leav', 'убра|уш(ёл|ла|ли)|выход( |$|а|ом)'], play: ['start(s|ed)?( |$)|running', 'старт|работает прямо'], pause: ['pause|suspend', 'пауз|приостан'],
  'warning-circle': ['error|fail|slowest|refused', 'ошибк|сбой|сбо(я|и|е)|отказ'], warning: ['danger|risk|problem', 'опасн|риск|проблем'], 'x-circle': ['before$|wrong|reject', 'раньше|неверн|отклон|красн'], 'cloud-slash': ['no answer|unavailable|silent|not answer|offline', 'недоступ|не отвеча|нет ответа'], 'hourglass-medium': ['wait|stuck|does not respond', 'ожидан|ждёт|завис|застр'], 'arrows-down-up': ['order of|out of order|late', 'поряд|опозда|позже|позднее'], fire: ['consequence|threat', 'последстви|угроз'], prohibit: ['forbid|forbidden|not allowed', 'запре|нельзя'],
  'shield-check': ['guarant|protect|safe|rule|access check', 'гарант|защит|правил|проверк[аи] (доступ|прав)'], lock: ['lock|one request at a time|secret', 'блокиров|секрет'], 'eye-slash': ['hidden|missing|not visible|no ', 'нет |ничего|скрыт|не видн|нет на |пропал'], password: ['password', 'парол'], 'check-circle': ['success|done|finished|now( |$)|succe', 'успе|готов|законч|заверш|теперь'], wrench: ['fix|repair|solution|change', 'измен|исправ|решени|перед изменени'], scales: ['compar|assess|decision', 'сравн|оценк'], flag: ['plan', 'план( |$|ы|а)'], lightbulb: ['idea|suggest', 'идея|предложени'],
  compass: ['purpose', 'назначени'], 'map-trifold': ['place in|maps?( |$)', 'место в |карт[аы]( |$)'], path: ['how it works', 'как работает'], 'tree-structure': ['structure|tree', 'структур|дерев'], 'magnifying-glass': ['find|search|look|complaint', 'поиск|найти|искать|жалоб'], question: ['why|question|cause', 'почему|вопрос|причин'], 'test-tube': ['test( |$)', 'тест( |$|а|ом)'], 'check-square': ['tests', 'тест(ы|ов)'], bug: ['debug|breakpoint', 'отлад|отладк'], clock: ['time|minute|hour|old data', 'врем|минут|час( |$|а|ов)|старые данн|устар'], timer: ['duration|timeout', 'длительн|таймаут'], pulse: ['metric|monitor', 'метрик|мониторинг'], 'chart-line-up': ['analytic|report|statist', 'аналитик|отч[её]т|статисти'],
  'credit-card': ['pay|card|price|cost', 'оплат|плат[её]ж|карт(а|ы|у|ой) (не|отклон)|стоимост|цен[аыу]'], receipt: ['order( |$)|receipt|invoice|the same order', 'заказ|чек( |$|а)|сч[её]т'], 'shopping-cart': ['cart', 'корзин'], 'arrow-u-up-left': ['refund|return(s|ed)? the money', 'возврат'],
}
/** Words that fit many titles. They count only after all the others, and a check never asks for them. */
const BROAD = {
  'eye-slash': ['lost( |$)|loses?( |$)|gone', 'потер|утрач'],
  'lock': ['pkce|encrypt|https|tls', 'шифр'],
  'sign-in': ['openid|oauth|sso( |$)', ''],
  'link': ['ur[il]s?( |$)', ''],
  'warning-circle': ['damaged|corrupt|invalid|unexpected', 'неудач|поврежд'],
  'warning': ['stolen|leak', 'украд|утеч'],
  'timer': ['lifespan|lifetime|expir|ttl( |$)', 'срок|истек'],
  'pause': ['stop', 'остановк|остановить'],
  'pencil-simple': ['writ', 'правк'],
  'credit-card': ['paid|charge|money', 'деньг'],
  'check-circle': ['finish|commit( |$)', ''],
  'prohibit': ['refuse( |$)', ''],
  'play': ['begin', ''],
  'plugs-connected': ['(get|post|put|patch|delete) /', ''],
  'power': ['restart|reboot|loss of power|power (cut|loss|fail)', 'перезапуск|перезагруз|питани'],
  'certificate': ['tokens?( |$)|certificate|jwt', 'токен|сертификат'],
  'ticket': ['ticket|one-time', 'билет|одноразов'],
  'user-check': ['session', 'сесси'],
  'signature': ['signature', 'подпис(ь|и|ью)( |$)'],
  'target': ['audience|recipient', 'получател|адресат'],
  'swap': ['exchange|swap|convert|mapper', 'обмен|преобразов'],
  'arrow-bend-up-right': ['redirect', 'перенаправ|редирект'],
  'arrows-split': ['proxy', 'прокси'],
  'hard-drives': ['servers?( |$)|network drive|disk', 'сервер|узел|узл|диск'],
  'storefront': ['shop( |$)|store( |$)', 'магазин'],
  'app-window': ['app(s|lication)?( |$)|programs?( |$)', 'приложени|программ(а|у|ы|е)( |$)'],
  'globe': ['network|internet|host(name)?( |$)|domain', 'сет(ь|и|ев)|интернет|домен|хост'],
  'memory': ['memory|cache', 'памят|к[эе]ш'],
  'arrow-circle-up': ['version|upgrade', 'верси|перейти на'],
  'puzzle-piece': ['plugin|extension|librar', 'плагин|расширени|библиотек'],
  'download-simple': ['import( |s|ed|$)', 'импорт'],
  'upload-simple': ['export', 'экспорт'],
  'shuffle': ['random', 'случайн'],
  'book-open': ['book( |$)|guide|manual|documentation', 'книг|руководств|документаци'],
  'shield-check': ['check|verif|validat|inspector', 'провер(к|ит|я)|контрол'],
  'file-text': ['file( |$)', 'файл( |$|а|е)'],
  'arrow-bend-up-left': ['answers?( |$)|respon', 'отвеча|ответ'],
  'plus-circle': ['add( |s|ed)|new( |$)', 'добав|нов(ый|ое|ая|ую|ого)( |$)'],
  'clock-counter-clockwise': ['old( |$)|outdated', 'стар(ый|ая|ое|ые|ого)( |$)'],
}
/** The end of a name from the code says what the class is. */
const ENDINGS = [
  [/(Test|Tests|Spec|IT)$|[._-](test|spec)$|^test_/, 'test-tube'], [/(Controller|Resource|Endpoint|Routes?|Router)$|^routes?$/, 'plugs-connected'], [/(Repository|Dao|Store|Mapper)$/, 'database'], [/(Client|Gateway|Provisioner|Adapter)$/, 'cloud-arrow-up'],
  [/(Listener|Consumer|Subscriber|Event|Publisher|Producer|Webhook)$/, 'broadcast'], [/(SyncService|Sync|Reconciler)$/, 'arrows-clockwise'], [/(Properties|Config|Configuration|Settings)$/, 'sliders-horizontal'], [/(Exception|Error|Failure|ExceptionHandler)$/, 'warning-circle'], [/(Dispatcher|Handler)$/, 'arrows-split'], [/(Scheduler|Job|Worker|Task)$/, 'gear-six'],
  [/(Request|Response|Dto|Record|Model|Models|Entity|Status|Row|View)$/, 'brackets-curly'], [/(Filter|Validator|Guard|Policy)$/, 'shield-check'], [/(Service|Manager|Facade|UseCase|Workflow|WorkflowImpl|Activity|ActivityImpl)$/, 'flow-arrow'],
]
const cut = (s) => String(s ?? '').replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
const known = {}
const pattern = (icon, lang, table = WORDS) => known[(table === BROAD) + icon + lang] ??= table[icon] ? new RegExp(`(?<![\\p{L}\\d])(?:${(lang === 'ru' ? table[icon] : table[icon].slice(0, 1)).filter(Boolean).join('|') || '$.'})`, 'iu') : null

/** Icons that fit a text, the word that stands first gives the first icon. own: icons of project.json with their meaning. */
export function iconsFor(text, language, own = {}, broad = false) {
  const lang = String(language ?? '').slice(0, 2), open = cut(text), code = open.match(/^`([^`]+)`$/)?.[1]
  // Names in the middle of a title count by their words too.
  const plain = open.replace(/`([^`]*)`/g, (_, n) => ' ' + n.replace(/([a-z\d])([A-Z])/g, '$1 $2').replace(/[_./#-]+/g, ' ') + ' '), found = []
  if (code) { const name = code.split(/[/#.]/).filter((x) => !/^(java|kt|[mc]?[jt]sx?|py|go|rb|php|cs|sql)$/.test(x)).at(-1) ?? code; const hit = ENDINGS.find(([re]) => re.test(name)); if (hit) found.push([-1, hit[1]])
    // The other words of the name fit as well: ConnectionService may have the icon of a connection.
    const inside = code.replace(/([a-z\d])([A-Z])/g, '$1 $2').replace(/[_./#-]+/g, ' '); for (const icon of Object.keys(WORDS)) { const at = inside.search(pattern(icon, 'en')); if (at >= 0) found.push([at + .5, icon]) } }
  if (['en', 'ru'].includes(lang)) for (const icon of Object.keys(WORDS)) { const at = plain.search(pattern(icon, lang)); if (at >= 0) found.push([at, icon]) }
  if (broad && ['en', 'ru'].includes(lang)) for (const icon of Object.keys(BROAD)) { const at = plain.search(pattern(icon, lang, BROAD)); if (at >= 0) found.push([1e4 + at, icon]) }
  // An icon of the project fits a title that has the first telling word of its meaning.
  for (const [icon, meaning] of Object.entries(own)) for (const w of (String(meaning).match(/\p{L}{4,}/gu) ?? []).slice(0, 1)) { const at = plain.toLowerCase().indexOf(w.toLowerCase().slice(0, Math.max(4, w.length - 2))); if (at >= 0) { found.push([at, icon]); break } }
  return [...new Set(found.sort((a, b) => a[0] - b[0]).map((x) => x[1]))]
}
/** Does this script know words for the icon at all? */
export const hasWords = (icon) => icon in WORDS

/** What the reader can do after a chapter starts with a verb, and the verb is the sign. */
const VERBS = {
  'chat-circle-text': 'explain|say|tell|describe|объясн|рассказ|сказать|описать', 'list-checks': 'name|list|назва|перечисл', scales: 'tell .* from |distinguish|compare|отлич|различ|сравн', 'git-fork': 'choose|pick|decide|выбр|выбира|решить',
  'magnifying-glass': 'find|look|recogni[sz]e|spot|найти|отыск|узнать|распозна', eye: 'show|see|read|показа|увид|прочит|читать', lightbulb: 'understand|predict|понять|понима|предсказ', wrench: 'repair|fix|build|prepare|set|собрать|почин|исправ|подготов|настро',
  play: 'run|start|do|use|try|запус|выполн|попроб', 'folder-open': 'open|открыть', 'shield-check': 'check|verify|keep|close|protect|провер|защит|правильно', 'plus-circle': 'add|connect|добав|подключ', 'pencil-simple': 'change|write|put|измен|написа',
}
export const iconsForGoal = (text) => { const first = Object.keys(VERBS).filter((k) => new RegExp(`^(?:${VERBS[k]})`, 'iu').test(cut(text).trim())); return first }
