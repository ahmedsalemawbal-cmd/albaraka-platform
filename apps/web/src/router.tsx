import { lazy } from 'react';
import { createBrowserRouter, createHashRouter, type RouteObject } from 'react-router';
import { Layout } from '@/components/Layout';
import { NotFoundBlock } from '@/components/States';
import { env } from '@/env';
import HomePage from '@/pages/HomePage';

// الصفحات الداخلية تُحمّل عند الحاجة فقط (الصفحة الرئيسية ضمن الحزمة الأولى لسرعة أول عرض)
const InitiativesPage = lazy(() => import('@/pages/InitiativesPage'));
const InitiativePage = lazy(() => import('@/pages/InitiativePage'));
const NewsPage = lazy(() => import('@/pages/NewsPage'));
const NewsItemPage = lazy(() => import('@/pages/NewsItemPage'));
const GalleryPage = lazy(() => import('@/pages/GalleryPage'));
const AlbumPage = lazy(() => import('@/pages/AlbumPage'));
const PartnersPage = lazy(() => import('@/pages/PartnersPage'));
const PublicationsPage = lazy(() => import('@/pages/PublicationsPage'));
const VolunteerPage = lazy(() => import('@/pages/VolunteerPage'));
const ContactPage = lazy(() => import('@/pages/ContactPage'));
const ContentPage = lazy(() => import('@/pages/ContentPage'));

function NotFoundPage() {
  return <NotFoundBlock />;
}

const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'about', element: <ContentPage /> },
      { path: 'about/:slug', element: <ContentPage /> },
      { path: 'awareness', element: <ContentPage /> },
      { path: 'p/:slug', element: <ContentPage /> },
      { path: 'initiatives', element: <InitiativesPage /> },
      { path: 'initiatives/:slug', element: <InitiativePage /> },
      { path: 'news', element: <NewsPage /> },
      { path: 'news/:slug', element: <NewsItemPage /> },
      { path: 'gallery', element: <GalleryPage /> },
      { path: 'gallery/:slug', element: <AlbumPage /> },
      { path: 'partners', element: <PartnersPage /> },
      { path: 'publications', element: <PublicationsPage /> },
      { path: 'volunteer', element: <VolunteerPage /> },
      { path: 'contact', element: <ContactPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const router = env.router === 'hash' ? createHashRouter(routes) : createBrowserRouter(routes);
