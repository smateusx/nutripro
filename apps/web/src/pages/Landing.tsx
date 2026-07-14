import { Link } from 'react-router-dom';
import './Landing.css';

export function LandingPage() {
  return (
    <div className="landing">
      <header className="landing-nav">
        <Link to="/" className="brand">
          <span className="leaf" aria-hidden />
          NutriPro
        </Link>
        <div className="nav-actions">
          <Link to="/login" className="btn btn-secondary">
            Entrar
          </Link>
          <Link to="/cadastro" className="btn btn-primary">
            Começar grátis
          </Link>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Feito para nutricionistas modernos</p>
          <h1>NutriPro</h1>
          <p className="lead">
            Pacientes, anamnese e prescrição alimentar em um fluxo limpo — no desktop e no celular
            do paciente.
          </p>
          <div className="hero-cta">
            <Link to="/cadastro" className="btn btn-primary">
              Começar grátis
            </Link>
            <a href="#recursos" className="btn btn-secondary">
              Ver recursos
            </a>
          </div>
        </div>
        <div className="hero-visual" aria-hidden>
          <div className="hero-panel">
            <span className="hero-panel-label">Plano ativo</span>
            <strong>1.840 kcal</strong>
            <div className="hero-bars">
              <i style={{ width: '28%' }} />
              <i style={{ width: '42%' }} />
              <i style={{ width: '30%' }} />
            </div>
            <ul>
              <li>Café · Aveia + banana</li>
              <li>Almoço · Frango + arroz</li>
              <li>Jantar · Salmão + brócolis</li>
            </ul>
          </div>
        </div>
      </section>

      <section id="recursos" className="features">
        <h2>O núcleo clínico, sem ruído</h2>
        <p className="section-lead">
          Uma versão mais clara e rápida do software de consultório — foque no paciente, não no
          sistema.
        </p>
        <div className="feature-grid">
          <article>
            <h3>Prescrição inteligente</h3>
            <p>Monte refeições com macros ao vivo e base de alimentos pronta para usar.</p>
          </article>
          <article>
            <h3>Anamnese objetiva</h3>
            <p>Template completo, editável, para não perder nenhum detalhe da consulta.</p>
          </article>
          <article>
            <h3>App do paciente</h3>
            <p>Dieta na palma da mão e diário alimentar vinculado ao seu painel.</p>
          </article>
        </div>
      </section>

      <footer className="landing-footer">
        <strong>NutriPro</strong>
        <span>SaaS para nutricionistas · MVP 2026</span>
      </footer>
    </div>
  );
}
