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

// 缓存border.css内容，避免重复注入
let borderCssInjected = false

// 将border.css注入到页面（影响原网页样式）
export async function injectBorderStyles(): Promise<void> {
  if (borderCssInjected) return
  
  // 检查是否已经注入过（防止重复）
  const existingStyle = document.getElementById('extension-border-styles')
  if (existingStyle) {
    borderCssInjected = true
    return
  }
  
  try {
    // 使用browser.runtime.getURL获取border.css文件URL
    // @ts-expect-error - WXT类型定义可能不完整，但运行时支持
    const cssUrl = browser.runtime.getURL('border.css')
    const cssResponse = await fetch(cssUrl)
    if (!cssResponse.ok) {
      throw new Error(`Failed to load border.css: ${cssResponse.statusText}`)
    }
    const cssText = await cssResponse.text()
    
    // 创建style元素并注入到页面head中
    const style = document.createElement('style')
    style.id = 'extension-border-styles'
    style.textContent = cssText
    document.head.appendChild(style)
    
    borderCssInjected = true
  } catch (error) {
    console.error('Failed to inject border styles:', error)
  }
}

// 缓存CSS内容，避免重复fetch
let cachedCssText: string | null = null

// 创建Shadow DOM容器并注入样式
export async function createShadowContainer(content: HTMLElement): Promise<HTMLElement> {
  const host = document.createElement('div')
  const shadowRoot = host.attachShadow({ mode: 'open' })
  
  // 获取编译后的CSS内容（使用缓存）
  if (!cachedCssText) {
    // 使用browser.runtime.getURL获取CSS文件URL
    // @ts-expect-error - WXT类型定义可能不完整，但运行时支持
    const cssUrl = browser.runtime.getURL('content-scripts/content.css')
    const cssResponse = await fetch(cssUrl)
    if (!cssResponse.ok) {
      throw new Error(`Failed to load CSS: ${cssResponse.statusText}`)
    }
    cachedCssText = await cssResponse.text()
  }
  
  // 创建style元素并注入CSS
  const style = document.createElement('style')
  style.textContent = cachedCssText
  shadowRoot.appendChild(style)
  
  // 将内容添加到Shadow DOM
  shadowRoot.appendChild(content)
  
  return host
}