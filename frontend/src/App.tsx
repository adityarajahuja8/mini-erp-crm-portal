import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { Layout } from './components/Layout';

import { LoginPage } from './pages/auth/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { CustomerListPage } from './pages/customers/CustomerListPage';
import { CustomerDetailPage } from './pages/customers/CustomerDetailPage';
import { CustomerCreatePage, CustomerEditPage } from './pages/customers/CustomerAddEditPages';
import { ProductListPage } from './pages/products/ProductListPage';
import { ProductDetailPage } from './pages/products/ProductDetailPage';
import { ProductCreatePage, ProductEditPage } from './pages/products/ProductAddEditPages';
import { ChallanListPage } from './pages/challans/ChallanListPage';
import { ChallanDetailPage } from './pages/challans/ChallanDetailPage';
import { ChallanCreatePage } from './pages/challans/ChallanCreatePage';
import { UsersPage } from './pages/users/UsersPage';
import { VendorsPage } from './pages/vendors/VendorsPage';
import { ActivityLogsPage } from './pages/activity/ActivityLogsPage';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#1b2430',
              color: '#ffffff',
              border: '1px solid #e8a33d',
              fontFamily: 'IBM Plex Mono, monospace',
              fontSize: '12px',
            },
          }}
        />
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />

            {/* Customers */}
            <Route path="customers" element={<ProtectedRoute roles={['admin', 'sales', 'accounts', 'warehouse']}><CustomerListPage /></ProtectedRoute>} />
            <Route path="customers/new" element={<ProtectedRoute roles={['admin', 'sales']}><CustomerCreatePage /></ProtectedRoute>} />
            <Route path="customers/:id" element={<ProtectedRoute roles={['admin', 'sales', 'accounts', 'warehouse']}><CustomerDetailPage /></ProtectedRoute>} />
            <Route path="customers/:id/edit" element={<ProtectedRoute roles={['admin', 'sales']}><CustomerEditPage /></ProtectedRoute>} />

            {/* Products */}
            <Route path="products" element={<ProtectedRoute><ProductListPage /></ProtectedRoute>} />
            <Route path="products/new" element={<ProtectedRoute roles={['admin', 'warehouse']}><ProductCreatePage /></ProtectedRoute>} />
            <Route path="products/:id" element={<ProtectedRoute><ProductDetailPage /></ProtectedRoute>} />
            <Route path="products/:id/edit" element={<ProtectedRoute roles={['admin', 'warehouse']}><ProductEditPage /></ProtectedRoute>} />

            {/* Challans */}
            <Route path="challans" element={<ProtectedRoute><ChallanListPage /></ProtectedRoute>} />
            <Route path="challans/new" element={<ProtectedRoute roles={['admin', 'sales']}><ChallanCreatePage /></ProtectedRoute>} />
            <Route path="challans/:id" element={<ProtectedRoute><ChallanDetailPage /></ProtectedRoute>} />

            {/* Vendors & Procurement */}
            <Route path="vendors" element={<ProtectedRoute roles={['admin', 'warehouse', 'accounts']}><VendorsPage /></ProtectedRoute>} />

            {/* Activity Audit Logs (admin only) */}
            <Route path="activity-logs" element={<ProtectedRoute roles={['admin']}><ActivityLogsPage /></ProtectedRoute>} />

            {/* Users (admin only) */}
            <Route path="users" element={<ProtectedRoute roles={['admin']}><UsersPage /></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
