// "내 위험 지도" 시연용 예시 데이터 (실제 주행 기록이 아님).
// 아직 위치(lat·lon)를 저장하지 않아서(폰 → 서버 전송 전) 지도는 이 예시로만 보여 준다. 화면에도 "시연용 예시"라고 표시한다.
// 필드는 서버 GET /events와 같은 이름·단위로 맞췄다 (type은 schemas.NearMissType 이름 그대로). 실제 데이터로 바꿀 때 이 배열만 바꾸면 된다.
// 위치는 개인정보가 아닌 공공 도로(경부고속도로 서울~오산 구간 부근)로 잡았다.
// 날짜는 고정하면 발표 날 "오늘·이번 주" 필터에 안 걸리므로, 앱을 연 날 기준 며칠 전(days_ago)으로 만든다.
const MS_PER_DAY = 24 * 60 * 60 * 1000

const SAMPLES = [
  { id: 1, days_ago: 0, hour: 8, minute: 42, type: 'lead', level: 'danger', min_ttc_s: 1.2, speed_kmh: 94, distance_m: 11, lat: 37.4688, lon: 127.0397 },
  { id: 2, days_ago: 1, hour: 8, minute: 15, type: 'cut_in', level: 'warning', min_ttc_s: 2.6, speed_kmh: 71, distance_m: 14, lat: 37.404, lon: 127.1068 },
  { id: 3, days_ago: 2, hour: 21, minute: 3, type: 'brake', level: 'warning', min_ttc_s: 2.9, speed_kmh: 58, distance_m: 17, lat: 37.4045, lon: 127.1061 },
  { id: 4, days_ago: 3, hour: 13, minute: 27, type: 'lane_departure', level: 'warning', min_ttc_s: null, speed_kmh: 66, distance_m: null, lat: 37.2795, lon: 127.1065 },
  { id: 5, days_ago: 4, hour: 19, minute: 10, type: 'lead', level: 'danger', min_ttc_s: 1.4, speed_kmh: 88, distance_m: 9, lat: 37.262, lon: 127.118 },
  { id: 6, days_ago: 9, hour: 7, minute: 55, type: 'lead', level: 'warning', min_ttc_s: 2.4, speed_kmh: 102, distance_m: 19, lat: 37.145, lon: 127.082 },
]

export function demoNearMisses(now = new Date()) {
  return SAMPLES.map(({ days_ago, hour, minute, ...e }) => {
    const t = new Date(now.getTime() - days_ago * MS_PER_DAY)
    t.setHours(hour, minute, 0, 0)
    return { ...e, occurred_at: t.toISOString() }
  })
}
