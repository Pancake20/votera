import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import RouteLoader from './components/RouteLoader.jsx';

const Home = lazy(() => import('./pages/Home.jsx'));
const EventDetail = lazy(() => import('./pages/EventDetail.jsx'));
const CandidateDetail = lazy(() => import('./pages/CandidateDetail.jsx'));
const AdminLogin = lazy(() => import('./pages/AdminLogin.jsx'));
const Admin = lazy(() => import('./pages/Admin.jsx'));

export default function App() {
  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/event" element={<Home />} />
          <Route path="/cara-kerja" element={<Home />} />
          <Route path="/bantuan" element={<Home />} />
          <Route path="/event/:id" element={<EventDetail />} />
          <Route path="/kandidat/:id" element={<CandidateDetail />} />
        </Route>
        <Route path="/masuk-admin" element={<AdminLogin />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
