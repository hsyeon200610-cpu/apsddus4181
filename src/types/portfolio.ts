export interface PhotoItem {
  id: string;
  url: string;
  filename?: string;
  title: string;
  caption: string;
  alt: string;
  width: number;
  height: number;
  year?: string;
  selectedForHome?: boolean;
  uploadedAt: string;
}

export interface ProjectItem {
  id: string;
  number: string;
  title: string;
  year: string;
  category: string;
  description: string;
  coverPhotoId: string | null;
  photos: PhotoItem[];
}

export interface ProfileSection {
  id: string;
  titleKo: string;
  titleEn: string;
  items: string[];
}

export interface AboutData {
  portraitPhoto: PhotoItem | null;
  statementParagraphs: string[];
  sections: ProfileSection[];
}

export interface ContactData {
  email: string;
  instagramHandle: string;
  instagramUrl: string;
  phone: string;
  location: string;
}

export interface PortfolioData {
  heroPhoto: PhotoItem | null;
  projects: ProjectItem[];
  about: AboutData;
  contact: ContactData;
  updatedAt: string;
}

export interface StorageStatus {
  storageMode: 'server' | 'local';
  storageLabel: string;
  emailConfigured: boolean;
  emailProviderLabel: string;
  emailRecipient?: string;
}
