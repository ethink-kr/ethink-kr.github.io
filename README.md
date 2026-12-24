# Ethink(에씽크) — GitHub Pages 사이트

Ethink(에씽크) 사이트입니다. 대표 코너는 「윤리로 읽는 뉴스 — 수업에 바로 쓰는 시사 윤리」와 「윤리로 읽는 책」입니다. 사이트 이름은 `_config.yml`의 `title`, 코너 이름은 `news_title`에서 바꿉니다. 새 글은 정해진 요일 없이 주 2~3회 올라가고, 2주에 한 번 그 사이 글을 뉴스레터로 모아 보냅니다. GitHub가 Jekyll로 자동 빌드하므로 따로 설치할 것이 없습니다. 비용은 들지 않습니다.

## 처음 한 번: 사이트 열기

1. github.com에 가입합니다. 아이디가 주소가 됩니다 (`아이디.github.io`).
2. 오른쪽 위 **+ → New repository**. 이름을 정확히 `아이디.github.io`로, **Public**으로 만듭니다.
3. 저장소 화면에서 **Add file → Upload files**. 이 폴더 안의 파일과 폴더를 통째로 끌어다 놓고 **Commit changes**. (`_site` 폴더는 올리지 않습니다.)
   - 숨김 파일(`.gitignore`)은 없어도 됩니다.
   - 꾸준히 쓰려면 GitHub Desktop 앱을 권합니다. 이 폴더를 저장소로 연결해 두면 저장 → Commit → Push 세 번 클릭으로 발행됩니다.
4. 저장소 **Settings → Pages → Build and deployment**에서 Source를 **Deploy from a branch**, Branch를 **main / (root)**로 두고 Save.
5. 1~3분 뒤 `https://아이디.github.io`에 사이트가 열립니다.

> 저장소 이름을 `아이디.github.io`가 아닌 다른 이름(예: `ethics`)으로 만들었다면 `_config.yml`의 `baseurl`을 `"/ethics"`로 바꿔야 합니다.

## 처음 한 번: 내 정보 고치기

`_config.yml` 맨 위의 `author`(표시 이름), `author_role`, `email`만 고치면 전체 페이지에 반영됩니다.

## 새 글 올리기 (정해진 요일 없이, 재형 님이 지시할 때)

1. `_items/2026-10-24/` 폴더를 만들고 `_templates/새-항목.md`를 `1.md`로 복사해 채웁니다. 본문 소제목은 `#####`로 씁니다.
2. 앞머리 `date`를 `2026-10-24 09:00:00 +0900`처럼 발행 시각으로 적습니다. 미리 올려 두어도 그 시각 전에는 사이트에 보이지 않습니다.
3. 올리면(Commit·Push) GitHub Actions가 사이트를 다시 만듭니다. 예약 실행은 없습니다. `date`가 아직 오지 않은 글은 그 시각이 지난 뒤 Actions → 「사이트 빌드·배포」 → Run workflow로 다시 만들어야 나타납니다. (저장소 Settings → Pages의 Source가 「GitHub Actions」여야 합니다.)
4. 홈 「최신 글」에 카드로 보입니다. `question`이 카드의 두 번째 줄에 나오니 꼭 채웁니다.
5. 인스타그램(@ethink.kr)에는 글마다 카드 뉴스(여러 장)를 올립니다. 문안 `_items/날짜/ig-cards-N.yml`을 `_tools/ig-cards.cjs`로 이미지로 만들고(`assets/ig/`), 문안에 `approved: true`가 있는 카드만 올라갑니다. 자동 게시와 정해진 요일은 없고, 재형 님이 올리라고 할 때 Actions → 「인스타그램 수동 작업」에 글 날짜를 넣어 실행합니다. 규칙은 `_tools/WRITING_GUIDE.md` 6절에 있습니다.

## 검색 등록

- `/sitemap.xml`(자동 생성)과 `/robots.txt`가 있습니다. 구글 서치콘솔에 https://ethink.kr/ 을 등록하고 사이트맵 주소 `https://ethink.kr/sitemap.xml`을 냈습니다. 네이버 서치어드바이저도 같은 방식으로 등록합니다.

## 뉴스레터 (2주에 한 번)

호수와 묶음 페이지는 없습니다. 2주에 한 번, 그사이 사이트에 올라온 글(시사 윤리·윤리로 읽는 책)을 모아 뉴스레터로 보냅니다. 각 글의 주소(`/weekly/날짜/번호/`)를 그대로 링크합니다.

## 「윤리로 읽는 책」 새 글

1. `_templates/새-책-글.md`를 복사해 `_reads/` 폴더에 `YYYY-MM-DD-짧은영문이름.md`로 저장합니다. 예: `_reads/2026-10-24-justice.md` → 주소 `/reading/2026-10-24-justice/`
2. 표지 이미지가 있으면 `assets/reading/`에 넣고 `cover:`에 경로를 적습니다(가로 600px 정도).
3. 밑줄 친 문장은 `underlines:`에 한 줄씩 넣습니다. 인용은 꼭 필요한 만큼 짧게 둡니다.
4. `date`를 `YYYY-MM-DD 09:00:00 +0900`으로 적습니다. 그 시각 전에는 사이트에 나타나지 않습니다.
5. 책 글도 정해진 요일 없이, 읽은 책 가운데 골라 쓸 때마다 올립니다. 바로 올릴 때는 `date`를 올리는 시각보다 앞선 시각으로 적습니다.

## 좋아요·찜·공유하기

- 글마다 「좋아요」, 「찜」, 「공유하기」 단추가 있습니다.
- 「공유하기」를 누르면 카카오톡·Facebook·X·Threads·링크 복사(고리 기호) 메뉴가 열립니다. 카카오톡은 휴대폰에서 기기 공유 창을 열고, 컴퓨터에서는 링크를 복사합니다.
- 「찜」은 독자의 브라우저에만 저장되고, 위쪽 메뉴 「찜한 글」(/saved/)에서 모아 봅니다.
- 「운영자에게 의견 보내기」(/board/)는 비공개 게시판입니다. 상단 메뉴에는 없고, 아래쪽(푸터)과 글마다 있는 「운영자에게 의견 보내기」 버튼으로 들어갑니다. 방문자는 제목·본문·숫자 4자리 비밀번호만 입력하고, 글은 통계 시트의 「운영자 의견」 탭에 쌓입니다(예전 구글 설문 의견 양식은 쓰지 않음).
  - 공개: 시트에서 '승인'에 체크하고 '숨김'에 체크하지 않은 글의 제목·날짜·답변 여부만 목록에 보입니다.
  - 본문과 댓글: 글 번호와 비밀번호를 맞힌 글쓴이만 봅니다(5번 틀리면 1시간 잠금). 운영자는 시트의 '댓글' 칸에 답을 씁니다.
  - 새 글 알림: Apps Script가 hello@ethink.kr로 메일을 보냅니다. 처음 한 번 편집기에서 setupBoard를 실행해 메일 권한을 승인해야 합니다.
  - 스팸 막기: 같은 브라우저 10분에 1건·하루 5건, 사이트 전체 하루 60건, 숨은 입력란(자동 등록 프로그램 차단).
- 좋아요 수는 구글 시트 「윤리로 읽는 뉴스 · 좋아요 카운터」에 쌓입니다. `_config.yml`의 `likes_api:`를 비우면 하트가 숨겨집니다.

## 활동지 파일 올리기 (직접 만든 것만)

`files/` 폴더에 PDF·HWP를 넣고 항목 앞부분에 적습니다.

```
downloads:
  - name: 수업 활동지 (PDF)
    file: /files/2026-10-23-1-활동지.pdf
```


## 주소 구조

| 페이지 | 주소 |
|---|---|
| 홈(최신 글) | `/` |
| 항목 하나 | `/weekly/2026-10-16/1/` |
| 소개 | `/about/` |
| 윤리 실험실(목록) | `/ethics-lab/` (상단 메뉴 「윤리 실험실」) |
| EXPERIENCE 01 · 나와 닮은 사상가 | `/ethics-lab/thinker/` (단독 파일: 선생님용 `/ethics-lab/thinker/ethink-thinker.html`, 학생용 `ethink-thinker-student.html`, 앱은 `_includes/thinker-app.html`) |
| EXPERIENCE 02 · 내 삶의 시간표 (비공개) | `/ethics-lab/timetable/` (단독 파일: 선생님용 `/ethics-lab/timetable/ethink-timetable.html`, 학생용 `ethink-timetable-student.html`, 앱은 `_includes/timetable-app.html`) |
| EXPERIENCE 07 · 윤리 사상 지형도 (비공개) | `/ethics-lab/atlas/` (지형도 하나를 바로 여는 주소: `/ethics-lab/atlas/#east`처럼 끝에 지형도 이름을 붙임. 선생님 화면과 단독 파일은 없음) |
| EXPERIENCE 08 · 사상가의 생애 지도 (비공개) | `/ethics-lab/lives/` (사상가 한 명을 바로 여는 주소: `/ethics-lab/lives/#life-kongzi`, 논박 장면은 `/ethics-lab/lives/#dispute-rawls-nozick`처럼 끝에 이름을 붙임. 선생님 화면과 단독 파일은 없음) |
| 옛 주소 | `/thinker/` → `/ethics-lab/thinker/`로 넘겨 줍니다(`?from=` 표시도 그대로 넘김) |

### 윤리 실험실 운영
- 목록 페이지(`ethics-lab/index.html`)는 체험 페이지 앞머리에 `lab_no`가 있는 페이지를 번호 순서대로 저절로 나열합니다. 소개 문구는 각 체험 페이지 앞머리의 `lab_desc`(소개 글)·`lab_info`(시간·분량)·`lab_subjects`(연계 과목)에서 고칩니다.
- **비공개·공개 전환**: 체험 폴더의 `index.html`과 단독 파일 두 곳 앞머리에 `published: false`가 있으면 사이트에 만들어지지 않고 목록에도 나오지 않습니다. EXPERIENCE 02를 공개하려면 `ethics-lab/timetable/` 두 파일에서 그 줄을 지우고 올립니다.
- 새 체험을 더할 때: `ethics-lab/새이름/index.html`을 만들고 앞머리에 `lab_no: "03"`과 소개 항목을 넣습니다. 머리말 줄은 `ETHICS LAB · EXPERIENCE 03` 형식으로 씁니다. 「윤리 실험실」이라는 말은 상단 메뉴 이름으로만 씁니다.
- 체험마다 학생 화면 외에 **선생님 화면**(`#teacher`)이 있습니다. 학생이 결과 화면의 결과 코드를 채팅방 등에 붙이면, 교사가 「우리 반 결과」 탭에 모아 붙여 반 전체 분포를 봅니다. 서버 전송은 없습니다. 주소 옵션: 시간표 `?ep=1~3`(사건 고정)·`?cls=반`, 사상가 `?scope=west|east|mix`·`?cls=반`.
- **윤리 사상 지형도(EXPERIENCE 07, 비공개)**: 교과서 속 사상가를 지도와 시간축에 놓은 수업용 지도입니다. 사상가 설명문을 검토한 뒤 `ethics-lab/atlas/index.html` 앞머리의 `published: false` 줄을 지우고 올리면 공개되고 목록에도 나타납니다. 비공개인 동안에도 `app.js`와 `data/` 파일은 사이트에 올라가 있습니다(어디에서도 연결하지 않음). `ethics-lab/atlas/`의 `style.css`, `app.js`, `data/`는 지형도 원본(별도 프로젝트 폴더의 `site/`)을 그대로 복사한 것이고, `index.html`만 에씽크 전용입니다. 사상가 설명은 `data/thinkers.js`, 시대 설명과 사상의 흐름은 `data/atlas.js`에서 고치며, 원본과 이 폴더를 같이 고칩니다. 사상가 수, 지형도 수, 흐름 수가 바뀌면 `index.html` 앞머리와 머리말 줄의 숫자도 고칩니다. 목록의 단추 이름은 앞머리 `lab_go`, 「선생님 화면」 단추를 감추는 표시는 `lab_teacher: false`입니다. 공유 썸네일은 `assets/og/atlas.jpg`이고, 다른 썸네일과 같은 양식이며 `_tools/og-unify.py`의 목록에 들어 있습니다. 썸네일의 설명 문장에 사상가 수(115명)가 들어 있으므로 수가 바뀌면 썸네일도 다시 만듭니다.
- **사상가의 생애 지도(EXPERIENCE 08, 비공개)**: 윤리 사상 지형도의 버전 2입니다. 사상가 22명의 생애를 지도 위에서 장면으로 따라가고, 논박 장면 12개를 주장별로 재생합니다. 장면 설명문을 검토한 뒤 `ethics-lab/lives/index.html` 앞머리의 `published: false` 줄을 지우고 올리면 공개되고 목록에도 나타납니다. 비공개인 동안에도 `app.js`, `figures.js`, `scenes.js`와 `data/` 파일은 사이트에 올라가 있습니다(어디에서도 연결하지 않음). `ethics-lab/lives/`의 `style.css`, `app.js`, `figures.js`, `scenes.js`, `data/`는 원본(별도 프로젝트 폴더의 `site-v2/`)을 그대로 복사한 것이고, `index.html`만 에씽크 전용입니다. 생애 장면은 `data/lives-1.js`와 `data/lives-2.js`, 논박 장면은 `data/disputes.js`에서 고치며, 원본과 이 폴더를 같이 고칩니다. 사상가 수, 장면 수, 논박 장면 수가 바뀌면 `index.html` 앞머리와 머리말 줄의 숫자도 고칩니다. 장면마다 대사나 설명 줄이 하나씩 있습니다. 자료의 `say`는 책이나 기록에 전하는 말(노란 말풍선), `talk`는 어떤 상황인지 알리려고 지어낸 대사(흰 말풍선), `nar`는 말풍선 없이 장면 아래에 놓는 설명 줄이고, `by`는 말하는 사람의 차례입니다(없으면 주인공). 공유 썸네일은 `assets/og/lives.jpg`이고, 다른 썸네일과 같은 양식이며 `_tools/og-unify.py`의 목록에 들어 있습니다. 썸네일의 설명 문장에 사상가 수(22명)가 들어 있으므로 수가 바뀌면 썸네일도 다시 만듭니다.
- 활동지 한글 파일: `files/ethics-lab-01-thinker-worksheet.hwpx`, `files/ethics-lab-02-timetable-worksheet.hwpx`. 선생님 화면 「활동지 인쇄」 탭의 「한글 파일(HWPX) 내려받기」 단추가 이 파일을 내려받게 합니다. 문항을 바꿀 때는 `_tools/worksheet-hwpx.py`의 문항을 고친 뒤 HWPX 스킬 경로를 넣어 다시 만듭니다(웹 활동지 문항도 함께 고칠 것).
- 공유 썸네일: `assets/og/lab.jpg`(목록), `thinker.jpg`, `timetable.jpg`. 다시 만들 때는 `node _tools/og-page.cjs thinker "ETHICS LAB · EXPERIENCE 01 · 사상가 24인 · 문장 48개" "나와 닮은 사상가는?" "이름을 가린 문장 16개로 찾는\n나의 철학 짝꿍" /ethics-lab/thinker mark`처럼 씁니다.

## 확인할 것


## 공유 썸네일(OG 이미지)

메신저·SNS에 주소를 붙이면 뜨는 미리보기 그림은 `assets/og/` 폴더에 있습니다.
- `site.jpg` 홈·기본, `about.jpg` 소개, `날짜.jpg`(예: `2026-10-16.jpg`)는 해당 날짜 글의 미리보기.
- 글마다 그림을 따로 두려면 `assets/og/날짜.jpg`(1200×630)를 넣습니다. 없으면 `site.jpg`가 대신 쓰입니다.
- 한 번 공유된 주소의 그림은 카카오톡 등이 저장해 두므로, 바꾼 그림이 바로 보이지 않을 수 있습니다.

## 방문 통계 (운영자 전용)
- 페이지가 열릴 때마다 `_includes/page-actions.html`이 좋아요와 같은 Apps Script 웹 앱에 `act=hit`로 한 줄을 보냅니다(주소, 제목, 코너, 브라우저별 무작위 번호, 유입 정보, 사이트 안 이전 페이지). 이름·이메일·IP는 보내지 않습니다.
- 기록과 통계는 구글 시트 「Ethink · 방문 통계·좋아요」에 쌓입니다. 시트는 비공개라 운영자만 봅니다.
  - **통계** 탭: 요약(오늘·최근 7일·이번 달·전체), 코너별 방문자·조회수, 유입 경로, 글·페이지별 방문자·조회수, 사이트 안 이동, 일·주·월·연도별
  - **글목록** 탭: 주소마다 한 줄, 가장 최근 제목(제목이 바뀌어도 한 글로 셈)
  - **방문기록** 탭: 원자료
- 코너: 홈 / 윤리로 읽는 뉴스 / 윤리로 읽는 책 / 윤리 실험실(나와 닮은 사상가) / 윤리 채널 / 소개·만든 책 / 운영자에게 의견 보내기 / 찜한 글.
- 유입 경로는 ① 주소 끝의 `?from=표시` ② 카카오톡·인스타그램 같은 앱 안 브라우저 ③ 이전 사이트 주소 순서로 정합니다. 사이트의 공유 버튼과 링크 복사에는 `?from=kakao`, `?from=link` 등이 자동으로 붙고, 읽은 뒤 주소창에서는 지워집니다.
- 직접 링크를 걸 때 표시를 붙이면 경로가 구분됩니다: `?from=brunch`(브런치), `?from=blog`(네이버 블로그), `?from=insta`(인스타그램), `?from=channel`(길벗 카카오 채널), `?from=email`, `?from=qr`. 목록에 없는 표시는 '표시: 이름'으로 잡힙니다.
- 내 브라우저를 집계에서 빼려면 그 브라우저로 `https://ethink.kr/?nostats=1`을 한 번 엽니다(`?nostats=0`이면 다시 셉니다).
- Apps Script 코드 사본: `_tools/apps-script-Code.gs`. 코드를 바꾸면 편집기에 붙여 넣고 저장한 뒤, 기록 방식(`hit_`)을 바꿨을 때는 **배포 → 배포 관리 → 편집 → 새 버전 → 배포**로 같은 주소에 다시 배포합니다. 통계 탭을 다시 그리려면 편집기에서 `setupStats`를 실행합니다.
- Apps Script 웹 앱은 `c`, `sid`라는 이름의 항목을 받지 않습니다(예약어). 새 항목을 보낼 때 피해야 합니다.


## 도메인

- 주소는 https://ethink.kr (가비아 등록, 2026-10-21). 옛 주소 ethink-kr.github.io는 GitHub가 새 주소로 넘겨 줍니다.
- 가비아 DNS: A @ → 185.199.108~111.153 (4줄), CNAME www → ethink-kr.github.io., TXT _github-pages-challenge-ethink-kr (GitHub 조직 도메인 인증)
- 저장소 루트의 CNAME 파일이 사용자 도메인 설정입니다. 지우면 github.io 주소로 돌아갑니다.
