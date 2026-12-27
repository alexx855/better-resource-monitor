---
title: "Política de Privacidade | Better Resource Monitor"
description: "Veja como o Better Resource Monitor protege sua privacidade: sem coleta de dados pessoais, analytics ou telemetria."
ogImage: "/images/og-privacy-pt-br.png"
---

# Política de Privacidade

**Última atualização: 30 de outubro de 2026**

## Visão geral

O Better Resource Monitor ("o Aplicativo") é um aplicativo de desktop que exibe informações de recursos do sistema na sua barra de menus. Esta política de privacidade explica como lidamos com seus dados.

## Coleta de dados

**Nós não coletamos nenhum dado pessoal.**

O Aplicativo opera inteiramente localmente no seu dispositivo. Todas as informações do sistema (uso de CPU, uso de memória, espaço disponível em disco, atividade de rede, estatísticas de GPU) são:
- Lidas diretamente do seu sistema operacional
- Exibidas apenas na sua tela local
- Nunca transmitidas para servidores externos
- Nunca armazenadas em nenhum banco de dados externo

A barra de menus mostra o espaço disponível no volume local selecionado. O Aplicativo obtém esse valor e a capacidade total do volume por meio do sistema operacional. Por padrão, monitora o volume que contém sua pasta de usuário. Para oferecer opções de disco, o Aplicativo lê os nomes, pontos de montagem e capacidade dos volumes locais montados compatíveis, incluindo discos externos. O ponto de montagem escolhido é salvo localmente como preferência. O Aplicativo não lê nomes nem conteúdos de arquivos.

## Armazenamento de dados

O Aplicativo armazena suas preferências (como quais métricas exibir e configurações de aparência) localmente no seu dispositivo usando o armazenamento de configuração padrão do seu sistema operacional.

No macOS, o Aplicativo também acrescenta entradas de diagnóstico com marcas de tempo a arquivos locais `autostart.log` em diretórios de logs da Library, incluindo locais dentro do contêiner do Aplicativo, para ajudar a solucionar problemas de inicialização, abertura ao iniciar sessão e funcionamento da barra de menus. Esses logs podem incluir a versão do Aplicativo e o identificador do commit da compilação, o status de registro do item de início de sessão, as configurações selecionadas, eventos de inicialização e do ícone da barra de menus, mensagens de erro e caminhos de arquivos locais (como os do executável, do recibo da App Store e do bloqueio de processos). As preferências e os logs de diagnóstico permanecem no seu dispositivo; o Aplicativo não os transmite.

## Serviços de terceiros

O Aplicativo não:
- Usa serviços de analytics
- Inclui publicidade
- Conecta-se a APIs externas
- Compartilha dados com terceiros

## Acesso à rede

O Aplicativo monitora sua atividade de rede para exibir velocidades de upload/download. Ele não:
- Faz nenhuma solicitação de rede de saída
- Envia nenhum dado pela internet
- Acessa o conteúdo do seu tráfego de rede

## Código aberto

O Better Resource Monitor é um software de código aberto. Você pode revisar o código-fonte completo no [GitHub](https://github.com/alexx855/better-resource-monitor) para verificar essas práticas de privacidade.

## Alterações nesta política

Se fizermos alterações nesta política de privacidade, atualizaremos a data de "Última atualização" acima.

## Contato

Se você tiver dúvidas sobre esta política de privacidade, por favor, abra uma issue em nosso [repositório no GitHub](https://github.com/alexx855/better-resource-monitor/issues).
