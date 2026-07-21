import { Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage, RegisterPage, ForgotPasswordPage, VerifyEmailPage } from './pages/Auth';
import { DashboardPage } from './pages/Dashboard';
import { LandingPage } from './pages/Landing';
import { PatientDetailPage, PatientFormPage, PatientsPage } from './pages/Patients';
import { PrescriptionEditorPage } from './pages/Prescription';
import { HelpPage } from './pages/Help';
import { AgendaPage } from './pages/Agenda';
import { FinancePage } from './pages/Finance';
import { SettingsPage } from './pages/Settings';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/cadastro" element={<RegisterPage />} />
      <Route path="/recuperar-senha" element={<ForgotPasswordPage />} />
      <Route path="/verificar-email" element={<VerifyEmailPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/app" element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="agenda" element={<AgendaPage />} />
          <Route path="financeiro" element={<FinancePage />} />
          <Route path="configuracoes" element={<SettingsPage />} />
          <Route path="ajuda" element={<HelpPage />} />
          <Route path="pacientes" element={<PatientsPage />} />
          <Route path="pacientes/novo" element={<PatientFormPage />} />
          <Route path="pacientes/:id" element={<PatientDetailPage />} />
          <Route path="pacientes/:id/prescricao" element={<PrescriptionEditorPage />} />
          <Route
            path="pacientes/:id/prescricao/:prescriptionId"
            element={<PrescriptionEditorPage />}
          />
        </Route>
      </Route>
    </Routes>
  );
}
