import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';

// Public pages
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';

// Protected app pages
import { DashboardPage } from './pages/DashboardPage';
import { QuotationListPage } from './pages/QuotationListPage';
import { QuotationCreatePage } from './pages/QuotationCreatePage';
import { QuotationDetailPage } from './pages/QuotationDetailPage';
import { QuotationCustomizePage } from './pages/QuotationCustomizePage';
import { LivePreviewPage } from './pages/LivePreviewPage';
import { TemplateGalleryPage } from './pages/TemplateGalleryPage';
import { ClientListPage } from './pages/ClientListPage';
import { ProductListPage } from './pages/ProductListPage';
import { InvoiceListPage } from './pages/InvoiceListPage';
import { BusinessSettingsPage } from './pages/BusinessSettingsPage';
import { UserProfilePage } from './pages/UserProfilePage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Protected app routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/quotations" element={<QuotationListPage />} />
              <Route path="/quotations/new" element={<QuotationCreatePage />} />
              <Route path="/quotations/:id" element={<QuotationDetailPage />} />
              <Route path="/quotations/:id/edit" element={<QuotationCreatePage />} />
              <Route path="/quotations/:id/customize" element={<QuotationCustomizePage />} />
              <Route path="/quotations/:id/preview" element={<LivePreviewPage />} />
              <Route path="/templates" element={<TemplateGalleryPage />} />
              <Route path="/clients" element={<ClientListPage />} />
              <Route path="/products" element={<ProductListPage />} />
              <Route path="/invoices" element={<InvoiceListPage />} />
              <Route path="/settings/business" element={<BusinessSettingsPage />} />
              <Route path="/settings/profile" element={<UserProfilePage />} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              fontFamily: '"Radio Canada Big", sans-serif',
              fontSize: '14px',
            },
            success: { iconTheme: { primary: '#15803D', secondary: '#fff' } },
            error: { iconTheme: { primary: '#BA1A1A', secondary: '#fff' } },
          }}
        />
      </BrowserRouter>
    </AuthProvider>
  );
}
