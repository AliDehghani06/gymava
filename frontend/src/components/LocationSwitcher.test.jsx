// @vitest-environment happy-dom
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import LocationSwitcher from './LocationSwitcher.jsx'

let host, root

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

const mount = (props = {}) => {
  act(() => {
    root.render(<LocationSwitcher {...props} />)
  })
}

describe('LocationSwitcher component', () => {
  it('renders prompt banner when equipProfiles is empty and triggers onManage', () => {
    const onManage = vi.fn()
    mount({ S: { equipProfiles: [] }, onManage })

    const banner = host.querySelector('.loc-switcher-banner')
    expect(banner).toBeTruthy()
    expect(banner.textContent).toMatch(/فیلتر بر اساس دستگاه‌های باشگاه|Filter by your gym equipment/)

    const addBtn = host.querySelector('.loc-banner-btn')
    expect(addBtn).toBeTruthy()
    act(() => addBtn.click())
    expect(onManage).toHaveBeenCalledTimes(1)
  })

  it('renders profile chips and "All equipment" when profiles exist', () => {
    const profiles = [
      { id: 'loc1', name: 'باشگاه اکسیژن', type: 'gym', icon: '🏢', equipment: ['dumbbell', 'barbell'] },
      { id: 'loc2', name: 'خانه', type: 'home', icon: '🏠', equipment: ['dumbbell'] }
    ]
    mount({
      S: { equipProfiles: profiles, equipFilterOn: true, activeEquipId: 'loc1' },
      activeId: 'loc1',
      filterOn: true
    })

    const chips = host.querySelectorAll('.loc-chip')
    expect(chips.length).toBe(3) // All + 2 profiles
    expect(chips[0].textContent).toMatch(/همه تجهیزات|All equipment/)
    expect(chips[1].textContent).toMatch(/باشگاه اکسیژن/)
    expect(chips[2].textContent).toMatch(/خانه/)

    // loc1 should be active
    expect(chips[1].classList.contains('active')).toBe(true)
    expect(chips[0].classList.contains('active')).toBe(false)
  })

  it('highlights "All equipment" when filterOn is false', () => {
    const profiles = [
      { id: 'loc1', name: 'باشگاه', type: 'gym', icon: '🏢', equipment: ['cable'] }
    ]
    mount({
      S: { equipProfiles: profiles, equipFilterOn: false, activeEquipId: 'loc1' },
      activeId: 'loc1',
      filterOn: false
    })

    const allChip = host.querySelectorAll('.loc-chip')[0]
    expect(allChip.classList.contains('active')).toBe(true)
  })

  it('calls onSelect with profile ID when clicked', () => {
    const onSelect = vi.fn()
    const profiles = [
      { id: 'loc1', name: 'باشگاه', type: 'gym', icon: '🏢', equipment: ['cable'] },
      { id: 'loc2', name: 'خانه', type: 'home', icon: '🏠', equipment: [] }
    ]
    mount({
      S: { equipProfiles: profiles, equipFilterOn: false, activeEquipId: null },
      activeId: null,
      filterOn: false,
      onSelect
    })

    const chips = host.querySelectorAll('.loc-chip')
    act(() => chips[1].click())
    expect(onSelect).toHaveBeenCalledWith('loc1')

    act(() => chips[0].click())
    expect(onSelect).toHaveBeenCalledWith(null)
  })

  it('calls onManage when + button is clicked', () => {
    const onManage = vi.fn()
    const profiles = [
      { id: 'loc1', name: 'باشگاه', type: 'gym', icon: '🏢', equipment: [] }
    ]
    mount({
      S: { equipProfiles: profiles },
      onManage
    })

    const actionBtn = host.querySelector('.loc-action-btn')
    expect(actionBtn).toBeTruthy()
    act(() => actionBtn.click())
    expect(onManage).toHaveBeenCalledTimes(1)
  })
})
