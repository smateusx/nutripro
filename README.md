# NutriPro

SaaS para nutricionistas — monorepo com **React (web)**, **React Native / Expo (app do paciente)** e **Firebase**.

MVP: pacientes, anamnese, prescrição alimentar e app do paciente.

## Estrutura

```
nutripro/
  apps/web          # Landing + painel do nutricionista (Vite + React)
  apps/mobile       # App do paciente (Expo)
  packages/shared   # Tipos, macros e seed de alimentos
  firebase/         # Rules, indexes e Cloud Functions
```

## Pré-requisitos

- Node.js 20+
- Conta Firebase (Auth e-mail/senha, Firestore, Storage)
- Expo Go (para testar o app no celular)

## Setup

```bash
cd nutripro
npm install
npm run build -w @nutripro/shared
```

### Variáveis de ambiente

```bash
cp apps/web/.env.example apps/web/.env
cp apps/mobile/.env.example apps/mobile/.env
```

Preencha com as chaves do Console Firebase (Project settings → Your apps).

No Firebase Console:

1. Ative **Authentication → Email/Password**
2. Crie o **Firestore** (modo produção + rules do repo)
3. Ative **Storage**
4. Publique rules:

```bash
cd firebase
npx firebase login
npx firebase use SEU_PROJECT_ID
npx firebase deploy --only firestore:rules,firestore:indexes,storage
```

### GitHub

```bash
cd nutripro
git init
git add .
git commit -m "feat: NutriPro MVP scaffold"
# com GitHub CLI instalado:
gh repo create nutripro --private --source=. --remote=origin --push
# ou crie o repo no site e:
git remote add origin https://github.com/SEU_USER/nutripro.git
git push -u origin main
```

## Desenvolvimento

```bash
# Painel web
npm run dev:web

# App paciente
npm run dev:mobile
```

Web: http://localhost:5173

Fluxo rápido:

1. Cadastre-se como nutricionista na web
2. Crie um paciente → salve anamnese → monte uma prescrição e **Ative o plano**
3. Gere **Convite app** e use o código no app Expo (modo “Tenho um código”)
4. Paciente vê a dieta e registra o diário alimentar

## Cloud Functions (opcional)

```bash
cd firebase/functions
npm install
npm run build
cd ..
npx firebase deploy --only functions
```

Funções: `createPatientInvite`, `acceptPatientInvite`, `seedFoods`.

## Roadmap (fora do MVP)

- Agenda / Google Calendar
- Financeiro e recibos
- WhatsApp Connect
- IA de anamnese/exames
- Assinatura (Stripe)
- Multi-usuário (secretária)

## Licença

Uso privado / estudos.
