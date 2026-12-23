/**
 * UI translations. The English text is the key, so English needs no table.
 * To add a language: add a table here and an <option> in PreferencesDialog.
 */

export type Language = 'en' | 'uk';

export const uk: Record<string, string> = {
  // menus
  'File': 'Файл', 'Edit': 'Зміни', 'View': 'Перегляд', 'Search': 'Пошук', 'Tools': 'Інструменти',
  'Documents': 'Документи', 'Help': 'Довідка',
  'New': 'Новий', 'Open': 'Відкрити', 'Save': 'Зберегти', 'Save As…': 'Зберегти як…',
  'Export Workspace': 'Експортувати простір', 'Import Workspace': 'Імпортувати простір',
  'Undo': 'Скасувати', 'Redo': 'Повторити', 'Cut': 'Вирізати', 'Copy': 'Копіювати', 'Paste': 'Вставити',
  'Select All': 'Виділити все',
  'Line': 'Рядок', 'Indent': 'Збільшити відступ', 'Unindent': 'Зменшити відступ',
  'Swap Line Up': 'Перемістити рядок вгору', 'Swap Line Down': 'Перемістити рядок вниз',
  'Duplicate Line': 'Дублювати рядок', 'Delete Line': 'Видалити рядок', 'Join Lines': "Об'єднати рядки",
  'Comment': 'Коментар', 'Toggle Comment': 'Перемкнути коментар',
  'Text': 'Текст', 'Insert Line Before': 'Вставити рядок перед', 'Insert Line After': 'Вставити рядок після',
  'Delete to Line Start': 'Видалити до початку рядка', 'Delete to Line End': 'Видалити до кінця рядка',
  'Transpose': 'Поміняти символи місцями',
  'Convert Case': 'Змінити регістр', 'Title Case': 'Кожне Слово З Великої', 'UPPER CASE': 'ВЕРХНІЙ РЕГІСТР',
  'lower case': 'нижній регістр', 'sWAP cASE': 'іНВЕРТУВАТИ рЕГІСТР',
  'Wrap': 'Перенесення', 'Wrap Lines at 80': 'Перенести рядки на 80',
  'Sort Lines': 'Сортувати рядки', 'Sort Lines (Case Sensitive)': 'Сортувати з урахуванням регістру',
  'Permute Lines': 'Переставити рядки', 'Reverse': 'У зворотному порядку', 'Unique': 'Прибрати дублікати',
  'Shuffle': 'Перемішати',
  'Side Panel': 'Бічна панель', 'Bottom Panel': 'Нижня панель', 'Wrap Text': 'Переносити текст',
  'Line Numbers': 'Номери рядків',
  'Find…': 'Знайти…', 'Find and Replace…': 'Знайти і замінити…', 'Go to Line': 'Перейти до рядка',
  'Encrypt Tab': 'Зашифрувати вкладку', 'Decrypt Tab': 'Розшифрувати вкладку', 'Preferences…': 'Налаштування…',
  'Close Tab': 'Закрити вкладку', 'About gedit-web': 'Про gedit-web',
  // AI assistant
  'AI Assistant': 'ШІ-помічник', 'Request': 'Запит', 'Send': 'Надіслати', 'Stop': 'Зупинити', 'Done': 'Готово',
  'done': 'виконано', 'failed': 'помилка', 'Arguments': 'Аргументи', 'Result': 'Результат',
  '(No editor actions were run.)': '(Жодної дії в редакторі не виконано.)',
  'Thinking…': 'Думаю…', 'Loading the model…': 'Запускаю модель…', 'Downloading the model… {0}%': 'Завантаження моделі… {0}%',
  'Ask for a change, for example: "sort these lines and remove duplicates". Type / for commands. Runs on your computer with Chrome built-in AI. Answers can be wrong.':
    'Попросіть про зміну, наприклад: «sort these lines and remove duplicates». Введіть / для команд. Працює на вашому комп’ютері на вбудованому ШІ Chrome. Найкраще розуміє англійську. Може помилятися.',
  'This browser has no built-in AI. It needs Chrome 148 or newer on a computer that can run Gemini Nano.':
    'У цьому браузері немає вбудованого ШІ. Потрібен Chrome 148 або новіший на комп’ютері, здатному запустити Gemini Nano.',
  'The text changed while I was working, so nothing more was applied.': 'Текст змінився, поки я працював, тому далі нічого не застосовано.',
  'The assistant failed: {0}': 'Помічник не впорався: {0}',
  'Compacting the conversation…': 'Стискаю розмову…', 'Changes from that reply were undone.': 'Зміни з тієї відповіді скасовано.',
  'New chat': 'Новий чат', 'Compact': 'Стиснути', 'Settings': 'Налаштування', 'Memory used: {0}%': 'Зайнято памʼяті: {0}%',
  'Earlier messages, summarized': 'Попередні повідомлення (підсумок)', 'Insert into tab': 'Вставити у вкладку',
  'Copy code': 'Копіювати код', 'Insert code': 'Вставити код', 'Undo changes': 'Скасувати зміни', 'Retry': 'Повторити',
  'Edit last message': 'Змінити останнє повідомлення', 'Allow this action?': 'Дозволити дію?', 'Apply': 'Застосувати', 'Skip': 'Пропустити',
  'Unknown command: {0}': 'Невідома команда: {0}', 'fix spelling and grammar': 'виправити правопис і граматику',
  'summarize the text': 'стислий зміст тексту', 'translate (add a language code, e.g. /translate de)': 'перекласти (додайте код мови, напр. /translate de)',
  'shorten the chat memory': 'стиснути памʼять чату', 'start a new chat': 'почати новий чат',
  'Your instructions': 'Ваші інструкції', 'Before editing': 'Перед зміною', 'Ask me': 'Запитувати мене', 'Apply right away': 'Застосовувати одразу',
  'Show actions': 'Показувати дії', 'Compact automatically': 'Стискати автоматично',
  'Compact when memory is this full (%)': 'Стискати, коли памʼять заповнена на (%)', 'Max steps per request': 'Максимум кроків на запит',
  'Translate into': 'Перекладати на',
  // toolbar, panels, editor
  'Find': 'Знайти', 'New Document': 'Новий документ', 'Close {0}': 'Закрити {0}',
  'Open Tabs': 'Відкриті вкладки', '[locked] ': '[зашифровано] ', 'Console': 'Консоль',
  'Welcome to gedit-web. Open a file or start typing to begin.': 'Вітаємо в gedit-web. Відкрийте файл або почніть друкувати.',
  'Tab is encrypted. Decrypt to edit.': 'Вкладку зашифровано. Розшифруйте, щоб редагувати.',
  'Document text': 'Текст документа',
  // status bar
  '{0} words': 'Слів: {0}', '{0} lines': 'Рядків: {0}', '1 tab': 'Вкладок: 1', '{0} tabs': 'Вкладок: {0}',
  'Enc': 'Шифр', 'Plain': 'Текстовий', 'Autosaved': 'Збережено автоматично',
  'NOT SAVED: browser storage is full or unavailable': 'НЕ ЗБЕРЕЖЕНО: сховище браузера переповнене або недоступне',
  'Wrap: On': 'Перенесення: увімк.', 'Wrap: Off': 'Перенесення: вимк.',
  // status messages and prompts
  'Initializing…': 'Запуск…', 'Ready': 'Готово', 'Init failed': 'Помилка запуску',
  'Opened {0}': 'Відкрито {0}', 'File downloaded': 'Файл завантажено', 'Save as:': 'Зберегти як:',
  'Saved as {0}': 'Збережено як {0}', 'Workspace link copied to clipboard': 'Посилання на простір скопійовано',
  'Copy the workspace link:': 'Скопіюйте посилання на простір:',
  'Enter share link (data: URI). This replaces all open tabs.': 'Вставте посилання (data: URI). Воно замінить усі відкриті вкладки.',
  'Workspace imported': 'Простір імпортовано', 'Invalid share link': 'Недійсне посилання',
  'No match found for "{0}"': 'Збігів для «{0}» не знайдено',
  'Replaced {1} occurrence(s) of "{0}"': 'Замінено «{0}», разів: {1}',
  'Clipboard is not available': 'Буфер обміну недоступний',
  'Clipboard access denied. Use Ctrl+V.': 'Немає доступу до буфера обміну. Натисніть Ctrl+V.',
  'Tab is already encrypted': 'Вкладку вже зашифровано',
  'Enter password to encrypt this tab': 'Введіть пароль для шифрування вкладки',
  'Repeat the password': 'Повторіть пароль', 'Passwords do not match': 'Паролі не збігаються',
  'Tab encrypted': 'Вкладку зашифровано', 'Tab is not encrypted': 'Вкладку не зашифровано',
  'Enter password to decrypt this tab': 'Введіть пароль для розшифрування вкладки',
  'Tab decrypted': 'Вкладку розшифровано', 'Decryption failed': 'Не вдалося розшифрувати',
  'Go to line:': 'Номер рядка:', 'Invalid line number (1-{0})': 'Неправильний номер рядка (1-{0})',
  'Line {0}': 'Рядок {0}',
  'Close "{0}"? Its text is removed from this browser.': 'Закрити «{0}»? Текст буде видалено з цього браузера.',
  // dialogs
  'Find and Replace': 'Пошук і заміна', 'Find:': 'Знайти:', 'Replace with:': 'Замінити на:', 'Close': 'Закрити',
  'Find Next': 'Знайти далі', 'Replace': 'Замінити', 'Replace All': 'Замінити все',
  'Preferences': 'Налаштування', 'Language': 'Мова', 'Appearance': 'Вигляд', 'Auto': 'Авто',
  'Light': 'Світлий', 'Dark': 'Темний', 'Font Size': 'Розмір шрифту', 'Tab Width (spaces)': 'Ширина табуляції (пробілів)',
  'Font Family': 'Шрифт', 'Show line numbers': 'Показувати номери рядків', 'Auto indent': 'Автовідступ',
  'gedit-web is a web-based text editor inspired by GNOME gedit.': 'gedit-web — вебредактор тексту, натхненний GNOME gedit.',
  'Features include tabbed editing, find and replace, encryption, and data: URI workspace sharing.':
    'Вкладки, пошук і заміна, шифрування та обмін робочим простором через data: URI.',
};

let language: Language = 'en';

export function setLanguage(next: Language) {
  language = next;
}

export function t(text: string, ...args: Array<string | number>): string {
  const translated = (language === 'uk' && uk[text]) || text;
  return translated.replace(/\{(\d)\}/g, (_, i) => String(args[Number(i)]));
}
