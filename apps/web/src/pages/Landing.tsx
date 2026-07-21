import { Link } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import './Landing.css';

export function LandingPage() {
  return (
    <div className="landing">
      <header className="landing-nav landing-nav--over">
        <Link to="/" aria-label="NutriPro início" className="nav-brand">
          <BrandLogo size={34} />
        </Link>
        <nav className="nav-links" aria-label="Seções">
          <a href="#como-funciona">Como funciona</a>
          <a href="#recursos">Recursos</a>
        </nav>
        <div className="nav-actions">
          <Link to="/login" className="btn btn-ghost nav-login">
            Entrar
          </Link>
          <Link to="/cadastro" className="btn btn-primary">
            Começar grátis
          </Link>
        </div>
      </header>

      <section className="hero">
        <img
          className="hero-photo"
          src="/hero.jpg"
          alt=""
          aria-hidden
        />
        <div className="hero-shade" aria-hidden />
        <div className="hero-copy">
          <p className="hero-brand">NutriPro</p>
          <h1>O consultório de nutrição no seu ritmo</h1>
          <p className="lead">
            Pacientes, anamnese, dieta e app em um fluxo simples. Menos sistema, mais consulta.
          </p>
          <div className="hero-cta">
            <Link to="/cadastro" className="btn btn-primary btn-hero">
              Começar grátis
            </Link>
            <a href="#como-funciona" className="btn btn-secondary btn-hero-ghost">
              Ver como funciona
            </a>
          </div>
        </div>
      </section>

      <section id="como-funciona" className="flow">
        <div className="flow-intro">
          <h2>Do paciente à dieta, em quatro passos</h2>
          <p className="section-lead">
            O mesmo caminho do consultório, organizado na tela: cadastre, avalie, prescreva e
            acompanhe.
          </p>
        </div>
        <ol className="flow-steps">
          <li>
            <span className="flow-num">01</span>
            <h3>Cadastre o paciente</h3>
            <p>Ficha completa com contatos e vínculo ao app.</p>
          </li>
          <li>
            <span className="flow-num">02</span>
            <h3>Registre a anamnese</h3>
            <p>Queixas, metas, restrições e histórico clínico.</p>
          </li>
          <li>
            <span className="flow-num">03</span>
            <h3>Monte a dieta</h3>
            <p>Macros ao vivo, modelos salvos e impressão ou WhatsApp.</p>
          </li>
          <li>
            <span className="flow-num">04</span>
            <h3>Acompanhe no app</h3>
            <p>Diário, foto da refeição, peso e evolução na ficha.</p>
          </li>
        </ol>
      </section>

      <section id="recursos" className="features">
        <div className="features-head">
          <h2>Feito para o dia a dia do nutricionista</h2>
          <p className="section-lead">
            Recursos do consultório digital, sem ruído: o essencial para atender bem.
          </p>
        </div>

        <div className="feature-rows">
          <article className="feature-row">
            <div>
              <h3>Prescrição alimentar</h3>
              <p>
                Monte refeições com base de alimentos, alimentos seus, cálculo de macros e modelos
                reutilizáveis entre pacientes.
              </p>
            </div>
            <div className="feature-visual feature-visual--rx" aria-hidden>
              <strong>1.840 kcal</strong>
              <span>P 120g · C 180g · G 60g</span>
              <ul>
                <li>Café · Aveia e banana</li>
                <li>Almoço · Frango e arroz</li>
                <li>Jantar · Peixe e legumes</li>
              </ul>
            </div>
          </article>

          <article className="feature-row feature-row--reverse">
            <div>
              <h3>Evolução e diário</h3>
              <p>
                Peso, IMC, circunferências e o que o paciente registrou no celular. Tudo na ficha,
                para a próxima consulta.
              </p>
            </div>
            <div className="feature-visual feature-visual--chart" aria-hidden>
              <div className="chart-bars">
                <i style={{ height: '42%' }} />
                <i style={{ height: '58%' }} />
                <i style={{ height: '51%' }} />
                <i style={{ height: '68%' }} />
                <i style={{ height: '74%' }} />
              </div>
              <span>Evolução de peso</span>
            </div>
          </article>

          <article className="feature-row">
            <div>
              <h3>Agenda e financeiro</h3>
              <p>
                Marque consultas, lembre pelo WhatsApp e controle recebimentos em aberto sem sair do
                NutriPro.
              </p>
            </div>
            <div className="feature-visual feature-visual--ops" aria-hidden>
              <p>
                <strong>Consulta</strong>
                <span>Hoje · 15:00</span>
              </p>
              <p>
                <strong>Em aberto</strong>
                <span>R$ 350,00</span>
              </p>
            </div>
          </article>
        </div>
      </section>

      <section className="closing">
        <h2>Pronto para atender com mais clareza?</h2>
        <p>Crie sua conta e monte o primeiro plano em minutos.</p>
        <Link to="/cadastro" className="btn btn-primary">
          Começar grátis
        </Link>
      </section>

      <footer className="landing-footer">
        <BrandLogo size={28} />
        <span>Software para nutricionistas</span>
      </footer>
    </div>
  );
}
