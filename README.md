# HAN SEUNGYEON PHOTOGRAPHY — Static Portfolio

빌드 과정(`npm install`, `npm run build`) 없이 **GitHub + Netlify** 연동만으로 즉시 배포되는 순수 HTML / CSS / JavaScript 정적 포트폴리오 웹사이트입니다.

## 폴더 구조

```
/
├── index.html          # 메인 HTML
├── netlify.toml        # Netlify 무빌드 정적 배포 설정 (publish = ".")
├── css/
│   └── styles.css      # 전체 디자인 및 디졸브·리빌 애니메이션 스타일
├── js/
│   ├── data.js         # 포트폴리오 사진(heroPhoto, about.portraitPhoto, contact.photo, projects), 작가 소개, 연락처 데이터
│   └── app.js          # 화면 라우팅, 디졸브 전환, 라이트박스
└── assets/
    └── photos/         # 업로드할 원본 사진 저장 폴더
```

## 사진 추가 및 텍스트 수정 방법

1. 고화질 원본 사진을 `/assets/photos/` 폴더에 업로드합니다. (예: `assets/photos/studio-01.jpg`)
2. `/js/data.js` 파일을 열어 `heroPhoto`, `about.portraitPhoto`, `contact.photo`, 또는 각 프로젝트의 `photos` 배열에 파일 경로와 제목을 추가합니다.
3. GitHub에 커밋 & 푸시하면 Netlify가 빌드 명령어 없이 몇 초 만에 자동 반영합니다.
