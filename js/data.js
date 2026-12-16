/**
 * HAN SEUNGYEON PHOTOGRAPHY — 정적 포트폴리오 데이터 파일
 * -------------------------------------------------------------------------
 * 사진을 추가하려면:
 * 1) 원본 고화질 사진 파일을 /assets/photos/ 폴더에 업로드하세요.
 * 2) 아래 heroPhoto, about.portraitPhoto, contact.photo 또는 각 프로젝트의 photos 배열에
 *    { id, url: 'assets/photos/파일명.jpg', title, caption, alt, width, height }
 *    형식으로 추가하면 AI 보정이나 임의 크롭 없이 원본 비율 그대로 전시됩니다.
 *    (width/height는 가로/세로 비율 판단용이며, 미기입 시 이미지 로드 후 자동 반영됩니다.)
 */
window.PORTFOLIO_DATA = {
  heroPhoto: null,
  projects: [
    {
      id: 'pygmalion',
      number: '01',
      title: 'Pygmalion',
      year: '2026',
      category: 'Conceptual Fine Art Photography',
      description:
        '그리스 로마 신화 속 피그말리온을 모티브로 사랑과 이상, 허상과 현실의 경계를 표현한 사진 작업.',
      coverPhotoId: null,
      photos: [],
    },
    {
      id: 'romantic-reverie',
      number: '02',
      title: 'Romantic Reverie',
      year: '2026',
      category: 'Classical Portrait Photography',
      description:
        '서양식 드레스와 부드러운 빛을 활용하여 고전적이고 낭만적인 인물의 아름다움을 표현한 사진 작업.',
      coverPhotoId: null,
      photos: [],
    },
    {
      id: 'timeless-elegance',
      number: '03',
      title: 'Timeless Elegance',
      year: '2026',
      category: 'Fashion Photography',
      description:
        '의상의 실루엣과 질감, 인물의 우아함을 중심으로 시대를 초월한 아름다움을 표현한 사진 작업.',
      coverPhotoId: null,
      photos: [],
    },
  ],
  about: {
    portraitPhoto: null,
    statementParagraphs: [
      '인물과 의상, 빛이 만들어 내는 아름다움을 기록합니다. 고전적인 미감과 현대적인 시선을 바탕으로 한 장의 사진 속에 하나의 이야기를 담아냅니다.',
      '사진과 영상, 조명, 촬영 기법을 바탕으로 다양한 시각적 표현을 탐구하며, 기획부터 촬영과 후반 작업까지 하나의 완성된 이미지를 만들어갑니다.',
    ],
    sections: [
      {
        id: 'education',
        titleKo: '학력',
        titleEn: 'Education',
        items: [],
      },
      {
        id: 'experience',
        titleKo: '촬영 경험',
        titleEn: 'Photography Experience',
        items: [],
      },
      {
        id: 'exhibitions',
        titleKo: '전시 이력',
        titleEn: 'Exhibitions',
        items: [],
      },
      {
        id: 'camera-lighting',
        titleKo: '카메라 및 조명 활용 능력',
        titleEn: 'Camera & Lighting',
        items: [
          '자연광 및 지속광·스트로브 조명을 활용한 고전 회화풍 명암 연출',
          '인물 화보 및 콘셉트 촬영을 위한 렌즈 화각 선택과 구도 설계',
        ],
      },
      {
        id: 'retouching',
        titleKo: '사진 보정 및 리터칭',
        titleEn: 'Retouching & Color',
        items: [
          '인물의 고유한 질감과 의상 디테일을 보존하는 섬세한 톤·컬러 그레이딩',
          '시리즈 전체의 일관된 분위기 구축을 위한 아카이브 후반 작업',
        ],
      },
      {
        id: 'video',
        titleKo: '영상 촬영 및 편집',
        titleEn: 'Cinematography & Editing',
        items: [
          '정적인 스틸 이미지의 호흡을 확장하는 무드 필름 촬영 및 컷 편집',
        ],
      },
      {
        id: 'graphic-design',
        titleKo: '그래픽 디자인',
        titleEn: 'Graphic Design',
        items: [
          '사진 도록, 전시 아카이브 및 에디토리얼 타이포그래피 레이아웃 디자인',
        ],
      },
      {
        id: 'direction',
        titleKo: '프로젝트 기획 및 연출',
        titleEn: 'Creative Direction',
        items: [
          '스토리텔링 콘셉트 도출부터 의상·소품 스타일링, 로케이션 및 현장 연출 총괄',
        ],
      },
    ],
  },
  contact: {
    photo: null,
    email: 'apsddus4181@gmail.com',
    instagramHandle: '',
    instagramUrl: '',
    phone: '',
    location: 'Seoul, South Korea',
  },
};
