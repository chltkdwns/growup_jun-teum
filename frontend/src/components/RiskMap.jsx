import 'leaflet/dist/leaflet.css'
import { useMemo, useState } from 'react'
import { CircleMarker, MapContainer, TileLayer } from 'react-leaflet'
import { ALERT_LEVELS, EVENT_TYPES, LEVELS, MAP_PADDING_PX, MAP_PERIODS } from '../constants.js'
import { demoNearMisses } from '../demoNearMisses.js'

const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

// 기간 필터 시작 시각: 오늘 = 오늘 0시, 이번 주 = 이번 주 월요일 0시, 전체 = 제한 없음
function periodStart(period, now) {
  if (period === 'all') return null
  const t = new Date(now)
  t.setHours(0, 0, 0, 0)
  if (period === 'week') t.setDate(t.getDate() - ((t.getDay() + 6) % 7)) // 월요일까지 되돌림 (일요일=0)
  return t
}

// 경고 단계 배지 (목록·상세에서 같이 씀)
function LevelBadge({ level }) {
  return (
    <span className="badge" style={{ background: LEVELS[level].color, color: LEVELS[level].text }}>
      {LEVELS[level].label}
    </span>
  )
}

// "내 위험 지도": 아찔한 순간을 지도 위 점(단계 색)과 아래 목록으로 보여 주고, 누르면 상세 숫자를 보여 준다.
// 데이터는 시연용 예시(demoNearMisses)다. 실제 위치는 아직 저장하지 않는다(개인정보, 팀 공지 후 추가 예정).
// 지도: Leaflet + OpenStreetMap 타일 (API 키 불필요, 출처 표시 필수).
export default function RiskMap() {
  // 화면을 연 시각 하나로 예시 날짜와 기간 필터를 같이 계산한다 (그릴 때마다 시각이 바뀌지 않게)
  const [now] = useState(() => new Date())
  const [events] = useState(() => demoNearMisses(now))
  const [period, setPeriod] = useState('week')
  const [type, setType] = useState('all')
  const [selectedId, setSelectedId] = useState(null)

  const types = useMemo(() => [...new Set(events.map((e) => e.type))], [events])
  const start = periodStart(period, now)
  const shown = events
    .filter((e) => !start || new Date(e.occurred_at) >= start)
    .filter((e) => type === 'all' || e.type === type)
    .sort((a, b) => new Date(b.occurred_at) - new Date(a.occurred_at))
  const selected = shown.find((e) => e.id === selectedId) ?? null
  const counts = ALERT_LEVELS.map((lv) => `${LEVELS[lv].label} ${shown.filter((e) => e.level === lv).length}`)

  return (
    <section className="risk-map">
      <div className="chips">
        {Object.entries(MAP_PERIODS).map(([key, label]) => (
          <button key={key} className={key === period ? 'active' : ''} onClick={() => setPeriod(key)}>
            {label}
          </button>
        ))}
      </div>
      <div className="chips">
        <button className={type === 'all' ? 'active' : ''} onClick={() => setType('all')}>
          전체 종류
        </button>
        {types.map((t) => (
          <button key={t} className={t === type ? 'active' : ''} onClick={() => setType(t)}>
            {EVENT_TYPES[t] ?? t}
          </button>
        ))}
      </div>

      <div className="map-box">
        {/* 처음 화면: 모든 예시 지점이 다 보이게 맞춘다 (bounds는 처음 한 번만 적용됨) */}
        <MapContainer
          bounds={events.map((e) => [e.lat, e.lon])}
          boundsOptions={{ padding: [MAP_PADDING_PX, MAP_PADDING_PX] }}
          className="map"
        >
          <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
          {shown.map((e) => (
            <CircleMarker
              key={e.id}
              center={[e.lat, e.lon]}
              radius={e.id === selectedId ? 14 : 10}
              pathOptions={{ color: '#ffffff', weight: 2, fillColor: LEVELS[e.level].color, fillOpacity: 1 }}
              eventHandlers={{ click: () => setSelectedId(e.id) }}
            />
          ))}
        </MapContainer>
        <p className="map-note">예시 위치(실제 GPS 아님) · 시연용 예시 데이터</p>
        <div className="map-legend">
          {ALERT_LEVELS.map((lv) => (
            <span key={lv}>
              <i style={{ background: LEVELS[lv].color }} />
              {LEVELS[lv].label}
            </span>
          ))}
        </div>
      </div>

      {selected ? (
        <div className="panel map-detail">
          <div className="card-head">
            <strong>{EVENT_TYPES[selected.type] ?? selected.type}</strong>
            <LevelBadge level={selected.level} />
            <span className="muted">{new Date(selected.occurred_at).toLocaleString('ko-KR')}</span>
          </div>
          <div className="map-detail-stats">
            <div>
              <span>최저 TTC</span>
              {selected.min_ttc_s != null ? `${selected.min_ttc_s.toFixed(1)}초` : '-'}
            </div>
            <div>
              <span>내 속도</span>
              {selected.speed_kmh != null ? `${selected.speed_kmh} km/h` : '-'}
            </div>
            <div>
              <span>앞차 거리</span>
              {selected.distance_m != null ? `${selected.distance_m} m` : '-'}
            </div>
          </div>
          <p className="muted">예시 데이터라 영상은 없어요.</p>
          <button className="close" onClick={() => setSelectedId(null)}>
            닫기
          </button>
        </div>
      ) : (
        <>
          <div className="map-list-head">
            <strong>아찔한 순간 {shown.length}회</strong>
            <span className="muted">{counts.join(' · ')}</span>
          </div>
          {shown.length === 0 && <p className="muted">이 기간에는 아찔한 순간이 없어요.</p>}
          <div className="list">
            {shown.map((e) => (
              <button
                key={e.id}
                className="card"
                style={{ borderLeftColor: LEVELS[e.level].color }}
                onClick={() => setSelectedId(e.id)}
              >
                <div className="card-head">
                  <strong>{EVENT_TYPES[e.type] ?? e.type}</strong>
                  <LevelBadge level={e.level} />
                </div>
                <div className="card-time">
                  {new Date(e.occurred_at).toLocaleString('ko-KR')}
                  {e.speed_kmh != null && ` · ${e.speed_kmh} km/h`}
                  {e.min_ttc_s != null && ` · 최저 TTC ${e.min_ttc_s.toFixed(1)}초`}
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
