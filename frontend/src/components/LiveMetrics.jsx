// 주행 중 카메라 아래: 운전 중에 한눈에 볼 두 숫자(내 속도, TTC)만 크게 그린다.
// 나머지 분석 숫자(주행 시간·경고 횟수 등)는 주행을 끝낸 뒤 DriveStats가 보여 준다.
// TTC는 서버가 경고와 함께 보낸 값이라, 경고가 없는 프레임에서는 '-'로 둔다.
export default function LiveMetrics({ gps, ttcS }) {
  const speedKmh = gps.fix?.speedKmh
  return (
    <div className="panel live-metrics">
      <div>
        <span>내 속도</span>
        <strong>{speedKmh != null ? Math.round(speedKmh) : '-'}</strong> km/h
      </div>
      <div>
        <span>TTC</span>
        <strong>{ttcS != null ? ttcS.toFixed(1) : '-'}</strong> 초
      </div>
      {gps.error && <p className="error">{gps.error}</p>}
    </div>
  )
}
