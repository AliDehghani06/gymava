// @vitest-environment happy-dom
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import EquipmentPicker from './EquipmentPicker.jsx'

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
    root.render(<EquipmentPicker {...props} />)
  })
}

describe('EquipmentPicker component', () => {
  it('renders location name input and location types', () => {
    mount({ initialName: 'باشگاه اکسیژن', initialType: 'gym' })
    const input = host.querySelector('.eq-name-input')
    expect(input).toBeTruthy()
    expect(input.value).toBe('باشگاه اکسیژن')

    const typeButtons = host.querySelectorAll('.eq-type-btn')
    expect(typeButtons.length).toBe(4)
  })

  it('renders live coverage bar and metric', () => {
    mount({ initialName: 'باشگاه', initialEquipment: ['dumbbell', 'barbell'] })
    const statsMetric = host.querySelector('.eq-stats-metric')
    expect(statsMetric).toBeTruthy()
    expect(statsMetric.textContent).toMatch(/تمرین|exercises/)
  })

  it('renders equipment cards in the grid and toggles selection', () => {
    mount({ initialName: 'باشگاه', initialEquipment: ['cable'] })
    const cards = host.querySelectorAll('.eq-card')
    expect(cards.length).toBeGreaterThan(0)

    // Find the dumbbell card
    const dumbbellCard = [...cards].find(c => c.textContent.includes('دمبل') || c.textContent.includes('Dumbbell'))
    expect(dumbbellCard).toBeTruthy()

    // Toggle dumbbell on
    act(() => dumbbellCard.click())
    expect(dumbbellCard.classList.contains('selected')).toBe(true)

    // Toggle dumbbell off
    act(() => dumbbellCard.click())
    expect(dumbbellCard.classList.contains('selected')).toBe(false)
  })

  it('applies quick presets when clicked', () => {
    mount({ initialName: 'باشگاه', initialEquipment: [] })
    const presetBtns = host.querySelectorAll('.eq-preset-btn')
    expect(presetBtns.length).toBe(4)

    // Find standard gym preset button
    const stdBtn = [...presetBtns].find(b => b.textContent.includes('باشگاه معمولی') || b.textContent.includes('Standard Gym'))
    expect(stdBtn).toBeTruthy()
    act(() => stdBtn.click())

    // Multiple cards should now be selected
    const selectedCards = host.querySelectorAll('.eq-card.selected')
    expect(selectedCards.length).toBeGreaterThan(5)

    // Find clear button
    const clearBtn = [...presetBtns].find(b => b.textContent.includes('پاک کردن') || b.textContent.includes('Clear'))
    act(() => clearBtn.click())
    const selectedAfterClear = host.querySelectorAll('.eq-card.selected')
    // Only body weight remains
    expect(selectedAfterClear.length).toBeLessThanOrEqual(1)
  })

  it('filters equipment list when searching', () => {
    mount({ initialName: 'باشگاه' })
    const searchInput = host.querySelector('.eq-search-input')
    expect(searchInput).toBeTruthy()

    act(() => {
      searchInput.value = 'smith'
      searchInput.dispatchEvent(new Event('input', { bubbles: true }))
      // also fire onChange directly
      const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
      nativeSetter.call(searchInput, 'smith')
      searchInput.dispatchEvent(new Event('change', { bubbles: true }))
    })

    // Search filter should filter cards
    expect(host.textContent).toMatch(/Smith|اسمیت/)
  })

  it('calls onSave with updated payload on Save button click', () => {
    const onSave = vi.fn()
    mount({ initialName: 'باشگاه انقلاب', initialType: 'gym', initialEquipment: ['dumbbell'], onSave })

    const saveBtn = [...host.querySelectorAll('button')].find(b => b.textContent.includes('ذخیره') || b.textContent.includes('Save'))
    expect(saveBtn).toBeTruthy()
    act(() => saveBtn.click())

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      name: 'باشگاه انقلاب',
      type: 'gym',
      equipment: expect.arrayContaining(['dumbbell'])
    }))
  })
})
