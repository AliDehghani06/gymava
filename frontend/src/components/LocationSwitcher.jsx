import { useMemo } from 'react'
import Icon from './Icon.jsx'
import { countAvailableExercises } from '../lib/equipment.js'
import { getLang } from '../lib/i18n.js'
import './LocationSwitcher.css'

export default function LocationSwitcher({
  S,
  activeId = null,
  filterOn = false,
  onSelect,
  onManage,
  className = ''
}) {
  const isFa = getLang() === 'fa'
  const profiles = S?.equipProfiles || []

  // Pre-calculate coverage for each profile
  const coverages = useMemo(() => {
    const map = {}
    for (const p of profiles) {
      map[p.id] = countAvailableExercises(S, p)
    }
    return map
  }, [profiles, S])

  if (profiles.length === 0) {
    return (
      <div className={'loc-switcher ' + className}>
        <div className="loc-switcher-banner">
          <div className="loc-banner-info">
            <span className="loc-banner-icon">🏢</span>
            <span className="loc-banner-text">
              {isFa ? 'فیلتر بر اساس دستگاه‌های باشگاه شما' : 'Filter by your gym equipment'}
            </span>
          </div>
          {onManage && (
            <button
              type="button"
              className="loc-banner-btn"
              onClick={onManage}
              aria-label={isFa ? 'ثبت دستگاه‌ها' : 'Add location'}
            >
              <Icon name="plus" />
              <span>{isFa ? 'ثبت دستگاه‌ها' : 'Add location'}</span>
            </button>
          )}
        </div>
      </div>
    )
  }

  const isAllSelected = !filterOn || !activeId

  return (
    <div className={'loc-switcher ' + className}>
      <div className="loc-switcher-bar">
        {/* All Equipment Chip */}
        <button
          type="button"
          className={'loc-chip' + (isAllSelected ? ' active' : '')}
          onClick={() => onSelect?.(null)}
          aria-pressed={isAllSelected}
        >
          <span className="loc-chip-icon">🌐</span>
          <span className="loc-chip-name">{isFa ? 'همه تجهیزات' : 'All equipment'}</span>
        </button>

        {/* Location Profiles Chips */}
        {profiles.map(p => {
          const isSelected = filterOn && activeId === p.id
          const cov = coverages[p.id] || { percent: 100 }
          return (
            <button
              key={p.id}
              type="button"
              className={'loc-chip' + (isSelected ? ' active' : '')}
              onClick={() => onSelect?.(p.id)}
              aria-pressed={isSelected}
              title={p.name}
            >
              <span className="loc-chip-icon">{p.icon || '🏢'}</span>
              <span className="loc-chip-name">{p.name}</span>
              <span className="loc-chip-badge">{cov.percent}%</span>
            </button>
          )
        })}

        {/* Add/Manage Action Button */}
        {onManage && (
          <button
            type="button"
            className="loc-action-btn"
            onClick={onManage}
            title={isFa ? 'افزودن یا مدیریت باشگاه‌ها' : 'Add or manage locations'}
            aria-label={isFa ? 'افزودن یا مدیریت باشگاه‌ها' : 'Add or manage locations'}
          >
            <Icon name="plus" />
          </button>
        )}
      </div>
    </div>
  )
}
