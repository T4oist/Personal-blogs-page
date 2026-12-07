export const SITE = {
  title: 'T4oist',
  description: '"日进斗金"',
  author: 'T4oist',
  avatar: '/avatar.webp',
};

export const SOCIAL_LINKS = [
  { name: 'GitHub', icon: 'github', href: 'https://github.com/T4oist' },
  { name: 'Email', icon: 'email', href: 'mailto:ziteng_wang611@163.com' },
  { name: 'QQ', icon: 'qq', href: 'https://user.qzone.qq.com/1144753509' },
  { name: 'Bilibili', icon: 'bilibili', href: 'https://space.bilibili.com/309558364?spm_id_from=333.1007.0.0' },
  { name: 'KOOK', icon: 'kook', href: 'https://kook.vip/keuKTO' },
];

export const GISCUS_CONFIG = {
  repo: 'T4oist/Personal-blogs-page',
  repoId: 'R_kgDOR1RUPQ',
  category: 'Announcements',
  categoryId: 'DIC_kwDOR1RUPc4C52_w',
  mapping: 'pathname',
  reactionsEnabled: true,
  emitMetadata: false,
  inputPosition: 'bottom',
  theme: 'preferred_color_scheme',
  lang: 'zh-CN',
};

export const NOW_STATUS = {
  updated: '2026.12',
  items: [
    { label: 'BUILDING', value: '给个人网站加点探索欲' },
    { label: 'LISTENING', value: 'One Last Kiss — 宇多田ヒカル' },
    { label: 'PLAYING', value: '模拟赛车 / FPS' },
    { label: 'READING', value: '全栈工程与设计笔记' },
  ],
};

export interface InterestItem {
  id: string;
  name: string;
  homeLabel?: string;
  symbol: string;
  href?: string;
  action?: 'open-music';
  destLabel?: string;
}

export const INTERESTS: InterestItem[] = [
  { id: 'code', name: 'CODE', homeLabel: 'CODE', symbol: '{ }', href: '/projects', destLabel: 'WORK' },
  { id: 'sim-racing', name: 'SIM RACING', homeLabel: 'SIM RACING', symbol: '◎', href: '/blog/racing-simulator-dorm', destLabel: 'NOTE' },
  { id: 'photo', name: 'PHOTOGRAPHY', homeLabel: 'PHOTO', symbol: '◉', href: '/blog/2026-09-13-welcome-fanfan', destLabel: 'NOTE' },
  { id: 'fps', name: 'FPS', symbol: '⊕' },
  { id: 'j-rock', name: 'J-ROCK', homeLabel: 'J-ROCK', symbol: '♫', action: 'open-music', destLabel: 'PLAYER' },
  { id: 'cinema', name: 'CINEMA', symbol: '▷' },
];

export const STARS = [
  { id: 'hero', code: '01', page: '首页 · 标题', hint: '最大的那颗，一直在转' },
  { id: 'moments', code: '02', page: '首页 · 碎片', hint: '在首页的「Fragments」旁飘着' },
  { id: 'profile', code: '03', page: '关于 · 写信区', hint: '写信之前，抬头看看' },
  { id: 'projects', code: '04', page: '作品页', hint: '走到作品列表尽头' },
  { id: 'blog', code: '05', page: '博客页', hint: '浮在文字归档的右上角' },
  { id: 'article', code: '06', page: '任意文章', hint: '读完一篇文章，文末留白处' },
  { id: 'guestbook', code: '07', page: '留言墙', hint: '在访客签到邮戳上' },
] as const;

export type StarId = (typeof STARS)[number]['id'];
