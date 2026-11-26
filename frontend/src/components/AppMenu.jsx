import { MENU_PAGES, PAGES } from '../constants.js'

// 오른쪽 위 ☰을 누르면 오른쪽에서 열리는 서랍 메뉴. 모든 기능을 아이콘 + 이름 + 한 줄 설명으로 보여 준다.
// 넣을 화면은 constants.js MENU_PAGES 한곳에서 정한다. 바깥(어두운 부분)을 누르면 닫힌다.
export default function AppMenu({ page, onSelect, onClose }) {
  return (
    <div className="menu-backdrop" onClick={onClose}>
      <nav className="menu" onClick={(e) => e.stopPropagation()}>
        <button className="menu-title" onClick={() => onSelect('home')}>
          <img src="/teum_logo_white.png" alt="teum 메인으로" />
        </button>
        {MENU_PAGES.map((key) => (
          <button key={key} className={key === page ? 'active' : ''} onClick={() => onSelect(key)}>
            <span className="menu-icon">{PAGES[key].icon}</span>
            <span>
              <strong>{PAGES[key].label}</strong>
              <small>{PAGES[key].desc}</small>
            </span>
          </button>
        ))}
      </nav>
    </div>
  )
}
