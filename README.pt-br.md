<p align="center">
  <img src="https://better-resource-monitor.alexpedersen.dev/better-resource-monitor.gif" alt="A barra de menus mostra um download e dois avisos em laranja, primeiro pelo uso alto da CPU e depois pelo pouco espaço em disco." width="1039" height="43">
</p>

<p align="center">
  <img src="https://better-resource-monitor.alexpedersen.dev/icon.png" alt="Better Resource Monitor" width="84" height="84">
</p>

<h1 align="center">Better Resource Monitor</h1>

<p align="center">
  <strong>CPU, memória, GPU, velocidade da rede e espaço livre na barra de menus do Mac.</strong>
</p>

<!-- README-LANG-START -->

<p align="center">
  <a href="README.md">English</a> •
  <a href="README.es.md">Español</a> •
  <a href="README.pl.md">Polski</a> •
  Português (Brasil) •
  <a href="README.zh-cn.md">简体中文</a>
</p>

<!-- README-LANG-END -->

<p align="center">
  <a href="https://apps.apple.com/app/better-resource-monitor/id6758237306" target="_blank"><img src="https://better-resource-monitor.alexpedersen.dev/badges/appstore-pt-br.webp" alt="Baixar na Mac App Store" width="270" height="65"></a>
  <a href="https://github.com/alexx855/better-resource-monitor/releases" target="_blank"><img src="https://better-resource-monitor.alexpedersen.dev/badges/macos-pt-br.webp" alt="Baixar para macOS no GitHub Releases" width="270" height="65"></a>
</p>

<p align="center">
  <a href="https://github.com/alexx855/better-resource-monitor">Dar uma estrela no GitHub</a>
</p>

<p align="center">
  <a href="#por-que-deixo-esses-dados-à-vista">Visão geral</a> <span>•</span>
  <a href="#alertas">Alertas</a> <span>•</span>
  <a href="#instalação">Instalação</a> <span>•</span>
  <a href="#comparação">Comparação</a>
</p>

## Por que deixo esses dados à vista

Cansei de descobrir no meio de um build que o disco do Mac estava cheio. Os agentes que uso para programar deixavam worktrees antigos do Git e builds duplicados. Agora vejo o espaço livre na barra de menus. Quando restam menos de **10 GB**, o indicador fica laranja.

- **Sua videochamada começa em dois minutos.** Se o Mac está baixando dados a 24 MB/s, veja se há alguma atualização que dá para pausar.
- **O vídeo já terminou de exportar.** A CPU continua em 94%? Abra o Monitor de Atividade para ver qual processo está usando a CPU.
- **O vídeo tem 12 GB e só restam 9,6 GB livres.** Antes de copiar, selecione o SSD externo em **Disco de armazenamento** para ver se há espaço suficiente.

## Perguntas frequentes

### É gratuito?

Sim. O Better Resource Monitor é gratuito e tem código aberto sob a licença MIT. A versão da Mac App Store e a de download direto oferecem os mesmos recursos de monitoramento. O que muda é a forma de atualização.

### O app coleta dados de uso ou envia telemetria?

Não. O app funciona offline e os dados ficam no seu Mac.

### Como o app afeta a duração da bateria?

O app foi projetado para consumir poucos recursos em segundo plano. O impacto na bateria depende do seu Mac e dos outros programas em execução.

## Alertas

Com **Mostrar cores de aviso** ativado, a barra fica laranja quando o uso visível de CPU, memória ou GPU chega a **81%**, ou quando o armazenamento disponível cai para menos de **10 GB**. Ela volta ao normal quando as métricas percentuais ficam abaixo de 81% e há pelo menos 10 GB disponíveis.

Os alertas são apenas visuais. A velocidade da rede e as métricas ocultas não os acionam. O limite é fixo, mas as cores podem ser desativadas no menu da barra. O alerta de armazenamento segue o disco mostrado na barra: o disco de inicialização ou outro disco conectado escolhido em **Disco de armazenamento**.


## Instalação

Obtenha na <a href="https://apps.apple.com/app/better-resource-monitor/id6758237306" target="_blank">Mac App Store</a> (inclui atualizações automáticas) ou baixe o `.dmg` no <a href="https://github.com/alexx855/better-resource-monitor/releases" target="_blank">GitHub Releases</a> (sem atualizações automáticas; baixe e atualize manualmente cada versão).

### Homebrew

```bash
brew tap alexx855/better-resource-monitor https://github.com/alexx855/better-resource-monitor
brew install --cask alexx855/better-resource-monitor/better-resource-monitor
```

`brew upgrade --cask better-resource-monitor` instala novas versões quando o cask é atualizado.

### Compatibilidade

Funciona em Macs Intel e Apple Silicon com macOS Ventura 13 ou mais recente.

### Compilar a partir do código-fonte

Você precisará dos <a href="https://v2.tauri.app/start/prerequisites/" target="_blank">pré-requisitos do Tauri v2</a> e do <a href="https://pnpm.io/" target="_blank">pnpm</a>.

```bash
git clone https://github.com/alexx855/better-resource-monitor.git
cd better-resource-monitor
pnpm install
pnpm tauri build
```

Use `pnpm dev` para testes locais. Um pacote do macOS sem assinatura gerado localmente não tem suporte para uso como aplicativo instalado.

Para desenvolvimento e validação, consulte o [guia de contribuição](https://github.com/alexx855/better-resource-monitor/blob/main/CONTRIBUTING.md).

## Comparação

- [Better Resource Monitor vs iStat Menus](https://better-resource-monitor.alexpedersen.dev/pt-br/comparison/vs-istat-menus/)
- [Better Resource Monitor vs Stats](https://better-resource-monitor.alexpedersen.dev/pt-br/comparison/vs-stats/)
- [Better Resource Monitor vs Eul](https://better-resource-monitor.alexpedersen.dev/pt-br/comparison/vs-eul/)

## Créditos


- <a href="https://github.com/phosphor-icons" target="_blank">Phosphor Icons</a> - Conjunto de ícones usado na bandeja
- <a href="https://alexpedersen.dev/" target="_blank">Alex Pedersen</a> - Mantenedor
