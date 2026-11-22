import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { DAYN, weekOrder, weekStartOf, uid, exCount, routineCount } from '../lib/format.js'
import { t } from '../lib/i18n.js'
import {
  dayAssignSheet,
  dayAddRoutineSheet,
  starterPlanSheet,
  planToolsSheet,
  confirmSheet,
  folderSheet,
  folderOptionsSheet,
  moveToFolderSheet,
} from '../sheets.jsx'
import Icon from '../components/Icon.jsx'
import { Button, Segmented } from '../components/ui.jsx'
import SwipeToDelete from '../components/SwipeToDelete.jsx'
import {
  deleteRoutine,
  archiveRoutine,
  unarchiveRoutine,
  archiveFolder,
  unarchiveFolder,
  createRoutineFolder,
  renameRoutineFolder,
  deleteRoutineFolder,
  setRoutineFolder,
  isRoutineArchived,
} from '../lib/routines.js'
import { tappable } from '../lib/use-sheet-keyboard.js'
import { glyphOf, DEFAULT_GLYPH } from '../lib/glyphs.js'
import { DEMO } from '../lib/demo.js'
import { MOBILE } from '../lib/mobile.js'
import { coachAvailable } from '../lib/coach.js'

export default function Plan() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const toast = useUI(s => s.toast)
  const config = useStore(s => s.config)
  const coachMode = useStore(s => s.coachLocal?.mode)
  const user = useStore(s => s.user)

  const [activeTab, setActiveTab] = useState('active') // 'active' | 'archived'
  const [collapsed, setCollapsed] = useState({})

  const showCoach = coachAvailable(config, user, { demo: DEMO, mobile: MOBILE, coachMode })

  const allRoutines = S.routines || []
  const allFolders = S.routineFolders || []

  const activeRoutines = allRoutines.filter(r => !isRoutineArchived(r, allFolders))
  const archivedRoutines = allRoutines.filter(r => isRoutineArchived(r, allFolders))
  const activeFolders = allFolders.filter(f => !f.archived)
  const archivedFolders = allFolders.filter(f => f.archived)

  // Swap with the neighbour within S.routines
  const moveRoutine = (i, delta) => update(s => {
    const to = i + delta
    if (to < 0 || to >= s.routines.length) return
    const [moved] = s.routines.splice(i, 1)
    s.routines.splice(to, 0, moved)
  })

  const addRoutine = (folderId = null) => {
    const r = { id: uid(), name: t('New routine'), emoji: DEFAULT_GLYPH, ex: [], folderId: folderId || null }
    update(s => { s.routines.push(r) })
    nav('/plan/r/' + r.id)
  }

  const promptNewFolder = () => {
    folderSheet({
      onSave: name => update(s => {
        createRoutineFolder(s, name)
        toast(t('Folder created'))
      })
    })
  }

  // Pull one routine off a weekday
  const removeFromDay = (d, rid) => update(s => {
    const next = [].concat(s.week[d] || []).filter(id => id !== rid)
    if (next.length) s.week[d] = next; else delete s.week[d]
  })

  const confirmDelete = r => confirmSheet({
    title: t('Delete routine?'),
    message: t('“{0}” and its exercises will be removed.', r.name),
    confirmText: t('Delete'),
    danger: true,
    onConfirm: () => update(s => { deleteRoutine(s, r.id) })
  })

  const toggleCollapse = fid => {
    setCollapsed(prev => ({ ...prev, [fid]: !prev[fid] }))
  }

  const openFolderMenu = f => {
    const memberCount = allRoutines.filter(r => r.folderId === f.id && !r.archived).length
    folderOptionsSheet({
      folder: f,
      count: memberCount,
      onAddRoutine: () => addRoutine(f.id),
      onRename: () => folderSheet({
        folder: f,
        onSave: newName => update(s => {
          renameRoutineFolder(s, f.id, newName)
          toast(t('Folder renamed'))
        })
      }),
      onArchive: () => confirmSheet({
        title: t('Archive folder?'),
        message: t('“{0}” and its routines will be moved to the archive. Past workout history is preserved.', f.name),
        confirmText: t('Archive'),
        onConfirm: () => update(s => {
          archiveFolder(s, f.id)
          toast(t('Folder archived'))
        })
      }),
      onDelete: () => confirmSheet({
        title: t('Delete folder?'),
        message: t('Do you want to delete the folder only (keeping routines) or delete routines too?'),
        confirmText: t('Delete folder only'),
        danger: true,
        onConfirm: () => update(s => {
          deleteRoutineFolder(s, f.id, { deleteRoutines: false })
          toast(t('Folder deleted'))
        })
      })
    })
  }

  const renderRoutineRow = (r, idx, listLen) => {
    const fullIndex = S.routines.findIndex(x => x.id === r.id)
    return (
      <SwipeToDelete key={r.id} className="item"
        deleteLabel={t('Delete routine')} onDelete={() => confirmDelete(r)} {...tappable(() => nav('/plan/r/' + r.id))}>
        <span className="lrow-i"><Icon name={glyphOf(r.emoji)} /></span>
        <div className="grow"><div className="tt">{r.name}</div><div className="ss">{exCount(r.ex.length)}</div></div>
        {listLen > 1 && <div style={{ display: 'flex', gap: 2, flex: 'none' }}>
          <button className="iconbtn" aria-label={t('Move up')} title={t('Move up')} disabled={idx === 0}
            style={{ width: 28, height: 24, borderRadius: 7, fontSize: 12 }}
            onClick={ev => { ev.stopPropagation(); moveRoutine(fullIndex, -1) }}><Icon name="chevronUp" /></button>
          <button className="iconbtn" aria-label={t('Move down')} title={t('Move down')} disabled={idx === listLen - 1}
            style={{ width: 28, height: 24, borderRadius: 7, fontSize: 12 }}
            onClick={ev => { ev.stopPropagation(); moveRoutine(fullIndex, 1) }}><Icon name="chevronDown" /></button>
        </div>}
        <button className="iconbtn sm" style={{ width: 28, height: 24, borderRadius: 7, fontSize: 13, marginInlineStart: 2 }}
          aria-label={t('Move to folder')} title={t('Move to folder')}
          onClick={ev => {
            ev.stopPropagation()
            moveToFolderSheet({
              routine: r,
              folders: allFolders,
              onSelect: fid => update(s => {
                setRoutineFolder(s, r.id, fid)
                toast(fid ? t('Moved to folder') : t('Removed from folder'))
              }),
              onNewFolder: promptNewFolder
            })
          }}><Icon name="folder" /></button>
        <button className="iconbtn sm" style={{ width: 28, height: 24, borderRadius: 7, fontSize: 13, marginInlineStart: 2 }}
          aria-label={t('Archive routine')} title={t('Archive routine')}
          onClick={ev => {
            ev.stopPropagation()
            confirmSheet({
              title: t('Archive routine?'),
              message: t('“{0}” will be moved to the archive. All your logged workouts with this routine will be preserved.', r.name),
              confirmText: t('Archive'),
              onConfirm: () => update(s => {
                archiveRoutine(s, r.id)
                toast(t('Routine archived'))
              })
            })
          }}><Icon name="archive" /></button>
        <Icon name="chevronRight" className="chev" />
      </SwipeToDelete>
    )
  }

  const hasArchivedItems = archivedRoutines.length > 0 || archivedFolders.length > 0

  return <>
    <div className="hdr">
      <div><h1>{t('Plan')}</h1><div className="sub">{t('Your weekly routine')}</div></div>
      <button className="iconbtn" onClick={planToolsSheet} aria-label={t('Share your plan')} title={t('Share your plan')}><Icon name="upload" /></button>
    </div>
    {showCoach && <button className="coach-cta" onClick={() => nav('/coach')}>
      <span className="coach-cta-av"><Icon name="sparkles" /></span>
      <span className="coach-cta-t">
        <b>{t('Coach')}</b>
        <span>{t('Plan design and reviews, from your own training')}</span>
      </span>
      <Icon name="chevronRight" className="coach-cta-chev" />
    </button>}

    <div className="cols"><div>
      <h4 className="sec">{t('Week schedule')}</h4>
      <div className="list" style={{ display: 'flex', flexDirection: 'column' }}>
        {weekOrder(weekStartOf(S)).map(d => {
          const dayRoutines = [].concat(S.week[d] || [])
            .map(id => S.routines.find(x => x.id === id))
            .filter(r => r && !isRoutineArchived(r, S.routineFolders))
          if (!dayRoutines.length) return <div key={d} className="item" {...tappable(() => dayAssignSheet(d))}>
            <div className="grow"><div className="tt">{t(DAYN[d])}</div></div>
            <span className="tag">{t('Rest')}</span>
            <Icon name="chevronRight" className="chev" /></div>
          return <div key={d} className="item" style={{ display: 'block', padding: '10px 14px' }}>
            <div className="row between" style={{ marginBottom: 6 }}>
              <div className="tt">{t(DAYN[d])}</div>
              <div className="row" style={{ gap: 8 }}>
                <div className="small dim">{routineCount(dayRoutines.length)}</div>
                <button className="iconbtn sm" aria-label={t('Add routine')} title={t('Add routine')}
                  style={{ width: 30, height: 30, margin: '-5px 3px', fontSize: 15 }}
                  onClick={() => dayAddRoutineSheet(d)}><Icon name="plus" /></button>
              </div>
            </div>
            {dayRoutines.map(r => <div key={r.id} className="row" style={{ gap: 8, padding: '4px 0 4px 8px' }}>
              <span className="lrow-i" style={{ width: 26, height: 26, fontSize: 14 }}><Icon name={glyphOf(r.emoji)} /></span>
              <div className="grow" style={{ minWidth: 0 }}><div className="tt" style={{ fontSize: 14 }}>{r.name}</div><div className="ss">{exCount(r.ex.length)}</div></div>
              <button className="iconbtn sm" aria-label={t('Remove')} onClick={() => removeFromDay(d, r.id)}><Icon name="xmark" /></button>
            </div>)}
          </div>
        })}
      </div>
    </div><div>
      {/* Active vs Archived segmented tabs if archive has items */}
      {hasArchivedItems && (
        <Segmented
          options={[
            { value: 'active', label: t('Active ({0})', activeRoutines.length) },
            { value: 'archived', label: t('Archived ({0})', archivedRoutines.length) },
          ]}
          value={activeTab}
          onChange={setActiveTab}
          style={{ marginTop: 22, marginBottom: 12 }}
        />
      )}

      {activeTab === 'active' ? (
        <>
          <div className="row between" style={{ marginTop: hasArchivedItems ? 8 : 22, marginBottom: 10 }}>
            <h4 className="sec" style={{ margin: 0 }}>{t('Routines')}</h4>
            <div className="row" style={{ gap: 6 }}>
              <Button size="sm" variant="ghost" icon="folder" onClick={promptNewFolder}>{t('New folder')}</Button>
              <Button size="sm" variant="tinted" icon="plus" onClick={() => addRoutine()}>{t('New')}</Button>
            </div>
          </div>

          {activeRoutines.length || activeFolders.length ? (
            <div>
              {/* Active Folders */}
              {activeFolders.map(f => {
                const memberRoutines = activeRoutines.filter(r => r.folderId === f.id)
                const isFoldClosed = !!collapsed[f.id]
                return (
                  <div key={f.id} className="card" style={{ marginBottom: 12, padding: 0, overflow: 'hidden' }}>
                    <div className="row between" style={{ padding: '10px 14px', alignItems: 'center', background: 'var(--surface-2)' }}>
                      <div className="row" style={{ gap: 8, alignItems: 'center', cursor: 'pointer', flex: 1 }}
                        onClick={() => toggleCollapse(f.id)}>
                        <Icon name={isFoldClosed ? 'chevronRight' : 'chevronDown'} style={{ fontSize: 14, color: 'var(--muted)' }} />
                        <Icon name="folder" style={{ color: 'var(--blue)', fontSize: 17 }} />
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{f.name}</div>
                        <span className="small muted" style={{ fontSize: 11 }}>({memberRoutines.length})</span>
                      </div>
                      <button className="iconbtn sm" aria-label={t('Folder options')} onClick={() => openFolderMenu(f)}>
                        <Icon name="more" />
                      </button>
                    </div>
                    {!isFoldClosed && (
                      memberRoutines.length ? (
                        <div className="list" style={{ borderRadius: 0, margin: 0 }}>
                          {memberRoutines.map((r, i) => renderRoutineRow(r, i, memberRoutines.length))}
                        </div>
                      ) : (
                        <div style={{ padding: '12px 14px', textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>
                          {t('Empty folder')} • <button className="btn ghost sm" style={{ display: 'inline-flex', padding: '2px 8px' }} onClick={() => addRoutine(f.id)}>{t('+ Add routine')}</button>
                        </div>
                      )
                    )}
                  </div>
                )
              })}

              {/* Standalone routines (no folder) */}
              {(() => {
                const standalone = activeRoutines.filter(r => !r.folderId)
                if (!standalone.length && activeFolders.length) return null
                return (
                  <div>
                    {activeFolders.length > 0 && standalone.length > 0 && (
                      <div className="small muted" style={{ margin: '8px 4px 6px', fontWeight: 600 }}>
                        {t('Other routines')}
                      </div>
                    )}
                    <div className="list">
                      {standalone.map((r, i) => renderRoutineRow(r, i, standalone.length))}
                    </div>
                  </div>
                )
              })()}
            </div>
          ) : (
            <>
              <div className="empty"><div className="ico"><Icon name="clipboard" /></div>{t('No routines yet.')}<br />{t('Create one or load the starter plan.')}</div>
              <Button icon="sparkles" onClick={starterPlanSheet}>{t('Load starter plan')}</Button>
            </>
          )}
        </>
      ) : (
        /* ======================== Archived Tab ======================== */
        <div>
          <div className="card" style={{ marginTop: 8, marginBottom: 14, background: 'rgba(234, 179, 8, 0.08)', border: '1px solid rgba(234, 179, 8, 0.25)', padding: '12px 14px' }}>
            <div className="row" style={{ gap: 8, color: 'var(--yellow)', fontWeight: 600, alignItems: 'center', marginBottom: 4 }}>
              <Icon name="archive" />
              <span>{t('Archived routines & folders')}</span>
            </div>
            <div className="small muted" style={{ lineHeight: 1.4 }}>
              {t('Archived routines are hidden from your active plan and daily workout starter. Past workouts, records, and stats logged with them remain 100% intact.')}
            </div>
          </div>

          {/* Archived Folders */}
          {archivedFolders.map(f => {
            const memberRoutines = allRoutines.filter(r => r.folderId === f.id)
            return (
              <div key={f.id} className="card" style={{ marginBottom: 12, padding: '12px 14px' }}>
                <div className="row between" style={{ alignItems: 'center', marginBottom: 8 }}>
                  <div className="row" style={{ gap: 8, alignItems: 'center' }}>
                    <Icon name="folder" style={{ color: 'var(--yellow)', fontSize: 18 }} />
                    <b style={{ fontSize: 15 }}>{f.name}</b>
                    <span className="small muted">({routineCount(memberRoutines.length)})</span>
                  </div>
                  <div className="row" style={{ gap: 6 }}>
                    <Button size="sm" variant="tinted" icon="unarchive" onClick={() => update(s => {
                      unarchiveFolder(s, f.id)
                      toast(t('Folder restored'))
                    })}>{t('Restore')}</Button>
                    <Button size="sm" variant="danger" icon="trash" onClick={() => confirmSheet({
                      title: t('Delete folder?'),
                      message: t('Delete this folder and all routines inside permanently?'),
                      confirmText: t('Delete'),
                      danger: true,
                      onConfirm: () => update(s => {
                        deleteRoutineFolder(s, f.id, { deleteRoutines: true })
                        toast(t('Folder deleted'))
                      })
                    })}>{t('Delete')}</Button>
                  </div>
                </div>
                {memberRoutines.map(r => (
                  <div key={r.id} className="row between" style={{ padding: '6px 0', borderTop: '1px solid var(--border)', fontSize: 13 }}>
                    <div className="row" style={{ gap: 6 }}>
                      <span><Icon name={glyphOf(r.emoji)} style={{ fontSize: 14 }} /></span>
                      <span>{r.name}</span>
                    </div>
                    <span className="muted small">{exCount(r.ex.length)}</span>
                  </div>
                ))}
              </div>
            )
          })}

          {/* Standalone Archived Routines */}
          {(() => {
            const standaloneArchived = archivedRoutines.filter(r => !r.folderId || !archivedFolders.some(f => f.id === r.folderId))
            if (!standaloneArchived.length && !archivedFolders.length) {
              return <div className="empty"><div className="ico"><Icon name="archive" /></div>{t('No archived routines.')}</div>
            }
            return (
              <div className="list">
                {standaloneArchived.map(r => (
                  <div key={r.id} className="item" style={{ alignItems: 'center' }}>
                    <span className="lrow-i"><Icon name={glyphOf(r.emoji)} /></span>
                    <div className="grow">
                      <div className="tt">{r.name}</div>
                      <div className="ss">{exCount(r.ex.length)}</div>
                    </div>
                    <div className="row" style={{ gap: 6, flex: 'none' }}>
                      <Button size="sm" variant="tinted" icon="unarchive" onClick={() => update(s => {
                        unarchiveRoutine(s, r.id)
                        toast(t('Routine restored'))
                      })}>{t('Restore')}</Button>
                      <Button size="sm" variant="danger" icon="trash" onClick={() => confirmDelete(r)}>{t('Delete')}</Button>
                    </div>
                  </div>
                ))}
              </div>
            )
          })()}
        </div>
      )}
    </div></div>
  </>
}
