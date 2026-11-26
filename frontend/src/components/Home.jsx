import { useEffect, useState } from 'react'
import { fetchDrives } from '../api.js'
import { HOME_SHORTCUTS, LEVELS, PAGES } from '../constants.js'
import { unlockSound } from '../warningSound.js'

// 오늘(이 기기 시각 기준 0시 이후) 시작한 주행만 골라 횟수를 센다.
// 서버 GET /drives는 주행마다 events(경고+위험)와 danger_events(위험)만 주므로 경고 = events − danger_events.
// '주의'는 아찔한 순간으로 저장하지 않아서(SPEC: 경고 이상만 기록) 셀 수 없다.
function todaySummary(drives) {
  const midnight = new Date()
  midnight.setHours(0, 0, 0, 0)
  const today = drives.filter((d) => new Date(d.started_at) >= midnight)
  return {
    drives: today.length,
    warning: today.reduce((n, d) => n + d.events - d.danger_events, 0),
    danger: today.reduce((n, d) => n + d.danger_events, 0),
  }
}

// 메인 화면: 위 절반은 카메라 대기 화면, 아래 둥근 시트(인사 → 주행 시작 → 바로가기 3칸 → 오늘 요약).
// 실제 카메라는 주행 화면에서만 켠다. 숫자는 서버 값을 그대로 세기만 하고 경고 단계를 다시 계산하지 않는다.
export default function Home({ onStartDrive, onSelect }) {
  const [summary, setSummary] = useState(null) // null = 아직 모름(불러오는 중이거나 서버에 못 닿음)

  useEffect(() => {
    fetchDrives()
      .then((drives) => setSummary(todaySummary(drives)))
      .catch(() => setSummary(null)) // 서버가 꺼져 있으면 숫자 대신 '-'
  }, [])

  function handleStart() {
    unlockSound() // 버튼을 누른 지금 열어 둬야 폰에서 경고음이 난다
    onStartDrive()
  }

  const show = (n) => (summary ? n : '-')

  return (
    <section className="home">
      <div className="home-camera">
        <span>📷</span>
        <p className="muted">주행을 시작하면 카메라가 켜져요</p>
      </div>
      <div className="home-sheet">
        <p className="home-hello">오늘도 안전 운전하세요</p>
        <button className="home-start" onClick={handleStart}>
          주행 시작
        </button>
        <div className="home-shortcuts">
          {HOME_SHORTCUTS.map((key) => (
            <button key={key} onClick={() => onSelect(key)}>
              <span>{PAGES[key].icon}</span>
              {PAGES[key].label}
            </button>
          ))}
        </div>
        <h2>오늘 요약</h2>
        <div className="home-summary">
          <div>
            <span>주행</span>
            <strong>{show(summary?.drives)}</strong>회
          </div>
          <div>
            <span style={{ color: LEVELS.warning.color }}>{LEVELS.warning.label}</span>
            <strong>{show(summary?.warning)}</strong>회
          </div>
          <div>
            <span style={{ color: LEVELS.danger.color }}>{LEVELS.danger.label}</span>
            <strong>{show(summary?.danger)}</strong>회
          </div>
        </div>
      </div>
    </section>
  )
}
