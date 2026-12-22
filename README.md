# 영천 고향집 — 수묵화 가족 갤러리

경북 영천 고향집의 사계절과 가족의 추억을 **수묵담채화(한지 질감 · 한옥 창살 · 감나무 홍시)** 감성으로 담은 가족 공개 갤러리 홈페이지입니다.
빌드 도구 없이 **순수 정적 HTML/CSS/JS**로 만든 1페이지 사이트이며, 그대로 GitHub Pages에 올려 쓸 수 있습니다.

- 사용할 도메인: **https://010.podo.ne.kr/** (`CNAME` 파일에 `010.podo.ne.kr` 포함, GitHub `jejumoolay` 계정)
- 사이트 폴더: `work/yeongcheon-home/`
- 현재 내용: **`영천 고향집` 밴드 최신 사진 30장 + 최신 동영상 30편** (2026-12-22 동기화). `data/media.json` 한 파일만 고치면 다시 바뀝니다.

---

## 1. 파일 구성

| 파일 | 내용 |
| --- | --- |
| `index.html` | 사이트 전체 뼈대 (고정 메뉴 · 사진첩(첫 화면) · 동영상방 · 라이트박스 · 영상 모달) |
| `styles.css` | 한지·창살·수묵화 감성 디자인, 반응형(PC·태블릿·폰), 마퀴(흐르는 갤러리), 라이트박스, 모달 스타일 |
| `app.js` | 사진·영상 불러오기(최신순 정렬·최대 개수 제한), 해시 라우팅(`#gallery`=첫 화면 / `#videos`), 배경음악, 라이트박스 확대·이동, 영상 모달, 밴드 버튼 링크 반영 |
| `data/media.json` | **사이트 문구 · 사진첩/동영상방 목록 · 밴드 링크 · 최대 표시 개수** (여기만 수정하면 됨) |
| `assets/bgm.mp3` | 배경음악 「야들아~」 최적화본 (96 kbps, 44.1 kHz stereo, 2.02 MiB) |
| `assets/bg-hanji-persimmon.png` | 한지 질감 + 감나무 홍시 수묵담채화 (첫 화면 사진첩·동영상방 배경, 1344×756) |
| `assets/bg-changsal.png` | 한옥 창살 그림자 + 아침 햇살 한지 배경 (첫 화면 사진첩·동영상방에 은은하게 겹치는 배경, 1344×756) |
| `assets/photos/photo-01.jpg` ~ `photo-30.jpg` | 밴드 최신 사진 30장 (긴 변 최대 1400px, JPEG) |
| `assets/photos/thumb-01.jpg` ~ `thumb-30.jpg` | 사진첩 카드용 4:3 썸네일 30장 (800×600, 세로 사진은 흐린 배경 위에 원본 비율로 배치) |
| `assets/videos/video-01.mp4` ~ `video-30.mp4` | 밴드 최신 동영상 30편 (H.264/AAC, 경량화, 각 25MiB 미만) |
| `assets/videos/video-01.jpg` ~ `video-30.jpg` | 동영상방 썸네일 30장 (1280×720) |
| `assets/videos/poster-01.jpg` ~ `poster-30.jpg` | 흐르는 갤러리용 원본 비율 포스터 30장 (밴드 포스터 w520 그대로) |
| `assets/favicon.svg` | 홍시 감 파비콘 |
| `CNAME` | `010.podo.ne.kr` (GitHub Pages 사용자 도메인) |
| `robots.txt`, `sitemap.xml`, `.nojekyll` | 검색 등록·GitHub Pages 보조 파일 |
| `README.md` | 이 문서 |

---

## 2. 기능 요약

- **상단 고정 메뉴**(`position: sticky`): 왼쪽 로고 **`영천 고향집`** / **`사진첩`** / **`동영상방`** + 오른쪽 **음악 컨트롤(「야들아~」 켜기·끄기 버튼 · 볼륨 슬라이더, 기본 10%)**
  - 로고 `영천 고향집`을 누르면 `사진첩`(첫 화면)으로 돌아옵니다. 별도의 `홈` 메뉴·히어로·소개 문구는 없습니다.
  - 좁은 폰 화면에서는 1행 `로고 + 음악`, 2행 `메뉴`로 자연스럽게 줄바꿈됩니다.
- **사진첩 = 첫 화면**:
  - 사이트에 들어오면 곧바로 한지·감나무 수묵화(`bg-hanji-persimmon.png`)와 창살(`bg-changsal.png`) 배경 위에서 **사진 두 줄이 반대 방향으로 천천히 흐르는 갤러리**가 첫 화면을 채웁니다.
  - `data/media.json`의 `date` 기준 **최신순으로 정렬해 최대 30개**(`maxDisplayCount`)만 표시합니다.
  - 사진 카드에는 간단한 제목(있으면)만 표시하고, 긴 설명은 카드에 넣지 않습니다.
  - `흐르는 갤러리`(기본): 마우스를 올리거나 손을 대면 멈추고, 떼면 다시 흐릅니다.
  - `격자로 보기`: 정지된 그리드로 전환 (상단 토글 버튼).
  - 사진을 누르면 **라이트박스**가 열립니다:
    - `+` / `−` 버튼, `맞춤`(원래 크기), 마우스 휠, **두 번 탭/두 번 클릭**으로 확대·축소 (최대 400%)
    - 확대 상태에서 **끌어서 이동**, 모바일 **두 손가락 핀치 확대**
    - 좌우 버튼 · 키보드 `←` `→` · (100% 상태에서) 좌우 스와이프로 이전/다음 사진
    - `ESC` · `✕` 버튼 · 사진 바깥 어두운 곳 누르기로 닫기
- **동영상방**: 흐르지 않는 **정지된 그리드 카드**(썸네일 + 간단한 제목만). `date` 기준 **최신순으로 최대 30편**까지 표시하고, 카드를 누르면 모달에서 재생됩니다.
  - `type: "mp4"` → HTML5 `<video>` 재생
  - `type: "youtube"` → YouTube iframe embed 재생 (`watch?v=`, `youtu.be/`, `shorts/`, `embed/` 주소 모두 인식)
  - 영상 모달이 열리면 배경음악은 잠시 작아지고, 닫으면 원래 볼륨으로 돌아옵니다.
- **밴드에서 더 보기 버튼**: 사진첩·동영상방 하단에 `밴드에서 더 보기 →` 버튼이 있습니다. 사진첩은 **밴드 앨범**(`bandAlbumUrl`), 동영상방은 **밴드 게시글**(`bandUrl`)로 새 창에서 이동합니다. (`target="_blank" rel="noopener noreferrer"`)
- **배경음악**: 기본 볼륨 **10%**(`audio.volume = 0.10`), `loop` 무한 반복.
  - 페이지에 들어오면 자동재생을 먼저 시도하고, 브라우저가 막으면 **첫 클릭·터치·키 입력**에 자연스럽게 낮은 볼륨에서 서서히 올라오며 재생을 시작합니다.
  - 상단 음악 컨트롤의 「야들아~」 버튼으로 켜고 끌 수 있고(재생 중에는 막대 애니메이션), 슬라이더(0~100%)로 볼륨을 조절합니다.
- **접근성·배려**: 키보드 이동, 포커스 가둠, `prefers-reduced-motion`(모션 최소화 설정 시 흐르는 갤러리 대신 격자 보기), `aria-label`·`aria-pressed` 적용.

---

## 3. 로컬에서 미리 보기

`data/media.json`을 `fetch`로 읽기 때문에 파일을 더블클릭(`file://`)하는 대신 간단한 웹 서버로 여는 것이 좋습니다.

```bash
cd work/yeongcheon-home
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000/ 열기
```

---

## 4. 실제 밴드 사진·동영상으로 교체하기

### 4-1. 사진 바꾸기

1. 사진 파일을 `assets/photos/` 폴더(새로 만들어도 됨)에 넣습니다. 예: `assets/photos/2026-chuseok-01.jpg`
   - 권장: 긴 변 **1600px 안팎**, JPEG(품질 80~85) 또는 WebP. 한 장에 300~500KB면 폰에서도 가볍습니다. (세로 사진도 그대로 OK)
2. `data/media.json`의 `"gallery"` 배열을 실제 사진으로 바꿉니다. (사이트가 `date` 기준 최신순으로 정렬한 뒤 위에서부터 최대 `maxDisplayCount`(기본 15)장만 보여 줍니다. 흐르는 갤러리의 위/아래 두 줄은 정렬된 목록을 짝수·홀수 순서대로 나눠 보여 줍니다.)

```json
"gallery": [
  {
    "id": "2026-chuseok-01",
    "src": "assets/photos/2026-chuseok-01.jpg",
    "thumb": "assets/photos/2026-chuseok-01.jpg",
    "title": "추석, 다 같이 모인 마당",
    "caption": "감나무 아래에서 찍은 올해 추석 가족사진",
    "date": "2026-09-25"
  },
  {
    "id": "2026-chuseok-02",
    "src": "assets/photos/2026-chuseok-02.jpg",
    "title": "제목만 있어도 됩니다",
    "caption": "thumb를 생략하면 src를 작은 사진으로도 씁니다",
    "date": "2026-09-24"
  }
]
```

| 필드 | 필수 | 설명 |
| --- | --- | --- |
| `src` | ✅ | 큰 사진 경로 (또는 외부 주소) |
| `date` | 권장 | 최신순 정렬 기준 날짜 (`YYYY-MM-DD` 등 해석 가능한 날짜 형식). `date`가 없는 항목은 뒤로 보내고, 날짜가 같으면 배열 순서를 유지합니다 |
| `id` | — | 구분용 이름 (없어도 됨) |
| `thumb` | — | 목록용 작은 사진 경로. 생략하면 `src`를 씀 |
| `title` | — | 사진 아래/위에 보이는 제목 (카드 캡션·라이트박스 제목) |
| `caption` | — | 라이트박스의 자세한 설명 |
| `bandUrl` | — | 원글이 있는 밴드 게시글 주소. 라이트박스에 `밴드 원글 보기 →` 링크로 표시됨 |

> 예시 수묵화 6장(`sample-01.png` ~ `sample-06.png`)은 실제 사진으로 교체한 뒤 지워도 됩니다.
> 카드에서는 4:3으로 꽉 차게(cover) 보이고, **라이트박스를 열면 사진 전체가 잘리지 않게** 원래 비율 그대로 보입니다.

### 4-2. 동영상 바꾸기

`data/media.json`의 `"videos"` 배열을 고칩니다. 두 가지 방식을 섞어 써도 됩니다.

**① 내 동영상 파일(MP4)**

```json
{
  "id": "2026-01",
  "type": "mp4",
  "src": "assets/videos/2026-01.mp4",
  "thumb": "assets/videos/2026-01.jpg",
  "title": "해 질 녘 고향집",
  "caption": "가족이 함께 찍은 짧은 영상",
  "duration": "0:42",
  "date": "2026-10-05",
  "bandPostUrl": "https://www.band.us/band/59761282/post/364"
}
```

- `bandPostUrl`을 넣으면 영상 모달 아래에 `밴드 원글 보기 →` 링크가 표시됩니다.

- 권장: **MP4 (H.264 + AAC)**, 720p 이하, 1편에 10~30MB 이하. 파일이 크면 YouTube에 '일부 공개'로 올려 ②를 쓰는 편이 가볍습니다.
- `thumb`(썸네일 이미지, 16:9 권장)를 꼭 넣어 주세요. 없으면 빈 카드가 됩니다.

**② YouTube 영상**

```json
{
  "id": "yt-1",
  "type": "youtube",
  "src": "https://www.youtube.com/watch?v=영상ID",
  "thumb": "assets/videos/yt-1.jpg",
  "title": "고향집 사계절",
  "caption": "유튜브에 올린 가족 영상",
  "duration": "2:15",
  "date": "2026-08-15"
}
```

- `src`에는 `https://www.youtube.com/watch?v=...`, `https://youtu.be/...`, `https://www.youtube.com/shorts/...`, `https://embed/...` 주소나 11자리 영상 ID를 넣으면 됩니다. ('공개' 또는 '일부 공개' 영상이어야 재생됩니다.)
- 동영상도 `date` 기준 최신순으로 최대 `maxDisplayCount`(기본 15)편까지 표시됩니다. `date`가 없는 항목은 뒤로 갑니다.

### 4-3. 밴드 링크·최대 표시 개수 바꾸기

`data/media.json` 맨 위의 설정 필드로 표시 개수와 밴드 주소를 바꿀 수 있습니다.

| 키 | 기본값 | 설명 |
| --- | --- | --- |
| `maxDisplayCount` | `15` | 사진첩·동영상방에 최신순으로 보여 줄 최대 개수. 1 이상의 정수, 없거나 잘못되면 15 |
| `bandAlbumUrl` | `https://www.band.us/band/59761282/album` | 사진첩 하단 **밴드에서 더 보기** 버튼 링크 (영천 고향집 밴드 앨범) |
| `bandUrl` | `https://www.band.us/band/59761282/post` | 동영상방 하단 **밴드에서 더 보기** 버튼 링크 (영천 고향집 밴드 게시글) |

버튼은 두 링크 모두 새 창(`target="_blank"`, `rel="noopener noreferrer"`)으로 열립니다. 버튼 옆 안내 문구의 숫자도 `maxDisplayCount`에 맞춰 자동으로 바뀝니다.

### 4-4. 사이트 제목·문구 바꾸기

`data/media.json` 맨 위의 `"site"` 객체를 고치면 메뉴·푸터 등의 글자가 바뀝니다.

| 키 | 위치 |
| --- | --- |
| `title` | 메뉴 로고, 푸터 제목, 브라우저 탭 제목 |
| `description` | 검색엔진 설명(`meta description`) |
| `bgmTitle` | 상단 음악 컨트롤에 보이는 곡 이름(`야들아~`) |

### 4-5. 배경음악 바꾸기

- `assets/bgm.mp3`를 다른 파일로 **덮어쓰기**만 하면 됩니다. (권장: 96 kbps stereo MP3, 44.1 kHz, 2MB 안팎)
- 파일 이름을 바꾸고 싶으면 `index.html`의 `<audio id="bgm" src="assets/bgm.mp3" ...>` 부분의 `src`만 고쳐 주세요.
- 기본 볼륨(10%)은 `app.js`의 `music.targetVolume = 0.10` 에서 조절할 수 있습니다.

---

## 5. GitHub Pages 배포 (사용자 확인 후)

> 아래는 사용자가 공개에 동의한 뒤 실행하는 절차입니다. 저장소는 `jejumoolay` 계정에 공개(public)로 만들고, 도메인은 **`010.podo.ne.kr`**입니다. `CNAME` 파일이 이미 들어 있으니 지우지 마세요.

### 5-1. 저장소 만들기와 올리기

```bash
cd work/yeongcheon-home
git init -b main
git add .
git commit -m "영천 고향집 수묵화 가족 갤러리"
gh repo create jejumoolay/yeongcheon-home --public --source=. --remote=origin --push
```

(또는 GitHub 웹에서 빈 저장소를 만든 뒤 `git remote add origin https://github.com/jejumoolay/yeongcheon-home.git` → `git push -u origin main`)

### 5-2. GitHub Pages 켜기

1. 저장소 → **Settings → Pages**
2. **Build and deployment → Source**: `Deploy from a branch` → Branch: `main` / 폴더: `/ (root)` → **Save**
3. 같은 화면의 **Custom domain**에 `010.podo.ne.kr`이 들어가 있는지 확인합니다. (저장소에 `CNAME` 파일이 있어 자동으로 채워질 수 있습니다. 비어 있으면 직접 `010.podo.ne.kr` 입력 → **Save**)
   - `CNAME` 때문에 GitHub Pages가 `github.io` 주소 대신 `010.podo.ne.kr`로 안내할 수 있으므로, 아래 DNS 설정을 마친 뒤 도메인 주소로 확인하는 것이 가장 확실합니다.
4. DNS 전파가 끝나고 GitHub Pages가 도메인을 확인하면 **Enforce HTTPS**에 체크합니다.

### 5-3. DNS 설정 (podo.ne.kr을 관리하는 곳에서)

`010.podo.ne.kr`은 루트 `podo.ne.kr`(시월의농부 홈페이지)과 **별개인 하위 도메인**입니다. 루트 도메인의 기존 A 레코드는 건드리지 말고, 아래 레코드 하나만 추가하세요.

| 타입 | 호스트 | 값 |
| --- | --- | --- |
| CNAME | `010` | `jejumoolay.github.io` |

- DNS 전파 후 `https://010.podo.ne.kr/` 에서 사이트가 열리고 인증서 발급까지 몇 분~몇 시간 걸릴 수 있습니다.
- GitHub Pages가 아닌 기존 사이트와 충돌하지 않도록, DNS 관리 화면에서 호스트 이름이 정확히 `010`인지 확인하세요.

### 5-4. 사진·영상만 바꿔서 다시 올릴 때

`data/media.json`과 `assets/`의 파일을 바꾼 뒤:

```bash
git add .
git commit -m "사진 추가"
git push
```

1~2분 뒤 사이트에 반영됩니다.

---

## 6. 검증 기록

### 6-1. 배경음악 최적화 (`ffmpeg`)

| 항목 | 원본 | `assets/bgm.mp3` |
| --- | --- | --- |
| 파일 | `attachments/2026-12-22/야들아~-6e3110be3e814298bc0ff5353461ba55.mp3` | `assets/bgm.mp3` |
| 용량 | 4,108,415 B (3.92 MiB, 약 4.0 MB) | **2,116,275 B (2.02 MiB, 약 2.1 MB)** |
| 비트레이트 | 186 kbps (오디오 162 kbps + 내장 커버 이미지 mjpeg) | **96 kbps** (오디오만) |
| 길이 | 176.28초 (2분 56초) | 176.28초 (동일) |
| 샘플레이트 | 48,000 Hz, stereo | 44,100 Hz, stereo |
| 기타 | ID3 가사 태그 + 앨범 커버 이미지 포함 | 메타데이터·커버 제거 (`-map_metadata -1 -vn`) |

```bash
ffmpeg -i 원본.mp3 -map 0:a:0 -vn -map_metadata -1 \
  -codec:a libmp3lame -b:a 96k -ar 44100 -ac 2 -id3v2_version 3 assets/bgm.mp3
```

- 원본 대비 **용량 48.5% 절감** (약 1.99 MB 감소)
- `ffmpeg -v error -i assets/bgm.mp3 -f null -` 디코드 검사 통과 (오류 없음)
- `ffprobe`: mp3 / 96 kbps / 44.1 kHz / stereo / 176.28초 확인

### 6-2. 이미지 최적화

- 생성 이미지 10장(PNG, 1344×756 또는 1248×832)을 256색 팔레트·최적화 PNG로 다시 저장해 용량을 줄였습니다. (예: `sample-01.png` 1.80 MiB → 0.72 MiB) 눈으로 구분되지 않는 수묵화 화질을 유지합니다.

### 6-3. 정적 검증

- `data/media.json` JSON 파싱 성공, 모든 `src`/`thumb` 파일 존재 확인
- `index.html`: 중복 `id` 없음, 모든 로컬 `src`/`href`/앵커 대상 확인
- `styles.css`: 괄호 짝 맞음, 모든 `url(...)` 파일 존재, CSS 변수 정의/사용 일치
- `app.js`: 괄호·문자열 균형 검사 통과, 참조하는 모든 `#id`가 HTML에 존재
- `assets/sample-video-01.mp4`, `sample-video-02.mp4`: H.264 / 960×540 / 약 11.5초 / 소리 없음

### 6-4. 최신 15개·밴드 버튼 반영 (2026-12-22)

- `data/media.json`에 `bandUrl` · `bandAlbumUrl` · `maxDisplayCount: 15` 필드를 추가하고, 예시 사진 6장과 예시 영상 2편에 `date`를 넣었습니다.
- `app.js`에서 `date` 기준 내림차순 정렬 후 `maxDisplayCount`(기본 15)로 잘라 사진첩·동영상방·미리보기에 반영합니다. 날짜가 없는 항목은 뒤로 보내고, 같은 날짜는 원래 순서를 유지합니다.
- `index.html` 사진첩·동영상방 하단에 `밴드에서 더 보기 →` 버튼과 안내 문구를 추가했습니다. 기본 링크는 사진첩 `https://www.band.us/band/59761282/album`, 동영상방 `https://www.band.us/band/59761282/post`이며, `data/media.json` 값으로 덮어쓸 수 있습니다.
- `styles.css`에 한지·수묵화 톤의 `.band-more` 버튼 스타일을 추가했습니다.
- 검증: JSON 파싱, JavaScript 문법(`esprima`), HTML 구조·중복 id·링크 대상, CSS 괄호·`url()` 검사 통과 (상세 결과는 작업 보고 참조).

### 6-5. 첫 화면 바로 흐르는 갤러리로 단순화 (2026-12-22)

- 홈 히어로·소개 문구·정보 카드·사진첩 미리보기 섹션을 모두 제거하고, 사진첩(`#gallery`)을 첫 화면으로 바꿨습니다.
- 상단 메뉴는 `영천 고향집`(로고) · `사진첩` · `동영상방` + 음악 컨트롤(「야들아~」 버튼 · 기본 볼륨 10% 슬라이더)로 단순화했습니다. `홈` 메뉴와 로고 아래 부제는 없앴습니다.
- 첫 화면 사진첩은 `bg-hanji-persimmon.png` 배경에 `bg-changsal.png`를 은은하게 곱해 깔고, 사진 두 줄이 흐르는 마퀴가 화면 높이를 채우도록 했습니다. 사진 카드 크기는 화면 폭·높이에 맞춰 조절됩니다.
- 각 카드에는 간단한 제목만 표시하고(동영상 카드는 유형·설명 제거), 밴드 버튼 위의 안내 문구도 없앴습니다.
- `data/media.json`의 `site`에서 더 이상 쓰지 않는 문구 키(`subtitle`, `eyebrow`, `tagline`, `introTitle`, `introText`, `footerNote`)를 정리했습니다.
- 검증: `esprima` 문법 검사, JSON 파싱, HTML 중복 id·로컬 링크·앵커, JS가 참조하는 `#id`, `data-site` 키, CSS 괄호·`url()`·변수, 미디어 파일 존재 확인 통과. 배포 후 `curl -sI https://jejumoolay.github.io/yeongcheon-home/` 200 OK 확인.

### 6-6. 실제 밴드 최신 사진 15장 · 동영상 15편 반영 (2026-12-22)

- `영천 고향집` 밴드(`band.us/band/59761282`) 전체사진 최신순에서 **사진 15장**(최신 2026-12-07 ~ 2026-11-20)과 **동영상 필터 최신순 15편**(2026-11-20 ~ 2026-07-31)을 내려받아 반영했습니다. 예시 이미지·예시 영상은 삭제했습니다.
- 사진: 밴드 원본(긴 변 1920)을 긴 변 **1400px**·JPEG 품질 83으로 최적화(`assets/photos/photo-NN.jpg`), 카드용 4:3 썸네일은 800×600(`thumb-NN.jpg`). 세로 사진이 4:3 카드에서 잘리지 않도록 흐린 배경 위에 원본 비율 그대로 얹었습니다.
- 동영상: 밴드에서 직접 내려받은 원본 MP4(15편, 약 48MB)를 H.264 CRF 27·AAC 96k로 다시 인코딩해 약 21MB로 줄였습니다(`assets/videos/video-NN.mp4`, 최대 파일 video-05 10.9MB). 썸네일은 밴드 포스터를 16:9 1280×720으로 구성했습니다.
- 각 사진에는 `bandUrl`, 각 영상에는 `bandPostUrl`을 넣어 라이트박스·영상 모달의 **`밴드 원글 보기 →`** 링크로 연결됩니다. 원본 파일(사진 15장·동영상 15편)과 메타데이터는 `work/yeongcheon-band-sync/`에 있습니다.
- 검증: `esprima` JS 문법, `media.json` 15+15 항목·경로·날짜 내림차순, HTML 중복 id·로컬 링크·JS `#id` 참조, CSS 괄호·`url()`·변수 검사 모두 통과. `CNAME`은 계속 제외.

### 6-8. 밴드 최신 사진 30장 · 동영상 30편으로 확대 (2026-12-22)

- 6-6의 최신 15장·15편에 이어, 밴드 **전체사진 최신순 16~30번째 사진 15장**(2026-11-20 ~ 2026-02-18)과 **영상 필터 16~30번째 동영상 15편**(2026-02-18 ~ 2023-09-28)을 추가로 내려받아 반영했습니다.
- 사진 16~30: `assets/photos/photo-16..30.jpg`(긴 변 최대 1400px·JPEG q83) + `thumb-16..30.jpg`(800×600). 23번(가을 하늘)은 원본이 PNG라 JPEG로 변환했습니다.
- 동영상 16~30: `assets/videos/video-16..30.mp4`(H.264 CRF 27·AAC 96k·faststart; `video-25`는 2분 58초로 CRF 27 결과가 25MiB를 넘어 **CRF 30(24.2MiB)**으로 인코딩). 카드 썸네일 `video-16..30.jpg`(1280×720), 흐르는 갤러리용 `poster-16..30.jpg`(밴드 포스터 w520 원본 비율).
- `data/media.json`: `gallery` 30개 + `videos` 30개 (날짜 내림차순, `maxDisplayCount: 30` 유지). 각 항목에 `bandUrl` / `bandPostUrl` 포함.
- 원본 파일(사진 30장·동영상 30편)과 메타데이터는 `work/yeongcheon-band-sync/`의 `manifest.json`(30+30)·`photos-orig/`·`videos/`·`posters/`에 있습니다.
- 검증: `esprima` JS 문법, JSON 파싱·30+30 개수·파일 존재·각 동영상 25MiB 미만·날짜 내림차순, HTML/CSS 검사 통과.

### 6-7. 아직 남은 일

- **도메인 `010.podo.ne.kr` 연결**: 사이트는 `https://jejumoolay.github.io/yeongcheon-home/`에 배포되어 있고, 사용자 도메인 DNS 연결은 별도 확인이 필요합니다.
