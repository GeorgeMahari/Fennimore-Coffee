import type { AnchorHTMLAttributes, MouseEvent } from 'react'
import { href, navigate } from '../lib/router'

interface Props extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> { to: string; search?: string }

export function Link({ to, search = '', onClick, children, ...rest }: Props) {
  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    navigate(to, search)
  }
  return <a href={href(to, search)} onClick={go} {...rest}>{children}</a>
}
