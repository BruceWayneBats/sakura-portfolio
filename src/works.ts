/** Content for the portfolio. Real projects, real stacks. */

export interface Work {
  num: string
  title: string
  tagline: string
  year: string
  stack: string[]
  description: string
  detail: string
  link?: string
  status: 'public' | 'private'
}

export const works: Work[] = [
  {
    num: '01',
    title: 'ScarletOS',
    tagline: 'ассистент, который живёт на Mac',
    year: '2026',
    stack: ['Electron', 'Whisper', 'Claude', 'Obsidian'],
    description:
      'Голосовой ассистент для macOS: слушает, думает через LLM, работает с файлами и приложениями и помнит контекст в хранилище Obsidian.',
    detail:
      'Whisper крутится локально — приватность не на словах. Очередь команд, голосовые ответы Piper, интеграции через AppleScript и память в Markdown. Запуск одной командой, без облачных подписок.',
    status: 'private',
  },
  {
    num: '02',
    title: 'Scarlet VPN',
    tagline: 'сервис под ключ: панель, ноды, оплата',
    year: '2026',
    stack: ['Remnawave', 'Xray', 'Ansible', 'Docker', 'Python'],
    description:
      'VPN-сервис целиком: панель Remnawave, сеть нод VLESS + Reality и Telegram-бот с пробным доступом, оплатой и автопродлением.',
    detail:
      'Инфраструктура описана кодом: Ansible-роли entry и exit, проверка здоровья нод, бэкапы БД, reverse-proxy с HTTPS. Тарифы — в одном YAML, а не в голове администратора.',
    status: 'private',
  },
  {
    num: '03',
    title: 'DentAI',
    tagline: 'AI-администратор для стоматологий',
    year: '2026',
    stack: ['Python', 'LLM', 'PostgreSQL'],
    description:
      'Диалоговый администратор клиники: отвечает пациентам, собирает первичные данные и записывает на приём, передавая сложное человеку.',
    detail:
      'Сценарий с передачей оператору, учёт расписания и лиды в таблицу. Цель — не заменить администратора, а снять с него рутину первых сообщений.',
    link: 'https://github.com/BruceWayneBats/dentai',
    status: 'public',
  },
  {
    num: '04',
    title: 'Driada',
    tagline: 'сайт и моушн для бренда',
    year: '2026',
    stack: ['TypeScript', 'Motion', 'Vite'],
    description:
      'Кинематографичный лендинг: тяжёлая графика при лёгком весе — параллакс-сцены, видео-фон и анимация на скролле.',
    detail:
      'Сцены собраны на слоях и таймлайнах, медиа оптимизировано под мобильные сети. Адаптив не ломает ритм: на узком экране остаётся тот же кадр, только крупнее.',
    link: 'https://github.com/BruceWayneBats/driada-demo-motion',
    status: 'public',
  },
  {
    num: '05',
    title: 'Заявки в Telegram',
    tagline: 'четыре лендинга для локального бизнеса',
    year: '2025',
    stack: ['TypeScript', 'Vite', 'Telegram Bot API'],
    description:
      'Барбершоп, глэмпинг, ремонт и магазин: сайты, где форма уходит прямо в Telegram — без CRM и лишнего бэкенда.',
    detail:
      'Один переиспользуемый каркас и четыре разных визуальных языка. Быстрый первый экран, честные состояния форм, заявка приходит владельцу за секунду.',
    link: 'https://github.com/BruceWayneBats/portfolio',
    status: 'public',
  },
  {
    num: '06',
    title: 'Трекер-боты',
    tagline: 'деньги, сон и тренировки в переписке',
    year: '2025',
    stack: ['Python', 'SQLite', 'ЮKassa'],
    description:
      'Telegram-бот, который ведёт расходы, сон и спорт, присылает напоминания по Москве и продаёт подписку за 200 ₽ в месяц.',
    detail:
      'Команды работают по-русски текстом, есть годовые срезы и отмена последней записи. Платежи через ЮKassa, продление автоматическое, спортивная функция включается вручную.',
    status: 'private',
  },
]

export interface StackGroup {
  title: string
  note: string
  items: Array<{ name: string; level: number }>
}

export const stack: StackGroup[] = [
  {
    title: 'Языки',
    note: 'чем думаю',
    items: [
      { name: 'TypeScript', level: 0.92 },
      { name: 'Python', level: 0.9 },
      { name: 'C++', level: 0.64 },
      { name: 'SQL', level: 0.78 },
    ],
  },
  {
    title: 'Фронтенд',
    note: 'что видно',
    items: [
      { name: 'HTML / CSS', level: 0.95 },
      { name: 'Canvas 2D', level: 0.88 },
      { name: 'GSAP / ScrollTrigger', level: 0.86 },
      { name: 'Vite / Astro', level: 0.84 },
    ],
  },
  {
    title: 'Бэкенд и данные',
    note: 'что держит',
    items: [
      { name: 'Node.js', level: 0.88 },
      { name: 'FastAPI', level: 0.82 },
      { name: 'SQLite / Postgres', level: 0.8 },
      { name: 'Redis', level: 0.62 },
    ],
  },
  {
    title: 'Инфраструктура',
    note: 'что не падает',
    items: [
      { name: 'Docker', level: 0.86 },
      { name: 'Linux', level: 0.84 },
      { name: 'Nginx', level: 0.78 },
      { name: 'Ansible / Xray', level: 0.72 },
    ],
  },
  {
    title: 'Дизайн и моушн',
    note: 'как выглядит',
    items: [
      { name: 'Типографика', level: 0.86 },
      { name: 'Figma', level: 0.8 },
      { name: 'Motion / GSAP', level: 0.84 },
      { name: 'Сетки и ритм', level: 0.88 },
    ],
  },
  {
    title: 'AI и инструменты',
    note: 'что ускоряет',
    items: [
      { name: 'Claude API', level: 0.86 },
      { name: 'Whisper / STT', level: 0.78 },
      { name: 'LLM-оркестрация', level: 0.8 },
      { name: 'Git / Playwright', level: 0.88 },
    ],
  },
]

function meter(level: number): string {
  const filled = Math.round(level * 10)
  return `${'#'.repeat(filled)}${'-'.repeat(10 - filled)}`
}

export function renderWorks(host: HTMLElement): void {
  host.innerHTML = works
    .map((w, i) => {
      const link = w.link
        ? `<a class="work__link" href="${w.link}" target="_blank" rel="noopener">
             <span>смотреть код</span><span aria-hidden="true">↗</span>
           </a>`
        : `<p class="work__link work__link--muted"><span>приватный проект</span><span aria-hidden="true">⌁</span></p>`
      const tags = w.stack.map((s) => `<li>${s}</li>`).join('')
      return `
      <article class="work" data-work>
        <h3 class="work__heading">
          <button class="work__row" type="button" aria-expanded="false" aria-controls="work-panel-${i}" id="work-btn-${i}">
            <span class="work__num">${w.num}</span>
            <span class="work__title">
              <span class="work__name">${w.title}</span>
              <span class="work__tagline">${w.tagline}</span>
            </span>
            <span class="work__year">${w.year}</span>
            <span class="work__stack">${w.stack.slice(0, 3).join(' · ')}</span>
            <span class="work__toggle" aria-hidden="true"><i></i><i></i></span>
          </button>
        </h3>
        <div class="work__panel" id="work-panel-${i}" role="region" aria-labelledby="work-btn-${i}" hidden>
          <div class="work__panel-in">
            <p class="work__desc">${w.description}</p>
            <p class="work__detail">${w.detail}</p>
            <ul class="work__tags">${tags}</ul>
            ${link}
          </div>
        </div>
      </article>`
    })
    .join('')
}

export function renderStack(host: HTMLElement): void {
  host.innerHTML = stack
    .map(
      (g, i) => `
      <section class="stack__group">
        <header class="stack__head">
          <h3>${g.title}</h3>
          <span class="stack__note">${String(i + 1).padStart(2, '0')} · ${g.note}</span>
        </header>
        <ul class="stack__list">
          ${g.items
            .map(
              (it) => `<li>
                <span class="stack__name">${it.name}</span>
                <span class="stack__meter" aria-hidden="true"><b>${meter(it.level).replace(/-/g, '')}</b><i>${'-'.repeat(10 - Math.round(it.level * 10))}</i></span>
                <span class="stack__pct">${Math.round(it.level * 100)}</span>
              </li>`,
            )
            .join('')}
        </ul>
      </section>`,
    )
    .join('')
}
