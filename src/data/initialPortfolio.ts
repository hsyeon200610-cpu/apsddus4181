import type { PortfolioData } from '../types/portfolio';

/**
 * Default portfolio content shown before any edits are saved from the admin page.
 * Photos start empty so every frame renders its placeholder until real work is uploaded.
 */
export const INITIAL_PORTFOLIO_DATA: PortfolioData = {
  heroPhoto: null,
  projects: [
    {
      id: 'series-classical-romance',
      number: '01',
      title: 'Classical Romance',
      year: '2026',
      category: 'Conceptual Fine Art',
      description:
        '고전 회화의 빛과 구도를 빌려 와, 시간이 멈춘 듯한 낭만의 순간을 기록한 연작입니다.',
      coverPhotoId: null,
      photos: [],
    },
    {
      id: 'series-quiet-portraits',
      number: '02',
      title: 'Quiet Portraits',
      year: '2026',
      category: 'Classical Portrait',
      description:
        '절제된 빛과 여백 속에서 인물의 고요한 표정과 내면을 담아낸 클래식 인물 화보입니다.',
      coverPhotoId: null,
      photos: [],
    },
    {
      id: 'series-modern-elegance',
      number: '03',
      title: 'Modern Elegance',
      year: '2026',
      category: 'Fashion Photography',
      description:
        '고전적 미감과 현대적 시선이 만나는 지점에서 의상과 인물의 우아함을 탐구한 패션 사진입니다.',
      coverPhotoId: null,
      photos: [],
    },
  ],
  about: {
    portraitPhoto: null,
    statementParagraphs: [
      '사진작가 한승연은 고전 회화의 미감과 현대적 시선을 결합하여, 프레임 너머의 이야기를 담아내는 작업을 이어가고 있습니다.',
      '빛과 그림자, 여백과 질감을 통해 조용한 순간 속에 깃든 시간의 아름다움을 기록하며, 순수 예술 사진과 클래식 인물 화보, 패션 사진의 경계를 자유롭게 오갑니다.',
    ],
    sections: [
      {
        id: 'education',
        titleKo: '학력',
        titleEn: 'Education',
        items: [],
      },
      {
        id: 'exhibitions',
        titleKo: '전시',
        titleEn: 'Exhibitions',
        items: [],
      },
      {
        id: 'disciplines',
        titleKo: '작업 분야',
        titleEn: 'Disciplines',
        items: [
          'Conceptual Fine Art Photography',
          'Classical Portrait Photography',
          'Fashion Photography',
          'Creative Direction',
        ],
      },
      {
        id: 'collaborations',
        titleKo: '협업 및 클라이언트',
        titleEn: 'Collaborations',
        items: [],
      },
    ],
  },
  contact: {
    email: 'apsddus4181@gmail.com',
    instagramHandle: '',
    instagramUrl: '',
    phone: '',
    location: 'Seoul, Korea',
  },
  updatedAt: '2026-01-01T00:00:00.000Z',
};
