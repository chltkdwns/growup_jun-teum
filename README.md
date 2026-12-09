# 틈 (Teum)

> 블랙박스·휴대폰 영상만으로 **앞차와의 충돌 위험을 미리 경고**하고, **아찔한 순간을 자동으로 기록**하는 비전 기반 운전 보조 서비스

ADAS(첨단 운전자 보조 장치)가 없는 오래된 차, 예를 들어 부모님께 물려받은 차를 모는 젊은·초보 운전자를 위해 만들었습니다.
레이더·라이다 같은 추가 센서 없이, 휴대폰 카메라 하나 또는 이미 달려 있는 블랙박스 영상만 있으면 됩니다.

<!-- 시연 화면 GIF를 docs/images/ 에 넣고 아래 주석을 풀어 주세요
<p align="center">
  <img src="docs/images/teum-demo.gif" width="300" alt="틈 실시간 주행 화면">
</p>
-->

---

## 주요 기능

| 기능 | 설명 |
| --- | --- |
| 🚗 **실시간 주행** | 휴대폰을 거치하고 카메라를 켜면 앞차 거리·TTC·차선을 보고 바로 경고합니다. 차 박스와 차선을 화면 위에 그리고, 경고 단계가 오르면 경고음을 냅니다. 내 속도는 휴대폰 GPS로 받습니다. |
| 🎞️ **블랙박스 영상 분석** | 블랙박스 SD카드의 녹화 영상을 올리면 처음부터 끝까지 분석해 아찔한 순간을 찾아 줍니다. |
| ⚠️ **아찔한 순간 기록** | "경고"(TTC 3초) 이상이 되면 경고 앞뒤 5초 클립과 거리·TTC·시각·위치를 자동 저장합니다. 실시간·영상 분석 모두 같습니다. |
| 📋 **내 위험 보기** | 저장된 아찔한 순간 목록과 클립 재생 |
| 📊 **주행 분석** | 주행별 경고 횟수와 최저 TTC |
| 🗺️ **내 위험 지도** | 아찔한 순간이 일어난 곳을 지도에 표시 (현재 시연용 예시 데이터) |

## 경고 단계

| 🟢 안전 | 🟡 주의 | 🟠 경고 | 🔴 위험 |
| :---: | :---: | :---: | :---: |
| 아래에 해당 없음 | 안전거리(내 속도 × 2초) 부족, 또는 앞차 브레이크등 켜짐 + 거리 감소 | TTC ≤ 3초, 경고음 | TTC ≤ 1.5초, 강한 경고음 |

- **한 단계 올림:** 옆 차의 끼어들기를 감지했거나, 앞차 브레이크등이 켜진 채로 거리가 줄어들 때
- **추가 알림:** 차선 이탈(차선 중앙에서 일정 비율 이상 벗어나거나 선을 밟음)
- **깜빡임 방지:** 단계를 올릴 때는 바로, 내릴 때는 잠깐 기다렸다가 내립니다.
- **TTC 3초 근거:** NHTSA 전방충돌경고 시험 기준(2.0~2.4초) + 운전자 평균 반응시간(1.62초, Emami 2019) + 급제동·평활화 지연

> TTC(Time To Collision): 지금 속도 그대로 가면 앞차와 부딪히기까지 남은 시간

---

## 전체 흐름

```mermaid
flowchart LR
    IN["📱 휴대폰 카메라 (실시간)<br/>🎞️ 블랙박스 영상 (업로드)"]

    subgraph P["분석 (영상 파일·실시간 공용)"]
        direction TB
        S1["1 탐지<br/>YOLO11s + ByteTrack"] --> S2["2 차선·앞차<br/>OpenCV 차선, 내 차선의 가장 가까운 차"]
        S2 --> S3["3 신호 읽기<br/>브레이크등 YOLOv8s"]
        S3 --> S4["4 거리·위험<br/>핀홀 거리, TTC, 끼어들기, 경고 단계"]
    end

    subgraph S["5 표시·기록"]
        direction TB
        API["FastAPI<br/>REST + WebSocket /live"] --> DB[("PostgreSQL<br/>주행·이벤트·클립")]
        API --> APP["React 앱 (Capacitor 안드로이드)<br/>박스·차선·경고색·경고음"]
    end

    IN --> P --> S
```

| 단계 | 하는 일 | 방법 |
| --- | --- | --- |
| 1 탐지 | 차·이륜차 찾기 | 본넷을 잘라낸 뒤 COCO 사전학습 **YOLO11s**로 승용차·버스·트럭·오토바이 검출, ByteTrack으로 같은 차에 같은 ID |
| 2 차선 | 내 차선 왼쪽·오른쪽 선 | OpenCV(Canny + Hough 직선) + 흰색·노란색 칠 확인, 시간 기준 평활화. 안 보이면 기본 차선 영역 사용 |
| 2 앞차 | 위험을 볼 차 하나 고르기 | 내 차선 안에서 가장 가까운 차(이륜차 포함). 새 차가 일정 시간 계속 1등일 때만 앞차를 바꿈 |
| 3 브레이크등 | 앞차 브레이크등 켜짐/꺼짐 | 직접 학습한 YOLOv8s(입력 960, 켜짐/꺼짐 2클래스). 미등 오인을 막기 위해 보조 제동등·좌우 등의 빨강이 함께 밝아질 때만 켜짐 |
| 4 거리 | 앞차까지 거리(m) | **핀홀 공식**: 거리 = 초점거리 × 실제 폭 ÷ 박스 폭 (승용차 1.8m, 이륜차 0.8m) |
| 4 TTC | 충돌까지 남은 시간(s) | 최근 약 0.7초의 `1/박스 폭`을 촬영 시각에 대해 직선으로 맞추고, 그 직선이 0이 되는 시점 |
| 4 끼어들기 | 옆 차가 내 차선으로 들어옴 | 추적 중인 옆 차의 바퀴 위치가 일정 **시간** 안에 내 차선 경계를 안쪽으로 넘으면 |
| 5 표시·기록 | 화면·DB | 서버가 판단한 결과를 화면은 그대로 그리기만 함. 경고 이상이면 앞뒤 5초 클립 저장 |

### 설계에서 신경 쓴 점

- **깊이 추정 모델을 쓰지 않습니다.** 거리는 핀홀 공식 하나로 구해서 가볍고, 면접에서 30초 안에 설명할 수 있습니다.
- **TTC를 두 프레임의 거리 차이로 구하지 않습니다.** 박스가 조금만 떨려도 그대로 TTC 오차가 되기 때문입니다. 대신 여러 프레임에 직선을 맞추고, 박스가 커지는 "비율"만 쓰므로 차폭·화각 가정이 틀려도 TTC는 크게 흔들리지 않습니다.
- **시간 기준 계산:** TTC, 끼어들기, 브레이크등 다수결, 단계 내림 대기 등 시간이 들어가는 판단은 프레임 수가 아니라 촬영 시각으로 계산합니다. 휴대폰처럼 프레임 간격이 들쭉날쭉해도 같은 기준이 적용됩니다.
- **분석 코드는 한 벌:** 영상 파일 분석과 실시간 주행이 같은 `PerceptionPipeline`을 씁니다.
- **실시간은 결과만 주고받기:** 휴대폰은 JPEG 프레임을 보내고, 서버는 영상을 돌려보내지 않고 판단 결과(JSON)만 보냅니다. 서버는 가장 최근 프레임만 처리해 지연이 쌓이지 않습니다.
- **실시간도 클립 저장:** 서버가 최근 5초 프레임을 링 버퍼에 들고 있다가, 경고가 오면 앞 5초 + 뒤 5초를 이어 붙여 저장합니다.

---

## 기술 스택

| 구분 | 기술 |
| --- | --- |
| 인식 | Ultralytics YOLO11s(차량), YOLOv8s(브레이크등, Colab 학습), ByteTrack, OpenCV, NumPy |
| 서버 | FastAPI, uvicorn, Pydantic, WebSocket |
| DB | PostgreSQL 16, SQLAlchemy 2, psycopg 3 |
| 화면 | React 19, Vite, Leaflet(지도) |
| 앱 | Capacitor 8 (안드로이드, appId `com.growupjun.teum`) |
| 환경 | Python 3.12, PyTorch 2.14 (CUDA 12.6) |
| 테스트 | pytest |

---

## 폴더 구조

```
growup_jun-teum/
├── backend/
│   ├── app/
│   │   ├── detect/vehicles.py      # 1단계: 차·이륜차 탐지 (YOLO + ByteTrack)
│   │   ├── lane/                   # 2단계: 차선 인식(detect), 평활화(tracker), 앞차 선정(front_car),
│   │   │                           #        치우침(offset), 끼어들기(cut_in), 카메라 보정(calibrate)
│   │   ├── signal/brake.py         # 3단계: 앞차 브레이크등
│   │   ├── risk/                   # 4단계: 거리·TTC(lead), 경고 단계(warning), 분석→경고 연결(warning_source)
│   │   ├── pipeline.py             # 1~4단계를 프레임마다 순서대로 실행 (파일·실시간 공용)
│   │   ├── schemas.py              # 단계 사이 데이터 형식
│   │   ├── upload_analyzer.py      # 올린 영상 전체 분석 → 이벤트·클립 저장
│   │   ├── live_recorder.py        # 실시간 주행의 이벤트·클립 저장 (별도 스레드)
│   │   ├── live_overlay.py         # /live 답에 붙일 박스·차선 좌표
│   │   ├── clip_recorder.py        # 링 버퍼 + 앞뒤 5초 클립 저장
│   │   ├── nearmiss.py             # 아찔한 순간 기록 로직 (5초 내 같은 종류 병합)
│   │   ├── models.py, db.py        # DB 표 ↔ 클래스, 연결
│   │   └── main.py                 # API·WebSocket
│   ├── tools/                      # 단계별 확인 도구 (run_detect, run_lane, run_brake, run_warning 등)
│   ├── tests/                      # pytest
│   └── config.yaml                 # 모든 기준값·경로 (하드코딩 금지)
├── frontend/
│   ├── src/components/             # LiveDrive, VideoUpload, NearMissList, RiskMap, DriveAnalysis 등
│   ├── src/constants.js            # 경고 색·단계 이름·화면 목록
│   └── android/                    # Capacitor 안드로이드 프로젝트
├── docs/SPEC.md                    # 기획 요약 (방법·경고 단계·역할·데이터)
├── schema.sql                      # DB 표 구조 (devices, drives, events, clips)
└── CLAUDE.md                       # 팀 개발 규칙
```

---

## API

모든 REST 요청에는 로그인 대신 기기 UUID를 `X-Device-Id` 헤더로 보냅니다. 다른 기기의 주행·이벤트는 보이지 않습니다.

| 메서드 | 주소 | 설명 |
| --- | --- | --- |
| POST | `/drives` | 주행 1건 시작 (처음 보는 기기면 등록) |
| POST | `/drives/upload` | 블랙박스 영상 업로드, 분석은 뒤에서 시작 |
| GET | `/drives/{drive_id}/analysis` | 업로드 영상 분석 진행 상황 |
| POST | `/drives/{drive_id}/events` | 아찔한 순간 저장 |
| GET | `/drives` | 내 주행 목록과 주행별 요약 |
| GET | `/events` | 내 아찔한 순간 목록 |
| GET | `/events/{event_id}/clip` | 클립 영상 재생 |
| WS | `/live?device_id=UUID` | 실시간 주행 |

**`/live` 주고받는 형식**

- 앱 → 서버: JPEG 1장 = 메시지 1개. 속도는 글자 메시지 `{"speed_kmh": 72.5}`로 보냅니다.
- 서버 → 앱: `{"t_s": ..., "warnings": [...], "boxes": [...], "lanes": [...]}`
- 브라우저 WebSocket은 헤더를 붙일 수 없어서 기기 UUID를 주소(query)로 받습니다.

---

## 실행 방법

### 1. 준비

- Python 3.12 (conda 환경 권장), Node.js, PostgreSQL 16 (Docker 가능)
- 모델 가중치는 저장소에 없습니다. 아래 위치에 직접 넣어 주세요 (경로는 `backend/config.yaml`).
  - `backend/weights/yolo11s.pt` — COCO 사전학습 (Ultralytics)
  - `backend/weights/brake_8s.pt` — 팀에서 학습한 브레이크등 모델

### 2. 백엔드

```bash
conda create -n teum python=3.12
conda activate teum
pip install torch==2.14.0 torchvision==0.29.0 --index-url https://download.pytorch.org/whl/cu126
pip install -r requirements.txt
pip install -r requirements-dev.txt
```

`.env.example`을 복사해 `.env`를 만들고 `DATABASE_URL`의 비밀번호를 채웁니다. DB 표는 `schema.sql`로 만듭니다.

```bash
psql -U postgres -d teum -f schema.sql
```

```bash
cd backend
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### 3. 프론트엔드 (웹)

`frontend/.env.example`을 복사해 `frontend/.env`를 만들고 `VITE_API_URL`을 서버 주소로 바꿉니다.

```bash
cd frontend
npm install
npm run dev
```

### 4. 안드로이드 앱

휴대폰 카메라는 HTTPS 주소에서만 열리므로, 서버를 ngrok 등으로 HTTPS 주소에 연결하고 그 주소를 `VITE_API_URL`에 넣습니다.

```bash
cd frontend
npm run build
npx cap sync android
```

그다음 Android Studio에서 `frontend/android`를 열어 APK를 빌드합니다 (JDK 21).

### 5. 테스트

```bash
cd backend
pytest
```

`.env`에 `DATABASE_URL`이 없으면 DB 테스트는 건너뛰므로, DB 없이도 통과합니다.

---

## 팀 성장중(준)

| 이름 | GitHub | 맡은 일 |
| --- | --- | --- |
| 최상준 (팀장) | [@chltkdwns](https://github.com/chltkdwns) | 아찔한 순간 기록(클립·DB·API), 실시간 서버, 앱 화면 |
| 성아영 | [@sayluaa](https://github.com/sayluaa) | 브레이크등 인식 모델, 경고 단계 판단 |
| 장혜민 | [@hxxdll](https://github.com/hxxdll) | 차선 인식, 끼어들기 판단, 이륜차 감지 |

- 기간: 2026.11.10 ~ 11.27 (중간발표 11.13, 최종발표 11.27)
- 브랜치는 사람별(`csj`, `say`, `jhm`)로 쓰고, main에는 리뷰 1명 승인 후 PR로 합칩니다.

---

## 한계와 개선 방향

- **차선은 직선 맞추기(Hough)라** 급한 곡선에서 차선을 놓칠 수 있습니다. 교차로 우회전 중 옆 차선 회전차를 앞차로 잘못 고르는 경우가 남아 있습니다.
- **차폭 가정(승용차 1.8m)** 때문에 트럭·경차는 거리 오차가 큽니다. TTC는 비율만 쓰므로 영향이 적습니다.
- **밤·비·역광·터널** 영상은 탐지가 약합니다. 야간·악천후 데이터 보강이 필요합니다.
- 블랙박스(FINEVU LX3000 등)는 실시간 입력이 안 되어, 실시간은 휴대폰 거치로, 블랙박스는 SD카드 영상 업로드로 나눴습니다.
- 모델은 서버 GPU에서 돌립니다. 휴대폰 안에서 추론하는 방식은 향후 확장입니다.
- 후방 확인(뒷차 급접근), 내 정보 화면은 아직 준비 중입니다.

## 데이터와 개인정보

- 브레이크등 학습: Roboflow "State of vehicle tail lamp detection" v3 (국민대, CC BY 4.0) + 팀 테스트 영상에서 직접 라벨링
- 주행 영상, 데이터셋 원본, 클립, 모델 가중치(`*.pt`)는 저장소에 올리지 않습니다.
- 공개 데모 영상은 번호판과 얼굴을 흐리게 처리하고, 아찔한 순간의 위치(GPS)는 시연 데이터 외에는 공개하지 않습니다.
