import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import './AppShell.css';

export function AppShell() {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="shell">
      <aside className="shell-aside">
        <div className="shell-brand" onClick={() => navigate('/app')}>
          <span className="leaf" aria-hidden />
          <strong>NutriPro</strong>
        </div>
        <nav className="shell-nav">
          <NavLink to="/app" end>
            Dashboard
          </NavLink>
          <NavLink to="/app/pacientes">Pacientes</NavLink>
        </nav>
        <div className="shell-user">
          <div>
            <strong>{profile?.name || 'Nutricionista'}</strong>
            <span>{profile?.crn ? `CRN ${profile.crn}` : profile?.email}</span>
          </div>
          <button type="button" className="btn btn-ghost" onClick={() => logout()}>
            Sair
          </button>
        </div>
      </aside>
      <main className="shell-main">
        <Outlet />
      </main>
    </div>
  );
}
