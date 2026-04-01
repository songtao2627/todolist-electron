/** 与 index.html 内联引导脚本中的 key 保持一致 */
export const THEME_STORAGE_KEY = 'todolist-theme'

/** @typedef {'light' | 'dark' | 'system'} ThemeMode */

export function getThemePreference() {
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY)
    if (v === 'light' || v === 'dark' || v === 'system') return v
  } catch {
    /* ignore */
  }
  return 'system'
}

/**
 * @param {ThemeMode} mode
 */
export function setThemePreference(mode) {
  if (mode !== 'light' && mode !== 'dark' && mode !== 'system') return
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode)
  } catch {
    /* ignore */
  }
}

/** @type {(() => void) | null} */
let systemListener = null

/**
 * @param {ThemeMode} mode
 * @param {HTMLElement} [root]
 */
export function applyTheme(mode, root = document.documentElement) {
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  if (systemListener) {
    mq.removeEventListener('change', systemListener)
    systemListener = null
  }

  const setDark = isDark => {
    root.classList.toggle('dark', isDark)
  }

  if (mode === 'light') {
    setDark(false)
    root.dataset.theme = 'light'
  } else if (mode === 'dark') {
    setDark(true)
    root.dataset.theme = 'dark'
  } else {
    root.dataset.theme = 'system'
    systemListener = () => setDark(mq.matches)
    systemListener()
    mq.addEventListener('change', systemListener)
  }
}
