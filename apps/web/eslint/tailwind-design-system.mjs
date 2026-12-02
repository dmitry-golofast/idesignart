/**
 * Движок Tailwind v4 для локальных правил ESLint.
 *
 * Загружает тему проекта из assets/css/main.css тем же способом, что и расширение
 * Tailwind CSS IntelliSense (`__unstable__loadDesignSystem` из @tailwindcss/node).
 * Расширение в редакторе берёт tailwindcss из проекта, поэтому правило и диагностика
 * расширения считают канонические классы одним движком и совпадают. Версия
 * @tailwindcss/node должна идти в ногу с tailwindcss и @tailwindcss/vite.
 *
 * Движок грузится один раз при загрузке конфига ESLint. Если CSS темы изменился
 * (в долго живущем сервере ESLint в редакторе), при следующем прогоне запускается
 * фоновая перезагрузка — до её окончания правило пользуется прежней темой.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { __unstable__loadDesignSystem } from '@tailwindcss/node'

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cssDir = path.join(appRoot, 'assets', 'css')
const cssEntry = path.join(cssDir, 'main.css')

const errorText = error => (error instanceof Error ? error.message : String(error))

// «Отпечаток» CSS-файлов проекта: изменился — тему надо перечитать
function fingerprint() {
  return fs.readdirSync(cssDir)
    .filter(file => file.endsWith('.css'))
    .sort()
    .map((file) => {
      const { mtimeMs, size } = fs.statSync(path.join(cssDir, file))
      return `${file}:${mtimeMs}:${size}`
    })
    .join('|')
}

async function load() {
  const designSystem = await __unstable__loadDesignSystem(fs.readFileSync(cssEntry, 'utf8'), { base: cssDir })
  // Отпечаток берём после чтения: если файл поменяли во время загрузки,
  // следующий прогон это заметит и перечитает ещё раз
  return { designSystem, fingerprint: fingerprint(), error: null }
}

function failed(fingerprintValue, error) {
  return { designSystem: null, fingerprint: fingerprintValue, error: errorText(error) }
}

export const state = await load().then(
  result => result,
  error => failed(null, error),
)

let reloading = false

export function getDesignSystem() {
  if (reloading) {
    return state
  }

  let current
  try {
    current = fingerprint()
  } catch {
    // каталога со стилями нет — тема не загрузится, ниже это будет видно
    current = null
  }

  // Перезагружаемся, только если тема ещё не грузилась или CSS изменился
  if (state.designSystem && current === state.fingerprint) {
    return state
  }

  reloading = true
  load().then(
    (result) => {
      Object.assign(state, result)
    },
    (error) => {
      // Сломанный CSS во время правки не должен зациклить перезагрузки:
      // запоминаем текущий отпечаток и ждём следующего изменения файла
      Object.assign(state, failed(current, error))
    },
  ).finally(() => {
    reloading = false
  })
  return state
}
