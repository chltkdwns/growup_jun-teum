import { useEffect } from 'react'
import { INTRO_MS } from '../constants.js'

// 앱을 켤 때 한 번 보이는 인트로: 도로 차선 두 줄이 소실점 쪽으로 그어진 뒤 teum 로고가 나타나고, 화면이 사라진다.
// 움직임은 CSS(index.css .intro*)가 하고, 여기서는 INTRO_MS가 지나면 onDone으로 메인 화면을 연다.
// animationend 이벤트 대신 타이머를 쓰는 이유: 화면이 가려져 애니메이션이 멈춰도 인트로에 갇히지 않게.
export default function Intro({ onDone }) {
  useEffect(() => {
    const id = setTimeout(onDone, INTRO_MS)
    return () => clearTimeout(id)
  }, [onDone])

  return (
    <div className="intro">
      {/* 차선: 화면 아래 양쪽에서 가운데 위(소실점)로 */}
      <svg className="intro-road" viewBox="0 0 100 100" preserveAspectRatio="none">
        <line className="intro-lane" x1="15" y1="100" x2="47" y2="55" />
        <line className="intro-lane" x1="85" y1="100" x2="53" y2="55" />
      </svg>
      <img className="intro-logo" src="/teum_logo_white.png" alt="teum" />
    </div>
  )
}
