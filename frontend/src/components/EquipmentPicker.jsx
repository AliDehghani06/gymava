import { useState, useMemo } from 'react'
import {
  EQUIPMENT_CATALOG,
  EQUIPMENT_CATEGORIES,
  STANDARD_GYM_EQUIPMENT_IDS,
  HOME_GYM_EQUIPMENT_IDS,
  equipmentImgUrl,
  equipmentLabel
} from '../lib/equipment-catalog.js'
import {
  LOCATION_TYPES,
  defaultLocationIcon,
  countAvailableExercises,
  ALWAYS_AVAILABLE
} from '../lib/equipment.js'
import { getLang, t } from '../lib/i18n.js'
import Icon from './Icon.jsx'
import { Button, TextField } from './ui.jsx'
import './EquipmentPicker.css'

export default function EquipmentPicker({
  initialName = '',
  initialType = 'gym',
  initialIcon = null,
  initialEquipment = [],
  title = null,
  onSave,
  onCancel
}) {
  const isFa = getLang() === 'fa'
  const [name, setName] = useState(initialName || '')
  const [type, setType] = useState(initialType || 'gym')
  const [icon, setIcon] = useState(initialIcon || defaultLocationIcon(initialType || 'gym'))
  const [checked, setChecked] = useState(() => new Set(initialEquipment && initialEquipment.length ? initialEquipment : [ALWAYS_AVAILABLE]))
  const [category, setCategory] = useState('all')
  const [search, setSearch] = useState('')

  // Handle location type selection
  const handleTypeSelect = (selectedType) => {
    setType(selectedType)
    setIcon(defaultLocationIcon(selectedType))
  }

  // Toggle equipment item
  const toggleItem = (id) => {
    setChecked(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        if (id !== ALWAYS_AVAILABLE) {
          next.delete(id)
        }
      } else {
        next.add(id)
      }
      return next
    })
  }

  // Quick preset handlers
  const applyPreset = (presetIds) => {
    setChecked(new Set([ALWAYS_AVAILABLE, ...presetIds]))
  }

  const selectAll = () => {
    setChecked(new Set(EQUIPMENT_CATALOG.map(e => e.id)))
  }

  const clearAll = () => {
    setChecked(new Set([ALWAYS_AVAILABLE]))
  }

  // Calculate live coverage metrics
  const coverage = useMemo(() => {
    return countAvailableExercises({
      equipProfiles: [{ id: 'temp', equipment: [...checked] }],
      activeEquipId: 'temp',
      equipFilterOn: true
    })
  }, [checked])

  // Filtered equipment list
  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase()
    return EQUIPMENT_CATALOG.filter(item => {
      if (category !== 'all' && item.category !== category) return false
      if (q) {
        const matchFa = item.nameFa?.toLowerCase().includes(q) || item.descFa?.toLowerCase().includes(q)
        const matchEn = item.nameEn?.toLowerCase().includes(q) || item.descEn?.toLowerCase().includes(q)
        const matchId = item.id.toLowerCase().includes(q)
        if (!matchFa && !matchEn && !matchId) return false
      }
      return true
    })
  }, [category, search])

  const handleSave = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    onSave?.({
      name: trimmed,
      type,
      icon,
      equipment: [...checked]
    })
  }

  return (
    <div className="eq-picker">
      <div className="row between">
        <h3 style={{ margin: 0 }}>{title || (initialName ? (isFa ? 'ویرایش محل تمرین' : 'Edit Location') : (isFa ? 'محل تمرین جدید' : 'New Location'))}</h3>
        {onCancel && (
          <button className="iconbtn" onClick={onCancel} aria-label={t('Close')}>
            <Icon name="xmark" />
          </button>
        )}
      </div>

      <div className="eq-loc-header">
        <TextField
          type="text"
          className="eq-name-input"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder={isFa ? 'نام مکان (مثلاً: باشگاه اکسیژن، خانه...)' : 'Location name (e.g. FitZone, Home...)'}
          maxLength={40}
        />

        <div className="eq-type-chips">
          {LOCATION_TYPES.map(loc => (
            <button
              key={loc.id}
              type="button"
              className={'eq-type-btn' + (type === loc.id ? ' active' : '')}
              onClick={() => handleTypeSelect(loc.id)}
            >
              <span>{loc.icon}</span>
              <span>{isFa ? loc.labelFa : loc.labelEn}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Live coverage stats bar */}
      <div className="eq-stats-card">
        <div className="eq-stats-top">
          <span className="eq-stats-title">
            {isFa
              ? `${checked.size} دستگاه انتخاب‌شده`
              : `${checked.size} equipment selected`}
          </span>
          <span className="eq-stats-metric">
            {isFa
              ? `${coverage.available} از ${coverage.total} تمرین (${coverage.percent}٪)`
              : `${coverage.available}/${coverage.total} exercises (${coverage.percent}%)`}
          </span>
        </div>
        <div className="eq-bar-wrap">
          <div className="eq-bar-fill" style={{ width: `${coverage.percent}%` }} />
        </div>
        <div className="eq-quick-presets">
          <button type="button" className="eq-preset-btn" onClick={() => applyPreset(STANDARD_GYM_EQUIPMENT_IDS)}>
            🏢 {isFa ? 'باشگاه معمولی' : 'Standard Gym'}
          </button>
          <button type="button" className="eq-preset-btn" onClick={() => applyPreset(HOME_GYM_EQUIPMENT_IDS)}>
            🏠 {isFa ? 'هوم‌جیم خانگی' : 'Home Setup'}
          </button>
          <button type="button" className="eq-preset-btn" onClick={selectAll}>
            {isFa ? 'انتخاب همه' : 'Select All'}
          </button>
          <button type="button" className="eq-preset-btn" onClick={clearAll}>
            {isFa ? 'پاک کردن' : 'Clear'}
          </button>
        </div>
      </div>

      {/* Search Input */}
      <div className="eq-search-wrapper">
        <span className="eq-search-icon"><Icon name="magnifier" /></span>
        <input
          type="text"
          className="eq-search-input"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder={isFa ? 'جستجوی نام یا مدل دستگاه…' : 'Search machine or equipment…'}
        />
      </div>

      {/* Category Tabs */}
      <div className="eq-cats-bar">
        {EQUIPMENT_CATEGORIES.map(cat => (
          <button
            key={cat.id}
            type="button"
            className={'eq-cat-tab' + (category === cat.id ? ' active' : '')}
            onClick={() => setCategory(cat.id)}
          >
            <Icon name={cat.icon} />
            <span>{isFa ? cat.titleFa : cat.titleEn}</span>
          </button>
        ))}
      </div>

      {/* Visual Cards Grid */}
      <div className="eq-grid">
        {filteredList.length === 0 ? (
          <div className="eq-empty-state">
            {isFa ? 'هیچ دستگاهی با این عنوان یافت نشد.' : 'No equipment found matching search.'}
          </div>
        ) : (
          filteredList.map(item => {
            const isSelected = checked.has(item.id)
            const imgUrl = equipmentImgUrl(item.id)
            return (
              <div
                key={item.id}
                className={'eq-card' + (isSelected ? ' selected' : '')}
                onClick={() => toggleItem(item.id)}
                role="checkbox"
                aria-checked={isSelected}
              >
                <div className="eq-card-badge">
                  {isSelected ? <Icon name="check" /> : null}
                </div>

                <div className="eq-card-thumb-wrap">
                  {imgUrl ? (
                    <img
                      src={imgUrl}
                      alt={item.nameEn}
                      className="eq-card-img"
                      loading="lazy"
                      onError={e => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex' }}
                    />
                  ) : null}
                  <div className="eq-card-thumb-fallback" style={{ display: imgUrl ? 'none' : 'flex' }}>
                    <Icon name={item.icon} />
                  </div>
                </div>

                <div className="eq-card-title">
                  {isFa ? item.nameFa : item.nameEn}
                </div>
                <div className="eq-card-sub">
                  {isFa ? item.nameEn : item.descEn}
                </div>
                <div className="eq-card-ex-count">
                  {isFa ? `${item.count} حرکت` : `${item.count} exercises`}
                </div>
              </div>
            )
          })
        )}
      </div>

      <div className="row" style={{ marginTop: 6, gap: 10 }}>
        {onCancel && (
          <Button variant="secondary" style={{ flex: 1 }} onClick={onCancel}>
            {t('Cancel')}
          </Button>
        )}
        <Button
          variant="primary"
          style={{ flex: 2 }}
          disabled={!name.trim()}
          onClick={handleSave}
        >
          {t('Save')}
        </Button>
      </div>
    </div>
  )
}
