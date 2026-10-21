import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t, getLang } from '../lib/i18n.js'
import { fmtDate } from '../lib/format.js'
import { DATA_CATEGORIES } from '../../../api/coach/core/categories.js'
import { requestReview, requestPlan, requestDebrief } from '../lib/coach-api.js'
import { appendChat } from '../lib/coach.js'
import { bwSheet, measurementsSheet } from '../sheets.jsx'
import Icon from '../components/Icon.jsx'
import { Switch, Button } from '../components/ui.jsx'

export default function CoachRequestSheet({
  close,
  initialKind = 'review',
  initialNote = '',
  initialRoutineId = null,
  initialWorkoutId = null,
  onSent
}) {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const openSheet = useUI(s => s.openSheet)
  const toast = useUI(s => s.toast)

  const isFa = getLang() === 'fa'
  const [kind, setKind] = useState(initialKind)
  const [note, setNote] = useState(initialNote)
  const [routineId, setRoutineId] = useState(initialRoutineId || S.routines?.[0]?.id || '')
  
  const allWorkouts = useMemo(() => (S.workouts || []).filter(w => w && w.d), [S.workouts])
  const lastWorkout = allWorkouts[allWorkouts.length - 1] || null
  const [workoutId, setWorkoutId] = useState(initialWorkoutId || lastWorkout?.id || '')
  const [busy, setBusy] = useState(false)

  // Default category preferences from store or default all true
  const savedPrefs = S.coachDataPrefs || {}
  const [categories, setCategories] = useState({
    plan: savedPrefs.plan !== false,
    profile: savedPrefs.profile !== false,
    training: savedPrefs.training !== false,
    bodyweight: savedPrefs.bodyweight !== false,
    measurements: savedPrefs.measurements !== false,
    notes: savedPrefs.notes !== false,
    limitations: savedPrefs.limitations !== false,
    prefs: savedPrefs.prefs !== false
  })

  // Data status definitions and checks
  const dataStatus = useMemo(() => {
    const profile = S.coach?.profile || {}
    const hasProfile = !!(profile.goal || profile.experience || (profile.equipment || []).length > 0)
    const hasLimitations = !!(profile.limitations && profile.limitations.trim().length > 0)
    const routinesCount = (S.routines || []).length
    const workoutsCount = allWorkouts.length
    const bwList = (S.bodyweight || []).filter(b => b && b.w)
    const latestBw = bwList[bwList.length - 1]
    const msList = S.measurements || []
    const latestMs = msList[msList.length - 1]
    const hasNotes = allWorkouts.some(w => w.note || w.notes || w.feeling || (w.entries || []).some(en => en.note))

    return {
      profile: {
        hasData: hasProfile,
        summary: hasProfile
          ? `${profile.goal ? t(profile.goal) : (isFa ? 'هدف مشخص' : 'Goal set')} · ${profile.daysPerWeek || 3} ${isFa ? 'روز در هفته' : 'days/wk'}`
          : null,
        emptyText: isFa ? 'اطلاعات هدف و سابقه ورزشی تکمیل نشده است' : 'Intake profile and goals not filled',
        actionText: isFa ? 'تکمیل پروفایل' : 'Fill Profile',
        onAction: () => { close(); nav('/coach/intake?edit=1') }
      },
      plan: {
        hasData: routinesCount > 0,
        summary: routinesCount > 0
          ? `${routinesCount} ${isFa ? 'روتین تمرینی فعال' : 'active routines'}`
          : null,
        emptyText: isFa ? 'هیچ روتین یا برنامه تمرینی ایجاد نشده است' : 'No workout routines created yet',
        actionText: isFa ? 'ایجاد برنامه' : 'Create Plan',
        onAction: () => { close(); nav('/plan') }
      },
      training: {
        hasData: workoutsCount > 0,
        summary: workoutsCount > 0
          ? `${workoutsCount} ${isFa ? 'جلسه تمرین ثبت‌شده' : 'logged workouts'} (${isFa ? 'آخرین:' : 'latest:'} ${fmtDate(allWorkouts[workoutsCount - 1]?.d)})`
          : null,
        emptyText: isFa ? 'هنوز تمرینی در سیستم ثبت نشده است' : 'No workouts logged yet',
        actionText: null,
        onAction: null
      },
      bodyweight: {
        hasData: bwList.length > 0,
        summary: bwList.length > 0
          ? `${latestBw?.w} ${S.unit || 'kg'} (${fmtDate(latestBw?.d)}) · ${isFa ? 'هدف:' : 'goal:'} ${S.targetW ? S.targetW + ' ' + (S.unit || 'kg') : (isFa ? 'تعیین‌نشده' : 'none')}`
          : null,
        emptyText: isFa ? 'هیچ رکورد وزنی ثبت نشده است' : 'No weight entries logged yet',
        actionText: isFa ? 'ثبت وزن' : 'Log Weight',
        onAction: () => bwSheet()
      },
      measurements: {
        hasData: msList.length > 0,
        summary: msList.length > 0
          ? `${msList.length} ${isFa ? 'رکورد ثبت ابعاد' : 'measurement logs'} (${isFa ? 'آخرین:' : 'latest:'} ${fmtDate(latestMs?.d)})`
          : null,
        emptyText: isFa ? 'هیچ اندازه‌گیری دور بدن یا درصد چربی ثبت نشده است' : 'No body circumferences logged yet',
        actionText: isFa ? 'ثبت ابعاد بدن' : 'Log Measurements',
        onAction: () => measurementsSheet()
      },
      notes: {
        hasData: hasNotes,
        summary: hasNotes
          ? (isFa ? 'شامل یادداشت‌ها، بازخورد خستگی و نکات جلسات' : 'Includes session notes and effort feedback')
          : null,
        emptyText: isFa ? 'یادداشتی در جلسات تمرینی شما ثبت نشده است' : 'No notes written in workouts yet',
        actionText: null,
        onAction: null
      },
      limitations: {
        hasData: hasLimitations,
        summary: hasLimitations
          ? profile.limitations.slice(0, 45) + (profile.limitations.length > 45 ? '…' : '')
          : null,
        emptyText: isFa ? 'محدودیت یا آسیبی در پروفایل ثبت نشده است' : 'No injuries or limitations specified',
        actionText: isFa ? 'ثبت محدودیت' : 'Add Limitations',
        onAction: () => { close(); nav('/coach/intake?edit=1') }
      },
      prefs: {
        hasData: true,
        summary: `${S.unit || 'kg'} · ${isFa ? 'مقیاس فشار:' : 'Effort:'} ${String(S.effort || 'rpe').toUpperCase()}`,
        emptyText: null,
        actionText: null,
        onAction: null
      }
    }
  }, [S, allWorkouts, isFa, close, nav, openSheet])

  const toggleCategory = key => {
    // Cannot toggle ON if there is no data
    if (!dataStatus[key]?.hasData && !categories[key]) {
      toast(isFa ? 'این بخش خالی است؛ ابتدا باید اطلاعات آن را ثبت کنید' : 'This section is empty. Please log data first.')
      return
    }
    setCategories(prev => ({ ...prev, [key]: !prev[key] }))
  }

  // Categories config metadata
  const categoryDefs = [
    {
      key: 'profile',
      priority: 'core',
      priorityLabel: isFa ? 'اولویت بالا · اهداف' : 'Core Priority · Goals',
      title: isFa ? 'پروفایل و اهداف ورزشی' : 'Athlete Profile & Goals',
      desc: isFa ? 'هدف تمرین (عضله‌سازی/قدرت/چربی‌سوزی)، روزهای تمرین و تجهیزات در دسترس' : 'Goal, experience level, workout days per week, and available equipment',
      icon: 'person'
    },
    {
      key: 'plan',
      priority: 'core',
      priorityLabel: isFa ? 'اولویت بالا · ساختار' : 'Core Priority · Plan Structure',
      title: isFa ? 'برنامه تمرینی فعلی' : 'Current Workout Plan',
      desc: isFa ? 'روتین‌ها، حرکات، بازه ست‌ها و تکرارها، سیستم پیشرفت و جدول هفتگی' : 'Routines, exercises, target sets/reps, progression models and schedule',
      icon: 'calendar'
    },
    {
      key: 'training',
      priority: 'core',
      priorityLabel: isFa ? 'اولویت بالا · عملکرد' : 'Core Priority · Performance',
      title: isFa ? 'تاریخچه و سوابق تمرینات' : 'Workout History & Logs',
      desc: isFa ? 'ست‌های اجرا شده، وزنه‌های کاری، تکرارها، زمان و فشار تمرینات (RPE/RIR)' : 'Logged sets, weights, reps, durations, effort ratings and completed sessions',
      icon: 'chart'
    },
    {
      key: 'bodyweight',
      priority: 'biometrics',
      priorityLabel: isFa ? 'شاخص بدنی · وزن' : 'Biometrics · Body Weight',
      title: isFa ? 'روند وزن بدن و وزن هدف' : 'Body Weight & Target Goal',
      desc: isFa ? 'تاریخچه تغییرات وزن در هفته‌های اخیر و وزن ایده‌آل تعیین‌شده' : 'Recent weigh-in history and target goal weight for progress tracking',
      icon: 'scale'
    },
    {
      key: 'measurements',
      priority: 'biometrics',
      priorityLabel: isFa ? 'شاخص بدنی · سایز و چربی' : 'Biometrics · Composition',
      title: isFa ? 'ابعاد بدن و درصد چربی' : 'Body Circumferences & Fat %',
      desc: isFa ? 'سایز دور کمر، سینه، بازو، ران و درصد چربی جهت تحلیل دقیق ترکیب بدنی' : 'Tape measurements (waist, chest, arms) and body fat % for body composition',
      icon: 'ruler'
    },
    {
      key: 'notes',
      priority: 'qualitative',
      priorityLabel: isFa ? 'بازخورد کیفی · احساس تمرین' : 'Qualitative · Feedback',
      title: isFa ? 'یادداشت‌ها و فیدبک تمرینات' : 'Workout Notes & Session Feedback',
      desc: isFa ? 'یادداشت‌های متنی اختصاصی، سطح خستگی و حس اجرای تمرینات' : 'Custom workout notes, recovery feelings, and exercise-specific comments',
      icon: 'pencil'
    },
    {
      key: 'limitations',
      priority: 'safety',
      priorityLabel: isFa ? 'ایمنی و سلامت · آسیب‌ها' : 'Safety & Health · Limitations',
      title: isFa ? 'محدودیت‌ها و آسیب‌دیدگی‌ها' : 'Injuries & Health Limitations',
      desc: isFa ? 'آسیب‌های مفصلی، دردهای موضعی یا تمرینات ممنوعه برای طراحی ایمن' : 'Joint issues, past injuries, physical limits or restricted movements',
      icon: 'shield'
    },
    {
      key: 'prefs',
      priority: 'context',
      priorityLabel: isFa ? 'زمینه کلی · تنظیمات' : 'Context · Settings',
      title: isFa ? 'تنظیمات پایه و مقیاس فشار' : 'Units & Effort Preferences',
      desc: isFa ? 'واحد وزنی (کیلوگرم/پوند)، زبان برنامه و سیستم سنجش فشار (RPE / RIR)' : 'Weight unit, application language, and effort rating scale',
      icon: 'gear'
    }
  ]

  // Count active selections that have data
  const activeCount = Object.entries(categories).filter(([k, v]) => v && dataStatus[k]?.hasData).length

  // Validation according to task
  const validationError = useMemo(() => {
    if (kind === 'debrief' && !allWorkouts.length) {
      return isFa ? 'برای تحلیل جلسه تمرینی، ابتدا باید حداقل یک تمرین ثبت کرده باشید.' : 'You must have at least one logged workout to request a debrief.'
    }
    if (kind === 'improve' && !(S.routines || []).length) {
      return isFa ? 'برای بهبود روتین، ابتدا باید حداقل یک برنامه تمرینی داشته باشید.' : 'You need at least one routine to request an improvement.'
    }
    return null
  }, [kind, allWorkouts.length, S.routines, isFa])

  const submit = async () => {
    if (validationError || busy) return
    setBusy(true)

    // Save preferences in store
    update(s => {
      s.coachDataPrefs = { ...categories }
    })

    try {
      const selectedRoutine = (S.routines || []).find(r => r.id === routineId)
      let displayMessage = ''

      if (kind === 'debrief') {
        const w = allWorkouts.find(x => x.id === workoutId) || lastWorkout
        displayMessage = note.trim()
          ? `${isFa ? 'تحلیل جلسه' : 'Debrief on'} ${w?.name || ''}: ${note.trim()}`
          : (w?.name ? t('How did my {0} session go?', w.name) : t('How did my last workout go?'))
        await requestDebrief(w?.id || null, { categories, note: note.trim() || undefined })
      } else if (kind === 'create') {
        displayMessage = note.trim()
          ? `${isFa ? 'طراحی برنامه جدید:' : 'New Plan:'} ${note.trim()}`
          : t('Build me a fresh plan from my answers.')
        await requestPlan(S.coach?.profile, { categories, note: note.trim() || undefined })
      } else if (kind === 'improve') {
        const prompt = note.trim()
          ? `${isFa ? 'بهبود روتین' : 'Improve routine'} “${selectedRoutine?.name || ''}”: ${note.trim()}`
          : t('Focus only on my routine “{0}”. Improve it: exercise choice, order, sets and reps, rep ranges, progression. Leave the other routines alone.', selectedRoutine?.name || '')
        displayMessage = prompt
        await requestReview(prompt, { categories })
      } else {
        // review or custom
        displayMessage = note.trim()
          ? note.trim()
          : t('Have a look at my training and tell me what you would change.')
        await requestReview(note.trim() || '', { categories })
      }

      update(s => appendChat(s, { role: 'user', kind: 'text', text: displayMessage }))
      close()
      if (onSent) onSent()
    } catch (e) {
      toast(e.message || (isFa ? 'ارسال درخواست با خطا مواجه شد' : 'Could not send request'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="req-sheet">
      <div className="req-header">
        <div className="req-header-top">
          <div className="req-header-titles">
            <h2>{isFa ? 'فرم ارسال درخواست به مربی هوشمند' : 'AI Coach Request Form'}</h2>
            <div className="req-sub">
              {isFa
                ? 'تنظیم دقیق نوع درخواست، انتخاب هوشمندانه داده‌ها و تکمیل بخش‌های خالی'
                : 'Configure task type, fine-tune transmitted data, and complete missing sections'}
            </div>
          </div>
          <button className="iconbtn" onClick={close} aria-label={t('Close')}>
            <Icon name="xmark" />
          </button>
        </div>

        {/* Task Type Tabs */}
        <div className="req-kinds">
          <button
            type="button"
            className={'req-kind-btn' + (kind === 'review' ? ' on' : '')}
            onClick={() => setKind('review')}
          >
            <Icon name="sparkles" />
            <span>{isFa ? 'تحلیل و بازبینی' : 'Full Review'}</span>
          </button>
          <button
            type="button"
            className={'req-kind-btn' + (kind === 'create' ? ' on' : '')}
            onClick={() => setKind('create')}
          >
            <Icon name="rocket" />
            <span>{isFa ? 'طراحی برنامه' : 'New Plan'}</span>
          </button>
          <button
            type="button"
            className={'req-kind-btn' + (kind === 'debrief' ? ' on' : '')}
            onClick={() => setKind('debrief')}
          >
            <Icon name="checkCircle" />
            <span>{isFa ? 'تحلیل جلسه' : 'Last Workout'}</span>
          </button>
          <button
            type="button"
            className={'req-kind-btn' + (kind === 'improve' ? ' on' : '')}
            onClick={() => setKind('improve')}
          >
            <Icon name="wrench" />
            <span>{isFa ? 'بهبود روتین' : 'Improve Routine'}</span>
          </button>
          <button
            type="button"
            className={'req-kind-btn' + (kind === 'custom' ? ' on' : '')}
            onClick={() => setKind('custom')}
          >
            <Icon name="list" />
            <span>{isFa ? 'مشاوره آزاد' : 'Custom'}</span>
          </button>
        </div>
      </div>

      <div className="req-scroll">
        {/* Context Pickers */}
        {kind === 'improve' && (
          <div className="req-box">
            <div className="req-box-label">{isFa ? 'انتخاب روتین برای بهبود:' : 'Select routine to improve:'}</div>
            {(S.routines || []).length > 0 ? (
              <select
                className="input req-select"
                value={routineId}
                onChange={e => setRoutineId(e.target.value)}
              >
                {(S.routines || []).map(r => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.ex?.length || 0} {isFa ? 'حرکت' : 'exercises'})
                  </option>
                ))}
              </select>
            ) : (
              <div className="req-empty-banner">
                <Icon name="warning" />
                <span>{isFa ? 'شما هیچ روتینی ندارید. ابتدا باید یک برنامه بسازید.' : 'You have no routines yet.'}</span>
              </div>
            )}
          </div>
        )}

        {kind === 'debrief' && (
          <div className="req-box">
            <div className="req-box-label">{isFa ? 'انتخاب جلسه تمرینی جهت تحلیل:' : 'Select workout to debrief:'}</div>
            {allWorkouts.length > 0 ? (
              <select
                className="input req-select"
                value={workoutId}
                onChange={e => setWorkoutId(e.target.value)}
              >
                {allWorkouts.slice(-10).reverse().map(w => (
                  <option key={w.id} value={w.id}>
                    {fmtDate(w.d)} · {w.name || (isFa ? 'تمرین' : 'Workout')}
                  </option>
                ))}
              </select>
            ) : (
              <div className="req-empty-banner">
                <Icon name="warning" />
                <span>{isFa ? 'هیچ تمرین ثبت‌شده‌ای یافت نشد.' : 'No logged workouts found.'}</span>
              </div>
            )}
          </div>
        )}

        {/* Free-text Prompt Box */}
        <div className="req-box">
          <div className="req-box-label">
            {isFa ? 'متن درخواست، سوال یا نکات ویژه شما:' : 'Your message or special instructions:'}
          </div>
          <textarea
            className="field area req-textarea"
            rows={3}
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder={
              kind === 'review'
                ? (isFa ? 'مثال: روی رشد عضلات زیربغل تمرکز کن، احساس می‌کنم خستگی پایین‌تنه زیاده...' : 'e.g. Focus on back hypertrophy, check if legs volume is excessive...')
                : kind === 'create'
                  ? (isFa ? 'مثال: برنامه ۴ روزه با تمرکز بر بالاتنه و با استفاده از دمبل و هالتر...' : 'e.g. 4-day upper/lower split focused on shoulders with dumbbells and barbell...')
                  : kind === 'debrief'
                    ? (isFa ? 'مثال: در ست پایانی پرس سینه افت توان داشتم، چطور ریکاوری رو بهتر کنم؟' : 'e.g. Had early fatigue on bench press, how can I improve pacing?')
                    : kind === 'improve'
                      ? (isFa ? 'مثال: حرکت اسکوات رو با حرکت مناسب برای کاهش فشار کمر عوض کن...' : 'e.g. Replace squats with an exercise that reduces lower back load...')
                      : (isFa ? 'هرگونه سوال در رابطه با تمرین، تغذیه، ریکاوری یا اجرای حرکات...' : 'Ask anything regarding training, technique, volume or recovery...')
            }
          />
        </div>

        {/* Data Selection Section */}
        <div className="req-section-title">
          <Icon name="shield" />
          <span>{isFa ? 'انتخاب اطلاعات قابل ارسال به هوش مصنوعی' : 'Select Data Transmitted to AI'}</span>
          <span className="req-pill-count">
            {activeCount} {isFa ? 'از' : 'of'} {categoryDefs.length}
          </span>
        </div>
        <div className="req-section-hint">
          {isFa
            ? 'بخش‌های خالی ابتدا باید تکمیل شوند تا امکان ارسال آن‌ها وجود داشته باشد. بخش‌های دارای اولویت بالا برای دقت مربی حیاتی هستند.'
            : 'Empty sections must be completed before they can be selected. Core priority items are essential for coaching accuracy.'}
        </div>

        <div className="req-cards">
          {categoryDefs.map(cat => {
            const st = dataStatus[cat.key]
            const isEnabled = categories[cat.key] && st.hasData
            const isEmpty = !st.hasData

            return (
              <div
                key={cat.key}
                className={'req-card' + (isEnabled ? ' active' : '') + (isEmpty ? ' empty' : '')}
                onClick={e => {
                  // If clicking outside the switch or action button, toggle if has data
                  if (e.target.closest('button')) return
                  toggleCategory(cat.key)
                }}
              >
                <div className="req-card-top">
                  <div className="req-card-icon">
                    <Icon name={cat.icon} />
                  </div>
                  <div className="req-card-titles">
                    <div className="req-card-h">
                      <b>{cat.title}</b>
                      <span className={'priority-badge ' + cat.priority}>
                        {cat.priorityLabel}
                      </span>
                    </div>
                    <div className="req-card-desc">{cat.desc}</div>
                  </div>
                  <div className="req-card-ctrl">
                    <Switch
                      checked={isEnabled}
                      disabled={isEmpty}
                      onChange={() => toggleCategory(cat.key)}
                      aria-label={cat.title}
                    />
                  </div>
                </div>

                <div className="req-card-status">
                  {st.hasData ? (
                    <div className="status-row filled">
                      <span className="status-dot green" />
                      <span className="status-txt">{st.summary}</span>
                    </div>
                  ) : (
                    <div className="status-row empty-state">
                      <div className="status-left">
                        <span className="status-badge empty">
                          {isFa ? 'خالی · ثبت نشده' : 'Empty · Not Logged'}
                        </span>
                        <span className="status-empty-txt">{st.emptyText}</span>
                      </div>
                      {st.actionText && st.onAction && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="req-fill-btn"
                          icon="plus"
                          onClick={e => {
                            e.stopPropagation()
                            st.onAction()
                          }}
                        >
                          {st.actionText}
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Footer */}
      <div className="req-footer">
        {validationError && (
          <div className="req-warn">
            <Icon name="warning" />
            <span>{validationError}</span>
          </div>
        )}
        <div className="req-footer-row">
          <Button variant="ghost" onClick={close} disabled={busy}>
            {t('Cancel')}
          </Button>
          <Button
            variant="primary"
            icon="sparkles"
            disabled={!!validationError || busy}
            onClick={submit}
          >
            {busy
              ? (isFa ? 'در حال ارسال…' : 'Sending…')
              : (isFa ? `ارسال به مربی هوشمند (${activeCount} بخش)` : `Send to AI Coach (${activeCount} items)`)}
          </Button>
        </div>
      </div>
    </div>
  )
}
