<p align="center">
  <img src="assets/banner.png" alt="Central de Monitoramento IA" width="100%" />
</p>

<h3 align="center">Quanto de IA ainda sobra hoje? Num clique. ⚡</h3>

<p align="center">
  A <b>Central de Monitoramento IA</b> é uma extensão para o Chrome que junta, num painel só,<br/>
  o seu uso do <b>Claude</b>, do <b>ChatGPT (Codex)</b> e os créditos do <b>Lovable</b>, atualizando sozinha.
</p>

<p align="center">
  <img alt="Chrome" src="https://img.shields.io/badge/Chrome-Manifest_V3-ff8a2a?style=for-the-badge&labelColor=0a0705">
  <img alt="Sem servidor" src="https://img.shields.io/badge/sem_servidor-100%25_local-ff8a2a?style=for-the-badge&labelColor=0a0705">
  <img alt="Versão" src="https://img.shields.io/badge/versão-0.2.5-ff8a2a?style=for-the-badge&labelColor=0a0705">
</p>

---

<p align="center">
  <img src="assets/painel-desktop.png" alt="Painel aberto em aba: cards do Claude, do ChatGPT e do Lovable em estilo terminal retrô laranja" width="100%" />
</p>
<p align="center"><sub>O painel aberto numa aba. Números de exemplo.</sub></p>

## O problema

Quem usa várias IAs no dia a dia vive esbarrando em limite: a sessão de 5 horas do Claude acaba no meio de uma tarefa, a semana do ChatGPT some antes do fim de semana, os créditos do Lovable zeram no meio de um projeto. Cada ferramenta mostra o próprio uso escondido num menu diferente, e nenhuma diz **se você vai chegar até a renovação** no ritmo em que está.

## O que ela faz

<table>
  <tr>
    <td align="center" width="33%">
      <b>🟧 CLAUDE</b><br/>
      <sub>Sessão de 5h e semana: % usado, quando renova e se dura até lá.</sub>
    </td>
    <td align="center" width="33%">
      <b>🟧 CHATGPT // CODEX</b><br/>
      <sub>Janela de 5h e semana do seu plano, no mesmo formato.</sub>
    </td>
    <td align="center" width="33%">
      <b>🟧 LOVABLE</b><br/>
      <sub>Créditos do mês e os 5 diários, com o gasto médio por dia.</sub>
    </td>
  </tr>
</table>

Tudo no mesmo painel, com a hora da última verificação no topo.

<table>
  <tr>
    <td width="42%"><img src="assets/painel-popup.png" alt="O painel no popup da extensão, em coluna" /></td>
    <td width="58%">
      <b>Como ler cada card</b><br/><br/>
      <b>Número grande</b>: quanto você já usou da janela (ou quantos créditos sobram, no Lovable).<br/><br/>
      <b>Barra em blocos</b>: o mesmo número, visual. O <b>tracinho</b> marca onde você estaria se usasse num ritmo constante até a renovação.<br/><br/>
      <b>“X% de folga”</b>: você está abaixo do ritmo. <b>“X% acima do ritmo”</b> em destaque: está gastando mais rápido que o período.<br/><br/>
      <b>“Dura até renovar”</b> ou <b>“esgota em…”</b>: a previsão, no ritmo médio que você está.
    </td>
  </tr>
</table>

## Como funciona

A extensão não tem servidor. Ela usa o login que **já está no seu Chrome** e lê os mesmos dados que cada site usa para montar a própria tela de uso.

```mermaid
flowchart LR
  A[Seu Chrome<br/>já logado] --> B(Extensão)
  B -- a cada 5 min --> C[claude.ai<br/>uso da sessão e da semana]
  B -- a cada 5 min --> D[chatgpt.com<br/>limites do Codex]
  B -- a cada 15 min --> E[lovable.dev<br/>créditos]
  C --> F[[Painel]]
  D --> F
  E --> F
```

| | |
|---|---|
| ⏱️ **Claude e ChatGPT** | Verificados a cada 5 minutos, e na hora quando você abre o site ou clica em ↻. |
| 🔁 **Lovable** | Lido direto da aba quando o lovable.dev está aberto. Se não estiver, a extensão abre o site numa janela minimizada a cada 15 minutos, lê os créditos e fecha. |
| 💾 **Histórico** | A extensão guarda as leituras dos últimos dias para calcular o seu ritmo de gasto. |
| ⚠️ **Falhou uma leitura?** | O card mantém o último número bom e mostra um aviso, em vez de ficar vazio. |

## Instalar

> A extensão ainda não está na Chrome Web Store. A instalação é manual e leva 2 minutos.

1. **Baixe o projeto**: aqui no GitHub, clique em **Code → Download ZIP**.
2. **Descompacte** num lugar fixo (por exemplo `Documentos\central-ia`). Se a pasta for apagada ou movida, a extensão para.
3. No Chrome, abra **`chrome://extensions`**.
4. Ligue o **Modo do desenvolvedor**, no canto superior direito.
5. Clique em **Carregar sem compactação** e escolha a pasta **`extensao`** (a que tem o `manifest.json`).
6. **Fixe o ícone**: clique no quebra-cabeça 🧩 da barra do Chrome e no alfinete 📌 ao lado de *Central de Monitoramento IA*.

Pronto. Clique no personagem para abrir o painel, ou no ⤢ para abrir em aba inteira.

**Para atualizar**: baixe a versão nova, substitua os arquivos da pasta e clique no ↻ da extensão em `chrome://extensions`.

**Precisa estar logado** no claude.ai, no chatgpt.com e no lovable.dev, no mesmo Chrome.

## Privacidade

- **Nada sai do seu computador.** Não existe servidor: os números ficam guardados só no armazenamento local da extensão.
- **Só três sites.** A extensão só tem permissão para `claude.ai`, `chatgpt.com` e `lovable.dev`.
- **No Lovable, nenhum login é lido.** A extensão só observa a resposta de créditos que a própria página do Lovable já busca.
- **Código aberto.** Tudo o que ela faz está na pasta [`extensao/`](extensao/).

## Limites conhecidos

- **Endereços não oficiais.** A extensão lê os mesmos endereços internos que os sites usam para mostrar o uso. Eles não são APIs públicas e podem mudar sem aviso; quando isso acontecer, aquele card para de ler até ser ajustado.
- **Só com o Chrome aberto.** Com o navegador fechado, nada atualiza.
- **Só no computador.** O Chrome do celular não roda extensões. O painel é responsivo, mas no celular precisaria de uma versão hospedada.
- **ChatGPT = Codex.** O medidor do ChatGPT é o dos limites do Codex no seu plano. As conversas comuns do ChatGPT não têm medidor de uso.

## Decisões de produto

- **Zero servidor.** Hospedar exigiria guardar logins na nuvem. Rodar no próprio navegador é mais simples e mais seguro.
- **Ritmo, não só porcentagem.** 36% usado não diz nada sozinho. Comparar com quanto do período já passou diz se você vai chegar ao fim.
- **Visual de terminal retrô.** Laranja sobre preto, grade, linhas de tubo e letra de máquina: um painel de controle que dá vontade de olhar.
- **Pensado para tela estreita.** O mesmo painel funciona no popup, numa aba inteira ou numa janela estreita.

## Estrutura

```
extensao/
├── manifest.json        # Manifest V3, permissões e scripts
├── background.js        # verificações periódicas e cálculo dos dados
├── lovable-main.js      # observa a resposta de créditos na página do Lovable
├── lovable-bridge.js    # ponte entre a página do Lovable e a extensão
├── page-refresh.js      # atualiza na hora ao abrir claude.ai ou chatgpt.com
├── popup.html/css/js    # o painel
└── icons/, mascot.png
```

## Construído com

JavaScript puro · Chrome Extensions (Manifest V3) · sem dependências, sem build

---

<p align="center">
  <img src="assets/mascote.png" width="48" alt="" /><br/>
  <sub>Criado por <b>Daniel Souza</b> · projeto independente, sem vínculo com Anthropic, OpenAI ou Lovable</sub>
</p>
