export type CollegeImageCode = 'FCAI' | 'EDU' | 'ALS' | 'SCI' | 'TH';

export const COLLEGE_PHOTO: Readonly<Record<CollegeImageCode, string>> = {
  FCAI: '/img/fcai.jpg',
  EDU: '/img/edu.jpg',
  ALS: '/img/als.jpg',
  SCI: '/img/sci.jpg',
  TH: '/img/th.jpg',
};

export const COLLEGE_LOGO: Readonly<Record<CollegeImageCode | 'HU', string>> = {
  FCAI: '/img/logo-fcai.png',
  EDU: '/img/logo-edu.png',
  ALS: '/img/logo-als.png',
  SCI: '/img/logo-sci.png',
  TH: '/img/logo-th.png',
  HU: '/img/logo-hu.png',
};
