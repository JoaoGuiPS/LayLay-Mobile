<div align="center">

<img src="./assets/icon.png" width="140" alt="LayLay Mobile Logo">

# ❤️ LayLay Mobile

### Sua assistente pessoal, agora no celular.

Aplicativo mobile do ecossistema **LayLay**, desenvolvido com **React Native, Expo e TypeScript**.

[![React Native](https://img.shields.io/badge/React_Native-0.81-61DAFB?style=for-the-badge\&logo=react\&logoColor=black)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-54-000020?style=for-the-badge\&logo=expo\&logoColor=white)](https://expo.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge\&logo=typescript\&logoColor=white)](https://www.typescriptlang.org/)

![Status](https://img.shields.io/badge/Status-Em%20desenvolvimento-D32F46?style=for-the-badge)

</div>

---

## 📱 Sobre o projeto

**LayLay Mobile** é a versão para smartphones da assistente pessoal **LayLay**.

O objetivo do aplicativo é permitir que os principais recursos da LayLay possam ser utilizados diretamente pelo celular, mantendo integração com o sistema principal executado no computador.

O projeto faz parte do ecossistema LayLay:

💻 **Versão Desktop:**
https://github.com/pedrobarretto1/projeto-laylay

📱 **Versão Mobile:**
https://github.com/JoaoGuiPS/LayLay-Mobile

---

## ✨ Funcionalidades

Atualmente o aplicativo possui cinco áreas principais:

### 💬 Chat

Interface de conversa com a LayLay.

* Envio de mensagens
* Histórico da conversa durante a sessão
* Interface de mensagens do usuário e da LayLay
* Indicador de status
* Botão de microfone preparado para futuras funções de voz
* Preparado para integração com a API real da LayLay

> Atualmente o chat utiliza respostas temporárias para testes. A integração com o cérebro principal da LayLay ainda será adicionada.

---

### 🎵 Música

Área dedicada à reprodução e pesquisa de músicas.

* Pesquisa de músicas
* Integração com a API do YouTube
* Reprodução utilizando YouTube Player
* Play/Pause
* Próxima música
* Música anterior
* Exibição de título, canal e thumbnail

A intenção é futuramente conectar essa área diretamente ao backend da LayLay.

---

### 🏠 LayLay Home

Área responsável pela automação residencial.

Permite trabalhar com dispositivos como:

* 💡 Lâmpadas
* 🌀 Ventiladores
* 🔌 Tomadas inteligentes
* 📺 TVs
* ❄️ Ar-condicionado
* 📡 Outros dispositivos

Os dispositivos podem ser armazenados localmente no celular utilizando **AsyncStorage**.

O aplicativo também pode se comunicar com o **PC Gateway da LayLay**, permitindo enviar comandos para dispositivos conectados ao sistema principal.

---

### 🎬 Vídeos

Área preparada para centralizar reprodução de vídeos.

Fontes planejadas:

* ▶️ YouTube
* 📱 Galeria do celular
* 🖥️ Computador conectado à LayLay

Também existe uma seção preparada para:

* Histórico
* Continuar assistindo
* Pesquisa de vídeos

> A área de vídeos ainda está em desenvolvimento.

---

### ⚙️ Configurações

Tela responsável pelas futuras configurações da LayLay Mobile.

Possui áreas preparadas para:

* 🧠 LayLay Cloud
* 🖥️ PC Gateway
* 🏠 LayLay Home
* 🔔 Notificações
* 🎨 Aparência
* 🎙️ Voz da LayLay
* 🔐 Privacidade

---

## 🎨 Interface

O LayLay Mobile utiliza uma identidade visual baseada em:

* 🌑 Tema escuro
* ❤️ Tons de vermelho
* ⚪ Textos claros
* 🔴 Destaques relacionados à identidade visual da LayLay

A navegação principal utiliza uma barra inferior com cinco abas:

```text
💬 Chat
🎵 Música
🏠 Casa
🎬 Vídeos
⚙️ Config
```

---

## 🛠️ Tecnologias utilizadas

| Tecnologia             | Função                                    |
| ---------------------- | ----------------------------------------- |
| React Native           | Desenvolvimento mobile                    |
| Expo                   | Ambiente de desenvolvimento               |
| TypeScript             | Linguagem principal                       |
| React Navigation       | Navegação entre telas                     |
| AsyncStorage           | Armazenamento local                       |
| React Native Safe Area | Compatibilidade com áreas seguras da tela |
| YouTube IFrame         | Reprodução de vídeos/músicas              |
| YouTube Data API       | Pesquisa de músicas                       |
| Fetch API              | Comunicação com backend                   |

---

## 📂 Estrutura do projeto

```text
LayLay-Mobile/
│
├── assets/
│   ├── icon.png
│   ├── splash-icon.png
│   └── ...
│
├── pages/
│   ├── ChatScreen.tsx
│   ├── HomeScreen.tsx
│   ├── MusicScreen.tsx
│   ├── SettingsScreen.tsx
│   └── VideosScreen.tsx
│
├── services/
│   └── homeService.ts
│
├── App.tsx
├── index.ts
├── app.json
├── package.json
├── package-lock.json
└── tsconfig.json
```

---

# 🚀 Como executar

## 1. Pré-requisitos

Antes de começar, tenha instalado:

* Node.js
* npm
* Git
* Expo
* Expo Go no celular, caso queira testar em um dispositivo físico

---

## 2. Clone o projeto

```bash
git clone https://github.com/JoaoGuiPS/LayLay-Mobile.git
```

Entre na pasta:

```bash
cd LayLay-Mobile
```

---

## 3. Instale as dependências

```bash
npm install
```

---

## 4. Inicie o Expo

```bash
npx expo start
```

ou:

```bash
npm start
```

Após iniciar, será exibido um QR Code.

Abra o aplicativo **Expo Go** no celular e escaneie o código.

---

## 🤖 Executar no Android

```bash
npm run android
```

---

## 🍎 Executar no iOS

```bash
npm run ios
```

> Para algumas formas de desenvolvimento nativo para iOS é necessário utilizar macOS.

---

## 🌐 Executar no navegador

```bash
npm run web
```

---

# 🎵 Configurando a API do YouTube

A tela de música utiliza a **YouTube Data API v3**.

No arquivo:

```text
pages/MusicScreen.tsx
```

existe atualmente:

```ts
const YOUTUBE_API_KEY =
  'COLOQUE_SUA_CHAVE_AQUI';
```

Substitua pelo valor da sua chave durante os testes.

```ts
const YOUTUBE_API_KEY =
  'SUA_CHAVE_DO_YOUTUBE';
```

> ⚠️ Não é recomendado publicar uma chave de API diretamente no código do GitHub.

No futuro, a API do YouTube deverá ser acessada através do backend da LayLay ou por variáveis de ambiente.

---

# 🏠 Configurando o LayLay Home

O aplicativo mobile pode se comunicar com o computador onde o sistema principal da LayLay está sendo executado.

A configuração fica em:

```text
services/homeService.ts
```

Procure:

```ts
const LAYLAY_HOME_API =
  'http://192.168.0.15:8765';
```

Troque o IP pelo endereço IPv4 do computador que está executando o gateway da LayLay.

Exemplo:

```ts
const LAYLAY_HOME_API =
  'http://192.168.0.25:8765';
```

---

## ⚠️ Importante sobre localhost

Em um celular físico:

```text
localhost
```

representa **o próprio celular**, e não o computador.

Por isso deve ser utilizado o IP local do PC.

Exemplo:

```text
Celular
   │
   │ Wi-Fi
   ▼
192.168.0.25
   │
   ▼
PC Gateway
   │
   ▼
LayLay Desktop
   │
   ▼
Dispositivos inteligentes
```

Para funcionar pela rede local, normalmente o celular e o computador devem estar conectados à mesma rede.

---

# 🧠 Integração com a LayLay Desktop

O objetivo futuro é fazer com que o celular funcione como uma interface portátil para o sistema principal.

```text
┌─────────────────┐
│  LayLay Mobile  │
│     Celular     │
└────────┬────────┘
         │
         │ API
         ▼
┌─────────────────┐
│   PC Gateway    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ LayLay Desktop  │
│                 │
│ IA              │
│ Memória         │
│ Automação       │
│ Música          │
│ Comandos        │
└─────────────────┘
```

Isso permitirá que o aplicativo utilize recursos mais complexos sem precisar executar todo o sistema de IA diretamente no smartphone.

---

# 🗺️ Roadmap

### 💬 Chat

* [x] Interface de conversa
* [x] Envio de mensagens
* [x] Interface da LayLay
* [ ] Conectar ao backend real
* [ ] Histórico persistente
* [ ] Conversas separadas
* [ ] Entrada por voz
* [ ] Respostas por voz

### 🎵 Música

* [x] Interface do player
* [x] Pesquisa
* [x] Integração inicial com YouTube
* [x] Reprodução
* [ ] Histórico
* [ ] Favoritos
* [ ] Playlists
* [ ] Integração com o sistema de música da LayLay Desktop

### 🏠 Casa

* [x] Interface de dispositivos
* [x] Armazenamento local
* [x] Comunicação via API
* [x] Ligar/desligar dispositivos
* [x] Consultar estado do dispositivo
* [ ] Configuração automática do gateway
* [ ] Descoberta automática de dispositivos
* [ ] Acesso remoto fora da rede local

### 🎬 Vídeos

* [x] Interface inicial
* [ ] Pesquisa no YouTube
* [ ] Player de vídeos
* [ ] Vídeos locais
* [ ] Vídeos do computador
* [ ] Histórico
* [ ] Continuar assistindo

### ⚙️ Aplicativo

* [x] Navegação inferior
* [x] Tema visual da LayLay
* [x] Safe Area
* [ ] Sistema de contas
* [ ] Notificações
* [ ] Configurações de aparência
* [ ] Configurações de privacidade
* [ ] Configuração de voz

---

# 💻 Projeto Desktop

O **LayLay Mobile** é uma extensão do projeto principal da assistente.

O projeto desktop contém o núcleo responsável pelas funcionalidades mais avançadas da LayLay.

🔗 Repositório:

https://github.com/pedrobarretto1/projeto-laylay

---

# 🤝 Contribuindo

O projeto ainda está em desenvolvimento.

Para contribuir:

```bash
git checkout -b minha-feature
```

Depois das alterações:

```bash
git add .
git commit -m "Adiciona nova funcionalidade"
git push origin minha-feature
```

Então abra um **Pull Request** no GitHub.

---

# ❤️ LayLay

> Uma assistente pessoal desenvolvida para unir conversa, automação, mídia e controle de dispositivos em um único ecossistema.

<div align="center">

### LayLay Mobile ❤️

**React Native • Expo • TypeScript**

Mobile
↕
Desktop
↕
Casa inteligente

</div>
