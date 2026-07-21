# NutriPro

SaaS para nutricionistas — monorepo com **React (web)**, **React Native / Expo (app do paciente)** e **Firebase**.

## Estrutura

```
nutripro/
  apps/web          # Landing + painel do nutricionista (Vite + React)
  apps/mobile       # App do paciente (Expo)
  packages/shared   # Tipos, macros e seed de alimentos
  firebase/         # Rules, indexes e Cloud Functions
```

## O que já tem

- Pacientes, anamnese, prescrição alimentar
- App do paciente (dieta, diário com foto comprimida no Firestore, peso)
- Agenda e financeiro
- Evolução antropométrica (peso, IMC, circunferências)

## Pré-requisitos

- Node.js 20+
- Conta Firebase (Auth e-mail/senha + Firestore)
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
3. Publique rules:

```bash
cd firebase
npx firebase login
npx firebase use SEU_PROJECT_ID
npx firebase deploy --only firestore:rules,firestore:indexes
```

> Fotos do diário ficam comprimidas no próprio Firestore (sem Firebase Storage).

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
2. Crie um paciente → anamnese → prescrição → **Ative o plano**
3. Gere **Convite app** e use o código no Expo
4. Paciente vê a dieta, registra diário/foto e peso
5. Nutri acompanha na ficha (medidas, diário, agenda, financeiro)

## Roadmap

- IA de anamnese/exames
- Assinatura (Stripe)
- Multi-usuário (secretária)
- Hosting público do painel

## Compartilhar

- **WhatsApp** (gratuito via `wa.me`): convite do app na ficha e resumo da dieta na prescrição
- **Imprimir** dieta: botão Imprimir na tela de prescrição (abre o preview)

## Licença

Uso privado / estudos.
