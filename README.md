# 사주풀이

혼자 쓰는 사주·주역·타로·관상·손금 앱의 소스 코드임. 설치형 웹 앱(PWA)이며 서버가 없음. 입력한 자료는 기기 안에 암호화하여 저장하고 이 저장소에는 올리지 않음. 시험에 쓴 출생정보는 모두 가상임.

- `src/` 앱 코드, `data/` 절기·음양력·지명·주역 자료, `docs/` 배포용 파일(GitHub Pages가 읽는 폴더). 풀이의 "자세히" 설명은 `src/more.js`
- `npm install && npm run build`로 `docs/`를 만듦. `npm test`로 계산을 확인함
- 인물 화면의 이름 찾기는 `src/find.js`. 시험은 `test/find.mjs`, `test/find.py`
- 한글을 조합하는 중에 단추를 눌러도 누름이 사라지지 않게 하는 부분은 `src/ui.js`의 `composing`. 시험은 `test/save.cjs`
- 주역점의 동전 던지기에서 다음에 누를 단추가 늘 보이는지는 `test/cast.py`로 봄
- PDF 저장: `src/pdfdoc.js`가 풀이 화면을 보고서의 글로 바꾸고 `src/pdf.js`가 A4 PDF로 만듦. 시험은 `test/pdf.py`
- 한자의 음: `src/eum.js`가 화면과 PDF의 한자 위에 한글 음을 작은 글씨로 붙임. 이미 음이 적힌 곳은 뺌. 음 표 `src/eumdata.js`는 `tools/eum.py`로 만듦. 시험은 `test/eum.mjs`, `test/eum.py`

## 자료 출처

- 절기 시각: 한국천문연구원 24기 자료(2026-12-17 판)
- 음양력 표: korean_lunar_calendar
- 시·군·구 경도: 통계청 행정구역 경계(2018), southkorea/southkorea-maps. 2024년 이후 생긴 구 11곳은 © OpenStreetMap contributors(ODbL). 이름은 행정표준코드 2026-07-01 기준(tools/update_places.mjs)
- 옛 지명: 행정안전부 법정동 코드의 폐지·생성 이력(PublicDataReader에 실린 사본), 한국민족문화대백과사전
- 주역 원문: The Ask Yi I Ching(manpo, CC BY 4.0)의 원문을 정체자로 바꾸고 어찬주역절중 무영전본 효사(yigua.art)와 대조함. 우리말 뜻은 AI가 새로 씀
- 관상 구절: 흠정고금도서집성 예술전 제631~634권의 신상전편(중국어 위키문헌 전사본). 풀이 문장은 src/facetext.js와 src/facewhy.js, 엮는 규칙은 src/faceread.js. 옛 초상: PORTRAITS.md
- 손금 풀이의 근거: Cheiro, Palmistry for All(1916), Leo Markun, What You Should Know About Palmistry(1927), 프로젝트 구텐베르크
- 얼굴·손 찾기: MediaPipe Tasks Vision 0.10.21(Google, Apache License 2.0). 모델은 구글의 공식 주소에서 기기가 직접 받음
- 타로 그림: 1909년 William Rider & Son 판(그림 Pamela Colman Smith, 보호기간 끝남), Holly Voley 스캔을 Taro's Tarot(tarostarot.com)에서 받아 테두리를 자름. 원전의 뜻: A. E. Waite, The Pictorial Key to the Tarot(1911). 풀이 문장은 src/tarotdata.js
- 한자 음: libhangul의 한자 사전(© 2005, 2006 Choe Hwanjin, BSD 3-Clause)과 파이썬 hanja 패키지(Sumin Byeon)의 표를 견주어 뽑음. 구절에 따라 달라지는 음은 앱이 따로 정함
- 한자 글꼴: Noto Serif KR(SIL Open Font License 1.1). PDF 글꼴: Noto Sans KR(같은 허가, public/pdf). 한글 전체와 앱에 쓰는 글자만 남겨 gzip으로 묶음

풀이는 AI가 작성한 참고용이며 계산과 해석의 정확성을 보증하지 않음.
