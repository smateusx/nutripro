import { Link } from 'react-router-dom';

const HEURISTICS = [
  {
    title: '1. Visibilidade do status',
    text: 'Toasts e chips mostram se a ação salvou, falhou ou se o consultório está online.',
  },
  {
    title: '2. Correspondência com o mundo real',
    text: 'Linguagem do consultório: paciente, anamnese, dieta, macros — sem jargão técnico.',
  },
  {
    title: '3. Controle e liberdade',
    text: 'Cancelar, Voltar, Fechar e Sair estão sempre acessíveis. Rascunho da dieta não ativa sozinho.',
  },
  {
    title: '4. Consistência e padrões',
    text: 'Mesmos botões, cores e navegação no desktop e no celular.',
  },
  {
    title: '5. Prevenção de erros',
    text: 'Campos obrigatórios, confirmação antes de excluir e senha mínima de 6 caracteres.',
  },
  {
    title: '6. Reconhecimento em vez de memorização',
    text: 'Menus, busca de alimentos, abas de refeições e breadcrumbs mostram onde você está.',
  },
  {
    title: '7. Flexibilidade e eficiência',
    text: 'Atalhos móveis (Início / Pacientes / Novo / Ajuda) e busca rápida de alimentos.',
  },
  {
    title: '8. Design estético e minimalista',
    text: 'Só o essencial no primeiro olhar: paciente → anamnese → dieta.',
  },
  {
    title: '9. Recuperação de erros',
    text: 'Mensagens explicam o problema e sugerem o próximo passo (ex.: sair e entrar de novo).',
  },
  {
    title: '10. Ajuda e documentação',
    text: 'Esta página, o botão “?” e o fluxo em 4 passos no painel.',
  },
];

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
          <p>Como usar o MVP e os princípios de usabilidade aplicados aqui.</p>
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
          <li>Monte a prescrição e clique em <strong>Ativar plano</strong></li>
          <li>Gere o <strong>Convite app</strong> e envie o código ao paciente</li>
        </ol>
      </section>

      <section className="card-panel">
        <h2 style={{ fontSize: '1.2rem', marginBottom: '0.75rem' }}>10 heurísticas de Nielsen</h2>
        <div className="help-grid">
          {HEURISTICS.map((h) => (
            <article key={h.title} className="help-card">
              <h3>{h.title}</h3>
              <p>{h.text}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
