import { colors, shops } from '../content'
import type { Theme } from '../lib/prefs'

const font = '"Hanken Grotesk Variable", system-ui, sans-serif'
export const shopColor = (id: string, theme: Theme) => shops.find((s) => s.id === id)?.color[theme] ?? colors[theme].action
export const ramp = (theme: Theme) => { const c = colors[theme]; return [c.heat0, c.heat1, c.heat2, c.heat3, c.heat4] }

export const axisText = (theme: Theme) => ({ color: colors[theme].soft, fontFamily: font, fontSize: 12 })
export const quietAxis = (theme: Theme) => ({ axisLine: { lineStyle: { color: colors[theme].line } }, axisTick: { show: false }, axisLabel: axisText(theme) })
export const valueAxis = (theme: Theme) => ({ type: 'value' as const, splitNumber: 4, axisLabel: axisText(theme), splitLine: { lineStyle: { color: colors[theme].line, width: 1 } } })
export const frame = (more: object = {}) => ({ left: 0, right: 8, top: 12, bottom: 0, outerBoundsMode: 'same' as const, outerBoundsContain: 'axisLabel' as const, ...more })
export const valueLabel = (theme: Theme) => ({ show: true, color: colors[theme].ink, fontFamily: font, fontSize: 13, fontWeight: 600 as const })

export const tooltip = (theme: Theme) => ({
  backgroundColor: colors[theme].panel, borderColor: colors[theme].edge, borderWidth: 1, padding: [10, 14], confine: true,
  textStyle: { color: colors[theme].ink, fontFamily: font, fontSize: 14 }, extraCssText: 'border-radius:8px;box-shadow:0 8px 24px rgb(6 16 12 / .16);max-width:300px;white-space:normal',
})
export const pointer = (theme: Theme) => ({ type: 'line' as const, lineStyle: { color: colors[theme].edge, width: 1, type: 'solid' as const }, label: { show: false } })

/** Built from elements, never from HTML text: group names can come from a visitor's file. */
export function tip(title: string, rows: { value: string; label: string; color?: string }[], note?: string): HTMLElement {
  const box = document.createElement('div')
  const add = (parent: HTMLElement, tag: string, style: string, text = '') => {
    const el = document.createElement(tag)
    el.style.cssText = style
    el.textContent = text
    parent.append(el)
    return el
  }
  add(box, 'div', 'font-size:13px;opacity:.8;margin-bottom:4px', title)
  for (const r of rows) {
    const line = add(box, 'div', 'display:flex;align-items:center;gap:8px;line-height:1.6')
    if (r.color) add(line, 'span', `width:12px;height:3px;border-radius:2px;background:${r.color}`)
    add(line, 'strong', 'font-weight:650;font-variant-numeric:tabular-nums', r.value)
    add(line, 'span', 'font-size:13px;opacity:.8', r.label)
  }
  if (note) add(box, 'div', 'font-size:13px;margin-top:4px;max-width:240px', note)
  return box
}
