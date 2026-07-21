import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { BrandLogo } from './BrandLogo';
import './AppShell.css';

export function AppShell() {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();
  const [helpOpen, setHelpOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    if (!helpOpen && !navOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setHelpOpen(false);
        setNavOpen(false);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [helpOpen, navOpen]);

  return (
    <div className="shell">
      <a href="#conteudo-principal" className="skip-link">
        Ir para o conteúdo
      </a>

      <aside className={`shell-aside ${navOpen ? 'open' : ''}`} aria-label="Menu principal">
        <div
          className="shell-brand"
          role="button"
          tabIndex={0}
          onClick={() => navigate('/app')}
          onKeyDown={(e) => e.key === 'Enter' && navigate('/app')}
        >
          <BrandLogo size={32} />
        </div>
        <nav className="shell-nav" aria-label="Navegação do consultório">
          <NavLink to="/app" end onClick={() => setNavOpen(false)}>
            Início
          </NavLink>
          <NavLink to="/app/pacientes" onClick={() => setNavOpen(false)}>
            Pacientes
          </NavLink>
          <NavLink to="/app/agenda" onClick={() => setNavOpen(false)}>
            Agenda
          </NavLink>
          <NavLink to="/app/financeiro" onClick={() => setNavOpen(false)}>
            Financeiro
          </NavLink>
          <NavLink to="/app/configuracoes" onClick={() => setNavOpen(false)}>
            Configurações
          </NavLink>
          <NavLink to="/app/ajuda" onClick={() => setNavOpen(false)}>
            Ajuda
          </NavLink>
        </nav>
        <div className="shell-user">
          <div>
            <strong>{profile?.name || 'Nutricionista'}</strong>
            <span>{profile?.crn ? `CRN ${profile.crn}` : profile?.email}</span>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => logout()}
            aria-label="Sair da conta"
          >
            Sair
          </button>
        </div>
      </aside>

      <div className="shell-body">
        <header className="shell-topbar">
          <button
            type="button"
            className="btn btn-secondary menu-toggle"
            aria-expanded={navOpen}
            aria-controls="mobile-nav"
            onClick={() => setNavOpen((v) => !v)}
          >
            {navOpen ? 'Fechar menu' : 'Menu'}
          </button>
          <p className="status-chip" aria-live="polite">
            Consultório online
          </p>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setHelpOpen(true)}
            aria-haspopup="dialog"
          >
            ?
          </button>
        </header>

        <main id="conteudo-principal" className="shell-main" tabIndex={-1}>
          <Outlet />
        </main>
      </div>

      <nav className="shell-bottom-nav" aria-label="Atalhos móveis">
        <NavLink to="/app" end>
          Início
        </NavLink>
        <NavLink to="/app/pacientes">Pacientes</NavLink>
        <NavLink to="/app/agenda">Agenda</NavLink>
        <NavLink to="/app/financeiro">Financeiro</NavLink>
      </nav>

      {helpOpen && (
        <div
          className="help-modal-backdrop"
          role="presentation"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="help-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="help-title">Atalho rápido</h2>
            <ol className="help-steps">
              <li>Cadastre um paciente</li>
              <li>Preencha a anamnese</li>
              <li>Monte e ative a dieta</li>
              <li>Envie o código do app</li>
            </ol>
            <p className="help-tip">
              Pressione Esc ou “Fechar” para voltar. Em caso de erro, a mensagem explica o que fazer.
            </p>
            <div className="help-actions">
              <NavLink to="/app/ajuda" className="btn btn-secondary" onClick={() => setHelpOpen(false)}>
                Ver ajuda completa
              </NavLink>
              <button type="button" className="btn btn-primary" onClick={() => setHelpOpen(false)}>
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {navOpen && (
        <button
          type="button"
          className="nav-backdrop"
          aria-label="Fechar menu"
          onClick={() => setNavOpen(false)}
        />
      )}
    </div>
  );
}
