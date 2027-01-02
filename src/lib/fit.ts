import type { InjectionKey } from 'vue'

/** How a view hands its scrolling area and its content to the shell, which sizes the window to them. */
export type PopoverFit = {
  attach: (scroller: HTMLElement | null, content: HTMLElement | null) => void
  detach: (content: HTMLElement | null) => void
}
export const fitKey: InjectionKey<PopoverFit> = Symbol('popover-fit')

export type Notice = { kind: 'error' | 'note'; text: string }
export const noticesKey: InjectionKey<() => Notice[]> = Symbol('notices')
