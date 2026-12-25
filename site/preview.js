import {startMotion} from './organic-motion.js'
startMotion()
for (const button of document.querySelectorAll('.menu-toggle, .topic-toggle')) {
  const panel = document.getElementById(button.getAttribute('aria-controls'))
  function toggle(open) {
    button.setAttribute('aria-expanded', String(open))
    panel.classList.toggle('is-open', open)
    if (panel.id === 'topic-panel') {
      panel.inert = !open
      panel.setAttribute('aria-hidden', String(!open))
    } else button.setAttribute('aria-label', open ? 'סגירת התפריט' : 'פתיחת התפריט')
  }
  button.onclick = () => toggle(!panel.classList.contains('is-open'))
  document.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false) })
}
