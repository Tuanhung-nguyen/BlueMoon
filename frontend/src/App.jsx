import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';

// TV1: Auth
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ProfilePage from './pages/auth/ProfilePage';

// TV2: Resident
import ApartmentListPage from './pages/resident/ApartmentListPage';
import ResidentListPage from './pages/resident/ResidentListPage';
import MovementHistoryPage from './pages/resident/MovementHistoryPage';

// TV3 + TV5: Fee & Services v2 (gộp chung vào Fee)
import FeeCreatePage from './pages/fee/FeeCreatePage';
import FeeCollectionPage from './pages/fee/FeeCollectionPage';

// TV4: Statistics
import DashboardPage from './pages/statistics/DashboardPage';
import StatisticsReportPage from './pages/statistics/StatisticsReportPage';

export default function App() {
  return (
    <Routes>
      {/* Public routes (TV1) */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Protected routes inside MainLayout */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />

        {/* TV4: Statistics */}
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="statistics" element={<StatisticsReportPage />} />

        {/* TV2: Resident */}
        <Route path="apartments" element={<ApartmentListPage />} />
        <Route path="residents" element={<ResidentListPage />} />
        <Route path="movements" element={<MovementHistoryPage />} />

        {/* TV3 + TV5: Fee & Services v2 */}
        <Route path="fees" element={<FeeCreatePage />} />
        <Route path="payments" element={<FeeCollectionPage />} />
        <Route path="vehicles" element={<Navigate to="/fees?tab=vehicles" replace />} />
        <Route path="utilities" element={<Navigate to="/fees?tab=utilities" replace />} />

        {/* TV1: Profile */}
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
