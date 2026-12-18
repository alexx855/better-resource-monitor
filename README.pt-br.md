<p align="center">
  <img src="https://better-resource-monitor.alexpedersen.dev/better-resource-monitor.gif" alt="Better Resource Monitor" width="1039" height="43">
</p>

<p align="center">
  <img src="https://better-resource-monitor.alexpedersen.dev/icon.png" alt="Better Resource Monitor" width="84" height="84">
</p>

<h1 align="center">Better Resource Monitor</h1>

<p align="center">
  <strong>Monitore CPU, memória, armazenamento, GPU e rede pela barra de menus do Mac.</strong>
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
  <a href="#feito-para-o-monitoramento-diário">Visão geral</a> <span>•</span>
  <a href="#alertas">Alertas</a> <span>•</span>
  <a href="#instalação">Instalação</a> <span>•</span>
  <a href="#comparação">Comparação</a>
</p>

## Feito para o monitoramento diário

Better Resource Monitor é para quem só quer uma forma simples de acompanhar o Mac.

Ele mostra CPU, memória, armazenamento, GPU e rede direto na barra de menus, para você perceber cargas incomuns rapidamente sem abrir o Monitor de Atividade nem fuçar ferramentas do sistema.

Também foi feito para ser leve, para que o próprio monitor não vire parte do problema.

Se você está procurando uma alternativa ao iStat Menus, aqui está ela: monitoramento diário leve, com baixo consumo e sem telemetria.

## Para quem é

Escolha o Better Resource Monitor se você quer um monitor leve na barra de menus do Mac e uma visão rápida diária do uso de CPU, memória, armazenamento, GPU e rede. Ele é gratuito, open source, roda em sandbox e offline, e não precisa de senha de administrador nem de helper root. Funciona em Macs Intel e Apple Silicon com macOS 13 ou mais recente.

Escolha o Stats ou o iStat Menus se você precisa de ventoinhas, temperaturas, bateria, histórico detalhado de sensores ou mais controles de hardware. O Better Resource Monitor permanece focado nas métricas essenciais que você consulta todos os dias.

## FAQ: alternativa ao iStat Menus

### O Better Resource Monitor pode substituir o iStat Menus?

Sim, quando o objetivo é visibilidade estável no dia a dia. iStat Menus é melhor para controle profundo do sistema; Better Resource Monitor é feito para manter apenas os números essenciais visíveis durante todo o dia com menos configuração.

### É gratuito?

Sim. Better Resource Monitor é gratuito e com licença MIT. Ambas as versões incluem os mesmos recursos de monitoramento; o método de atualização é diferente.

### Ele coleta dados ou envia telemetria?

Não. Better Resource Monitor não faz requisições de rede. Não há analytics nem telemetria enviada.

### Funciona sem pesar a bateria?

Sim. Foi construído para ficar ativo em segundo plano com baixo impacto e útil no dia a dia.

## Barra de menus compacta

Com todas as métricas ativadas, a barra completa ocupa cerca de 440 pontos de largura. Em um MacBook com notch, isso pode esconder os ícones de outros apps. Por isso, instalações novas começam com **Barra de menus compacta** ativada: a barra mostra uma única métrica e, ao clicar, o menu mostra as leituras ao vivo de todas as métricas ativadas. A barra mostra a CPU ou, se ela estiver desativada, a primeira disponível entre memória, GPU, armazenamento e rede. Se uma métrica visível chegar ao nível de aviso, ela ocupa esse lugar até voltar ao normal. Desative **Barra de menus compacta** para ver todas as métricas lado a lado. Se você já tinha mudado quais métricas aparecem, a atualização mantém a barra completa.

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

Atalhos rápidos:

- [Better Resource Monitor vs iStat Menus](https://better-resource-monitor.alexpedersen.dev/pt-br/comparison/vs-istat-menus/)
- [Better Resource Monitor vs Stats](https://better-resource-monitor.alexpedersen.dev/pt-br/comparison/vs-stats/)
- [Better Resource Monitor vs Eul](https://better-resource-monitor.alexpedersen.dev/pt-br/comparison/vs-eul/)

<table>
  <thead>
    <tr>
      <th width="20%">Recurso</th>
      <th width="20%">Better Resource Monitor</th>
      <th width="20%"><a href="https://better-resource-monitor.alexpedersen.dev/pt-br/comparison/vs-stats/">Stats</a></th>
      <th width="20%"><a href="https://better-resource-monitor.alexpedersen.dev/pt-br/comparison/vs-eul/">Eul</a></th>
      <th width="20%"><a href="https://better-resource-monitor.alexpedersen.dev/pt-br/comparison/vs-istat-menus/">iStat Menus</a></th>
    </tr>
  </thead>
  <tbody>
    <tr><th scope="row">Mac App Store</th><td align="center">Sim (recursos completos)</td><td align="center">Não</td><td align="center">Limitado</td><td align="center">Limitado</td></tr>
    <tr><th scope="row">Senha de Admin / Privilégios</th><td align="center">Nenhum (sandboxed)</td><td align="center">Requer helper root</td><td align="center">Nenhum</td><td align="center">Requer helper root</td></tr>
    <tr><th scope="row">Estabilidade da API de GPU</th><td align="center">API Pública</td><td align="center">API Privada</td><td align="center">API Privada</td><td align="center">Proprietário</td></tr>
    <tr><th scope="row">Consumo de Memória</th><td align="center">~15 MB</td><td align="center">~50 MB</td><td align="center">~40 MB</td><td align="center">~100+ MB</td></tr>
    <tr><th scope="row">Tamanho do App</th><td align="center">&lt; 7 MB</td><td align="center">~25 MB</td><td align="center">~5 MB</td><td align="center">~65 MB</td></tr>
    <tr><th scope="row">Privacidade/Telemetria</th><td align="center">100% offline</td><td align="center">Offline</td><td align="center">Offline</td><td align="center">Analytics</td></tr>
    <tr><th scope="row">Status</th><td align="center">Ativo</td><td align="center">Ativo</td><td align="center">Sem manutenção</td><td align="center">Ativo</td></tr>
    <tr><th scope="row">Linguagem</th><td align="center">Rust</td><td align="center">Swift / C++</td><td align="center">Swift</td><td align="center">Obj-C / Swift</td></tr>
    <tr><th scope="row">Preço</th><td align="center">Grátis</td><td align="center">Grátis</td><td align="center">Grátis</td><td align="center">$14.99</td></tr>
    <tr><th scope="row">Licença</th><td align="center">MIT</td><td align="center">MIT</td><td align="center">MIT</td><td align="center">Proprietário</td></tr>
  </tbody>
</table>

> Os números de terceiros são estimativas aproximadas. Sua experiência pode variar.

## Créditos


- <a href="https://github.com/phosphor-icons" target="_blank">Phosphor Icons</a> - Conjunto de ícones usado na bandeja
- <a href="https://alexpedersen.dev/" target="_blank">Alex Pedersen</a> - Mantenedor
