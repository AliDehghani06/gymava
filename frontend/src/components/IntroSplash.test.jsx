// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import IntroSplash from './IntroSplash.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

let host, root

beforeEach(() => {
  vi.useFakeTimers()
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.useRealTimers()
})

describe('IntroSplash', () => {
  it('renders SVG logo elements and wordmark', () => {
    act(() => {
      root.render(<IntroSplash onFinish={() => {}} />)
    })
    const splash = host.querySelector('.gymava-intro-splash')
    expect(splash).not.toBeNull()
    const svg = host.querySelector('.gymava-intro-svg')
    expect(svg).not.toBeNull()
    const title = host.querySelector('.gymava-intro-title')
    expect(title?.textContent).toContain('GYMAVA')
  })

  it('triggers onFinish after animation completes', () => {
    const onFinish = vi.fn()
    act(() => {
      root.render(<IntroSplash onFinish={onFinish} />)
    })
    expect(onFinish).not.toHaveBeenCalled()

    // Fast-forward 1250ms (initial timer) + 280ms (exit fade)
    act(() => {
      vi.advanceTimersByTime(1250)
    })
    expect(host.querySelector('.gymava-intro-splash').classList.contains('fading')).toBe(true)

    act(() => {
      vi.advanceTimersByTime(280)
    })
    expect(onFinish).toHaveBeenCalledTimes(1)
  })

  it('allows clicking or tapping to skip and fast-exit', () => {
    const onFinish = vi.fn()
    act(() => {
      root.render(<IntroSplash onFinish={onFinish} />)
    })
    const splash = host.querySelector('.gymava-intro-splash')

    act(() => {
      splash.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(splash.classList.contains('fading')).toBe(true)

    act(() => {
      vi.advanceTimersByTime(120)
    })
    expect(onFinish).toHaveBeenCalledTimes(1)
  })
})
