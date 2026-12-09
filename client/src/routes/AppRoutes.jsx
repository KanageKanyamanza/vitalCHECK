import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import LandingPage from '../pages/LandingPage'
import AboutPage from '../pages/AboutPage'
import AssessmentPage from '../pages/AssessmentPage'
import ResumeAssessmentPage from '../pages/ResumeAssessmentPage'
import ResultsPage from '../pages/ResultsPage'
import SimplifiedAssessmentPage from '../pages/SimplifiedAssessmentPage'
import SimplifiedResultsPage from '../pages/SimplifiedResultsPage'
import HiddenLossesPage from '../pages/HiddenLossesPage'
import AlertCheckPage from '../pages/AlertCheckPage'
import { isF1HiddenLossesEnabled, isF2AlertCheckEnabled } from '../utils/featureFlags'
import ContactPage from '../pages/ContactPage'
import PricingPage from '../pages/PricingPage'
import CheckoutPage from '../pages/CheckoutPage'
import PaymentSuccessPage from '../pages/PaymentSuccessPage'
import PaymentPendingPage from '../pages/PaymentPendingPage'
import ClientRegisterPage from '../pages/client/ClientRegisterPage'
import UnifiedLoginPage from '../pages/UnifiedLoginPage'
import ClientDashboardPage from '../pages/client/ClientDashboardPage'
import ClientHistoryPage from '../pages/client/ClientHistoryPage'
import ClientAnalyticsPage from '../pages/client/ClientAnalyticsPage'
import ClientTeamPage from '../pages/client/ClientTeamPage'
import ClientProfilePage from '../pages/client/ClientProfilePage'
import JoinTeamPage from '../pages/JoinTeamPage'
import ForgotPasswordPage from '../pages/ForgotPasswordPage'
import ResetPasswordPage from '../pages/ResetPasswordPage'
import PrivacyPolicy from '../pages/PrivacyPolicy'
import TermsOfService from '../pages/TermsOfService'
import BlogPage from '../pages/BlogPage'
import BlogDetailPage from '../pages/BlogDetailPage'
import ReportDownloadPage from '../pages/ReportDownloadPage'
import AdminApp from '../pages/admin/AdminApp'
import { PingPongTest } from '../components/test'
import ProtectedRoute from '../components/auth/ProtectedRoute'

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/assessment" element={<AssessmentPage />} />
      <Route path="/resume/:token" element={<ResumeAssessmentPage />} />
      <Route path="/results" element={<ResultsPage />} />
      <Route path="/diagnostic" element={<SimplifiedAssessmentPage />} />
      <Route path="/diagnostic/resultats" element={<SimplifiedResultsPage />} />
      {isF1HiddenLossesEnabled && <Route path="/diagnostic/pertes-cachees" element={<HiddenLossesPage />} />}
      {isF2AlertCheckEnabled && <Route path="/diagnostic/signaux-alerte" element={<AlertCheckPage />} />}
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/pricing" element={<PricingPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/payment-success" element={<PaymentSuccessPage />} />
      <Route path="/payment/pending" element={
        <ProtectedRoute requireAuth>
          <PaymentPendingPage />
        </ProtectedRoute>
      } />
      <Route path="/login" element={<UnifiedLoginPage />} />
      {/* Redirection de l'ancienne route client/login vers la page unifiée */}
      <Route path="/client/login" element={<Navigate to="/login" replace />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
      <Route path="/client/register" element={<ClientRegisterPage />} />
      <Route path="/client/dashboard" element={
        <ProtectedRoute requireAuth>
          <ClientDashboardPage />
        </ProtectedRoute>
      } />
      <Route path="/client/history" element={
        <ProtectedRoute requireAuth>
          <ClientHistoryPage />
        </ProtectedRoute>
      } />
      <Route path="/client/analytics" element={
        <ProtectedRoute requireAuth>
          <ClientAnalyticsPage />
        </ProtectedRoute>
      } />
      <Route path="/client/team" element={
        <ProtectedRoute requireAuth>
          <ClientTeamPage />
        </ProtectedRoute>
      } />
      <Route path="/client/profile" element={
        <ProtectedRoute requireAuth>
          <ClientProfilePage />
        </ProtectedRoute>
      } />
      <Route path="/join-team/:token" element={<JoinTeamPage />} />
      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route path="/terms" element={<TermsOfService />} />
      <Route path="/blog" element={<BlogPage />} />
      <Route path="/blog/:slug" element={<BlogDetailPage />} />
      <Route path="/report/download/:assessmentId" element={<ReportDownloadPage />} />
      <Route path="/ping-test" element={<PingPongTest />} />
      <Route path="/admin/*" element={<AdminApp />} />
    </Routes>
  )
}

export default AppRoutes
