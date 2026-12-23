import { BarChart, HeatmapChart, LineChart } from 'echarts/charts'
import { DataZoomInsideComponent, DataZoomSliderComponent, GridComponent, TooltipComponent, VisualMapContinuousComponent } from 'echarts/components'
import { init, use as register, type EChartsType } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { colors } from '../content'
import type { Theme } from '../lib/prefs'

register([BarChart, HeatmapChart, LineChart, GridComponent, TooltipComponent, VisualMapContinuousComponent, DataZoomInsideComponent, DataZoomSliderComponent, CanvasRenderer])

export type { EChartsType }
export const create = (el: HTMLElement) => init(el, null, { renderer: 'canvas' })

/** The chart with its title and period on it, so the picture still makes sense in an email. */
export async function toPng(chart: EChartsType, title: string, subtitle: string, legend: { name: string; color: string }[], theme: Theme): Promise<string> {
  const c = colors[theme]
  const image = new Image()
  image.src = chart.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: c.panel, excludeComponents: ['dataZoom'] })
  await image.decode()
  const canvas = document.createElement('canvas')
  const head = legend.length ? 200 : 150, pad = 40
  canvas.width = image.width + pad * 2
  canvas.height = image.height + head + pad
  const g = canvas.getContext('2d')
  if (!g) throw new Error('No canvas')
  g.fillStyle = c.panel
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.fillStyle = c.ink
  g.font = '700 40px "Bricolage Grotesque Variable", sans-serif'
  g.fillText(title, pad, 72, canvas.width - pad * 2)
  g.fillStyle = c.soft
  g.font = '400 26px "Hanken Grotesk Variable", sans-serif'
  g.fillText(subtitle, pad, 114, canvas.width - pad * 2)
  let x = pad
  for (const { name, color } of legend) {
    // Colours arrive as CSS variables.
    g.fillStyle = color.startsWith('var(') ? getComputedStyle(document.documentElement).getPropertyValue(color.slice(4, -1)).trim() : color
    g.fillRect(x, 153, 32, 6)
    g.fillStyle = c.soft
    g.fillText(name, x + 44, 164)
    x += 44 + g.measureText(name).width + 36
  }
  g.drawImage(image, pad, head)
  return canvas.toDataURL('image/png')
}
