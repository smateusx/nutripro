import { Link } from 'react-router-dom';

export function HelpPage() {
  return (
    <div>
      <nav className="breadcrumbs" aria-label="Você está em">
        <Link to="/app">Início</Link>
        <span>/</span>
        <span>Ajuda</span>
      </nav>
      <div className="page-header">
        <div>
          <h1>Ajuda do NutriPro</h1>
          <p>Passo a passo para usar o consultório no dia a dia.</p>
        </div>
        <Link to="/app/pacientes/novo" className="btn btn-primary">
          Cadastrar paciente
        </Link>
      </div>

      <section className="card-panel" style={{ marginBottom: '1rem' }}>
        <h2 style={{ fontSize: '1.2rem', marginBottom: '0.75rem' }}>Fluxo recomendado</h2>
        <ol className="help-steps">
          <li>
            <Link to="/app/pacientes/novo">Novo paciente</Link>
          </li>
          <li>Salve a anamnese na ficha</li>
          <li>
            Monte a prescrição e clique em <strong>Ativar plano</strong>
          </li>
          <li>
            Gere o <strong>Convite app</strong> e envie o código (ou WhatsApp) ao paciente
          </li>
          <li>
            Acompanhe diário, peso, <Link to="/app/agenda">agenda</Link> e{' '}
            <Link to="/app/financeiro">financeiro</Link>
          </li>
        </ol>
      </section>

      <section className="card-panel">
        <h2 style={{ fontSize: '1.2rem', marginBottom: '0.75rem' }}>Dicas rápidas</h2>
        <ul className="help-steps" style={{ listStyle: 'disc', paddingLeft: '1.25rem' }}>
          <li>Na prescrição, use <strong>Imprimir</strong> ou <strong>WhatsApp dieta</strong> para entregar o plano.</li>
          <li>O paciente registra refeições e peso no app; tudo aparece na ficha.</li>
          <li>Mantenha o telefone do paciente preenchido para os atalhos de WhatsApp abrirem direto.</li>
        </ul>
      </section>
    </div>
  );
}
