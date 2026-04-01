export class ScreenManager {
  constructor() {
    this.container = document.querySelector('.container')
    this.primaryScreen = document.querySelector('.primary-screen')
    this.secondaryScreens = Array.from(document.querySelectorAll('.secondary-screen'))
  }

  open(panel) {
    if (!panel) return

    this.secondaryScreens.forEach(screen => {
      if (screen === panel) {
        screen.classList.add('open')
        screen.setAttribute('aria-hidden', 'false')
        if (typeof screen.scrollTo === 'function') {
          screen.scrollTo({ top: 0, behavior: 'instant' })
        } else {
          screen.scrollTop = 0
        }
      } else {
        screen.classList.remove('open')
        screen.setAttribute('aria-hidden', 'true')
      }
    })

    this.primaryScreen?.setAttribute('aria-hidden', 'true')
    this.container?.classList.add('screen-open')
  }

  close(panel) {
    if (panel) {
      panel.classList.remove('open')
      panel.setAttribute('aria-hidden', 'true')
    }

    const hasOpenScreen = this.secondaryScreens.some(screen => screen.classList.contains('open'))
    if (!hasOpenScreen) {
      this.primaryScreen?.setAttribute('aria-hidden', 'false')
      this.container?.classList.remove('screen-open')
    }
  }
}

export default ScreenManager
