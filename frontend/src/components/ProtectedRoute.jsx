import React from 'react';
import { Navigate } from 'react-router-dom';

export default function ProtectedRoute({ children }) {
  // TODO (TV1): Khi hoàn thiện chức năng đăng nhập, bỏ comment 2 dòng dưới để bật chặn route
  // const token = localStorage.getItem('access_token');
  // if (!token) return <Navigate to="/login" replace />;

  return children;
}
