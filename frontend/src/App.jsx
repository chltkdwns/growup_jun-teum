import { useCallback, useEffect, useState } from 'react'
import { fetchEvents } from './api.js'
import AppMenu from './components/AppMenu.jsx'
import ClipPlayer from './components/ClipPlayer.jsx'
import DriveAnalysis from './components/DriveAnalysis.jsx'
import Home from './components/Home.jsx'
import Intro from './components/Intro.jsx'
import LiveDrive from './components/LiveDrive.jsx'
import NearMissList from './components/NearMissList.jsx'
import RiskMap from './components/RiskMap.jsx'
import VideoUpload from './components/VideoUpload.jsx'
import { CONNECT_ERROR, PAGES } from './constants.js'

// 위쪽 줄과 지금 고른 화면 하나를 그린다 (라우터 라이브러리 없이 state 하나로).
// 메인(home)은 로고 + ☰, 하위 화면은 ← 뒤로 + 가운데 제목 + ☰. 메뉴는 오른쪽 서랍(AppMenu).
export default function App() {
  const [page, setPage] = useState('home')
  const [autoStart, setAutoStart] = useState(false) // 메인의 '주행 시작'으로 왔으면 주행 화면에서 바로 카메라를 켠다
  const [menuOpen, setMenuOpen] = useState(false)
  const [events, setEvents] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState(null)
  const [showIntro, setShowIntro] = useState(true) // 앱을 켤 때 한 번만 인트로를 보여 준다

  // useCallback: 아래 useEffect 의존성에 넣어도 렌더마다 다시 실행되지 않게 같은 함수를 유지한다
  const loadEvents = useCallback(() => {
    fetchEvents()
      .then((list) => {
        setEvents(list)
        setError(null) // 전에 실패했다가 이번에 받아졌으면 오류 문구를 지운다
      })
      // 서버가 꺼졌거나 주소에 닿지 않으면 fetch가 TypeError("Failed to fetch")를 낸다 → 알아듣기 쉬운 말로
      .catch((e) => setError(e instanceof TypeError ? CONNECT_ERROR : e.message))
      .finally(() => setLoading(false))
  }, [])

  // 내 위험 보기를 열 때마다 목록을 다시 받는다 (주행 중에 새로 저장된 아찔한 순간이 보이게)
  useEffect(() => {
    if (page === 'records') loadEvents()
  }, [page, loadEvents])

  // useCallback: Intro의 타이머 useEffect가 렌더마다 다시 시작되지 않게 같은 함수를 유지한다
  const hideIntro = useCallback(() => setShowIntro(false), [])

  // 다시 시도: 오류를 지우고 '불러오는 중'으로 돌린 뒤 다시 받는다
  function retryEvents() {
    setError(null)
    setLoading(true)
    loadEvents()
  }

  function selectPage(key) {
    setPage(key)
    setMenuOpen(false)
    setAutoStart(false)
  }

  // 메인의 큰 '주행 시작' 버튼: 실시간 주행 화면으로 가면서 바로 시작하게 한다 (버튼을 두 번 누르지 않게)
  function startDrive() {
    selectPage('drive')
    setAutoStart(true)
  }

  return (
    <>
      {showIntro && <Intro onDone={hideIntro} />}
      <header className={`topbar${page === 'home' ? ' home' : ''}`}>
        {page === 'home' ? (
          <img className="topbar-logo" src="/teum_logo_white.png" alt="teum" />
        ) : (
          <>
            <button className="icon-button" aria-label="뒤로" onClick={() => selectPage('home')}>
              ←
            </button>
            <h1>{PAGES[page].label}</h1>
          </>
        )}
        {/* ☰는 모든 화면에서 오른쪽 위 (목업 기준), 서랍도 오른쪽에서 열린다 */}
        <button className="icon-button" aria-label="메뉴" onClick={() => setMenuOpen(true)}>
          ☰
        </button>
      </header>
      {menuOpen && <AppMenu page={page} onSelect={selectPage} onClose={() => setMenuOpen(false)} />}

      <main>
        {page === 'home' && <Home onStartDrive={startDrive} onSelect={selectPage} />}
        {page === 'profile' && <p className="muted">내 정보는 준비 중입니다.</p>}
        {page === 'drive' && <LiveDrive autoStart={autoStart} />}
        {page === 'upload' && (
          <>
            <p className="muted">녹화된 블랙박스 영상을 올리면 서버가 분석해서 아찔한 순간을 찾아 줍니다.</p>
            <VideoUpload onShowResults={() => selectPage('records')} />
          </>
        )}
        {page === 'records' && (
          <>
            {selectedId !== null && (
              <ClipPlayer key={selectedId} eventId={selectedId} onClose={() => setSelectedId(null)} />
            )}
            {loading && <p className="muted">불러오는 중…</p>}
            {error && (
              <div className="retry">
                <p className="error">{error}</p>
                <button onClick={retryEvents}>다시 시도</button>
              </div>
            )}
            {!loading && !error && (
              <NearMissList events={events} selectedId={selectedId} onSelect={setSelectedId} />
            )}
          </>
        )}
        {page === 'map' && <RiskMap />}
        {page === 'analysis' && <DriveAnalysis />}
        {page === 'rear' && (
          <p className="muted">후방 카메라(뒷차 급접근 확인)는 준비 중입니다.</p>
        )}
      </main>
    </>
  )
}
