# HAN SEUNGYEON PHOTOGRAPHY — Static Portfolio

빌드 과정(`npm install`, `npm run build`) 없이 **GitHub + Netlify** 연동만으로 즉시 배포되는 순수 HTML / CSS / JavaScript 정적 포트폴리오 웹사이트입니다.

## 폴더 구조

```
/
├── index.html          # 메인 HTML (Netlify Forms 스캔용 폼 포함)
├── netlify.toml        # Netlify 무빌드 정적 배포 설정 (publish = ".")
├── css/
│   └── styles.css      # 전체 디자인 및 디졸브·리빌 애니메이션 스타일
├── js/
│   ├── data.js         # 포트폴리오 사진, 프로젝트, 작가 소개, 연락처 데이터
│   └── app.js          # 화면 라우팅, 디졸브 전환, 라이트박스, Netlify Forms 전송
└── assets/
    └── photos/         # 업로드할 원본 사진 저장 폴더
```

## 사진 추가 및 텍스트 수정 방법

1. 고화질 원본 사진을 `/assets/photos/` 폴더에 업로드합니다. (예: `assets/photos/pygmalion-01.jpg`)
2. `/js/data.js` 파일을 열어 `heroPhoto`, `about.portraitPhoto`, 또는 각 프로젝트의 `photos` 배열에 파일 경로와 제목을 추가합니다.
3. GitHub에 커밋 & 푸시하면 Netlify가 빌드 명령어 없이 몇 초 만에 자동 반영합니다.

## Netlify Forms 이메일 알림 연동 (`apsddus4181@gmail.com`)

1. Netlify 대시보드에서 **Site configuration → Notifications → Emails and webhooks → Form submission notifications**로 이동합니다.
2. **Add notification → Email notification**에서 Form name을 `contact`로 선택하고 수신 이메일(`apsddus4181@gmail.com`)을 등록합니다.
3. 이후 웹사이트 `CONTACT` 페이지에서 들어오는 문의가 Netlify Forms를 통해 이메일로 자동 전달됩니다.
