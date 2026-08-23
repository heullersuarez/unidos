# Unidos FC - Sistema de Gestão de Time de Futebol

Este é um aplicativo React Native desenvolvido com Expo para gestão completa de times de futebol, incluindo controle de jogadores, súmulas, ranking e financeiro.

## 🚀 Funcionalidades

### ✅ Totalmente Implementadas

- **Autenticação**: Sistema completo de login com CPF e senha, alteração de senha
- **Gestão de Jogadores**: CRUD completo - cadastrar, visualizar, editar e excluir jogadores (admin)
- **Sistema de Súmulas**: Registro completo de jogos com escalação, gols, cartões e resultados
- **Ranking Geral**: Cálculo automático de pontuação com todas as regras implementadas
- **Sistema Financeiro**: Controle de mensalidades, receitas, despesas e relatórios
- **Feed Principal**: Ranking horizontal + aniversariantes da semana com pull-to-refresh
- **Perfil do Usuário**: Visualização de dados pessoais e estatísticas individuais
- **Páginas Estáticas**: Regulamento completo e biografia do time
- **Interface Dark**: Tema escuro profissional com cor primária #7de5fb
- **Navegação Completa**: 5 abas funcionais com controle de acesso por perfil
- **Splash Screen Animada**: Tela de carregamento com animações suaves
- **Dados de Exemplo**: Inicialização automática com jogadores e dados de teste

## 🎨 Design

- **Tema**: Dark mode
- **Cor Primária**: #7de5fb (azul claro)
- **Paleta**: Cores monocromáticas derivadas da primária
- **UI/UX**: Interface moderna com animações e polish visual

## 📱 Estrutura do App

### Navegação Principal
- **Feed**: Ranking geral (horizontal scroll) + Aniversariantes da semana
- **Ranking**: Top 3 em destaque + lista completa
- **Financeiro**: Gestão de mensalidades e despesas
- **Súmulas**: Registro de jogos e resultados
- **Menu**: Perfil, configurações e páginas estáticas

### Sistema de Pontuação
- **Presença**: +3 pontos
- **Vitória**: +3 pontos
- **Empate**: +1 ponto
- **Derrota**: 0 pontos
- **Gol marcado**: +1 ponto
- **Cartão amarelo**: -1 ponto
- **Cartão vermelho**: -2 pontos
- **Pagamento em dia**: +5 pontos

## 🔑 Credenciais de Teste

O sistema inicializa com dados de exemplo. Use estas credenciais para login:

### Administrador
- **CPF**: 111.206.996-81
- **Senha**: 12345678

## 🛠️ Tecnologias

- **React Native** com Expo
- **TypeScript** para tipagem
- **Expo Router** para navegação
- **AsyncStorage** para persistência local
- **Date-fns** para manipulação de datas
- **Expo Vector Icons** para ícones
- **React Native Reanimated** para animações

## 📦 Instalação

1. Clone o repositório
2. Instale as dependências:
```bash
npm install
```

3. Inicie o projeto:
```bash
npm start
```

4. Use o Expo Go para testar no dispositivo ou execute em emulador

## 🔁 Alternar API Local/Produção

O app agora escolhe a API por variáveis de ambiente do Expo.

1. Crie o arquivo `.env` na raiz do app (`unidos/`) com base no `.env.example`.
2. Defina o ambiente:
```bash
EXPO_PUBLIC_API_ENV=local
```
ou
```bash
EXPO_PUBLIC_API_ENV=production
```
3. Ajuste as URLs:
```bash
EXPO_PUBLIC_API_BASE_URL_LOCAL=http://SEU_IP_DA_REDE:3000
EXPO_PUBLIC_API_BASE_URL_PRODUCTION=https://unidos-api-production-2d26.up.railway.app
```

Observações:
- Em celular físico, `localhost` não funciona para acessar sua máquina. Use o IP da sua rede local.
- Após mudar variáveis, reinicie o Expo (`npm start`).

## 📁 Estrutura do Projeto

```
├── app/                    # Páginas e navegação (Expo Router)
│   ├── (auth)/            # Telas de autenticação
│   ├── (tabs)/            # Telas principais com tabs
│   └── _layout.tsx        # Layout raiz
├── components/            # Componentes reutilizáveis
│   └── ui/               # Componentes de UI base
├── constants/            # Constantes (cores, etc)
├── contexts/            # Context API (estado global)
├── types/              # Definições de tipos TypeScript
└── utils/              # Utilitários e helpers
```

## 🎯 Funcionalidades Principais

### 🏆 **Sistema de Ranking**
- Cálculo automático baseado em todas as regras especificadas
- Top 3 em destaque com pódio visual
- Lista completa com estatísticas individuais

### ⚽ **Gestão de Súmulas**
- Registro completo de jogos (data, adversário, resultado)
- Escalação de titulares e reservas
- Controle de gols, cartões amarelos e vermelhos
- Estatísticas de vitórias, empates e derrotas

### 💰 **Sistema Financeiro**
- Controle de mensalidades (R$ 50,00 por jogador)
- Registro de receitas (doações, patrocínios, rifas)
- Controle de despesas (materiais, árbitro, etc)
- Relatórios financeiros com saldo atual

### 👥 **Gerenciamento de Jogadores (Admin)**
- Cadastro completo com CPF, nome, data nascimento
- Campos opcionais: posição, telefone, foto
- Sistema de credenciais automático (CPF + senha definida no cadastro)
- Visualização, edição e exclusão de jogadores

### 📱 **Experiência do Usuário**
- Feed com ranking horizontal deslizante
- Aniversariantes da semana em destaque
- Perfil individual com estatísticas pessoais
- Controle de acesso diferenciado (admin/jogador)

## 📱 Screenshots

O aplicativo apresenta:
- Interface dark moderna
- Animações suaves
- Cards com shadow e bordas arredondadas
- Ranking com scroll horizontal
- Layout responsivo
- Splash screen animada

## 🔐 Segurança

- Validação de CPF
- Senhas criptografadas (implementação básica)
- Controle de acesso por perfil (admin/jogador)
- Persistência local segura

---

**Unidos FC** - Desenvolvido com ❤️ para gestão completa de times de futebol.
