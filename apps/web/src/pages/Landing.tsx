import { Link } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import './Landing.css';

export function LandingPage() {
  return (
    <div className="landing">
      <header className="landing-nav">
        <Link to="/" aria-label="NutriPro início">
          <BrandLogo size={36} />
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
        <div className="hero-bg" aria-hidden />
        <div className="hero-copy">
          <BrandLogo size={48} />
          <h1>Consultório de nutrição completo, sem complicação</h1>
          <p className="lead">
            Pacientes, anamnese, dieta e app do paciente em um só fluxo. Feito para o dia a dia do
            nutricionista.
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
      </section>

      <section id="recursos" className="features">
        <h2>Tudo que o consultório precisa</h2>
        <p className="section-lead">
          Fluxo clínico claro: cadastre, avalie, prescreva e acompanhe. Menos cliques, mais foco no
          paciente.
        </p>
        <div className="feature-grid">
          <article>
            <h3>Prescrição com macros</h3>
            <p>Monte refeições com cálculo ao vivo, modelos reutilizáveis e base de alimentos.</p>
          </article>
          <article>
            <h3>Anamnese e evolução</h3>
            <p>Histórico, medidas, IMC e diário alimentar do paciente no mesmo lugar.</p>
          </article>
          <article>
            <h3>App do paciente</h3>
            <p>Dieta no celular, registro de refeições com foto e peso, tudo no seu painel.</p>
          </article>
        </div>
      </section>

      <footer className="landing-footer">
        <BrandLogo size={28} />
        <span>Software para nutricionistas</span>
      </footer>
    </div>
  );
}
