export function getEle(el: string, context?: HTMLElement) {
  if (!el) return
  return (context || document).querySelector(el) as HTMLElement
}

export function $$(el: string, context?: HTMLElement) {
  if (!el) return []
  return Array.from((context || document).querySelectorAll(el))  as HTMLElement[]
}

export function uuid() {
  return (Math.random() + 1).toString(36).substring(4)
}

export function scrollAndBlink(scrollTarget: HTMLElement) {
  scrollTarget?.scrollIntoView({ behavior: 'smooth', block: 'center', })
  scrollTarget?.classList.add('alerts-border')
  setTimeout(() => {
    scrollTarget?.classList.remove('alerts-border')
  }, 3000)
}