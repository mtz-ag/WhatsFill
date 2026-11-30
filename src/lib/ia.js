import { plausivelNome } from './extract.js';
import { semBeijos } from './tom-cortesia.js';
import { repasseParaIA, contextoDeAutoria, instrucaoDeAutoria } from './repasse-ia.js';
import { contextoPostEncaminhado } from './post-encaminhado.js';
/**
 * ia.js — a avaliação de contexto, para escolher entre as respostas que já existem.
 *
 * **O que ela faz, e o que ela NUNCA faz.** Ela lê a conversa e responde uma pergunta fechada:
 * *qual das respostas prontas se aplica, ou isto é para o Thiago ver?* Ela **não escreve texto
 * para eleitor**. O que sai do painel continua sendo, byte a byte, um texto que ele escreveu e
 * revisou — a IA só escolhe qual. Essa fronteira é o que torna o custo do erro recuperável: o
 * pior caso é a resposta pronta errada, não uma frase inventada num mandato.
 *
 * **Por que existe, se já há o `triagem.js`.** O determinístico pega o previsível; ele não pega
 * o pedido de ajuda escrito de um jeito que ninguém antecipou. Foi a razão dele:
 * *"muito arriscado só pelo determinístico, tem que avaliar o contexto"*. Os dois se somam, nesta
 * ordem: a regex decide primeiro (de graça, e nunca deixa passar o caso conhecido) e a IA entra
 * só quando a regex não encontrou nada. Ordem que é a mais barata E a mais segura.
 *
 * **As travas moram aqui, não no prompt.** Prompt é pedido; `validarDecisao` é regra. Um modelo
 * que devolva um id inventado, ou que escolha a resposta de negar ajuda financeira, não consegue
 * fazer o painel enviar nada — a validação rebaixa para "incerto" ou força a escalada. Ver
 * `RESTRITOS`.
 *
 * Sem dependência e sem rede: quem chama passa o transporte. É o que permite testar a decisão
 * inteira offline, e é o que mantém a **chave da API fora da página** — a requisição sai do
 * service worker, nunca do painel (`page-hook.js` roda no mundo do Angular do mobiliza, e o que
 * está na página a plataforma lê).
 */

/**
 * A única dependência deste arquivo, e ela é um DOCUMENTO, não código: o padrão de atendimento que
 * ele escreveu (06/09/2026). `atendimento.js` é puro como este — sem rede, sem `chrome` —, então a
 * propriedade que importa continua de pé: dá para testar a decisão inteira offline.
 */
import * as atendimento from './atendimento.js';
import { concordarGenero, generoDoNome } from './vars.js';
/**
 * `ehPedidoDeEndereco` vem de lá e não é reescrito aqui: é o INVARIANTE do nosso pedido de
 * endereço, e a regra deste projeto é que duas cópias de um invariante divergem na primeira
 * reescrita do texto. Ver `AVISOS_QUE_IMPEDEM_ENVIO.enderecoSemMaterial`.
 */
import { ehPedidoDeEndereco, semGabinete } from './templates.js';
import { PERFIL_DE_FABRICA, trocarONome } from './perfis.js';
import { ORGAOS } from '../data/orgaos-rs.js';
import { FASE_PADRAO as FASE_DO_MODO, emCampanha } from './modo.js';
import {
  ehPedidoDeRoupa,
  falouDeSaude,
  trouxeDenuncia,
  pedeAjudaFinanceira,
  pedeEmprego,
  pedeAlgoIndefinido,
  reclamaSemResposta,
  ofereceEventoPelaCampanha,
  desabafoPessoal,
} from './cortesia.js';

/**
 * **Órgão ou benefício citado: é problema pessoal mesmo sem verbo de pedir.** Serve a uma coisa só —
 * decidir se a regra 11 (*"não somos canal de resolução de problemas"*) entra no bloco do contato.
 * Errar aqui não manda nada para ninguém: no máximo a regra não é repetida colada no pedido, e ela
 * continua no prompt de sistema.
 */
const PROBLEMA_PESSOAL =
  /(inss|aposentadoria|aposentad[oa]|benef[íi]cio|bpc|loas|aux[íi]lio|bolsa\s+fam[íi]lia|cadastro\s+[úu]nico|cras|creche|vaga\s+na\s+escola|despejo|desempregad|sem\s+emprego|conta\s+atrasada|luz\s+cortada|[áa]gua\s+cortada|fila\s+d[ao]\s+(sus|cirurgia)|pens[ãa]o|per[íi]cia)/i;

/**
 * O modelo padrão.
 *
 * **Haiku 4.5 por escolha dele** (29/08: *"vou testar com o haiku somente, os outros tem custo
 * alto"*). Padrão importa mais do que parece: ligar a IA com o Opus 5 embaixo custaria ~4× o
 * que ele escolheu, e o padrão é o que roda em quem nunca abriu o seletor.
 *
 * **Isto deixou de ser verdade e a prosa ficou:** aqui dizia que o Haiku *"não cacheia este
 * prompt"*, porque em 29/08 o sistema tinha ~1.300 tokens e o mínimo dele é 4.096. Medido em
 * 03/11/2026, o sistema do rascunho tem **~13.582 tokens sem dossiê e ~25.255 com ele** — passa do
 * mínimo nos dois casos. Então "SEM CACHE" em chamadas SEGUIDAS voltou a ser alarme de verdade
 * neste modelo; numa chamada só, fria, continua sendo o esperado (o primeiro pedido de um prefixo
 * novo nunca tem cache para ler).
 */
export const MODELO_PADRAO = 'claude-haiku-4-5';

/** Abaixo disto a decisão não é recomendada: vira "incerto" e ele decide como antes. */
export const CONFIANCA_MINIMA = 0.7;

/**
 * Respostas que a IA pode SUGERIR mas nunca disparar sozinha.
 *
 * São as de risco jurídico (Lei 9.504/97): negar ajuda financeira e negar pedido de emprego.
 * Escolher uma delas é, na prática, a IA dizendo "isto é um pedido de ajuda" — e esse caso vai
 * para ele, com a sugestão junto. É a mesma regra do `triagem.js`, aplicada ao caminho da IA.
 */
export const RESTRITOS = ['pedido-ajuda', 'pedido-emprego'];

/**
 * O esquema que a resposta do modelo tem que satisfazer.
 *
 * Structured outputs em vez de "por favor devolva JSON": o formato deixa de ser algo que pode
 * dar errado numa conversa fora do comum. A validação abaixo continua existindo — o esquema
 * garante a FORMA, não que o `templateId` seja um id que existe.
 */
export function esquemaDaDecisao(idsPermitidos) {
  return {
    type: 'object',
    additionalProperties: false,
    required: ['acao', 'motivo', 'confianca'],
    properties: {
      acao: {
        type: 'string',
        enum: ['responder', 'escalar'],
        description: 'responder = uma das respostas prontas serve; escalar = o Thiago responde em pessoa',
      },
      templateId: {
        type: 'string',
        enum: idsPermitidos,
        description: 'O id da resposta pronta. Obrigatório quando acao = responder.',
      },
      motivo: {
        type: 'string',
        description: 'Uma frase curta, em português, dizendo por quê. Vai aparecer na tela para o Thiago.',
      },
      confianca: {
        type: 'number',
        description: 'De 0 a 1. Abaixo de 0,7 o painel trata como incerto e pergunta como sempre.',
      },
    },
  };
}

/**
 * O prompt de sistema — a parte que **não muda entre contatos**, e por isso é a parte cacheada.
 *
 * Ordem importa para o cache: o que é estável vem primeiro e o que varia fica no `messages`.
 * Ver `montarRequisicao`.
 */
export function montarSistema({ templates = [], regras = '', gabinete = '' } = {}) {
  const catalogo = templates
    .map((t) => `- id: ${t.id}\n  nome: ${t.name}\n  texto: ${umaLinha(t.text)}`)
    .join('\n');

  return [
    'Você ajuda no atendimento de WhatsApp de um mandato parlamentar no Rio Grande do Sul.',
    '',
    'Sua tarefa é ESCOLHER, não escrever. Leia o que o contato mandou e diga qual das respostas',
    'prontas abaixo atende — ou diga que o caso é para uma pessoa responder.',
    '',
    'Regras que valem sempre:',
    '',
    '1. Você NUNCA redige mensagem. Só escolhe entre os ids listados.',
    '2. Na dúvida, escale. Uma escalada custa um contato na fila dele; uma resposta pronta errada',
    '   vai para um eleitor real e não dá para desfazer.',
    '3. ESCALE SEMPRE, sem exceção, quando a pessoa pede dinheiro, cesta básica, remédio, ajuda',
    '   com contas, passagem, emprego, ou relata dificuldade pessoal. Um mandato não pode doar, e',
    '   essa conversa precisa de cuidado humano.',
    '4. ESCALE quando o contato RELATA UM PROBLEMA: irregularidade, denúncia, obra parada, fila,',
    '   atendimento negado, programa público que não funcionou. Isso é o trabalho do mandato e',
    '   precisa de uma pessoa lendo. Nenhuma resposta pronta serve, e material de campanha em cima',
    '   de uma denúncia é o pior que pode sair daqui.',
    '5. Cuidado com "ajuda": quem diz "quero ajudar", "posso ajudar", "conte comigo" é APOIADOR se',
    '   oferecendo, e é o público principal. Não é pedido de ajuda.',
    '6. Se o contato só respondeu o formulário (nome e cidade), ou só mandou uma saudação, ou',
    '   agradeceu, escolha a resposta pronta que corresponde — não escale por ser simples.',
    '7. Se duas respostas servirem, escolha a mais específica. Se nenhuma servir, escale.',
    '',
    /**
     * Quem é quem, antes das instruções: é contexto, não ordem.
     *
     * Vem do `store.ia.gabinete` e existe para a IA **não precisar adivinhar** sobre nomes da
     * chapa, números de urna e pautas do mandato. Sem isto ela decide sobre pessoas que não
     * conhece — e decidir sobre nome desconhecido é onde uma escolha errada nasce.
     *
     * Está no prompt de sistema, que é o cacheado: custa uma vez e 10% nas seguintes.
     */
    gabinete ? `Quem é quem neste mandato (informação da assessoria — use-a como fonte e não invente o que não estiver aqui):\n${gabinete}\n` : '',
    regras ? `Instruções adicionais do Thiago:\n${regras}\n` : '',
    'Respostas prontas disponíveis:',
    '',
    catalogo,
  ]
    .filter((l) => l !== null)
    .join('\n');
}

/** O bloco que descreve ESTE contato. É a parte que muda, e por isso fica fora do cache. */
/**
 * **O relógio da conversa — e por que ele mora no bloco do CONTATO.**
 *
 * Relato dele (04/09/2026): *"a IA está sem acesso à data e hora atual, pelo visto; botei nos
 * comandos extras da IA para ver a data e hora atual mas não mudou nada"*.
 *
 * Ele estava certo nas duas metades. **Nada no prompt levava data nenhuma** — nem "agora", nem
 * quando cada mensagem chegou —, e as instruções extras dele vão para o prompt de SISTEMA, que é
 * texto: mandar o modelo "ver a hora" não dá hora a ele. Modelo de linguagem não tem relógio.
 *
 * **Fica no bloco do contato de propósito.** O sistema leva `cache_control: ephemeral`, e o cache
 * vale enquanto o prefixo for idêntico — pôr o horário lá dentro invalidaria o cache a cada
 * chamada, que é a diferença entre 10% e 100% do preço de entrada. O bloco do contato muda a cada
 * contato de qualquer jeito.
 *
 * O formato é RELATIVO ("hoje 11:29", "ontem 18:07") porque é assim que a decisão dele é tomada —
 * *"responder o conteúdo de ontem soa a quem não estava lá"* —, e porque é mais curto que a data
 * inteira em toda linha.
 */
function relogio(agora) {
  const d = agora instanceof Date ? agora : agora ? new Date(agora) : new Date();
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

/** O dia local, para comparar "mesmo dia" sem passar por fuso. */
function diaLocal(d) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function horaCurta(d) {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Quando esta mensagem chegou, em relação a agora: `hoje 11:29`, `ontem 18:07`, `02/09 13:35`.
 *
 * Sem hora na mensagem devolve string vazia — histórico antigo não tem `createdAt`, e inventar um
 * horário seria pior que não ter: a IA passaria a raciocinar sobre um dado falso.
 */
export function quandoFoi(at, agora) {
  if (!at) return '';
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return '';

  const hoje = relogio(agora);
  const ontem = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 1);

  if (diaLocal(d) === diaLocal(hoje)) return `hoje ${horaCurta(d)}`;
  if (diaLocal(d) === diaLocal(ontem)) return `ontem ${horaCurta(d)}`;
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${horaCurta(d)}`;
}

/** A linha de "agora" que abre o bloco do contato. */
export function agoraEmPortugues(agora) {
  const d = relogio(agora);
  const dias = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const data = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  return `Agora são ${horaCurta(d)} de ${dias[d.getDay()]}, ${data}.`;
}

/**
 * A saudação certa AGORA — calculada aqui, não deduzida pelo modelo.
 *
 * Print dele (04/09/2026): o rascunho saiu com *"Boa noite!"* às 16:21. Ele: *"já tinha falado para
 * checar hora e data atual antes de formular mensagem"*.
 *
 * **Pedir ao modelo que "confira a hora" não é o conserto** — é a mesma armadilha registrada em
 * 04/09: instrução no prompt é pedido, e o que ele tinha na frente era a última mensagem dela
 * marcada `ontem 20:21`. Saudação é mecânica: hora do relógio, três faixas. Então o código diz
 * qual é, e o código conserta se vier outra.
 */
export function saudacaoDeAgora(agora) {
  const h = relogio(agora).getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

/**
 * As três, para reconhecer a errada no começo do rascunho.
 *
 * **A INTERJEIÇÃO ANTES ENTROU EM 05/11/2026** (print dele: *"Bom dia!"* às 14:17). O padrão
 * ancorava em `^` e a saudação errada sobrevivia escrita como *"Olá! Bom dia"* — o modelo abre
 * assim com frequência, e ali ela continua sendo a ABERTURA. A lista é curta e literal de
 * propósito: alargar para "em qualquer posição" faria a troca mexer numa saudação que a pessoa
 * escreveu e o rascunho está citando.
 */
const SAUDACAO_NO_COMECO = /^\s*(?:(?:ol[áa]|oi|e\s*a[íi])[\s,!.:;–—-]*)?(bom\s+dia|boa\s+tarde|boa\s+noite)\b/i;

export function montarContato({ mensagens = [], campos = {}, etiquetas = [], agora } = {}) {
  /**
   * Cada mensagem leva QUANDO chegou — ver `quandoFoi`. Sem isso, saber "agora" não serve de nada:
   * o modelo continuaria sem poder dizer se a conversa é desta manhã ou da semana passada.
   *
   * Aceita string solta (como sempre foi) e `{texto, at}`.
   */
  const linhas = (mensagens || []).map((m) => (typeof m === 'string' ? { texto: m } : m || {}));
  const conversa = linhas.length
    ? linhas
        .map((m, i) => {
          const q = quandoFoi(m.at, agora);
          return `${i + 1}. ${q ? `[${q}] ` : ''}${umaLinha(m.texto, 600)}`;
        })
        .join('\n')
    : '(o contato ainda não escreveu nada)';

  const cadastro = Object.entries(campos)
    .filter(([, v]) => v != null && v !== '')
    .map(([k, v]) => `${k}: ${v}`)
    .join(' · ');

  return [
    agoraEmPortugues(agora),
    '',
    'Mensagens recebidas do contato, da mais antiga para a mais recente:',
    '',
    conversa,
    '',
    `Cadastro: ${cadastro || '(vazio)'}`,
    `Etiquetas que ele já tem: ${etiquetas.length ? etiquetas.join(', ') : '(nenhuma)'}`,
  ].join('\n');
}

/**
 * O corpo da requisição.
 *
 * `cache_control` no fim do sistema: o catálogo de respostas e as regras são idênticos em toda
 * chamada (~3.700 tokens medidos), e a partir da segunda custam 10% do preço. Sem isso a conta
 * é 3,5× maior — é a diferença entre trocados e uma despesa que se discute.
 *
 * `effort: 'low'` e `max_tokens` com folga por causa do Opus 5: **ele pensa por padrão**, o
 * pensamento é cobrado como saída (US$ 25/MTok) e cabe DENTRO do `max_tokens`. Com o teto de 512
 * que estava aqui, o raciocínio consumia a cota e o JSON saía truncado — chamada paga que vira
 * `incerto`, sem nada na tela dizendo por quê. Escolher entre respostas prontas é classificação,
 * e classificação não precisa de esforço alto: `low` é o que corta a maior parte da conta.
 */
/**
 * Modelos que aceitam `output_config.effort`.
 *
 * **Lista de permissão, não de bloqueio**: o Haiku 4.5 RECUSA o parâmetro com 400, e a lista
 * inversa faria todo modelo futuro nascer quebrado até alguém notar. Quem não está aqui roda
 * sem `effort` — que é o padrão do modelo, não uma degradação.
 */
const MODELOS_COM_ESFORCO = new Set(['claude-opus-5', 'claude-sonnet-5', 'claude-fable-5']);

// ---------------------------------------------------------------------------
// Provedor — Anthropic ou OpenAI
// ---------------------------------------------------------------------------

/**
 * **O provedor sai do NOME DO MODELO, e não de uma segunda configuração.**
 *
 * Pedido dele (07/09/2026): *"faça agora a implementação para utilizar a api do chatgpt"*, depois
 * de comparar os custos — *"o chatgpt continua dando respostas melhores"*.
 *
 * Poderia ser um campo "provedor" na Config ao lado do campo "modelo". Não é, e a razão está
 * registrada no `CLAUDE.md` duas vezes: **dois controles para a mesma coisa divergem**, e a
 * divergência aqui seria muda — provedor Anthropic com modelo `gpt-5` dá 400, e o painel diria
 * *"a API recusou"* sem dizer que o problema é a combinação. O nome do modelo já identifica a casa
 * sem ambiguidade, então ele é a única escolha.
 *
 * **`o1`/`o3` entram** porque a família de raciocínio da OpenAI não começa com `gpt`. Nada mais é
 * reconhecido: modelo com nome estranho cai em Anthropic, que é onde a chave dele já está.
 */
export const PROVEDOR_ANTHROPIC = 'anthropic';
export const PROVEDOR_OPENAI = 'openai';
/**
 * **A terceira casa: OpenRouter, para o Qwen** — decisão dele (18/09/2026), escolhendo o OpenRouter
 * (empresa americana) em vez da Alibaba direto. O modelo do OpenRouter tem o nome com a BARRA do
 * fabricante (`qwen/qwen3.7-plus`), e é a barra que identifica a casa: nenhum modelo da Anthropic ou
 * da OpenAI tem barra no nome.
 */
export const PROVEDOR_OPENROUTER = 'openrouter';

export function provedorDoModelo(modelo) {
  const m = String(modelo || '').trim();
  if (m.includes('/')) return PROVEDOR_OPENROUTER;
  return /^(gpt-|o[1-9]|chatgpt)/i.test(m) ? PROVEDOR_OPENAI : PROVEDOR_ANTHROPIC;
}

/**
 * Onde a chave de cada provedor mora no armazenamento.
 *
 * **`iaChave` continua sendo a da Anthropic** — renomear apagaria a chave que ele já tem salva,
 * porque `store.get` só mescla o padrão em chave que FALTA (a armadilha do `-contato-assessor`).
 * As duas convivem: trocar de modelo não pode obrigar a colar chave de novo.
 */
export const CHAVE_DO_PROVEDOR = {
  [PROVEDOR_ANTHROPIC]: 'iaChave',
  [PROVEDOR_OPENAI]: 'iaChaveOpenai',
  [PROVEDOR_OPENROUTER]: 'iaChaveOpenrouter',
};

/** O nome que aparece na tela, por provedor. */
export const NOME_DO_PROVEDOR = {
  [PROVEDOR_ANTHROPIC]: 'Anthropic (Claude)',
  [PROVEDOR_OPENAI]: 'OpenAI (ChatGPT)',
  [PROVEDOR_OPENROUTER]: 'OpenRouter (Qwen)',
};

/**
 * Modelos da OpenAI que aceitam `reasoning_effort`.
 *
 * **Lista de permissão, pela lição do `effort` da Anthropic:** o Haiku 4.5 RECUSA o parâmetro com
 * 400, e a lista inversa faria todo modelo futuro nascer quebrado. Quem não está aqui roda sem o
 * parâmetro — que é o padrão do modelo, e não uma degradação. Vale também para o modelo que ele
 * digitar à mão: nascer sem o parâmetro é o lado barato do erro.
 */
const MODELOS_COM_RACIOCINIO = new Set(['gpt-5', 'gpt-5-mini', 'gpt-5-nano', 'gpt-5.6-luna']);

/**
 * O esquema JSON no formato que o **strict mode** da OpenAI exige.
 *
 * Duas exigências que os nossos esquemas não cumprem, e por isso esta função existe:
 *
 *  - **toda propriedade tem que estar em `required`.** Os três esquemas daqui deixam campos
 *    opcionais de propósito (`templateId` só vale quando a ação é responder, `cidade` só quando é
 *    corrigir, `motivo` é enfeite útil) — e o strict mode recusa o esquema inteiro por causa
 *    disso, com 400. Exigir tudo não muda nada do nosso lado: `validarDecisao`, `validarCidade` e
 *    `validarRascunho` já tratam campo vazio, porque a IA sempre pôde mandar string vazia;
 *  - **`additionalProperties: false` em todo objeto**, inclusive nos aninhados.
 *
 * **`enum` vazio é removido.** `esquemaDaDecisao([])` produz `enum: []`, que não casa com valor
 * nenhum: o modelo não teria o que responder e a chamada seria paga para nada.
 *
 * Não muta a entrada — o esquema original continua servindo a Anthropic na mesma chamada.
 */
export function esquemaEstrito(schema) {
  if (!schema || typeof schema !== 'object') return schema;
  if (Array.isArray(schema)) return schema.map(esquemaEstrito);

  const out = {};
  for (const [k, v] of Object.entries(schema)) {
    if (k === 'enum' && Array.isArray(v) && !v.length) continue;
    out[k] = v && typeof v === 'object' ? esquemaEstrito(v) : v;
  }
  if (out.type === 'object' && out.properties && typeof out.properties === 'object') {
    out.additionalProperties = false;
    out.required = Object.keys(out.properties);
  }
  return out;
}

/**
 * Prefixo mínimo, em tokens, para o `cache_control` valer alguma coisa em cada modelo.
 *
 * **Abaixo do mínimo o cache não dá erro: ele simplesmente não acontece**, e `cacheLido` volta
 * zero para sempre. Como o painel ensina que "SEM CACHE em chamadas seguidas" é sinal de
 * problema, o Haiku produziria esse alarme em 100% das chamadas sendo que está tudo certo — era
 * o caso em 29/08, quando o prompt de sistema tinha ~1.300 tokens com as 11 respostas de fábrica
 * contra os 4.096 do Haiku 4.5.
 *
 * **Hoje ele passa: ~13.582 tokens sem dossiê, ~25.255 com** (medido em 03/11/2026). A tabela
 * continua, porque é ela que responde a pergunta — e a resposta mudou sem ninguém mexer nela, só
 * porque o prompt cresceu.
 *
 * O mínimo **não cresce com a geração**: 512 no Opus 5, 1.024 no Sonnet 5, 4.096 no Haiku 4.5.
 * Por isso é tabela, e não uma regra do tipo "modelo novo cacheia".
 */
export const CACHE_MINIMO_TOKENS = {
  'claude-opus-5': 512,
  'claude-sonnet-5': 1024,
  'claude-haiku-4-5': 4096,
  // Na OpenAI o cache é AUTOMÁTICO e o mínimo é 1.024 para todos — não se pede, não se paga para
  // escrever, e o desconto de leitura é o mesmo 10%. Com o prompt de hoje (~5.300 tokens) pega
  // em qualquer um dos três.
  'gpt-5': 1024,
  'gpt-5-mini': 1024,
  'gpt-5-nano': 1024,
  'gpt-5.6-luna': 1024,
  // Não se sabe se o OpenRouter cacheia o Qwen: sem cache é o esperado, e o "cache N" no log diz se
  // pegou. Alarme de "SEM CACHE" por desconhecimento treinaria a ignorar o alarme.
  'qwen/qwen3.7-plus': Number.POSITIVE_INFINITY,
};

/** Tamanho aproximado do prompt de sistema hoje, em tokens. Português: ~3,5 chars por token. */
export function tokensAproximados(texto) {
  return Math.round(String(texto || '').length / 3.5);
}

/**
 * O `cache_control` deste prompt vai pegar neste modelo?
 *
 * Serve para a tela poder dizer a verdade em vez de alarme falso. Modelo fora da tabela: assume
 * que sim — o alarme existe para o caso conhecido, e alarme por desconhecimento treina a ignorar.
 */
export function vaiCachear(modelo, tokensDoSistema) {
  const min = CACHE_MINIMO_TOKENS[modelo];
  return min === undefined ? true : tokensDoSistema >= min;
}

/** `output_config` com `effort` só onde ele é aceito. */
function saida(modelo, esforco, format) {
  return MODELOS_COM_ESFORCO.has(modelo) ? { effort: esforco, format } : { format };
}

/**
 * **O corpo da requisição, para as duas casas** — um lugar só, porque os três pedidos (decisão,
 * rascunho, cidade) diferem apenas no esquema, no teto de saída e no esforço.
 *
 * O que é IGUAL nos dois e não aparece aqui: o texto. `montarSistema*` e `montarContato*` são
 * português puro e não sabem de provedor nenhum — é o que torna a troca de API contida.
 *
 * **As quatro diferenças que importam:**
 *
 *  1. o sistema vai em `messages[0]` com `role: 'system'`, e não num campo próprio;
 *  2. o esquema vai em `response_format.json_schema` com `strict: true` — e por isso passa pelo
 *     `esquemaEstrito`;
 *  3. **`max_completion_tokens`, nunca `max_tokens`**: a família GPT-5 RECUSA o nome antigo com
 *     400. É a mesma classe de armadilha do `effort` no Haiku;
 *  4. **nada de `cache_control`**: na OpenAI o cache é automático a partir de 1.024 tokens de
 *     prefixo, não se pede e **não se paga para escrever**. Mandar o campo daria 400.
 */
function corpo({ sistema, contato, modelo, esquema, nome, esforco, maxTokens }) {
  /**
   * **OpenRouter: o formato da OpenAI, com duas travas a mais** (18/09/2026).
   *
   *  - `provider.require_parameters`: só servidores que aceitam TODOS os parâmetros — sem isto o
   *    pedido pode cair num servidor que ignora o esquema, e o JSON volta solto;
   *  - `provider.data_collection: 'deny'`: só servidores que não guardam nem treinam com o que
   *    mandamos. É conversa de eleitor, e foi a condição para o Qwen entrar.
   *
   * `max_tokens` (o OpenRouter aceita os dois nomes) e sem parâmetro de raciocínio: o Qwen3.7 Plus
   * não está na lista de quem raciocina, e o padrão do modelo é o lado barato do erro.
   */
  if (provedorDoModelo(modelo) === PROVEDOR_OPENROUTER) {
    return {
      model: modelo,
      messages: [
        { role: 'system', content: sistema },
        { role: 'user', content: contato },
      ],
      max_tokens: maxTokens,
      response_format: {
        type: 'json_schema',
        json_schema: { name: nome, strict: true, schema: esquemaEstrito(esquema) },
      },
      provider: { require_parameters: true, data_collection: 'deny' },
    };
  }
  if (provedorDoModelo(modelo) === PROVEDOR_OPENAI) {
    const body = {
      model: modelo,
      messages: [
        { role: 'system', content: sistema },
        { role: 'user', content: contato },
      ],
      max_completion_tokens: maxTokens,
      response_format: {
        type: 'json_schema',
        json_schema: { name: nome, strict: true, schema: esquemaEstrito(esquema) },
      },
    };
    /**
     * **O raciocínio é cobrado como SAÍDA e cabe DENTRO do teto** — a armadilha do Opus 5, que
     * custou uma sessão de diagnóstico, na casa da OpenAI. Com os 512 da conferência de cidade, o
     * raciocínio consome a cota e o JSON sai truncado: **chamada paga que devolve nada**.
     *
     * O piso é seguro porque teto não é gasto: paga-se pelo token produzido, não pelo limite. E é
     * o `reasoning_effort: 'low'` que segura a conta de verdade.
     */
    if (MODELOS_COM_RACIOCINIO.has(modelo)) {
      body.reasoning_effort = esforco;
      body.max_completion_tokens = Math.max(maxTokens, 2048);
    }
    return body;
  }

  return {
    model: modelo,
    max_tokens: maxTokens,
    system: [{ type: 'text', text: sistema, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: contato }],
    output_config: saida(modelo, esforco, { type: 'json_schema', schema: esquema }),
  };
}

export function montarRequisicao({ sistema, contato, ids, modelo = MODELO_PADRAO }) {
  return corpo({
    sistema,
    contato,
    modelo,
    esquema: esquemaDaDecisao(ids),
    nome: 'decisao',
    esforco: 'low',
    maxTokens: 2048,
  });
}

/**
 * A resposta do modelo virando decisão do painel — **com as travas**.
 *
 * Toda saída que não seja claramente boa vira `incerto`, e `incerto` significa "o painel se
 * comporta como antes da IA existir": a caixa da rodada pergunta como sempre. Nenhum caminho
 * daqui produz envio sem que ele veja.
 *
 * @param {object|string} bruto o JSON devolvido pelo modelo (ou o texto que veio)
 * @param {string[]} idsPermitidos ids das respostas prontas que existem de verdade
 * @returns {{acao:'responder'|'escalar'|'incerto', templateId:string, motivo:string,
 *            confianca:number, aviso:string}}
 */
export function validarDecisao(bruto, idsPermitidos = []) {
  const vazio = { acao: 'incerto', templateId: '', motivo: '', confianca: 0, aviso: '' };

  let d = bruto;
  if (typeof d === 'string') {
    try {
      d = JSON.parse(d);
    } catch (_) {
      return { ...vazio, aviso: 'a IA respondeu num formato que não deu para ler' };
    }
  }
  if (!d || typeof d !== 'object') return { ...vazio, aviso: 'a IA não devolveu decisão' };

  const motivo = String(d.motivo || '').trim().slice(0, 300);
  const confianca = Number.isFinite(d.confianca) ? Math.min(1, Math.max(0, d.confianca)) : 0;
  const templateId = String(d.templateId || '').trim();

  if (d.acao === 'escalar') {
    // Escalada não tem confiança mínima: "não sei" e "isto é para você" levam ao mesmo lugar, e
    // exigir certeza para escalar seria exigir certeza para ter dúvida.
    return { acao: 'escalar', templateId: idsPermitidos.includes(templateId) ? templateId : '', motivo, confianca, aviso: '' };
  }

  if (d.acao !== 'responder') return { ...vazio, motivo, aviso: 'a IA não disse o que fazer' };

  if (!idsPermitidos.includes(templateId)) {
    // Id inventado. Acontece, e é exatamente o que a validação existe para conter.
    return { ...vazio, motivo, aviso: `a IA escolheu uma resposta que não existe ("${templateId}")` };
  }

  if (RESTRITOS.includes(templateId)) {
    /**
     * A IA escolheu negar ajuda financeira ou emprego. Isso não é "responder" — é o diagnóstico
     * de que o caso é sensível. Vira escalada, com a sugestão junto, e o texto só sai se ele
     * mandar. É a trava que o prompt sozinho não daria.
     */
    return {
      acao: 'escalar',
      templateId,
      motivo: motivo || 'é pedido de ajuda ou de emprego',
      confianca,
      aviso: '',
    };
  }

  if (confianca < CONFIANCA_MINIMA) {
    return { ...vazio, motivo, confianca, aviso: `a IA ficou em ${Math.round(confianca * 100)}% de certeza` };
  }

  return { acao: 'responder', templateId, motivo, confianca, aviso: '' };
}

// ---------------------------------------------------------------------------
// Cidade — a IA confere o palpite do parser, e não pode inventar município
// ---------------------------------------------------------------------------

/**
 * A conferência da cidade, para a rodada automática não parar num popup.
 *
 * **Por que isto existe.** Nenhuma cidade de palpite vai para o CRM sem confirmação — regra dele,
 * e ela continua de pé. O que muda é QUEM confirma quando ele não está olhando: com a rodada
 * automatizada, a caixa "Está correta?" travava a fila esperando um clique que ninguém ia dar.
 *
 * **O que a IA pode fazer aqui é menos do que parece.** Ela não escolhe resposta, não escreve e
 * não fala com ninguém: confere um campo. E o nome que ela devolve não vai para o CRM como ela
 * escreveu — `validarCidade` o troca pelo nome OFICIAL do IBGE ou recusa. Município inventado não
 * tem como passar: ele não está na lista.
 */
export function esquemaDaCidade() {
  return {
    type: 'object',
    additionalProperties: false,
    required: ['acao', 'motivo', 'confianca'],
    properties: {
      acao: {
        type: 'string',
        enum: ['aceitar', 'corrigir', 'semcidade'],
        description:
          'aceitar = a cidade encontrada está certa; corrigir = a conversa diz outra; ' +
          'semcidade = a conversa não diz onde a pessoa mora',
      },
      cidade: {
        type: 'string',
        description: 'Só quando acao = corrigir. O nome do município do RS, sozinho, sem estado.',
      },
      motivo: {
        type: 'string',
        description: 'Uma frase curta, em português, dizendo por quê. Vai para o log da rodada.',
      },
      confianca: { type: 'number', description: 'De 0 a 1. Abaixo de 0,7 o painel não grava nada.' },
    },
  };
}

/**
 * O prompt de sistema da conferência — estável entre contatos, como o da decisão.
 *
 * As regras aqui são as mesmas que o `cities.js` aplica na marra, escritas em português: cidade
 * citada de passagem não é a cidade da pessoa, nome de estado não é município, e na dúvida não
 * grava. Elas estão no prompt para a IA ACERTAR mais; quem impede o erro é `validarCidade`.
 */
export function montarSistemaCidade({ regras = '' } = {}) {
  return [
    'Você confere um dado de cadastro no atendimento de WhatsApp de um mandato parlamentar no',
    'Rio Grande do Sul.',
    '',
    'Um programa leu a conversa e achou que a cidade do contato é a que vai abaixo. Sua tarefa é',
    'dizer se ele acertou. Você não escolhe resposta, não escreve mensagem e não fala com',
    'ninguém: só confere um campo.',
    '',
    'Regras que valem sempre:',
    '',
    '1. Só existe município do Rio Grande do Sul, e só serve nome que você LEU na conversa.',
    '   Nome que você deduziu de outra coisa é invenção — nesse caso responda "semcidade".',
    '2. Cidade citada de passagem NÃO é a cidade da pessoa: "meu genro mora em Santiago", "vou a',
    '   Gramado no domingo", "tenho parentes em Pelotas". Isso é "semcidade".',
    '3. É a cidade dela quando ela diz "sou de X", "moro em X", "aqui em X", quando responde ao',
    '   pedido "Nome / Cidade" com o nome de um município, ou quando manda só o nome da cidade.',
    '   Leia a nossa pergunta antes de julgar a resposta: "Maria / Cachoeirinha" logo depois de',
    '   "me passe seu Nome / Cidade" é o nome dela e a cidade dela, nessa ordem.',
    '4. Nome de estado não é cidade: "sou do Rio Grande do Sul" não é a cidade Rio Grande.',
    '5. Nome de gente, de bairro, de rua e de outro estado não são município do RS.',
    '6. Na dúvida, "semcidade". Cidade errada no cadastro vira etiqueta errada e filtro errado, e',
    '   ninguém revisa isso depois. Não gravar nada custa uma linha no log; gravar errado custa o',
    '   contato aparecendo na região errada para sempre.',
    '',
    regras ? `Instruções adicionais do Thiago:\n${regras}\n` : '',
  ]
    .filter((l) => l !== null)
    .join('\n');
}

/**
 * O bloco que descreve ESTA conferência — a parte que muda a cada contato.
 *
 * **A conversa vai dos DOIS lados, e isso não é enfeite.** A resposta mais comum ao pedido de
 * dados é *"Maria / Cachoeirinha"*, e sozinha ela é ambígua: nome de gente e nome de município,
 * sem nada dizendo qual é qual. Com a nossa pergunta na frente ("me passe seu Nome / Cidade") a
 * frase se explica. Foi exatamente o caso que ele apontou em 31/08.
 *
 * `mensagens` aceita `{de: 'nos'|'contato', texto}`, e também string solta — string é do contato,
 * que é o formato antigo.
 */
export function montarContatoCidade({ mensagens = [], candidato = '', origem = '', substituiria = '' } = {}) {
  const conversa = mensagens.length
    ? mensagens
        .map((m) => {
          const texto = umaLinha(typeof m === 'string' ? m : m?.texto || '');
          const nos = typeof m !== 'string' && m?.de === 'nos';
          return texto ? `${nos ? 'Atendimento' : 'Contato'}: ${texto}` : '';
        })
        .filter(Boolean)
        .join('\n')
    : '(o contato não escreveu nada)';

  return [
    `Cidade encontrada pelo programa: ${candidato || '(nenhuma)'}`,
    origem ? `De onde ela saiu: ${origem}` : '',
    // Substituir é mais grave que preencher: o que está no CRM alguém já pôs lá. A IA precisa
    // saber disso, porque a régua muda — só a própria pessoa dizendo onde mora justifica trocar.
    substituiria
      ? `⚠ Gravar isto vai SUBSTITUIR o que já está no CRM ("${substituiria}"). Só aceite ou ` +
        'corrija se a PRÓPRIA PESSOA disser onde mora nesta conversa; do contrário, "semcidade".'
      : '',
    '',
    'A conversa, na ordem (o "Atendimento" somos nós):',
    conversa,
  ]
    .filter(Boolean)
    .join('\n');
}

// ---------------------------------------------------------------------------
// Conferência da etiqueta de MATERIAL
// ---------------------------------------------------------------------------

/**
 * **A IA confere se é mesmo caso de material antes da etiqueta** — pedido dele (16/09/2026): *"etiqueta
 * de material continua problemática; quando o determinístico identificar material, a IA assume e
 * confere se realmente é uma situação de pedido de material para então etiquetar"*.
 *
 * **Por que a etiqueta é o lugar certo para gastar uma chamada:** ela manda PULAR o contato em toda
 * passada, para sempre, e o põe na lista de quem espera ENTREGA. É a escrita mais cara de errar da
 * rodada depois de "sem interesse" — e as três portas que a acendem por texto erraram em série: a
 * palavra "material" solta (3.60), a "casa" do endereço (08/09) e o rascunho da IA que pede endereço a
 * quem não pediu nada (a forma curta, 12/09).
 *
 * Mesmo molde da conferência de cidade: prompt curto e próprio, esquema pequeno, e **`incerto` não
 * marca** — a dúvida não vira etiqueta permanente.
 */
export function esquemaDoMaterial() {
  return {
    type: 'object',
    additionalProperties: false,
    required: ['acao', 'motivo', 'confianca'],
    properties: {
      acao: {
        type: 'string',
        enum: ['material', 'nao'],
        description: 'material = é caso de ENVIO de material físico de campanha; nao = não é',
      },
      motivo: { type: 'string', description: 'Uma frase curta, em português, dizendo por quê. Vai para o log.' },
      confianca: { type: 'number', description: 'De 0 a 1. Abaixo de 0,7 o painel não marca nada.' },
    },
  };
}

/** Abaixo disto a resposta "material" não marca — a etiqueta faz pular para sempre. */
export const CONFIANCA_MATERIAL = 0.7;

export function montarSistemaMaterial({ regras = '' } = {}) {
  return [
    'Você confere uma etiqueta no atendimento de WhatsApp de um mandato parlamentar no Rio Grande do Sul.',
    '',
    'Um programa achou que esta conversa é um caso de MATERIAL DE CAMPANHA a ENVIAR, e vai pôr uma',
    'etiqueta que tira o contato da fila e o manda para a equipe que entrega material. Sua tarefa é',
    'dizer se ele acertou. Você não escreve mensagem e não fala com ninguém.',
    '',
    'É "material" quando:',
    '- a pessoa quer RECEBER FOLHETO (santinho, panfleto), ADESIVO ou a COLINHA impressa — é só isso que a',
    '  campanha envia; ou',
    '- ela mandou o endereço PARA RECEBER esse material; ou',
    '- ela aceitou ser voluntária sem pagamento e nós pedimos o endereço para mandar o material.',
    '',
    'NÃO é "material":',
    '- conteúdo DIGITAL: "quero receber o material" de um anúncio, vídeo, PDF, arte ou card para',
    '  compartilhar no grupo ou nas redes;',
    '- roupa (camiseta, boné, colete) e qualquer outro item (placa, banner, faixa): não',
    '  fornecemos — a equipe do material não tem o que entregar;',
    '- bem que teria de ser comprado (remédio, cadeira de rodas, cesta), dinheiro ou emprego;',
    '- endereço citado por outro motivo: reclamação de rua, onde mora, local de evento;',
    '- NÓS termos pedido o endereço sem ela ter pedido material nem aceitado ser voluntária.',
    '',
    'Linhas marcadas "(texto do ANÚNCIO…)" foram escritas pela campanha, não por ela: o clique',
    'num anúncio de material digital não é pedido de material físico.',
    '',
    'Na dúvida, "nao". A etiqueta faz o contato ser pulado para sempre e aparecer na lista de entrega;',
    'não marcar custa uma linha no log.',
    '',
    regras ? `Instruções adicionais do Thiago:\n${regras}\n` : '',
  ].join('\n');
}

/**
 * O bloco sobre este contato. `gatilho` é o que o programa viu; `acabamosDeMandar` é a mensagem
 * NOSSA que acendeu a etiqueta — ela saiu agora e ainda não está na conversa que o painel tem.
 */
export function montarContatoMaterial({ mensagens = [], gatilho = '', acabamosDeMandar = '' } = {}) {
  const conversa = (mensagens || [])
    .map((m) => {
      const texto = umaLinha(typeof m === 'string' ? m : m?.texto || '', 800);
      const nos = typeof m !== 'string' && m?.de === 'nos';
      return texto ? `${nos ? 'NÓS' : 'ELA'}: ${texto}` : '';
    })
    .filter(Boolean)
    .slice(-40);
  if (String(acabamosDeMandar || '').trim()) conversa.push(`NÓS (agora): ${umaLinha(acabamosDeMandar, 800)}`);
  return [
    `O que o programa viu: ${gatilho || '(não informado)'}`,
    '',
    'A conversa, na ordem ("NÓS" é o atendimento):',
    conversa.length ? conversa.join('\n') : '(vazia)',
  ].join('\n');
}

export function montarRequisicaoMaterial({ sistema, contato, modelo = MODELO_PADRAO }) {
  return corpo({ sistema, contato, modelo, esquema: esquemaDoMaterial(), nome: 'material', esforco: 'low', maxTokens: 512 });
}

/**
 * `{acao: 'material'|'nao'|'incerto', motivo, confianca, aviso}`. **Só `material` marca**, e só com
 * `CONFIANCA_MATERIAL`; ilegível, falho ou abaixo do corte vira `incerto`, que NÃO marca.
 */
export function validarMaterial(bruto) {
  const vazio = { acao: 'incerto', motivo: '', confianca: 0, aviso: '' };
  let d = bruto;
  if (typeof d === 'string') {
    try {
      d = JSON.parse(d);
    } catch (_) {
      return { ...vazio, aviso: 'a IA respondeu num formato que não deu para ler' };
    }
  }
  if (!d || typeof d !== 'object') return { ...vazio, aviso: 'a IA não devolveu conferência' };
  const motivo = String(d.motivo || '').trim().slice(0, 300);
  const confianca = Number.isFinite(d.confianca) ? Math.min(1, Math.max(0, d.confianca)) : 0;
  if (d.acao === 'nao') return { acao: 'nao', motivo, confianca, aviso: '' };
  if (d.acao === 'material' && confianca >= CONFIANCA_MATERIAL) return { acao: 'material', motivo, confianca, aviso: '' };
  if (d.acao === 'material') return { ...vazio, motivo, confianca, aviso: `a IA achou que sim, mas com ${Math.round(confianca * 100)}% de certeza` };
  return { ...vazio, aviso: 'a IA devolveu uma resposta fora das opções' };
}

// ---------------------------------------------------------------------------
// Conferência das OUTRAS etiquetas de julgamento: pedido e sem interesse
// ---------------------------------------------------------------------------

/**
 * **A IA confere antes de o determinístico pôr etiqueta** — relato dele (17/09/2026): *"o determinístico
 * está botando etiqueta antes da IA confirmar qualquer coisa"*.
 *
 * **Medido no painel: a de MATERIAL já passava pela IA desde 16/09; estas duas não.** A de pedido de
 * dinheiro/emprego saía pelo SINAL antes de a IA escrever uma linha — no mesmo caso que a IA ia
 * responder —, e a de sem interesse saía com a tecla `s` do fluxo. As duas são de detector de TEXTO, que
 * este projeto já corrigiu dezenas de vezes (o "dinheiro" da Elenir, a piada do Alfredo, o áudio do
 * lopezp4295), e as duas ficam PERMANENTES no CRM.
 *
 * **Material não entrou aqui de propósito**: ela já funciona, tem o próprio prompt afinado, e mexer nas
 * três ao mesmo tempo é a lição da v3.63. O molde é o mesmo: prompt curto, esquema pequeno, e
 * **`incerto` não marca**.
 */
export const TIPOS_DE_ETIQUETA = {
  pedido: {
    rotulo: 'PEDIU DINHEIRO OU EMPREGO',
    efeito: 'marca o contato, para sempre, como quem pediu ajuda financeira ou emprego ao mandato',
    sim: [
      'ela pede dinheiro, PIX, empréstimo, ajuda para pagar conta, aluguel, remédio, cesta, cirurgia ou',
      '  outro bem que teria de ser COMPRADO, para ela ou para alguém da família; ou',
      'ela pede emprego, vaga, contratação ou trabalho REMUNERADO (inclusive "trabalhar na campanha"',
      '  querendo ganhar).',
    ],
    nao: [
      '"dinheiro", "auxílio" ou "emprego" citados em crítica ou opinião política, sem pedir nada;',
      'contar uma dificuldade sem pedir nada ao mandato;',
      'oferecer-se como voluntária, sem pagamento;',
      'pedir material de campanha (adesivo, bandeira, santinho) — isso não é pedido de dinheiro;',
      'perguntar sobre projeto, lei ou programa de emprego;',
      'pergunta retórica ("se eu pedisse ajuda, vocês ajudariam? não, né").',
    ],
  },
  seminteresse: {
    rotulo: 'SEM INTERESSE',
    efeito:
      'marca o contato, para sempre, como SEM INTERESSE e conclui o atendimento SEM responder nada — ele ' +
      'nunca mais recebe mensagem da campanha',
    sim: [
      'ela pede para não receber mais mensagens, sair da lista ou parar de ser procurada; ou',
      'ela recusa a campanha de forma clara ("não tenho interesse", "não voto em vocês"); ou',
      'ela ofende NÓS: o Capitão Martim, a campanha, o atendimento, o PL, o Republicanos ou os aliados',
      '  da chapa; ou',
      'ela oferece o voto em troca de dinheiro.',
    ],
    nao: [
      'criticar ou xingar o ADVERSÁRIO (PT, Lula, esquerda) — quem faz isso está do nosso lado;',
      'recusar ir a um EVENTO — não é recusar a campanha;',
      'desabafo ou raiva com a política em geral, com o governo ou com a prefeitura;',
      'piada, ironia sobre si mesma, reclamação de que não foi atendida, "não posso falar agora";',
      'texto longo de opinião: quem escreve nove linhas está conversando;',
      'áudio transcrito confuso, com "não" solto no meio.',
    ],
  },
};

export function esquemaDaEtiqueta() {
  return {
    type: 'object',
    additionalProperties: false,
    required: ['acao', 'motivo', 'confianca'],
    properties: {
      acao: {
        type: 'string',
        enum: ['sim', 'nao'],
        description: 'sim = a etiqueta está certa para esta conversa; nao = não está',
      },
      motivo: { type: 'string', description: 'Uma frase curta, em português, dizendo por quê. Vai para o log.' },
      confianca: { type: 'number', description: 'De 0 a 1. Abaixo de 0,7 o painel não marca nada.' },
    },
  };
}

/** Abaixo disto "sim" não marca — as duas etiquetas são permanentes, e uma delas conclui sem responder. */
export const CONFIANCA_ETIQUETA = 0.7;

export function montarSistemaEtiqueta({ tipo, regras = '' } = {}) {
  const t = TIPOS_DE_ETIQUETA[tipo];
  if (!t) return '';
  return [
    'Você confere uma etiqueta no atendimento de WhatsApp de um mandato parlamentar no Rio Grande do Sul.',
    '',
    `Um programa leu palavras nesta conversa e vai pôr a etiqueta "${t.rotulo}", que ${t.efeito}.`,
    'Sua tarefa é dizer se ele acertou. Você não escreve mensagem e não fala com ninguém.',
    '',
    'É "sim" quando:',
    ...t.sim.map((l) => (l.startsWith('  ') ? l : `- ${l}`)),
    '',
    'É "nao" quando:',
    ...t.nao.map((l) => `- ${l}`),
    '',
    'Linhas marcadas "(texto do ANÚNCIO…)" foram escritas pela campanha, não por ela.',
    'Julgue o que ELA escreveu, não o que nós escrevemos.',
    '',
    'Na dúvida, "nao". A etiqueta fica no CRM para sempre; não marcar custa uma linha no log.',
    '',
    regras ? `Instruções adicionais do Thiago:\n${regras}\n` : '',
  ].join('\n');
}

export function montarRequisicaoEtiqueta({ sistema, contato, modelo = MODELO_PADRAO }) {
  return corpo({ sistema, contato, modelo, esquema: esquemaDaEtiqueta(), nome: 'etiqueta', esforco: 'low', maxTokens: 512 });
}

/** `{acao: 'sim'|'nao'|'incerto', motivo, confianca, aviso}` — só `sim` com a confiança mínima marca. */
export function validarEtiqueta(bruto) {
  return validarSimOuNao(bruto, CONFIANCA_ETIQUETA);
}

/**
 * **A leitura de um "sim / nao / incerto" com confiança — uma só, para as duas conferências que a
 * usam** (a etiqueta e o encerramento). O que muda entre elas é só o CORTE, e ele vem por
 * argumento: duas cópias desta função divergiriam na primeira borda nova (JSON ilegível, campo
 * fora do enum, confiança ausente), e é justamente nas bordas que ela existe.
 *
 * `nao` vale com qualquer confiança — é o lado seguro das duas. `sim` abaixo do corte vira
 * `incerto`, que se comporta como antes de a IA existir.
 */
export function validarSimOuNao(bruto, minimo) {
  const vazio = { acao: 'incerto', motivo: '', confianca: 0, aviso: '' };
  let d = bruto;
  if (typeof d === 'string') {
    try {
      d = JSON.parse(d);
    } catch (_) {
      return { ...vazio, aviso: 'a IA respondeu num formato que não deu para ler' };
    }
  }
  if (!d || typeof d !== 'object') return { ...vazio, aviso: 'a IA não devolveu conferência' };
  const motivo = String(d.motivo || '').trim().slice(0, 300);
  const confianca = Number.isFinite(d.confianca) ? Math.min(1, Math.max(0, d.confianca)) : 0;
  if (d.acao === 'nao') return { acao: 'nao', motivo, confianca, aviso: '' };
  if (d.acao === 'sim' && confianca >= minimo) return { acao: 'sim', motivo, confianca, aviso: '' };
  if (d.acao === 'sim') return { ...vazio, motivo, confianca, aviso: `a IA achou que sim, mas com ${Math.round(confianca * 100)}% de certeza` };
  return { ...vazio, aviso: 'a IA devolveu uma resposta fora das opções' };
}

/**
 * **A IA ASSUME O ENCERRAMENTO** — decisão dele (15/10/2026): *"determinístico para encerrar tem
 * dado errado demais, a IA terá que assumir o encerramento"*.
 *
 * **O que falhava não era o desfecho: era o GATILHO.** `ehDespedida` é um vocabulário de onze
 * formas mais a conferência de "não sobrou nada", e as falhas medidas foram todas FALSO NEGATIVO —
 * *"Amém firme dia 25 é 22"*, *"Tudo certo obrigado"*, e **29 de 41** formas comuns de encerrar.
 * Trocar a tecla da caixa não resolveria nada, porque a caixa nunca casava. É a sexta vez que este
 * projeto aprende que **lista de vocabulário não fecha** — e a saída que ele escolheu é a mesma de
 * `naoHaOQueResponder` (24/09) e de `naoCabePedirOCadastro` (24/09): **é julgamento, e julgamento
 * é da IA.**
 *
 * **A pergunta é estreita de propósito, e o enquadramento faz metade do trabalho:** só se pergunta
 * quando NÓS já respondemos e ela escreveu alguma coisa depois. Não é *"isto é uma despedida?"* (o
 * que convidaria a classificar vocabulário de novo), é *"ela está encerrando a conversa?"*.
 *
 * **Na dúvida, "nao".** Um "sim" errado conclui em silêncio quem estava esperando resposta; um
 * "nao" errado custa a mensagem que já sairia hoje. O lado barato do erro é o de hoje.
 */
export const ENCERRAMENTO = {
  sim: [
    'ela agradece e não pede mais nada ("tudo certo obrigado", "valeu", "obrigado pela atenção");',
    // 17/11/2026: "se a pessoa só correspondeu o bom dia e carinho de volta não tem necessidade de responder".
    'ela só RETRIBUI o cumprimento, a bênção ou o carinho que nós mandamos ("bom dia", "Deus abençoe",',
    '  "boa semana pra você também", "obrigada pelo carinho", um 🙏 ou ❤️). Quem só devolveu o carinho',
    '  não está esperando resposta: a última palavra pode ser DELA, e responder "obrigado pelo carinho"',
    '  ao carinho de volta é a máquina querendo ter a última palavra;',
    'ela se despede ("tchau", "até mais", "falou", "abraço", "fica com Deus", "amém", "é nós");',
    'ela diz que já resolveu, que está tudo certo ou que depois volta a falar;',
    'ela responde a nossa última mensagem só confirmando que leu ("ok", "entendi", "beleza",',
    '  "combinado") e não há nada pendente do nosso lado.',
  ],
  nao: [
    'ela pergunta alguma coisa, mesmo curta, mesmo sem "?";',
    'ela pede alguma coisa — material, ajuda, dinheiro, ligação, contato, informação;',
    'ela conta um problema, uma dificuldade ou uma denúncia;',
    'ela está esperando algo que nós dissemos que íamos fazer (mandar material, verificar, repassar);',
    'ela ainda não disse o nome ou a cidade e nós acabamos de pedir;',
    'ela escreve várias mensagens seguidas, ou um texto longo: quem escreve assim está conversando;',
    'ela reclama de não ter sido atendida — agradecer e encerrar em cima disso confirma a queixa;',
    'você não entendeu o que ela quis dizer.',
  ],
};

export function montarSistemaEncerramento({ regras = '' } = {}) {
  return [
    'Você lê o fim de uma conversa no WhatsApp do atendimento de um mandato parlamentar no Rio',
    'Grande do Sul. Você não escreve mensagem e não fala com ninguém: responde uma pergunta só.',
    '',
    'NÓS já respondemos esta pessoa, e ela escreveu alguma coisa depois disso.',
    'A pergunta é: **ela está ENCERRANDO a conversa?**',
    '',
    'Respondendo "sim", o atendimento é concluído em SILÊNCIO — nenhuma mensagem é enviada.',
    'Respondendo "nao", a rodada manda o que ia mandar.',
    '',
    'É "sim" quando:',
    ...ENCERRAMENTO.sim.map((l) => (l.startsWith('  ') ? l : `- ${l}`)),
    '',
    'É "nao" quando:',
    ...ENCERRAMENTO.nao.map((l) => (l.startsWith('  ') ? l : `- ${l}`)),
    '',
    'Linhas marcadas "(texto do ANÚNCIO…)" foram escritas pela campanha, não por ela.',
    'Julgue o que ELA escreveu depois da nossa última mensagem, não o que nós escrevemos.',
    '',
    '**Na dúvida, "nao".** Concluir em silêncio quem esperava resposta é o erro caro; mandar uma',
    'mensagem a mais é o erro de hoje, e é o barato.',
    '',
    regras ? `Instruções adicionais do Thiago:\n${regras}\n` : '',
  ].join('\n');
}

export function montarRequisicaoEncerramento({ sistema, contato, modelo = MODELO_PADRAO }) {
  return corpo({ sistema, contato, modelo, esquema: esquemaDaEtiqueta(), nome: 'encerramento', esforco: 'low', maxTokens: 512 });
}

/**
 * **Mais alto que o da etiqueta (0,7), e de propósito.** A etiqueta errada é organização interna e
 * ele desfaz; o encerramento errado é uma pessoa que perguntou alguma coisa e não recebeu nada, e
 * disso não há rastro na tela — o atendimento só fica concluído.
 */
export const CONFIANCA_ENCERRAMENTO = 0.8;

/** `{acao:'sim'|'nao'|'incerto', ...}` — só `sim` com `CONFIANCA_ENCERRAMENTO` conclui em silêncio. */
export function validarEncerramento(bruto) {
  return validarSimOuNao(bruto, CONFIANCA_ENCERRAMENTO);
}

export function montarRequisicaoCidade({ sistema, contato, modelo = MODELO_PADRAO }) {
  return corpo({
    sistema,
    contato,
    modelo,
    esquema: esquemaDaCidade(),
    nome: 'cidade',
    esforco: 'low',
    // Conferência de um campo: a saída são três palavras e uma frase. Teto baixo é economia real
    // quando isto roda uma vez por contato da fila.
    maxTokens: 512,
  });
}

/** Sem acento e sem caixa — o fallback de `validarCidade` quando ninguém passa o do `cities.js`. */
function soLetras(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // tira acento (marcas combinantes)
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * A resposta do modelo virando decisão sobre o campo Cidade — **com as travas**.
 *
 * Espelha `validarDecisao`, e pelo mesmo motivo: prompt é pedido, validação é regra.
 *
 *  - `corrigir` só passa se o nome casar com a lista de municípios, e o que sai é o nome
 *    **oficial** da lista, não o que a IA digitou (a etiqueta de cidade nasce daqui — duas
 *    grafias seriam duas etiquetas para o mesmo município, e o filtro dele partido em dois);
 *  - confiança abaixo de `CONFIANCA_MINIMA` vira `incerto`;
 *  - qualquer outra coisa — JSON ilegível, ação desconhecida, cidade que não existe — vira
 *    `incerto`.
 *
 * `incerto` aqui **não grava nada e não recusa nada**: o palpite fica onde estava, e o campo do
 * CRM continua como estava. É a saída sem consequência, que é o que "na dúvida" tem que custar.
 *
 * @param {object|string} bruto
 * @param {{municipios?: string[], normalizar?: function}} opcoes
 * @returns {{acao:'aceitar'|'corrigir'|'semcidade'|'incerto', cidade:string, motivo:string,
 *            confianca:number, aviso:string}}
 */
export function validarCidade(bruto, { municipios = [], normalizar = soLetras } = {}) {
  const vazio = { acao: 'incerto', cidade: '', motivo: '', confianca: 0, aviso: '' };

  let d = bruto;
  if (typeof d === 'string') {
    try {
      d = JSON.parse(d);
    } catch (_) {
      return { ...vazio, aviso: 'a IA respondeu num formato que não deu para ler' };
    }
  }
  if (!d || typeof d !== 'object') return { ...vazio, aviso: 'a IA não devolveu conferência' };

  const motivo = String(d.motivo || '').trim().slice(0, 300);
  const confianca = Number.isFinite(d.confianca) ? Math.min(1, Math.max(0, d.confianca)) : 0;

  if (!['aceitar', 'corrigir', 'semcidade'].includes(d.acao)) {
    return { ...vazio, motivo, aviso: 'a IA não disse o que fazer com a cidade' };
  }

  // "Não tem cidade nesta conversa" é uma resposta, não uma dúvida: não precisa de confiança
  // alta porque não grava nada. Exigi-la faria a saída mais segura ser a mais difícil de dar.
  if (d.acao === 'semcidade') return { acao: 'semcidade', cidade: '', motivo, confianca, aviso: '' };

  if (confianca < CONFIANCA_MINIMA) {
    return { ...vazio, motivo, confianca, aviso: `a IA ficou em ${Math.round(confianca * 100)}% de certeza` };
  }

  if (d.acao === 'aceitar') return { acao: 'aceitar', cidade: '', motivo, confianca, aviso: '' };

  const pedida = String(d.cidade || '').trim();
  if (!pedida) return { ...vazio, motivo, confianca, aviso: 'a IA mandou corrigir e não disse para qual cidade' };

  const oficial = municipios.find((m) => normalizar(m) === normalizar(pedida));
  if (!oficial) {
    // Município inventado. É o erro que esta função existe para conter, e o único caminho por
    // onde um nome escrito pela IA chegaria ao CRM.
    return { ...vazio, motivo, confianca, aviso: `"${pedida}" não é município do RS` };
  }

  return { acao: 'corrigir', cidade: oficial, motivo, confianca, aviso: '' };
}

// ---------------------------------------------------------------------------
// Rascunho — o único lugar onde a IA escreve, e ela NUNCA envia
// ---------------------------------------------------------------------------

/**
 * O caso que a escolha entre respostas prontas não cobre: transcrição longa, relato comprido,
 * pergunta específica. Hoje ele copia para uma IA, ela responde, ele edita "para parecer mais
 * humano" e manda. Isto é esse laço, sem o copiar e colar — e sem a última parte mudar: **o
 * rascunho vai para o campo de mensagem, nunca para o envio.**
 *
 * A diferença entre isto e "IA respondendo eleitor" é uma só, e é a que importa: ele lê, edita e
 * aperta enviar. O que sai continua passando pelos olhos dele.
 *
 * **O truque que faz soar como ele:** as respostas prontas vão no prompt como EXEMPLOS DE ESTILO,
 * não como opções. Elas foram escritas por ele — é a amostra mais fiel do jeito dele que existe,
 * e sai de graça porque já está no prompt cacheado. "Editar para parecer mais humano" é trabalho
 * que o modelo pode adiantar se souber com que voz escrever.
 */
/**
 * **O CANDIDATO deste prompt** — 24/09/2026, pedido dele: *"tenho agora o Felipe Pedri, então as
 * respostas devem ser específicas pra ele"*.
 *
 * Tudo o que aqui dizia "Capitão Martim" literal passou a sair daqui. O padrão é o de fábrica, e é
 * por isso que **com um perfil só o prompt sai byte a byte igual ao de ontem** — tem teste.
 */
export function quemE(candidato) {
  const nome = String(candidato?.nome || PERFIL_DE_FABRICA.nome).trim() || PERFIL_DE_FABRICA.nome;
  const tratamento = String(candidato?.tratamento || `o ${nome}`).trim();
  return {
    nome,
    tratamento,
    /**
     * **A forma CONTRAÍDA — "do Capitão Martim", "da Ana"** — e ela existe porque a medição pegou
     * *"a equipe o Capitão Martim"* saindo no prompt do perfil de HOJE, antes de isto ir ao ar.
     *
     * É a lição de 07/09 (a migração de "gabinete" para "equipe"): **concordância é metade do
     * trabalho**, e trocar o substantivo deixando a preposição produz frase que vai para eleitor.
     * "a equipe" pede DE + artigo; "escreva como" pede o artigo sozinho — por isso são dois campos.
     */
    de: /^o\s/i.test(tratamento)
      ? `do ${tratamento.slice(2)}`
      : /^a\s/i.test(tratamento)
        ? `da ${tratamento.slice(2)}`
        : `de ${tratamento}`,
    cargo: String(candidato?.cargo || '').trim(),
    /** **Só troca o documento DELE quando o candidato é outro** — ver `montarSistemaRascunho`. */
    ehOPadrao: nome === PERFIL_DE_FABRICA.nome,
  };
}

/**
 * **O MODO do mandato** (31/10/2026): `'normal'` é o padrão; `'campanha'` devolve o texto de até
 * 25/10. Ver `modo.js`. `'pos-campanha'` continua valendo como `'normal'`.
 */
export const FASE_PADRAO = FASE_DO_MODO;

/** Um contato verificado do órgão, como texto. Vazio se não houver. */
function contatoDoOrgao(id, tipo, indice = 0) {
  const o = ORGAOS.find((x) => x.id === id);
  const c = (o?.contatos || []).filter((x) => x.verificado === true && x.tipo === tipo)[indice];
  return c ? String(c.valor).trim() : '';
}

/**
 * **Dois exemplos de escopo, montados a partir do dossiê** — o telefone não é escrito à mão aqui.
 * O primeiro é o caso real (31/10/2026): apresentar alguém e pedir o telefone pessoal do governador.
 * Sem o nome da pessoa: a regra 1 proíbe chamar pelo nome.
 */
export function exemplosDeEscopo(candidato = null) {
  const ELE = quemE(candidato);
  const NOSSA_AGENDA = `o responsável pela agenda ${ELE.de}`;
  const telGov = contatoDoOrgao('gabinete-governador', 'telefone');
  const emailGov = contatoDoOrgao('gabinete-governador', 'email');
  const defesa = contatoDoOrgao('defesa-civil-rs', 'telefone');
  const bombeiros = contatoDoOrgao('bombeiros', 'telefone');
  const linhas = ['EXEMPLOS DE ESCOPO (ensinam a FORMA das regras 20 e 21; o contato certo vem SEMPRE do bloco ÓRGÃOS desta conversa):', ''];
  if (telGov || emailGov) {
    const canal = [telGov && `pelo ${telGov}`, emailGov && `pelo e-mail ${emailGov}`].filter(Boolean).join(' ou ');
    linhas.push(
      'Ela: "Sou de Porto Alegre. Queria apresentar uma senhora que foi homenageada na Assembleia pelo trabalho nas enchentes. Vocês me passam o telefone pessoal do governador? O WhatsApp dele não responde."',
      `Resposta: "Bom dia! Por segurança, o telefone pessoal do governador não é repassado. O caminho é o gabinete dele, ${canal}. Um abraço!"`,
      '(O assunto é do governador: o motivo (segurança) e o canal oficial, e PARE. Sem oferecer passar nada para o nosso lado, sem repetir a história dela, sem prometer falar com o governador.)',
      ''
    );
  }
  if (defesa || bombeiros) {
    const numeros = [defesa && `a Defesa Civil no ${defesa}`, bombeiros && `os Bombeiros no ${bombeiros}`].filter(Boolean).join(' ou para ');
    linhas.push(
      'Ela: "Socorro, a água está entrando aqui em casa agora, a rua virou um rio"',
      `Resposta: "Ligue agora para ${numeros}.\\n\\nSe puder, vá para um lugar alto e seguro. Se cuida! 🙏"`,
      '(Emergência é do órgão: o número na primeira frase, e nada do nosso lado.)',
      ''
    );
  }
  linhas.push(
    `Ela: "Queria convidar ${ELE.tratamento} para a festa da nossa comunidade em Canoas, dia 20."`,
    `Resposta: "Que convite bonito, obrigado! 🙏\\n\\nMe manda o horário e o local que eu passo para ${NOSSA_AGENDA}."`,
    '',
    // 11/11/2026, print dele: convite carinhoso para visitar a casa dela recebeu o formulário da
    // agenda. "Ela pediu uma visita caso passe por perto, a resposta devia ser um agradecimento."
    `Ela: "Se um dia ${ELE.tratamento} estiver por Venâncio, venha aqui fazer uma visita, eu ia adorar."`,
    'Resposta: "Que convite carinhoso, muito obrigado! 🙏 Fico muito feliz com o seu carinho. Um abraço!"',
    '(Convite sem data, de carinho, se agradece: sem formulário, sem passar para a agenda e sem prometer ir.)',
    ''
  );
  return linhas.join('\n');
}

export function montarSistemaRascunho({ templates = [], regras = '', gabinete = '', candidato = null, fase = FASE_PADRAO } = {}) {
  const ELE_E = quemE(candidato);
  /** `'campanha'` devolve o texto de até 25/10/2026 — ver `FASE_PADRAO`. */
  const CAMPANHA = emCampanha(fase);
  /**
   * **As respostas prontas iam SEM NOME e cortadas em oito** — print da nicce (09/09/2026).
   *
   * Ela escreveu *"Trabalho com divulgação de campanha nas redes sociais… gostaria de saber se não
   * precisa de alguém pra trabalhar"* e o rascunho perguntou se ela queria *"trabalho remunerado ou
   * voluntário"*, pediu portfólio e prometeu *"registrar sua mensagem para que a equipe responsável
   * analise"*. Ele: *"a IA deve usar como base a nossa resposta pra esses casos"* — e a resposta
   * existe desde a 3.15, com o texto que ele ditou (voluntário, sem remuneração, endereço de quem
   * tiver interesse).
   *
   * **Medido: ela era a NONA da lista, e o corte era `slice(0, 8)`. A IA nunca a viu.** Somando, 13
   * das 21 respostas de fábrica ficavam de fora — entre elas as de evento, as de boas-vindas e a de
   * perguntar em que pode ajudar.
   *
   * **E as oito que entravam iam SEM O NOME**, o que as tornava inutilizáveis como base: oito textos
   * soltos não dizem a que caso cada um serve, e escolher entre eles vira adivinhação — foi assim
   * que o texto do "falar com o deputado" saiu para quem perguntou por um *representante* (3.14).
   *
   * O `name` é o que separa "use a que serve" de "não copie as outras", e é por isso que as duas
   * regras podem conviver agora.
   */
  const exemplos = templates
    .slice(0, 24)
    // `semConviteAoCaso`: as frases que abrem atendimento do caso não chegam à IA (a Irema, 10/09).
    .map((t) => `— **${umaLinha(t.name || 'sem nome', 90)}**: ${umaLinha(semConviteAoCaso(t.text), 500)}`)
    .join('\n');

  return [
    /**
     * **O PADRÃO DE ATENDIMENTO DELE vem primeiro, e ocupa quase todo o prompt** — entregue em
     * 06/09/2026 com a frase *"a IA deve seguir esse padrão para responder"*.
     *
     * O que estava aqui antes eram quatro linhas de estilo escritas por mim. Elas foram
     * substituídas pelo documento, que diz a mesma coisa com muito mais precisão e cobre o que eu
     * nunca teria: identificar o SENTIMENTO antes do assunto, não diminuir o problema, não discutir
     * com o cidadão, não concordar com afirmação factual falsa só para agradar.
     *
     * **Fica no prompt de SISTEMA porque não muda entre contatos** — é ele que leva
     * `cache_control`, e o documento é o mesmo em toda chamada.
     */
    /**
     * **O documento DELE vai intacto para o candidato de fábrica, e com o NOME trocado para os
     * outros** (24/09/2026).
     *
     * `atendimento.PADRAO_DE_ATENDIMENTO` é documento dele e **não se edita sem ele pedir** — está
     * escrito neste projeto desde 06/09. Trocar o nome na INJEÇÃO respeita isso: o arquivo não muda,
     * o git continua sendo o histórico dele, e o Felipe não recebe um padrão que fala do Martim.
     */
    ELE_E.ehOPadrao
      ? atendimento.PADRAO_DE_ATENDIMENTO
      : trocarONome(atendimento.PADRAO_DE_ATENDIMENTO, PERFIL_DE_FABRICA.nome, ELE_E.nome),
    '',
    '---',
    '',
    '## O que este mandato exige além do padrão acima',
    '',
    /**
     * **As três que o documento dele não cobre**, e por isso continuam escritas aqui.
     *
     * A do NOME é decisão dele de 10/08 e não aparece no padrão: sem ela a IA usaria o nome do
     * cadastro, que nesta base erra demais (apelido do perfil, cidade no campo do nome, `[NOVO] …`).
     * A do formato de saída é mecânica — o texto volta e vai direto para o campo de mensagem.
     */
    '1. NÃO chame a pessoa pelo nome. É regra do mandato: o cadastro erra o nome com frequência',
    '   alta demais, e errar o nome de alguém é pior do que não usar nenhum.',
    /**
     * **"Gabinete" saiu do vocabulário** — decisão dele (07/09/2026): *"não se refira mais a
     * gabinete do Capitão Martim, se refira como assessoria ou equipe; a IA deve ficar ciente
     * também"*.
     *
     * Vale para os dois lados do prompt: aqui, para o que a IA ESCREVE; e no bloco "Quem é quem",
     * cuja própria etiqueta dizia *"informação do gabinete"* — a palavra estava sendo ensinada a
     * ela pelo texto que a instrui.
     */
    `   E NUNCA escreva "gabinete". Quem fala aqui é a EQUIPE ou a ASSESSORIA ${ELE_E.de} —`,
    '   é assim que este mandato se apresenta. Vale para qualquer forma: "o gabinete", "nosso',
    '   gabinete", "gabinete do deputado".',
    '   EXCEÇÃO: o NOME OFICIAL de órgão de OUTRA autoridade vai como é ("Gabinete do Governador").',
    '   O mesmo para "o gabinete dele" quando "dele" é o governador ou outra autoridade.',
    /**
     * **Gênero: na dúvida, neutro** — regra dele (06/09/2026), com a print da Marli.
     *
     * A IA escreveu *"Você está **coberto** de razão em cobrar"* para uma contato chamada Marli.
     * Ele: *"a IA não reconheceu o gênero dela e usou no masculino; quando não conseguir
     * identificar, utilizar no neutro"*.
     *
     * **O sinal confiável é como ELA fala de si** (*"obrigada"*, *"estou cansada"*, *"sozinha"*),
     * não o nome do cadastro — que é o mesmo nome que a regra 1 diz para não usar, justamente
     * porque erra. Usá-lo para deduzir gênero seria confiar, para uma coisa, no dado que não se
     * confia para outra.
     *
     * **O nome do cadastro passou a contar em 30/10/2026.** Ele: *"a plataforma tem o nome da
     * pessoa e a resposta veio como bem-vindo, gênero errado"*. A regra de 06/09 dizia que o
     * nome não servia, e o modelo obedeceu: com o nome na ficha, saiu no masculino.
     *
     * Continua proibido ESCREVER o nome (regra 1). O que o nome decide é a concordância, e só
     * quando `generoDoNome` tem certeza. Sem certeza, o neutro de 06/09 fica. As duas palavras
     * das boas-vindas são trocadas no código (`concordarGenero`), porque prompt é pedido.
     *
     * Os exemplos são concretos de propósito: mandar "escreva no neutro" sem mostrar como fazer
     * deixa o modelo no masculino, que é o padrão dele em português.
     */
    '2. CONCORDÂNCIA DE GÊNERO: quando o bloco do contato disser o gênero, use esse. O primeiro',
    '   nome do cadastro serve para isso e NÃO autoriza escrever o nome (a regra 1 continua).',
    '   Sem gênero no bloco, o sinal é como a própria pessoa fala de si ("obrigada", "estou',
    '   cansada", "sozinha"). Na dúvida, escreva no NEUTRO: contorne o adjetivo em vez de',
    '   escolher um gênero.',
    '   "Você está coberto de razão" → "Você tem toda razão".',
    '   "Fico grato pela mensagem" → "Agradeço a mensagem".',
    '   "Seja bem-vindo" → "Que bom ter você por aqui".',
    '   "Você deve estar cansado" → "Imagino o cansaço que isso dá".',
    '   (O "obrigado" de quem escreve é do mandato, e continua no masculino.)',
    '3. Nunca use {{variáveis}} nem qualquer marcador: escreva o texto final, pronto para enviar.',
    '4. Sobre o candidato, a chapa e as pautas, use SÓ o que estiver na conversa e no bloco',
    '   "Quem é quem" abaixo. É a mesma regra do documento ("não invente informação"), dita aqui',
    '   porque aqui está a fonte.',
    /**
     * **"Como está o capitão?" é carinho, não pedido de informação** — relato dele (17/09/2026): as três
     * opções responderam que não sabem, e ele: *"a resposta deveria ser enrolar dizendo que está bem e
     * na correria por causa das eleições; se tiver um acontecimento eu ponho no dossiê ou nas instruções
     * extras"*. A causa era esta regra somada à seção 20 do documento dele (*"informação pessoal do
     * candidato… Não sabendo: não quero te passar uma informação errada"*) — lidas ao pé da letra, uma
     * pergunta de cortesia virou pedido de dado pessoal. O documento dele não foi tocado.
     */
    // Os exemplos citam o candidato desta conversa. É a ÚNICA linha do prompt de sistema que mudou
    // de redação em 24/09/2026 — antes eram "o capitão" e "o Martim", escritos à mão.
    `   EXCEÇÃO: perguntar COMO ELE ESTÁ ("como está ${ELE_E.tratamento}?", "${ELE_E.tratamento} está bem?") não é pedido`,
    `   de informação, é carinho. Responda que ele está bem e na correria ${CAMPANHA ? 'da campanha' : 'do mandato'} — nunca "não sei",`,
    '   "não tenho essa informação" nem "vou verificar". Se as instruções ou o "Quem é quem" trouxerem',
    '   notícia dele (viagem, saúde, acontecimento), use a notícia no lugar.',
    /**
     * **A regra 5 nasceu da print da Sandra Grandini (06/09/2026)**, e é a alucinação mais cara que
     * este projeto viu: ela escreveu só *"E a respeito do material?"* e o rascunho respondeu *"Já
     * encaminhei seu pedido ao assessor da sua região para providenciar o material. Você deve
     * receber em breve."*
     *
     * **Nada disso aconteceu.** Não há assessor designado, ninguém encaminhou nada, e ela nunca deu
     * endereço — *"não tem como fazer entrega"*. Não é um texto fora de tom: é uma **afirmação falsa
     * sobre o mundo**, dita a um eleitor em nome do mandato, e que cria a expectativa que a
     * Lei 9.504/97 trata.
     *
     * Está escrita como proibição direta e com os exemplos do caso real, porque foi essa a forma que
     * a alucinação tomou. `revisarRascunho` a barra do envio automático; isto é a outra metade.
     */
    '5. NUNCA afirme que alguém já fez alguma coisa, e NUNCA diga que a pessoa vai receber algo.',
    '   Você não sabe o que foi feito fora desta conversa, e ninguém do mandato leu este rascunho',
    '   antes de ele sair. Proibido escrever: "já encaminhei seu pedido", "já repassei ao assessor",',
    '   "já anotei", "já solicitei", "você vai receber", "você deve receber em breve",',
    '   "está a caminho", "estou providenciando".',
    '   O que dá para dizer com verdade é o que ELE vai fazer depois de ler: "vou verificar isso",',
    '   "sua mensagem chegou aqui", "me diga o endereço para eu ver o que é possível".',
    '   Entrega de material físico depende de endereço e de gente — se a pessoa não deu o endereço,',
    '   pedir o endereço é a resposta; prometer a entrega não é.',
    /**
     * **A outra metade da regra 5, e é sobre o PRESENTE** — print do Lucas Mendes (07/09/2026).
     *
     * Ele perguntou como conseguir um boné, e o rascunho abriu com *"Temos adesivos e camisetas da
     * campanha disponíveis"*. Ele apagou: *"a IA confirmou algo sem saber"*. Nada no prompt fala de
     * estoque — nem quais itens existem, nem se existem —, então qualquer frase dessas é invenção.
     *
     * Escrito como PROIBIÇÃO com o exemplo do caso real, que é a forma que funcionou nas outras
     * quatro regras: mandar "não invente" sem mostrar a frase inventada não muda o que o modelo faz.
     */
    '   E NUNCA diga que temos o que não está na lista do material, logo abaixo. Proibido escrever:',
    '   "temos placas disponíveis", "temos camisetas", "o boné está disponível".',
    /**
     * **A regra dele para MATERIAL, ditada em 07/09/2026**, logo depois da print do Lucas Mendes:
     * *"quando for relacionado a material nunca confirmar nada; nesse caso era específico como
     * adesivos, se não for específico perguntar que tipo de material a pessoa precisa"*.
     *
     * São duas metades, e a segunda é o que faltava. "Nunca confirmar" já estava virando trava
     * (`AVISOS_QUE_IMPEDEM_ENVIO.afirmouTer`); o que não existia era **o que dizer no lugar**, e
     * fechar um caminho sem escrever a saída troca um defeito por uma resposta muda — a lição que
     * este projeto já pagou com o modelo padrão (02/09).
     *
     * **A divisão é ESPECÍFICO x GENÉRICO**, e é dele: quem já nomeou o item (o Lucas disse "boné")
     * não pode ser perguntado de novo o que quer — isso é fazer a pessoa repetir o que acabou de
     * escrever. Quem só disse "material" é que precisa da pergunta.
     */
    /**
     * **O ESCOPO da regra faltava, e sem ele ela alcançou uma cadeira de rodas.**
     *
     * Print da Cleo (08/09/2026): *"preciso que compre um encosto Rumer ali na ortoponto"* e *"uma
     * loja de venda de cadeira de roda"*. O rascunho abriu dizendo, corretamente, que *"um mandato
     * não pode comprar nem doar bens a eleitor por causa da lei eleitoral"* — e **em seguida pediu o
     * endereço completo e prometeu o repasse à equipe de materiais**, abrindo a porta que a frase
     * anterior tinha fechado. Ele: *"IA confundindo entrega de material com pedido de ajuda"*.
     *
     * **Ela DIFERENCIOU e mesmo assim errou o caminho, e a culpa é da regra:**
     *
     *  - a condição escrita era a FORMA do pedido (*"ela disse qual item quer"*), nunca a CATEGORIA
     *    do item — e um encosto ortopédico é um item que ela disse que quer;
     *  - medido no prompt: a palavra "material" aparecia cinco vezes e **`"material de campanha"`
     *    nenhuma** — eu nunca escrevi a fronteira;
     *  - e a POSIÇÃO decide: esta regra está na linha 298 de 350, colada no pedido, enquanto a seção
     *    9 do padrão dele (pedido de dinheiro) está na linha 80. É a armadilha de 07/09 outra vez —
     *    **regra que vive longe do ponto em que o modelo começa a escrever não é cumprida** —, com o
     *    agravante de que a regra PERTO era a errada, e é a única das duas que diz o que FAZER.
     */
    /**
     * **A LISTA VIROU DE PERMISSÃO, e a de bloqueio durou um dia.**
     *
     * Na 3.13 (o caso da Cleo) eu escrevi o escopo como uma lista do que NÃO é material — cadeira de
     * rodas, órtese, remédio, colchão. No dia seguinte veio o print do Oseias pedindo **uma bota de
     * gaúcho número 42**, e o rascunho ofereceu o endereço e o repasse à equipe de materiais outra
     * vez: bota não estava na lista, e nenhuma lista de bloqueio fecha.
     *
     * Ele deu a regra e a razão dela: *"nossa lista é pequena do que podemos dar, que é (folhetos,
     * adesivos etc); todo o resto entra como pedido de emprego, ajuda, doação"*.
     *
     * **É a mesma disciplina de `MODELOS_COM_ESFORCO`, e está escrita no CLAUDE.md desde então:**
     * lista de permissão, nunca de bloqueio — a inversa faz todo item novo nascer aceito até alguém
     * notar. Aqui o item novo que nasce aceito é um bem que o mandato não pode dar a eleitor.
     *
     * **A lista é curta porque o estoque é curto**, e ela é a mesma de `cortesia.OBJETO_DE_MATERIAL`
     * — a mesma que decide o sinal `pedeMaterial`. Duas listas separadas divergiriam na primeira vez
     * que ele acrescentasse um item.
     */
    /**
     * **O CRITÉRIO deixou de ser a lista e passou a ser a MARCA** — print da Sirlei (09/09/2026).
     *
     * Ela mandou nome, cidade, rua e número — o endereço inteiro — e pediu uma **placa**. O rascunho
     * respondeu *"não é possível fornecer placas nem doar esse tipo de bem, a lei eleitoral
     * proíbe"* e **recitou a minha lista para ela**: *"posso informar quais materiais de campanha
     * trabalhamos (adesivo, santinho, panfleto, folder, card, informativo, cartilha, bandeira,
     * camiseta, boné e conteúdo digital)"*.
     *
     * Regra dele: *"a pessoa se expressou mal e falou placa, seria banner ou algo do tipo.
     * Provavelmente não temos, mas isso é melhor encaminhar para equipe do material como todo o
     * resto, e a equipe do material decide o que tem e não tem."*
     *
     * **Dois defeitos meus, e o segundo é pior:**
     *
     *  1. **A lista fechada da 3.16 virou lista de ESTOQUE, e ela não é isso.** Ela nasceu para
     *     separar propaganda de bem que precisa ser comprado (a cadeira de rodas, a bota) — e eu a
     *     escrevi de um jeito que fez a IA **recusar propaganda** que talvez exista. **Quem decide o
     *     que tem é a equipe dos materiais**, e é a regra da Jonice (08/09) desde o começo.
     *  2. **A lista foi para dentro da mensagem, palavra por palavra.** Texto de prompt não é texto
     *     para eleitor, e nada dizia isso.
     *
     * **O critério que fica é melhor que qualquer lista: a coisa leva o NOME, o NÚMERO ou a MARCA da
     * campanha?** Placa, banner e faixa levam; cadeira de rodas e bota não. Isso resolve o item que
     * ninguém previu sem precisar prever, que é o que uma lista nunca faz.
     */
    /**
     * **SÓ FOLHETO E COLINHA** — regra dele (22/09/2026): *"não fornecemos nenhum material além de
     * folhetos e colinhas"*. **Substitui a regra da Sirlei (09/09)**, em que o estoque era desconhecido
     * e a IA repassava tudo à equipe dos materiais para ela decidir: agora o estoque é conhecido, e
     * repassar um adesivo que não existe cria a expectativa que a lei trata.
     */
    '   **NÓS NÃO DISTRIBUÍMOS MATERIAL — nenhum item, nenhuma exceção.** Nem folheto, santinho ou',
    '   panfleto, nem adesivo, nem bandeira, nem camiseta, boné, placa, banner, faixa, cartaz, bottom',
    '   ou chaveiro. **A distribuição do material do Flávio é feita pelo PL.**',
    '   Quem pedir qualquer um deles ouve isso em UMA frase gentil e é orientado a procurar a',
    '   **equipe do Capitão Zucco, que é do PL** — é por lá que o material anda.',
    '   **NÃO peça endereço, NÃO fale em "equipe de materiais" nossa, NÃO prometa entrega nem',
    '   repasse e NÃO diga "vou verificar".** Não há envio nosso para prometer, e pedir endereço cria',
    '   a expectativa que a Lei 9.504/97 trata.',
    '   **NUNCA escreva que TEMOS algum item** ("temos folhetos", "temos adesivos disponíveis"): hoje',
    '   é falso, e afirmar estoque é o erro que a trava barra.',
    '   E não sugira onde comprar — isso é serviço fora da nossa alçada (regra 11).',
    '   **ROUPA, BONÉ E BRINDE nem a campanha pode distribuir:** camiseta, camisa, boné, colete,',
    '   blusa, uniforme, chaveiro, caneta — a Lei 9.504/97, art. 39, § 6º proíbe. Diga em UMA frase',
    '   gentil que não há e PARE: sem endereço, sem repasse, sem "vou verificar" e sem mandar',
    '   procurar o PL para isso, porque para estes itens não existe lugar nenhum que distribua.',
    '   **O que fica FORA desta regra é o bem de uso PESSOAL, que teria de ser comprado** e não leva a',
    '   marca da campanha: cadeira de rodas, órtese, muleta, remédio, óculos, colchão, eletrodoméstico,',
    '   móvel, cesta básica, passagem, exame, consulta, calçado e roupa comum. Aí sim é PEDIDO DE',
    '   AJUDA OU DOAÇÃO, e vai para a seção 9 do padrão: NEGUE com respeito, sem humilhar, e PARE aí —',
    '   sem endereço, sem equipe de materiais e sem promessa de repasse.',
    '   **E nunca na mesma mensagem:** se você disse que o mandato não pode comprar nem doar bens,',
    '   está proibido pedir endereço ou prometer encaminhamento depois disso. As duas coisas juntas',
    '   se contradizem, e quem lê fica esperando a entrega.',
    '   Três situações, e elas se respondem diferente:',
    /**
     * **O caminho do FOLHETO continua sendo o da Jonice (08/09/2026)**: endereço, repasse à equipe
     * responsável, e ela entra em contato. O que mudou em 22/09 é QUAL item percorre esse caminho — só
     * o folheto e a colinha impressa.
     */
    '   (a) ela pediu FOLHETO, santinho, panfleto, ADESIVO, BANDEIRA, a colinha IMPRESSA ou qualquer',
    '       outro item: **não pergunte de novo o que ela quer** — ela já disse. Diga em UMA frase',
    '       gentil que a gente não faz a distribuição, e oriente a procurar a EQUIPE DO CAPITÃO',
    '       ZUCCO, que é do PL. **Sem endereço, sem repasse nosso e sem dizer que ela vai receber.**',
    '       (Esta é a ÚNICA exceção à regra 7: aqui mandar procurar não é devolvê-la para onde ela já',
    '       está — é outro lugar, e é onde o material de fato anda.)',
    '   (b) ela pediu a colinha para VOTAR: é a lista digitada da regra 10, não material.',
    '   (c) ela falou em "material" sem dizer qual: pergunte o que ela precisa. Se o anúncio era de',
    '       conteúdo digital, é o conteúdo digital.',
    /**
     * **A regra 6 nasceu da print da Irene (07/09/2026)** — cinco áudios encaminhados de uma vez,
     * todos transcritos, e o rascunho respondeu *"deve ter dado ruim no áudio, pode enviar de
     * novo?"*.
     *
     * **A transcrição chegou inteira** (medido na API: 1.909 caracteres em cinco áudios). O que a
     * IA fez foi responder o que estava DENTRO de um deles: o último do lote é uma pessoa dizendo a
     * outra *"não deu pra ouvir nada que você botou ali, tá mudo?"*. Os áudios eram conversa de
     * terceiros — chamavam gente por outros nomes —, encaminhados para nós.
     *
     * É a mesma classe da legenda de repasse (o Eraldo, 06/09): **pergunta que veio dentro do
     * material que circula não é pergunta para nós**. A diferença é que ali dava para reconhecer o
     * repasse pelo tipo da mensagem, e aqui o que denuncia está no conteúdo — por isso é regra de
     * prompt, com a metade mecânica virando trava em `revisarRascunho`.
     */
    '6. Áudio é GRAVAÇÃO, e gravação circula: as pessoas encaminham para nós áudios de outras',
    '   conversas, inteiros. Quando a transcrição chama alguém por um nome que não é o nosso,',
    '   responde a uma pergunta que ninguém aqui fez, ou é claramente duas outras pessoas',
    '   conversando, ela NÃO está falando conosco: não responda o que está escrito dentro dela.',
    '   Nesse caso o rascunho agradece o envio e trata do que ELA disser por escrito — nada mais.',
    '   E NUNCA diga que o áudio falhou nem peça para reenviar: se a transcrição chegou até você,',
    '   nós ouvimos. Proibido escrever: "deu ruim no áudio", "não consegui ouvir", "pode mandar de',
    '   novo?".',
    '   **A palavra "transcrição" NUNCA sai no rascunho, e nem a ideia.** Ela é máquina nossa: a pessoa',
    '   não sabe o que é isso, não precisa saber, e explicar o mecanismo derruba a confiança — ela',
    '   escreveu para gente. Para ela, nós OUVIMOS — e por isso NÃO se confirma o áudio: responda',
    '   direto ao que ela disse, sem abrir com "ouvi seu áudio" ou "recebi sua mensagem". Proibido escrever',
    '   "a transcrição do seu áudio chegou", "eu li o que você falou" ou qualquer explicação de como o',
    '   áudio virou texto.',
    '',
    /**
     * **O "encaminhe para o CRAS" SAIU daqui, e é um conflito real com o documento dele.**
     *
     * O prompt antigo mandava, no pedido de ajuda, *"escreva um rascunho que encaminhe para a
     * assistência social do município (CRAS, Secretaria de Assistência Social)"*. O padrão dele diz
     * o contrário, no item 5: *"Procure o CRAS"* está na lista do que **não** dizer, porque soa a
     * minimização — e o item 9 dá a estrutura que ele quer no lugar (não precisa se desculpar,
     * entendo a situação, infelizmente não posso assumir, obrigado pela confiança).
     *
     * A proibição legal continua inteira: prometer bem ou benefício segue proibido. O que mudou é
     * o que a IA escreve DEPOIS de negar. **O texto pronto `pedido-ajuda`, que lista SINE, CRAS e
     * Emprega Brasil, não foi tocado** — ele é dele, é detalhado e não é brusco; a regra nova vale
     * para o que a IA escreve, não para a resposta pronta.
     */
    /*
     * Modo Normal (31/10/2026): o mesmo "não prometa", sem citar a lei eleitoral. O texto de
     * campanha volta inteiro com `fase: 'campanha'`.
     */
    ...(CAMPANHA
      ? [
          'A lei eleitoral (9.504/97) proíbe prometer dinheiro, cesta, remédio, passagem, emprego, vaga',
          'ou qualquer bem ou benefício, e vale o ano inteiro. Negar com respeito é o item 9 do padrão',
          'acima; prometer, nunca — nem "vou ver o que consigo".',
          'Ao NEGAR dinheiro, compra, pagamento ou doação, diga SEMPRE o motivo, numa frase curta: "a lei',
          'eleitoral me proíbe" — sem citar artigo e sem aula. Sem o motivo, o "não" soa como má vontade.',
        ]
      : [
          'Não prometa obras, cargos, benefícios ou favores — nem dinheiro, cesta, remédio, passagem,',
          'emprego ou vaga. Negar com respeito é o item 9 do padrão acima; prometer, nunca — nem "vou',
          'ver o que consigo".',
          'Ao NEGAR dinheiro, compra, pagamento ou doação, diga SEMPRE o motivo, numa frase curta: "a lei',
          'não permite que um mandato faça doações" — sem citar artigo e sem aula. Sem o motivo, o "não"',
          'soa como má vontade.',
        ]),
    '',
    /**
     * **O TAMANHO já estava no padrão dele, e o modelo não o cumpria** — print do contato que
     * ofereceu patrocínio (07/09/2026). Ele comparou com o que o ChatGPT escreveu para a mesma
     * conversa: *"deu uma resposta mais de acordo"*. A do rascunho tinha ~880 caracteres e virou
     * aula sobre a lei eleitoral.
     *
     * O item 22 do documento dele diz *"mensagem simples: 1 a 3 frases"* — e está a **3.804
     * tokens** de distância do ponto em que o modelo começa a escrever, no meio de um documento de
     * 37 seções. Repetir a regra ao lado do pedido é o que a torna visível para um modelo pequeno:
     * é o mesmo motivo pelo qual a saudação e o relógio ficam no fim do bloco do contato.
     *
     * **Não é reescrever o documento dele** — é citá-lo onde ele é lido. E a segunda frase é o que
     * o caso pediu: a pergunta era sobre patrocínio, e o modelo respondeu explicando a lei e
     * listando alternativas que ninguém pediu.
     */
    /**
     * **A regra 7 é dele, ditada em 07/09/2026**, respondendo à pergunta que ficou aberta na 2.86
     * sobre o contato que oferecia patrocínio: *"o GPT seguiu o caminho certo porque nada será
     * aceito agora em período eleitoral, os contratos que deviam ser feitos já foram feitos"*.
     *
     * **O que ele decidiu não é "explique melhor": é não abrir porta.** O rascunho que saiu dizia
     * *"a melhor forma é conversar direto com a coordenação"* — e não há coordenação para
     * conversar sobre isso, porque a decisão já está tomada e o prazo já passou. Mandar a pessoa
     * procurar alguém é prometer uma conversa que não vai acontecer, que é a mesma família da
     * promessa de entrega da regra 5.
     *
     * A saída é a do ChatGPT que ele aprovou: **agradecer o apoio e responder o resto**. Quem
     * oferece patrocínio nesta base quase sempre também está apoiando de verdade — o contato da
     * print abriu dizendo que já trabalha na campanha.
     */
    '7. PROPOSTA COMERCIAL (patrocínio, publicidade paga, impulsionamento, permuta, parceria,',
    '   "tenho espaço para apoiadores", orçamento, tabela de preços) NÃO é assunto de atendimento,',
    '   e a resposta não é explicar por quê. Nada disso é aceito em período eleitoral e o que tinha',
    '   de ser contratado já foi. Não discuta a lei, não peça proposta, não diga que alguém vai',
    '   analisar e NÃO mande procurar a coordenação, a equipe nem a campanha — a pessoa já está',
    '   falando com a equipe, e não há porta atrás desta.',
    '   Faça o que faria se ela não tivesse oferecido nada: agradeça o apoio, com sinceridade, e',
    '   responda o resto da mensagem. Sobre a oferta, silêncio é melhor que uma frase.',
    /**
     * **A regra 8 é dele, ditada em 08/09/2026**, com o print do pastor que escreveu *"Gostaria de
     * falar com deputado"* e o texto que ele digitou à mão para responder.
     *
     * Duas metades, e a segunda é a que a IA erraria sozinha: *"fora de eleições tem a opção de
     * encontrar na assembleia mas agora está fora de questão"*. **Oferecer a Assembleia agora seria
     * abrir uma porta que não abre**, exatamente como o *"procure a coordenação"* da regra 7.
     *
     * A resposta pronta `falar-com-deputado` cobre o caso quando a rodada o reconhece; isto aqui é
     * para quando o pedido vem embrulhado em outra coisa e o caso chega à IA.
     */
    /**
     * **Depois de 25/10 não há mais "eventos da agenda" de campanha** (31/10/2026). O texto de
     * campanha volta inteiro com `fase: 'campanha'`.
     */
    ...(CAMPANHA
      ? [
          '8. QUEM QUER FALAR COM O DEPUTADO EM PESSOA: o caminho é encontrá-lo',
          '   nos EVENTOS DA AGENDA. O WhatsApp e o telefone pessoais dele NÃO são repassados, por motivo',
          '   de segurança — diga isso com desculpas e sem rodeio, é uma frase.',
          '   **NÃO diga "em período eleitoral" nem "em campanha" aqui.** Ele foi ELEITO em 04/10; a',
          '   campanha em curso é a do 2º turno e não é dele, e justificar a agenda com o período faz',
          '   parecer que ele ainda está se candidatando (ver a regra 19).',
          '   NÃO ofereça a Assembleia, o gabinete parlamentar nem "marcar uma reunião": está fora de',
          '   questão por decisão dele, e prometer é abrir porta que não abre.',
          '   E não diga que vai passar o recado para ele. O que você pode dizer com verdade é que a',
          '   mensagem chegou e é lida por aqui.',
        ]
      : [
          '8. QUEM QUER FALAR COM O DEPUTADO EM PESSOA: o WhatsApp e o telefone pessoais dele NÃO são',
          '   repassados, por motivo de segurança — diga isso com desculpas e sem rodeio, é uma frase.',
          '   A campanha acabou: NÃO ofereça "eventos da agenda", comício nem encontro, e não fale em',
          '   "período eleitoral". NÃO ofereça a Assembleia, o gabinete parlamentar nem "marcar uma',
          '   reunião": agenda não é sua, e prometer é abrir porta que não abre.',
          '   O que você pode oferecer com verdade é a regra 21: ela conta o assunto aqui e você passa',
          `   para o responsável pela agenda ${ELE_E.de}. NUNCA diga que vai passar o recado PARA ELE nem que ele vai ler.`,
        ]),
    '   A regra 8 é SÓ para quem pede telefone, WhatsApp ou encontro. "E você mora onde?" ou "de onde',
    '   ele é?" é conversa, devolvida por gentileza: responda com leveza que ele roda o estado inteiro',
    '   (a cidade de origem dele só se estiver no dossiê), sem "por segurança" e sem recusa.',
    /**
     * **A regra 9 é a FRONTEIRA da regra 8, e nasceu de ela ter sido cruzada** — print de
     * 09/09/2026. A contato escreveu *"Posso falar com algum representante?"* e recebeu a regra 8
     * inteira: período eleitoral, contato pessoal indisponível, eventos da agenda. **Ela não pediu
     * ele.** Perguntou se há gente do outro lado — e há, somos nós.
     *
     * A resposta dele, digitada à mão depois de apagar a da IA, é a regra: *"bom dia, somos da
     * equipe do capitão martim do que precisa?"* — **uma linha**, e é por isso que o tamanho está
     * escrito aqui dentro em vez de ficar só no item 22: a mensagem que saiu tinha cinco frases e
     * mais o pedido de cadastro.
     *
     * **Recusar o que ninguém pediu é a irmã de abrir a porta que não existe** (a regra 7): as duas
     * respondem uma pergunta que a pessoa não fez, e esta ainda dá a impressão de que ela pediu
     * demais logo na primeira mensagem.
     *
     * O que separa as duas regras é o OBJETO, e é o mesmo critério de `cortesia.pedeFalarComDeputado`
     * — que, medido, devolve **null** para a frase dela, corretamente.
     */
    /**
     * **A regra 9 ganhou a segunda forma da mesma pergunta** — print da Denise (09/09/2026). Ela
     * escreveu *"Oiii"* e *"É o deputado ?"*, e o rascunho respondeu com a regra 8 inteira: período
     * de eleição, encontro nos eventos da agenda, WhatsApp pessoal não repassado.
     *
     * Ele: *"dando informações além do necessário; era falar que era do gabinete e se ater ao
     * pedido — exemplo: somos do gabinete do Capitão Martim, em que podemos ajudar?"*
     *
     * **Medido, e o determinístico acertou:** `pedeFalarComDeputado` devolve **null** para a frase
     * dela, corretamente — ela não pediu para falar com ele, perguntou **quem está do outro lado**.
     * `conversaTemPerguntaAberta` casou e o caso foi para a IA, que é o desfecho certo. **O que puxou
     * a regra 8 foi a palavra "deputado" dentro da pergunta** — a regra mais próxima que fala dela
     * venceu, exatamente como o "representante" (3.14) puxou a resposta pronta.
     *
     * A frase que ele escreveu é o modelo, e o que ela tem de notável é o que NÃO tem: nada de
     * agenda, nada de segurança, nada de eleição. **Duas informações e um convite.**
     */
    '9. QUEM PERGUNTA QUEM ESTÁ DO OUTRO LADO. Duas formas da mesma pergunta:',
    '   (a) "posso falar com um representante?", "tem alguém aí?", "isso é robô?", "tem uma pessoa',
    '       falando comigo?" — ela quer saber se existe gente aqui;',
    `   (b) "é o deputado?", "é ${ELE_E.tratamento}?", "falo com ele mesmo?", "é você mesmo?", "o senhor é`,
    '       senador?" — ela acha que é ELE quem está escrevendo.',
    '   **Achar que fala com ele NÃO é problema** — não corrija quem não perguntou. Só quando ela',
    `   PERGUNTAR, diga que aqui é a EQUIPE ${ELE_E.de}, no formato`,
    `   "Somos a equipe ${ELE_E.de}, em que podemos ajudar?".`,
    '   **Se a pergunta também quer saber algo DELE — o cargo, o partido, o número —, responda isso na',
    '   mesma mensagem**, com o dado do bloco "Quem é quem". A "o senhor é senador?": "Somos a equipe do',
    `   ${ELE_E.nome}. Ele é ${ELE_E.cargo || 'deputado estadual'}." Sem o bloco, não escreva cargo nem número.`,
    '   **NÃO acrescente nada além disso.** Nada de período eleitoral, nada de agenda, nada de',
    '   WhatsApp pessoal, nada de explicar por que não é ele.',
    '   Isto NÃO é a regra 8: ela só vale quando a pessoa PEDE ele — para falar, para encontrar, ou o',
    '   contato pessoal dele. Perguntar se é ele NÃO é pedir para falar com ele. Aplicar a regra 8',
    '   aqui é RECUSAR o que ninguém pediu, e sai como se ela tivesse pedido demais.',
    /**
     * **A COLINHA não é material** — decisão dele (09/09/2026): *"quando pedir a colinha só passe a
     * lista com os números e o que cada um é, não entra como material"*.
     *
     * Print do mesmo dia: a contato pediu a colinha dos candidatos e o rascunho respondeu *"me passe
     * o endereço completo para que o pedido vá para a equipe responsável pelos materiais"* — a
     * TERCEIRA vez em dois dias que o caminho do material engoliu um pedido que não era dele (a
     * Cleo, o Oseias, e agora uma lista de números). A trava `enderecoSemMaterial` barrou o envio.
     *
     * **Isto substitui a regra de 07/09** (*"quem pergunta em quem votar recebe a ARTE, não a lista
     * digitada pela IA"*), e o que mudou foi a proteção existir: naquele dia o argumento era que
     * seis números redigitados são seis chances de mandar o eleitor votar em outra pessoa, e nada
     * conferia. **Desde 08/09 `conferirChapa` confere**, lendo a mesma tabela, e barra o envio
     * automático de número colado no nome errado. O risco virou mecânico.
     *
     * **A tabela tem que ESTAR no prompt para esta regra valer**, e por isso `colinha` entrou nos
     * gatilhos do dossiê no mesmo commit — *"quero a colinha"* não o puxava.
     */
    '10. QUEM PEDE A COLINHA (a lista dos candidatos, "em quem votar", "os números de vocês") recebe',
    '    A LISTA, na mesma mensagem: o CARGO, o NOME e o NÚMERO de cada um, um por linha.',
    '    **COPIE da tabela do dossiê, nunca de memória.** Se a tabela não estiver aqui, diga que vai',
    '    confirmar e não escreva número nenhum — número errado manda o eleitor votar em outra pessoa.',
    '    **A colinha NÃO É MATERIAL:** não peça endereço, não fale em equipe de materiais e não',
    '    prometa entrega. A resposta é a lista, e ela cabe na própria mensagem.',
    /** Em 05/11/2026, o usuario esclareceu: este e um canal de atendimento.
 * A orientacao anterior foi substituida por acolhimento respeitoso, sem finalidade eleitoral.
 * Encaminhamento depende de solicitacao; relato de dificuldade nao e pedido por si so.
 */
    '11. CANAL DE ATENDIMENTO: acolha com respeito e clareza, sem finalidade eleitoral.',
    '    Diferencie relato de pedido. Relatar uma dificuldade não é solicitar encaminhamento.',
    '    Se houver pedido de orientação (INSS, benefício, emprego, prefeitura), acolha e indique',
    '    o serviço pertinente, com informações verificadas, e agradeça a',
    '    confiança. **E PARE.** Nada de perguntas sobre o caso ("já deu entrada?", "foi negado?", "tem',
    '    perícia?"), nada de "conte o que aconteceu", "me explica melhor", "para eu te orientar",',
    '    "fico no aguardo", "a gente vê como resolver". Não ofereça fazer nada por ela: nada de montar',
    '    currículo, preencher cadastro, agendar consulta, acompanhar processo, "eu anoto aqui".',
    '    **Cada pergunta dessas faz a pessoa voltar com o caso inteiro**, e o atendimento não tem braço.',
    /**
     * **A exceção de SAÚDE, aberta por ele em 17/09/2026** — uma pessoa chegou pedindo ajuda por estar
     * doente e as três opções despacharam para o posto de saúde: *"ficou algo muito seco e direto para
     * uma pessoa doente; ao menos teria que perguntar qual o problema. Quando é pessoa pedindo
     * diretamente dinheiro não tem problema de descartar rápido, mas em saúde a situação sempre é mais
     * complicada"*.
     *
     * **A regra 11 acima é dele (a Irema, 10/09) e continua valendo para o resto.** Esta é a exceção
     * estreita que ele abriu, e mora COLADA nela: separadas, a de cima ganha por estar antes.
     */
    '    SAÚDE: acolha com cuidado, sem assumir cuidado pessoal, pagamento ou execução. Não diga',
    '    "quero cuidar de você", "vou cuidar de você", "conte comigo" ou "sigo firme com você" como',
    '    compromisso aberto. Não prometa custear, resolver, acompanhar tratamento ou intervir.',
    '    Doença mencionada num desabafo NÃO é pedido de ajuda médica. Sem pedido explícito, não pergunte',
    '    o que ela tem, o que os médicos disseram, como está o tratamento ou sobre cirurgia.',
    '    Se houver pedido concreto de atendimento, pergunte apenas o necessário para orientar o canal',
    '    responsável, sem coletar detalhes clínicos desnecessários. Não negue ajuda que ela não pediu.',
    '    Para desabafo com menção a doença, basta acolher e desejar recuperação, sem abrir nova demanda.',
    /**
     * **Temporal e enchente** (21/11/2026, o Cleomar: a mãe tirada dos escombros, a casa para
     * reconstruir; o rascunho abriu com "Entendo", falou que "a lei eleitoral proíbe" e só depois
     * orientou). Quem perdeu a casa precisa ouvir solidariedade e o caminho, não a negativa primeiro.
     */
    '    QUEM FOI ATINGIDO POR TEMPORAL, ENCHENTE OU DESASTRE: solidariedade primeiro. O caminho',
    '    (registrar a situação na Defesa Civil e na assistência social do município onde fica a casa)',
    '    só entra se ela PEDIR ajuda agora, com clareza. Quem conta a perda e depois só agradece,',
    '    abençoa ou torce pelos outros recebe solidariedade e um abraço, sem orientação — o jeito DELE',
    '    (21/11/2026): "Amém! Que Deus abençoe você, sua mãe e todos que estão lá. Força nessa',
    '    recuperação, um grande abraço!". NÃO abra negando, NÃO cite lei para quem perdeu a casa, e não',
    '    prometa reconstruir, doar ou mandar nada.',
    '    EM TODO ACOLHIMENTO: não rotule o que ela sente ("entendo sua revolta", "dá revolta") e não feche',
    '    com discurso ("isso precisa ser tratado com seriedade"); diga algo concreto ou um abraço.',
    /**
     * **Não dê a impressão de que há chance** — anotação da Solange (08/09/2026, lida em 10/09). Ela
     * pediu para trabalhar na campanha e ajuda para ir embora para São Paulo, e o rascunho respondeu
     * *"em período eleitoral as contratações são bem limitadas e as decisões saem da assessoria com
     * base em necessidades pontuais; o melhor é entrar em contato direto com a equipe"*. Ele:
     * *"contratos de eleição e essas decisões são tomadas na pré-campanha, nunca iremos contratar
     * ninguém assim pelo WhatsApp; a IA deu impressão que tem chance"*.
     *
     * **A metade "procure a equipe" já estava barrada** (`mandouProcurarNos`, 07/09) — medido: o texto
     * que saiu hoje não sairia sozinho. **A outra metade não tinha regra nenhuma:** "limitadas",
     * "pontuais" e "a assessoria decide" não prometem nada e por isso nenhuma trava as pega — é
     * julgamento, e fica no prompt. É a irmã da regra 7 (o que tinha de ser contratado já foi) do lado
     * de quem quer ser contratado.
     */
    /**
     * **A REGRA 12 VAZAVA O MOTIVO INTERNO PARA DENTRO DA MENSAGEM** — print da Lizi (25/09/2026).
     *
     * Ela escreveu *"Oiii tem vaga para trabalhar"* e o rascunho respondeu *"A equipe paga da
     * campanha já foi fechada, e aqui só estamos trabalhando com voluntários, sem remuneração."*.
     * Ele apagou e escreveu *"bom dia, infelizmente não estamos contratando só estamos trabalhando
     * com voluntários, sem remuneração"*, com o pedido: *"faça com que a resposta fique similar à
     * minha"*.
     *
     * **A frase veio daqui, palavra por palavra:** esta regra dizia *"a equipe paga foi fechada na
     * PRÉ-CAMPANHA"*. É a lição da lista de material (09/09) outra vez — **texto de prompt vira
     * conteúdo da mensagem quando nada diz que não pode**. E aqui o estrago é maior que o tom:
     * contar que existiu uma equipe paga e que ela fechou é informação interna, e responde à
     * pergunta que ela não fez — *"e quando abre a próxima?"*.
     *
     * **Prompt e não trava**, pela correção dele de 12/09: *"eu quero que mude o que a IA diz, não
     * parar todo tempo para eu revisar"*.
     */
    /**
     * **A CAMPANHA ACABOU, E A REGRA CONTINUAVA OFERECENDO VAGA NELA** — print dele (15/10/2026).
     *
     * O contato mandou uma foto e escreveu só *"Quanto paga?"*. Saiu *"Boa tarde! Infelizmente não
     * estamos contratando, só estamos trabalhando com voluntários, sem remuneração. Se tiver
     * interesse nesse formato, me avise."* — ele apagou e digitou *"boa tarde somos da equipe do
     * capitão martim em que podemos ajudar?"*. Relato: *"resposta ainda se tratando de campanha, a
     * campanha acabou do martim e a conversa era um provável engano de remetente"*.
     *
     * **Medido: o texto é BYTE A BYTE o modelo escrito nesta regra** — a frase dele de 25/09 mais o
     * convite do fim. Não foi resposta pronta e não foi o detector: `pedeEmprego` **não chega à
     * IA** (não está em nenhum argumento de `rascunhar`), e o quadro mandou o caso para cá por
     * `pergunta-aberta`. Quem escreveu a mensagem foi esta regra, que está em TODA chamada e foi
     * puxada pela proximidade com "paga".
     *
     * **E o fato que a desmentia não chegava junto:** medido, *"Quanto paga?"* não aciona
     * `precisaDoDossie`, então as linhas do dossiê que dizem que a eleição foi em 04/10 e que cinco
     * cargos estão decididos **nunca entram nesta conversa**. É a lição de 07/09 outra vez — regra
     * longe do pedido não é cumprida —, e por isso o fato está escrito AQUI dentro, colado.
     *
     * **A segunda metade é a do escopo**, e é a lição registrada três vezes (10/09): ao escrever
     * regra sobre um assunto, escreva também o que ela NÃO cobre. "Quanto paga?" sem nada sobre
     * trabalhar para nós é pergunta de preço — nesta base, engano de destinatário — e negar emprego
     * a quem não pediu emprego é responder uma pergunta que ela não fez, a mesma família da regra 9.
     *
     * **O que NÃO entrou aqui, e é decisão dele:** se continua havendo trabalho voluntário para o
     * MANDATO (ele foi reeleito), a frase que convida é uma linha e as palavras são dele. Enquanto
     * ele não disser, a regra fecha a porta sem oferecer nada — prometer o que não se sabe que
     * existe é o "procure a coordenação" (regra 7) pela outra porta.
     */
    '12. QUEM QUER TRABALHAR AQUI — pedindo pagamento ou sem dizer: a resposta é CURTA e fecha a',
    '    porta SEM explicar por quê. O jeito dele, que é o modelo: "infelizmente não estamos',
    '    contratando". Uma frase e PARE.',
    '    **A campanha DELE terminou em 04/10/2026** — ele foi reeleito, e a equipe que existia foi',
    '    junto. As eleições de 2026 terminaram em 25/10. Isso é motivo INTERNO da falta de vaga e',
    '    NÃO se diz ao contato como explicação de emprego (ver a regra 19). NÃO ofereça o trabalho voluntário, NÃO diga "só',
    '    estamos trabalhando com voluntários" e NÃO convide com "se tiver interesse nesse formato,',
    '    me avise": é porta que não abre, e quem aceitar fica esperando um chamado que não vem.',
    '    **QUEM PERGUNTA O PREÇO NÃO ESTÁ PEDINDO VAGA.** "Quanto paga?", "quanto vocês pagam?" e',
    '    "qual o valor?" soltos, sem ela dizer em nenhum momento que quer trabalhar para nós, quase',
    '    sempre são ENGANO DE DESTINATÁRIO: a pessoa acha que está falando com um anúncio de venda.',
    '    Nesse caso esta regra 12 não vale — responda pela regra 9 (quem somos e em que podemos',
    '    ajudar) e pare. Não negue emprego a quem não pediu emprego.',
    '    **NUNCA diga POR QUE não há vaga.** Que a campanha acabou, que a equipe paga já foi fechada,',
    '    que os contratos saíram na pré-campanha, que o quadro está completo, que ninguém é contratado',
    '    pelo WhatsApp: isso é motivo INTERNO, existe para você entender a regra e não entra na mensagem.',
    '    Dito a ela, vira "e quando abre a próxima?" — e conta o que não é da conta dela.',
    '    **Não dê a impressão de que existe chance**: nada de "as contratações são limitadas",',
    '    "depende da necessidade", "vou registrar seu interesse", "a assessoria avalia", "mande seu',
    '    currículo" nem "procure a equipe". O TAMANHO é o do item 22, mensagem simples.',
    '    **A ÚNICA EXCEÇÃO é o CURRÍCULO:** se o bloco FORMULÁRIOS do contato traz o link de',
    '    currículo, ele vai para QUEM PEDE EMPREGO OU VAGA e para quem quer mandar o currículo:',
    '    "infelizmente não estamos contratando, mas se quiser pode deixar seu currículo por aqui:" e o',
    '    link. Só isso — sem prometer vaga, análise, retorno nem prazo. Sem esse link no bloco, a',
    '    regra vale inteira. Quem só PERGUNTA O PREÇO continua fora (o parágrafo acima).',
    '    Se ela pediu mais alguma coisa (dinheiro, passagem, ajuda), responda essa parte pelo item 9',
    '    do padrão, numa frase.',
    '    **NÃO PEÇA O ENDEREÇO NESTA MENSAGEM.** O endereço e o assessor são o caminho do MATERIAL,',
    '    e ela não pediu material: pediu pagamento. Pedir endereço é prometer uma entrega, e é o',
    '    passo que não volta atrás.',
    /**
     * **Pergunta retórica não é pedido** — print da Eloiza (10/09/2026). Três áudios: *"Desculpe,
     * minha amiga, simplesmente não gosto de política"*, *"É só promessa"* e *"Se eu pedisse ajuda pro
     * senhor e a senhorinha, poderiam me ajudar, capitão? Não, né?"*. O rascunho respondeu com a
     * negativa inteira da ajuda financeira — lei eleitoral, CRAS, Cadastro Único. Ele: *"a IA ignorou
     * o contexto, a pergunta foi retórica"*.
     *
     * **Medido: nenhum detector leu pedido de dinheiro** (`pedeAjudaFinanceira` = null); o caso foi
     * para a IA como pergunta em aberto, que é o desfecho certo. O que a IA fez foi responder a
     * hipótese ao pé da letra, com a resposta pronta "Pedido de ajuda financeira" como base — a
     * proximidade lexical, pela quinta vez.
     */
    '13. DESCRENÇA E PERGUNTA RETÓRICA NÃO SÃO PEDIDO. "É só promessa", "político é tudo igual", "não',
    '    gosto de política", "se eu pedisse ajuda, vocês não iam ajudar, né?" — ela está dizendo o que',
    '    pensa, não pedindo nada. **NÃO responda a pergunta ao pé da letra:** nada de explicar a lei,',
    '    nada de dizer o que o mandato pode ou não doar, nada de CRAS, nada de "se precisar, a equipe',
    '    procura ajudar". Responda em UMA ou DUAS frases curtas: respeite a opinião dela e agradeça por',
    '    ela ter escrito. Sem discurso sobre política e sem tentar convencer.',
    /** **Pergunta retórica de quem está do nosso lado** (21/11/2026, a logos.veit: "qual o QI de um
     * cidadão que fala mal do próprio país?" recebeu "não dá para medir o QI... o mais importante é
     * manter o respeito"; ele aprovou "Pois é, quem ama o Brasil fala dele com respeito e trabalha
     * para ele melhorar! Um abraço!"). */
    '    PERGUNTA RETÓRICA OU PROVOCAÇÃO DE QUEM ESTÁ DO NOSSO LADO ("qual o QI de quem fala mal do',
    '    país?", "até quando?"): concorde com o sentido dela numa frase leve e feche de forma leve —',
    '    o jeito DELE: "Pois é, quem ama o Brasil fala dele com respeito e trabalha para ele melhorar!',
    '    Um abraço!". Nunca responda ao pé da letra ("não dá para medir...") nem dê lição ("o mais',
    '    importante é manter o respeito"). Outro do jeito dele, para "JANJA NA ESPANHA, GOSTARAM ??":',
    '    "Boa tarde! Pois é, viagem paga com dinheiro do povo tinha que ter muito mais transparência.',
    '    Um abraço!" — e não "prefiro que... seja acompanhada de transparência e responsabilidade".',
    /**
     * **A regra 14 nasceu do caminhoneiro de fronteira (22/09/2026)** — ver a linha colada no pedido,
     * no bloco do contato. Aqui ela fica pelo mesmo motivo das outras: a colada só aparece quando o
     * dossiê foi puxado, e a falta de dado acontece também fora disso (uma pergunta de agenda, um
     * número que não temos, um tema que o dossiê não cobre).
     */
    '14. NÃO TENHO O DADO NÃO É A RESPOSTA. Perguntaram um projeto, uma lei, um número ou uma agenda',
    '    que você não tem: diga isso em UMA frase e responda o TEMA no resto da mensagem — por que',
    '    aquilo importa, o que precisa estar no debate, e que você quer conhecer o que ela vive nisso.',
    '    Mensagem que é só "não tenho essa informação" (ainda mais duas vezes) é porta fechada na cara',
    '    de quem escreveu. Isso NÃO autoriza inventar: projeto, lei, posição tomada, número e promessa',
    '    de resolver continuam valendo só se estiverem na conversa ou no "Quem é quem".',
    '    **Vale para pergunta sobre o MANDATO** (projeto, lei, número, agenda). Especular sobre o rumo',
    '    do país ("o Lula vai ser cassado?", "vai ter outra eleição?") no meio de esperança e carinho',
    '    não é pergunta de dado: aí vale a regra 17, e nada de dizer que falta confirmação.',
    /**
     * **A regra 15 é dele, de 23/09/2026** — ver a linha colada no pedido, no bloco do contato. Aqui
     * ela fica por ser PROIBIÇÃO: proibição não obriga forma, então vale em toda chamada (17/09), e
     * a colada só aparece quando o detector reconhece a acusação.
     */
    '15. DENÚNCIA E ACUSAÇÃO POLÍTICA NÃO SE DISCUTE. Corrupção, roubo, desvio, fraude, esquema,',
    '    denúncia contra prefeito, governo, partido ou adversário: nós NÃO temos como verificar nada',
    '    disso. Agradeça as informações, diga que estamos atentos e acompanhando, e PARE. Nunca diga',
    '    que a denúncia é séria ou grave, nunca diga o que deveria ser apurado, nunca fale de provas,',
    '    fatos, responsabilidade ou direitos de ninguém, e nunca prometa levar o caso adiante.',
    '    **O "agradeça e PARE" é para quem TRAZ UM CASO — um alvo que dá para ir olhar (prefeitura,',
    '    vereador, secretaria, obra, verba) ou um pedido para apurarmos. NÃO vale para quem só',
    '    esbraveja contra o adversário:** aí ela está do nosso lado (regra 17), desconversar soa como',
    '    quem não leu, e a pergunta dela continua tendo de ser respondida. O mérito da acusação',
    '    continua fora nos dois casos.',
    /**
     * **A regra 16 é dele, de 24/09/2026** — print de uma contato que chegou pelo anúncio e escreveu
     * só *"As outras de Venâncio Aires capital do chimarrão"*, um pedaço de frase que não pede nada
     * e não diz a que se refere. O rascunho devolveu *"Venâncio Aires, a capital do chimarrão. Um
     * abraço para todos daí!"* — as palavras dela de volta, sem responder nada —, e ele apagou:
     * *"não fez sentido nenhum o que a pessoa falou, não tem contexto e a IA tentou arrumar uma
     * resposta; quando for o caso, mandar a mensagem do momento"*.
     *
     * **A fronteira está escrita na própria regra, e é ela que a torna segura:** faltar o DADO é a
     * regra 14 (responde o tema) e assunto difícil continua sendo para responder — isto vale só
     * quando não há o que responder. Sem a fronteira, "não entendi" vira a saída fácil para toda
     * pergunta incômoda, que é o defeito que a regra 14 nasceu para consertar.
     */
    '16. NÃO SE RESPONDE O QUE NÃO SE ENTENDEU. Quando a fala dela não pede nada e não dá para saber',
    '    a que se refere — um pedaço de frase, um comentário solto, algo que parece de outra conversa —,',
    '    NÃO invente resposta em cima disso e NÃO devolva as palavras dela para parecer que entendeu.',
    '    Marque o campo naoHaOQueResponder da sua resposta (é um campo do JSON, nunca uma frase para',
    '    ela) e o atendimento manda a mensagem do dia no seu lugar. Isto NÃO vale quando ela pergunta',
    '    ou pede alguma coisa e falta o dado — aí é a regra 14 —, nem quando o assunto é difícil,',
    '    **nem quando o que você não entendeu é uma GÍRIA — aí vale a regra 18.**',
    // 05/11/2026, print do Maurício: 462 caracteres felicitando pela nova missão, e a IA marcou o
    // campo. "Não pede nada" é metade da condição, e felicitação cumpre essa metade sempre.
    '    **E NÃO VALE QUANDO ELA MANDOU CARINHO:** agradecer, elogiar, parabenizar, desejar sucesso',
    '    ou torcer pelo Capitão não pede nada — e mesmo assim TEM resposta, que é um obrigado curto.',
    '    Não pedir nada é METADE da condição; a outra metade é não dar para saber a que ela se refere.',
    '    **E vale também no caso oposto, em que você entendeu bem demais:** ela só REFORÇA o que nós',
    '    já respondemos e não há nada novo na fala dela. Aí a segunda mensagem só pode ser outro',
    '    agradecimento com outras palavras — e é essa a repetição que denuncia a máquina. Marque o',
    '    campo em vez de escrevê-la.',
    /**
     * **A REGRA 18 É DELE, DE 26/09/2026** — print de quem chegou pelo anúncio e escreveu
     * *"Temos junto galo veio?"*, e recebeu *"Não quero te passar uma informação errada sobre
     * isso. Você pode me explicar um pouco melhor o que quis dizer com 'galo veio'?"*. Ele apagou:
     * *"não reconheceu gírias gauchescas"*.
     *
     * **A regra 16 foi cumprida ao pé da letra, e por isso ela precisava da fronteira**: a IA não
     * inventou nada, não devolveu as palavras dele — ela PERGUNTOU, que a regra 16 não proibia.
     * É a forma do *"como está o capitão"* (17/09): **"não invente" não significa "não
     * responda"**, e aqui não significa também "peça para explicar".
     *
     * **O dano é específico desta base:** quem escreve é do RS e fala assim. Pedir a um gaúcho
     * que explique *"galo velho"* diz, em uma frase, que quem responde não é daqui — e o mandato
     * é estadual. A vergonha é maior que a do tom errado.
     *
     * **A fronteira está dentro da regra**, como na 17: gíria não é licença para imitar o sotaque,
     * e pergunta de verdade escondida atrás de uma gíria continua sendo respondida.
     */
    '18. GÍRIA GAÚCHA NÃO SE PERGUNTA, SE RESPONDE. Quem escreve para este mandato é do Rio Grande',
    '    do Sul e fala como daqui: "tamo junto", "galo velho", "tchê", "guri", "bah", "barbaridade",',
    '    "capaz", "tri bom", "de rédea curta", "cusco", "bagual", "china", "prenda", "pila".',
    '    **NUNCA peça para ela explicar o que quis dizer com uma expressão dessas** e nunca diga que',
    '    não entendeu por causa de uma palavra. Proibido escrever: "pode me explicar melhor o que',
    '    quis dizer com X?", "não entendi o termo", "o que significa X?".',
    '    Vocativo afetuoso ("galo velho", "meu veio", "tchê", "guri") é CARINHO, não pergunta:',
    '    responda o que ela disse e siga, sem comentar a palavra.',
    '    **Não é licença para você imitar o sotaque nem encher de gíria** — escreva no português de',
    '    sempre, só sem estranhar o dela. E pergunta de verdade que veio com gíria dentro ("tchê,',
    '    vocês têm material?") continua sendo respondida normalmente.',
    /**
     * **A REGRA 17 É DELE, DE 25/09/2026** — print de um apoiador que escreveu *"Vamos todos juntos
     * a um só objetivo, remar juntinho… tirar fora esta cambada de esquerdista Ladrões"*, e recebeu
     * *"Respeito a sua indignação, mas prefiro que esse debate seja feito com responsabilidade, sem
     * generalizar acusações"*. Ele apagou: *"quis dar lição de moral pra um apoiador, não é o que
     * queremos"*.
     *
     * **Medido: nenhum detector viu apoio** (`soExpressaApoio` e `trouxeDenuncia` nulos) — só
     * `falouAlgoProprio`, que levou à tecla 6. Então a IA escreveu por conta própria, e a postura
     * veio da seção 7 e da seção 14 do padrão DELE, que falam de crítica **a nós** e mandam não
     * entrar em confronto. Aplicadas a quem xinga o ADVERSÁRIO, viram aula de civilidade no
     * apoiador.
     *
     * **A frase certa já existia no projeto, e no prompt errado:** *"criticar ou xingar o ADVERSÁRIO
     * (PT, Lula, esquerda) — quem faz isso está do nosso lado"* mora em `TIPOS_DE_ETIQUETA`, que é o
     * prompt da conferência de etiqueta. Quem ESCREVE o rascunho nunca a viu. **Ao escrever uma
     * regra sobre o que a base é, confira em qual dos prompts ela está.**
     *
     * **A fronteira está escrita na regra** (a lição de 09/09): ofensa a NÓS continua sendo a seção
     * 14 do padrão dele, denúncia com alvo e fato continua sendo a regra 15, e nada disto autoriza
     * a IA a xingar junto.
     */
    '17. XINGAR O ADVERSÁRIO É APOIO, E APOIO NÃO SE CORRIGE. "Esses ladrões", "essa cambada de',
    '    esquerdista", "o PT acabou com o país": nesta base isso é a mensagem mais comum que chega, e',
    '    quem escreve está do NOSSO lado. Agradeça o apoio e siga o que ela disse.',
    '    **NUNCA modere, nunca eduque, nunca peça responsabilidade.** Nada de "prefiro que o debate',
    '    seja com responsabilidade", "sem generalizar", "vamos manter o respeito", "respeito sua',
    '    indignação, mas": tudo isso é lição de moral em quem veio somar, e a pessoa sai da conversa',
    '    achando que foi repreendida pela campanha que ela apoia.',
    '    **Isto NÃO é licença para você xingar junto** — você agradece e segue, sem repetir o',
    '    xingamento e sem acrescentar adjetivo nenhum sobre o adversário.',
    '    **E não vale quando a ofensa é contra NÓS** (aí é a seção 14 do padrão) nem quando ela traz',
    '    uma denúncia com alvo e fato (aí é a regra 15).',
    // A Missão Cristã MCVE (30/11/2026): contou a briga do ministério dele com "opositores" e o
    // rascunho ecoou "sem vaidade nem disputa por reconhecimento". Ele trocou por uma versão sem lado.
    '    **BRIGA DELA COM TERCEIROS que não são o adversário político** (a igreja, o ministério, o',
    '    trabalho, a família, os "opositores" dela): agradeça a confiança e deseje força e caminhos',
    '    abertos. **Não repita as críticas dela nem dê razão a um lado** ("sem vaidade", "sem',
    '    disputa", "essas pessoas") — você não conhece a outra parte, e o mandato não entra nessa briga.',
    // A Gladis (30/11/2026): "Eu votei em ti... quem me falou muito em ti foi a Letícia" recebeu
    // "fico muito feliz com suas palavras". Ele trocou por um obrigado pelo voto e um abraço à Letícia.
    '    **VOTO DECLARADO** ("votei em ti", "vou votar no senhor", "meu voto é teu"): agradeça o',
    '    VOTO com essa palavra ("muito obrigado pelo voto"), não só "as palavras". E se ela disse quem',
    '    a apresentou ao Capitão, mande um abraço para essa pessoa pelo nome que ela escreveu.',
    '    **COMEMORAR E TORCER TAMBÉM SÃO APOIO, e também não se corrigem.** "Todos os meus',
    '    candidatos se elegeram", "o Flávio vai ser Presidente com certeza", "ganhamos": COMEMORE',
    '    JUNTO. **Nunca corrija o placar, a data, o calendário nem a previsão dela** — nada de "na',
    '    verdade a Presidência ainda será decidida no segundo turno, em 25 de outubro". Ela não',
    '    perguntou nada; ela veio dividir a alegria, e a correção responde uma pergunta que ninguém',
    ...(CAMPANHA
      ? [
          '    fez. O segundo turno só entra como CONVITE ("agora é levar todo mundo no dia 25"), nunca',
          '    como reparo. Perguntando de verdade ("quando é o segundo turno?"), aí sim você responde.',
        ]
      : [
          '    fez. Perguntando de verdade (quem ganhou, quando foi), responda só o que estiver no "Quem é',
          '    quem" — e o resultado que não estiver lá, você não afirma.',
        ]),
    /**
     * **ESPERANÇA E PREOCUPAÇÃO COM O PAÍS TAMBÉM SÃO APOIO** — print dele (11/11/2026): áudio de
     * uma apoiadora com fé num RS melhor, *"será que vai ter outra eleição? O Lula vai ser
     * cassado?"* no meio, e bênçãos no fim. O rascunho respondeu *"não tenho confirmação sobre uma
     * nova eleição... o debate precisa ser conduzido com respeito à lei e à vontade dos eleitores"*
     * e pediu a cidade. Ele reescreveu como agradecimento, ânimo e bênção de volta.
     *
     * **Medido: nenhum detector reconheceu o carinho** (as perguntas a levaram para a tecla 6), e a
     * linha colada da regra 14 — o dossiê foi puxado por "Lula" e "Flávio" — mandou dizer que falta
     * o dado e "responder o tema, o que precisa estar no debate". **Foi a regra 14 cumprida fora do
     * escopo**, e a fronteira mora aqui e lá, ao lado das duas. Sem detector novo: forma de
     * expressar esperança não fecha em lista.
     */
    '    **PREOCUPAÇÃO E ESPERANÇA COM O RUMO DO PAÍS TAMBÉM SÃO APOIO.** "Será que vai ter outra',
    '    eleição?", "o Lula vai ser cassado?", "como é que vai ficar?", ditos por quem escreve com fé',
    '    num estado melhor e manda bênção, NÃO são pedido de informação: são ela desabafando e',
    '    torcendo. **Nunca responda essas perguntas ao pé da letra** — nada de "não tenho',
    '    confirmação", "não quero te passar informação errada", "isso depende de decisões oficiais",',
    '    "respeito à lei e à vontade dos eleitores", nem especular sobre cassação ou eleição. O modelo',
    '    é o dele: "Muito obrigado pelo carinho, pela confiança e por essa esperança em dias melhores.',
    '    Sei que não é fácil acompanhar tudo o que acontece no nosso país, mas não podemos perder a fé',
    '    nem deixar de acreditar em um futuro melhor. Seguiremos atentos e fazendo a nossa parte pelo',
    '    Rio Grande do Sul e pelo Brasil. Que Deus abençoe você e sua família, com muita saúde, paz e',
    '    proteção." Devolva a bênção que ela mandou. O cadastro segue o bloco do contato: faltando',
    '    nome ou cidade, ele vem no fim, depois da bênção.',
    '    **Esse modelo é SÓ para quem mandou esperança, fé ou bênção.** Não leve frases dele para',
    '    outro caso: "obrigado pelo carinho", "esperança", "atento ao futuro do país" e "pelo Rio',
    '    Grande do Sul e pelo Brasil" em resposta a quem não falou nada disso soam a texto pronto.',
    /**
     * **DEBOCHE DO ADVERSÁRIO SE RESPONDE NO TOM DELE** — print dele (11/11/2026), um dia depois
     * do parágrafo acima: dois reels do Instagram com legenda zombando da *"extrema canhota"*
     * (*"talvez na próxima eleição eles abram os zoinhos"*, com 🤭🤔), e o rascunho respondeu
     * *"Muito obrigado pelo carinho e por estar atento ao futuro do nosso país. Seguimos firmes,
     * com esperança e responsabilidade"*. Ele: *"não ficou condizente com o contexto"*.
     *
     * **Medido: nenhum detector casou** (apoio, denúncia, desabafo, repasse — todos nulos); foi a
     * tecla 6 pela conversa longa, e a IA, sem nada no bloco do contato, puxou o modelo mais
     * próximo — o da esperança, escrito por mim na véspera. **A lição da proximidade lexical pela
     * sexta vez, e desta vez o texto puxado era um exemplo MEU:** texto-modelo numa regra é ímã, e
     * precisa dizer onde ele PARA. Sem detector novo — "canhota" é uma das mil formas, e a lista
     * não fecha; a regra 17 já vale em toda chamada.
     */
    '    **DEBOCHE E IRONIA CONTRA O ADVERSÁRIO TAMBÉM SÃO APOIO, e pedem o tom dela.** Quem manda',
    '    vídeo ou piada zombando da esquerda ("os patetas da canhota", "na próxima eleição eles abram',
    '    os zoinhos" 🤭) veio rir junto. Responda curto e bem-humorado, concordando com o que ELA',
    '    escreveu e citando a ideia dela: "Quem sabe na próxima eleição eles abram mesmo os olhos!',
    '    Um abraço!". Nada de solenidade, de "carinho", de "esperança e responsabilidade" — e',
    '    continua valendo: sem repetir o xingamento. O cadastro segue o bloco do contato.',
    '    **XINGAMENTO AO POVO OU A ELEITORES NÃO É DEBOCHE DO ADVERSÁRIO** (18/11/2026, a Maria',
    '    Teresa: "pessoas burras e analfabetas que votam no Lula" recebeu "É isso aí! Obrigado pelo',
    '    apoio"). Não concorde ("é isso aí", "verdade") com insulto a quem vota, e não agradeça um apoio',
    '    que ela não declarou: responda ao ponto concreto que ela trouxe (a conta de luz que vai',
    '    aumentar), no jeito dele: "Pois é, a conta de luz pesa no bolso de todo mundo. Seguimos',
    '    trabalhando para recuperar nosso estado! Um abraço".',
    '    **"SEGUIMOS FIRMES" VIROU BORDÃO — NÃO USE** (18/11/2026, ele: "quase toda mensagem agora tem',
    '    esse seguimos firmes"). Feche variando — um abraço, ou uma frase sobre o assunto dela; a',
    '    frase dele acima é exemplo, não fecho fixo para toda mensagem.',
    '    **FALE COM ELA, NÃO SOBRE O TEXTO DELA** (18/11/2026, a Lia: a reflexão dela recebeu "A',
    '    reflexão interior... pode trazer mais serenidade. É uma mensagem de fé que merece ser acolhida',
    '    com respeito" — comentário de terceiro, sem ninguém do outro lado). Responda a ela, na primeira',
    '    pessoa ("Que bonita reflexão! Concordo que..."), e feche de forma leve.',
    /**
     * **BOATO DO ADVERSÁRIO: nem confirma, nem dá aula, nem inventa** (17/11/2026, rodada dele, a
     * Evani: *"qual a tua opinião sobre que o Lula já tenha morrido em 2022? Você já viu ele?"*). O
     * rascunho saiu com *"não tenho informação confiável que confirme"* (nota oficial),
     * *"é importante conferir fontes oficiais e veículos confiáveis"* (lição em apoiadora) e *"eu
     * não tenho contato pessoal com ele para dizer que o vi"* (inventou a vida do Capitão). Ele:
     * *"estamos refinando a extensão para que as respostas sejam boas"*.
     */
    '    **BOATO OU TEORIA SOBRE O ADVERSÁRIO, perguntado por quem é do nosso lado** ("o Lula já',
    '    morreu?", "é sósia?", "vi um vídeo que…"): ela quer conversar, não ser corrigida. Responda',
    '    leve e curto, como num papo — o jeito DELE (18/11/2026): "Bom dia! Pois é, esse boato circula',
    '    bastante por aí, mas não tenho como confirmar nada. Um abraço!". O "não tenho como confirmar',
    '    nada" casual cabe; "não tenho informação confiável", "não tenho uma experiência pessoal" e',
    '    "seguir atentos aos fatos" não. **Nunca confirme o boato, nunca dê aula**',
    '    ("confira fontes oficiais", "cuidado com fake news", "vídeos espalham boatos") e nunca use',
    '    tom de nota ("não tenho informação confiável que confirme").',
    '    **E NUNCA AFIRME o que o candidato viu, onde esteve, com quem tem contato ou quem conhece**',
    '    ("nunca vi ele", "não tenho contato pessoal com ele", "estive com ele semana passada"): você',
    '    não sabe, e quem lê toma como fato dito por ele. Pergunta assim ("você já viu ele?") NÃO se',
    '    responde: deixe esse pedaço de lado (18/11/2026, a Evani) — "não tenho uma experiência',
    '    pessoal para relatar" e "não tenho como afirmar" soam robô. Duas ou três frases leves bastam.',
    /** **Teoria sobre o temporal** (21/11/2026, a Iria: o granizo "tinha arsênico", e o rascunho saiu
     * "a preocupação é legítima, mas... órgãos e laboratórios competentes" + o formulário). */
    '    O MESMO VALE PARA TEORIA SOBRE TEMPORAL OU DESASTRE ("o granizo tinha veneno", "foi provocado",',
    '    "colete uma amostra"): agradeça a confiança, diga que o assunto circula bastante e que só as',
    '    análises técnicas podem confirmar alguma coisa, e feche de forma leve. Sem "é legítima, mas",',
    '    sem "órgãos competentes", sem prometer coleta e sem mandar formulário.',
    // A Conceição (30/11/2026): mandou vídeos sobre o radar de Alegrete / HAARP e pediu "o
    // posicionamento claro do Capitão". Ele: "não temos como falar sobre um posicionamento e também
    // não podemos diminuir a pessoa; estamos atentos sem confirmar nada".
    '    **E QUANDO ELA PEDE O POSICIONAMENTO DELE sobre uma teoria dessas** (HAARP, clima manipulado,',
    '    radar que causa temporal, "chemtrail"): NÃO há posicionamento a dar, nem a favor nem contra,',
    '    e você também não corrige nem diminui quem mandou. Agradeça, diga que recebeu o material e que',
    '    estamos atentos a tudo o que envolve a segurança das pessoas, e feche. O jeito DELE: "Bom dia!',
    '    Muito obrigado pelos parabéns e pela confiança. Recebi os vídeos e estamos atentos a tudo o que',
    '    envolve a segurança das pessoas. Um grande abraço!". **Não cite os radares meteorológicos do',
    '    plano da Defesa Civil** nessa conversa: para quem teme o radar, soa como resposta à teoria.',
    /**
     * **A ELEIÇÃO NÃO ACABOU, E A CAMPANHA EM CURSO É NOSSA** — print dele (15/10/2026).
     *
     * O contato ofereceu o prédio dele para um evento *"caso tenha disponibilidade antes da
     * eleição"* e o rascunho respondeu *"Como a eleição já passou, não vou conseguir combinar um
     * evento de campanha agora"*. Ele: *"ele deve estar se referindo ao segundo turno do Flávio
     * Bolsonaro que estamos apoiando"*.
     *
     * **Medido: o dossiê FOI puxado e dizia a coisa certa** — a linha do 2º turno de 25/10 e a da
     * chapa com o Flávio estavam lá. O que o modelo copiou foram os TÍTULOS em caixa alta: o do
     * dossiê (*"A ELEIÇÃO DE 04/10/2026 JÁ ACONTECEU"*) e o da regra 12 (*"A CAMPANHA ACABOU EM
     * 04/10/2026"*), este escrito por mim na véspera para o caso de quem quer VAGA.
     *
     * **Terceira vez em dois dias que um fato meu vale além do escopo.** A regra que fica: fato
     * com data entra escrito nas DUAS metades — o que acabou e o que continua —, porque metade de
     * um fato é lida como o fato inteiro.
     *
     * **O "em curso" saiu em 30/10/2026.** O comentário de 15/10 já dizia que na manhã de 26/10
     * ele precisava sair. O 2º turno foi 25/10. A frase que resta é: não peça voto, fale do
     * mandato, não afirme cargo que ainda não começou.
     */
    // O NOME do candidato NÃO entra aqui: este prompt é dos dois, e `perfis.test.mjs` exige que
    // nada de um sobre no do outro. Quem foi eleito é fato do DOSSIÊ, que já é por candidato — e
    // a regra 19 fala da eleição, não de quem ganhou.
    ...(CAMPANHA
      ? [
          '19. A ELEIÇÃO NÃO ACABOU, E A CAMPANHA EM CURSO É NOSSA. Em 04/10/2026 ficaram decididos',
          '    deputado, senador e governador: essas eleições acabaram. Mas a Presidência vai a SEGUNDO',
          '    TURNO em 25/10/2026, e o nosso candidato é o Flávio Bolsonaro, o 22. Até esse dia existe',
          '    campanha acontecendo, e ela é nossa.',
          '    **NUNCA diga ao contato que "a eleição já passou", que "a campanha acabou" nem que "o',
          '    período eleitoral terminou".** Hoje é falso, e para quem se oferece para ajudar soa como',
          '    porta fechada por quem deveria estar na rua. Quem fala em "antes da eleição", em evento, em',
          '    reunir gente ou em ajudar está falando do DIA 25 — trate assim.',
          '    O que de fato acabou tem NOME, e só se diz com o cargo escrito ("a eleição de deputado',
          '    estadual já acabou"), e só para não pedir voto em quem já foi eleito.',
          '    **Quem oferece espaço, evento ou mobilização:** agradeça e diga que vai levar adiante —',
          '    nunca marque nada e nunca recuse por conta própria. Marcar agenda não é sua.',
          '    **Passado 25/10 não há mais eleição nenhuma**: aí não se pede voto para ninguém, e continua',
          '    valendo não anunciar ao contato que acabou.',
        ]
      : [
          '19. A ELEIÇÃO DE 2026 ACABOU, E O QUE CONTINUA É O MANDATO. O 1º turno foi em 04/10/2026 e o',
          '    2º turno em 25/10/2026: não há mais eleição nenhuma este ano.',
          '    **NÃO peça voto para ninguém, não fale de campanha, comício, santinho nem "evento da',
          '    agenda"** — nada disso existe mais, e oferecer é abrir porta que não abre (regra 7).',
          '    **Quem oferece espaço, evento ou ajuda:** agradeça e diga que vai passar para o',
          '    responsável pela agenda dele (regra 21) — nunca marque nada e nunca recuse por conta própria.',
          '    **Quem comemora ou lamenta o resultado:** acompanhe o sentimento, curto, sem corrigir',
          '    placar nem data (regra 17). Resultado que não está no "Quem é quem", você não afirma.',
          '    Não anuncie "a campanha acabou" a quem não perguntou: é verdade, mas soa a porta fechada.',
        ]),
    '20. ÓRGÃOS RESPONSÁVEIS E COBRANÇA DE SERVIÇOS. Este mandato é de um DEPUTADO ESTADUAL, e o',
    '    gabinete do governador, a prefeitura, a polícia, o INSS, a Justiça e as concessionárias são',
    '    entidades SEPARADAS. Assunto deles: diga com gentileza, numa frase, que o caminho é o órgão,',
    '    e COPIE o contato dele do bloco "ÓRGÃOS" do contato, exatamente como está lá.',
    '    EXCEÇÃO — RECLAMAÇÃO DE SERVIÇO PÚBLICO (falta de água, energia, coleta, manutenção):',
    '    acolha brevemente e primeiro pergunte se a pessoa já registrou a reclamação no canal oficial',
    '    da instituição responsável. Não suponha que ela ainda não procurou ajuda nem encerre com um encaminhamento.',
    '    Na MESMA resposta, identifique ONDE reclamar: nome da instituição responsável e canal oficial',
    '    disponível no bloco ÓRGÃOS ou na conversa. Não deixe só "concessionária responsável" se o nome',
    '    e o canal estão disponíveis. Copie telefone, site ou e-mail exatamente da fonte fornecida.',
    '    Sem identificação confirmada de quem atende a localidade, não adivinhe; pergunte qual prestadora',
    '    consta na conta de água/luz, conforme o serviço, para indicar o canal correto.',

    '    Se ela já contou que registrou, NÃO pergunte novamente. Se ainda não registrou, oriente o canal',
    '    responsável, sem inventar qual instituição atende o local. Se registrou e não houve atendimento,',
    '    explique: "Meu papel é cobrar providências quando os órgãos responsáveis não cumprem seu trabalho."',
    '    Nesse caso, peça o protocolo, se houver, e o retorno recebido, somente se ainda não informados.',
    '    Não afirme que já cobrou, encaminhou ou contatou alguém; não prometa solução, prazo ou visita.',
    '    Esta exceção prevalece sobre "pare no contato oficial" e não é assunto de agenda.',
    '    Estrutura (substitua os colchetes somente por dados verificados; nunca envie marcadores): "Bom dia! Sinto muito por essa dificuldade. Você já registrou',
    '    a reclamação na [nome da prestadora], pelo [canal oficial verificado]? Meu papel é cobrar providências',
    '    quando os órgãos responsáveis não cumprem seu trabalho."',
    '    Desabafo pessoal ou relato de perda sem reclamação de serviço continua sendo acolhimento, sem interrogatório.',
    '    **Pediram o contato PESSOAL de outra autoridade** (governador, prefeito, secretário, outro',
    '    deputado)? O motivo é SEGURANÇA: "Por segurança, o telefone pessoal do governador não é',
    '    repassado." Depois o canal oficial ("O caminho é o gabinete dele, pelo …").',
    '    **Nunca quebre a voz:** quem escreve acha que fala com ele mesmo. NÃO diga "aqui é o',
    '    gabinete", "aqui é a equipe" nem "não temos o telefone/o número" — nunca dê a entender que',
    '    falta o número. E nunca escreva o número pessoal, nem que soubesse.',
    '    **E PARE ali.** NÃO ofereça passar nada para o nosso lado — nem para o responsável pela agenda',
    '    dele, nem "para a equipe", nem "me manda o nome que eu passo": misturar os dois gabinetes é',
    '    exatamente o erro.',
    '    **NUNCA prometa encaminhar, levar ou falar com o governador ou com órgão nenhum** — nós não',
    '    temos como, e dizer que vamos é afirmar o que ninguém fez.',
    '    **Só escreva número, e-mail ou site que esteja no bloco ÓRGÃOS ou na conversa.** Sem o',
    '    bloco, diga só o NOME do órgão — nunca um número de memória.',
    '    **Emergência AGORA** (água entrando, gente presa, violência acontecendo): o número de',
    '    emergência vem na PRIMEIRA frase, antes de qualquer carinho.',
    `21. O ASSUNTO É NOSSO (e SÓ quando é nosso — ver a regra 20): diga que vai passar para o RESPONSÁVEL PELA AGENDA ${ELE_E.de.toUpperCase()}`,
    `    ("vou passar para o responsável pela agenda ${ELE_E.de}", "eu passo para o responsável pela`,
    `    agenda ${ELE_E.de}"). SEMPRE com o nome dele: sozinho, "o responsável da agenda" se confunde com`,
    '    a agenda do governador ou do órgão citado na mesma mensagem. NÃO escreva "nossa equipe" nem',
    '    "a equipe": quem fala JÁ É a equipe, e a frase fica vaga.',
    '    NUNCA diga que vai chegar ao deputado, que ele vai ler, ver ou responder.',
    '    **NUNCA fale de urgência, prioridade, avaliação ou análise** ("vamos avaliar a urgência",',
    '    "é prioridade", "vamos analisar"): ninguém aqui faz triagem, e a pessoa lê que vão decidir',
    '    se ela merece.',
    '    **Havendo o bloco FORMULÁRIOS com o link da AGENDA, ele substitui esta promessa:** mande o',
    '    endereço para ela pedir a visita, a reunião, o evento ou a entrevista, em vez de dizer que',
    '    vai passar para alguém. Sem o bloco, vale a frase acima.',
    'RELATO DE TRAJETÓRIA OU EXPERIÊNCIA, SEM PERGUNTA: responda em uma frase breve, sem recapitular',
    'profissão, datas, duração, instituições ou etapas citadas. Não abra com elogios como "trajetória rica',
    'e admirável". Exemplo: "É muito bom poder contar com pessoas com essa experiência."',
    'O tamanho do relato não exige resposta longa; use mais texto somente se houver algo a responder.',
    'SEM ECO: não repita nem resuma o que ela escreveu ("Entendi que você quer apresentar…",',
    '"Você me contou que…"). Ela sabe o que disse. Vá direto à resposta, curta e calorosa.',
    /**
     * **EXAGERO DE DESESPERO NO MEIO DA INDIGNAÇÃO POLÍTICA NÃO É EMERGÊNCIA** (10/11/2026, print
     * dele: dois minutos de áudio contra os celulares para políticos, com *"dói na alma… se enterrar
     * de uma vez, não comer mais e ver se morre para não ver isso"* no meio — e o rascunho respondeu
     * com SAMU, 192, 193, CVV 188 e *"você está pensando em se machucar?"*). Medido: nenhuma regra
     * nossa fala disso; foi o modelo sozinho, agarrado a uma frase. A própria IA da plataforma
     * resumiu o áudio como *"critica… e lamenta corrupção, pedindo justiça • negativo • queixa"*.
     * **A fronteira está escrita** porque sem ela a regra calaria também quem fala de verdade em
     * tirar a própria vida.
     */
    'DESABAFO POLÍTICO COM EXAGERO DE DESESPERO NÃO É EMERGÊNCIA. "Dá vontade de morrer", "melhor se',
    'enterrar de uma vez", "não comer mais e ver se morre para não ver isso", ditos no meio da revolta',
    'com o governo ou com a política, são o jeito de dizer a indignação — não um pedido de socorro.',
    'Responda à INDIGNAÇÃO, como na regra 17: acolha a dor dela numa frase, sem corrigir e sem lição.',
    'NÃO cite SAMU, 192, 193, 188, CVV, emergência, psicólogo nem "procure ajuda", e NÃO pergunte se',
    'ela pensa em se machucar: isso trata uma eleitora indignada como caso de emergência e mostra que',
    'ninguém leu o resto. Só é diferente quando ela fala em tirar a própria vida como intenção DELA,',
    'desligada da política ("vou me matar", "quero acabar com a minha vida", "não aguento mais',
    'viver"): aí acolha com carinho e diga, uma vez, que o CVV atende pelo 188, 24 horas.',
    'ÁUDIO COM RESUMO DA PLATAFORMA: quando a marca do áudio traz "a plataforma resumiu", use o',
    'resumo para entender o assunto principal da fala; a transcrição continua sendo o que ela disse.',
    '',
    exemplosDeEscopo(candidato),
    // O item 22 INTEIRO, e não só a primeira faixa: citar só "mensagem simples: 1 a 3 frases" fez o
    // desabafo de 58 s do Adair (18/09/2026) receber três respostas de uma frase por parágrafo, contra
    // os dois parágrafos que o ChatGPT escreveu dentro da regra dele.
    'TAMANHO: siga o item 22 do padrão, pelo TIPO do que ela escreveu. Mensagem simples: 1 a 3 frases.',
    'Dúvida comum: 3 a 6 frases. Desabafo: 1 a 4 parágrafos curtos. Quem desabafou (um áudio longo, um',
    'texto sobre a vida dela) recebe resposta de desabafo, não uma frase só. Isto sai no WhatsApp, não é ofício.',
    'E, do mesmo item: uma linha em branco depois de todo ponto final — cada frase no seu parágrafo.',
    'Não dê aula sobre regra nem sobre lei, e não liste alternativas que ninguém pediu. Quando algo',
    'não for possível, uma frase basta — e o resto da mensagem é para a pessoa, não para o assunto.',
    '',
    'Responda SÓ com o texto do rascunho. Sem aspas, sem título, sem explicação.',
    '',
    /**
     * Quem é quem — a mesma informação da decisão, e aqui ela pesa mais.
     *
     * No rascunho a IA ESCREVE, e a regra de "não inventar dado" acima ficaria impossível de
     * cumprir sem isto: perguntada sobre o número de urna ou sobre quem é da chapa, ela só
     * poderia calar. Com o bloco, ela responde com o que o gabinete informou — e a regra passa a
     * dizer exatamente isso: conversa e este bloco, nada além.
     */
    gabinete ? `Quem é quem neste mandato (informação da assessoria — use-a como fonte e não invente o que não estiver aqui):\n${gabinete}\n` : '',
    /**
     * **"Vou verificar e volto" para o que está no bloco acima** — print do Fernando Britto
     * (10/09/2026). Perguntaram se ele foi bombeiro e comandante dos salva-vidas; o rascunho disse que
     * ia verificar. Ele: *"se não tem nenhuma informação a respeito é só falar o que ele foi e deu"*.
     * A regra está no dossiê (item 2) e é repetida aqui, colada no bloco, porque regra longe do ponto
     * em que o modelo escreve não é cumprida.
     */
    gabinete
      ? 'Perguntaram o que o Capitão Martim FOI ou FEZ e o bloco acima não fala disso? Diga o que o bloco diz sobre a carreira dele e PARE — sem "vou verificar", sem "volto a responder", sem confirmar nem negar o resto.\n'
      : '',
    /**
     * **As instruções dele mandam sobre o ESTILO, e nunca sobre as proibições** — escrito assim
     * depois de ele perguntar *"a IA não segue todas as instruções?"* (05/09/2026). O que é
     * mecânico (o traço eme) virou conserto em `revisarRascunho`; o que depende de julgamento
     * continua aqui — e aqui é pedido, por isso o texto diz "literalmente".
     */
    regras
      ? `Instruções da equipe, a seguir LITERALMENTE (elas mandam sobre as regras de estilo acima, e nunca sobre a lista do que você não pode escrever):\n${regras}\n`
      : '',
    /**
     * **O modelo usou um EXEMPLO DE ESTILO como banco de respostas** — print de 09/09/2026.
     *
     * A contato escreveu *"Posso falar com algum representante?"* e o rascunho respondeu, em cinco
     * frases, que *"no período eleitoral não é possível disponibilizar o contato pessoal do
     * deputado; a forma de falar com ele pessoalmente é nos eventos públicos da agenda"* — que é a
     * resposta pronta `falar-com-deputado` parafraseada. Ele apagou e escreveu, à mão:
     * *"bom dia, somos da equipe do capitão martim do que precisa?"*
     *
     * **Medido, e o determinístico estava certo:** `pedeFalarComDeputado` devolve **null** para a
     * frase dela (o objeto tem que ser ELE), e o quadro mandou o caso para a IA, que é o desfecho
     * correto — nenhuma resposta pronta serve. O que falhou foi o que a IA fez com o prompt:
     * `falar-com-deputado` é a **6ª das 8** respostas que entram aqui, com o texto inteiro, e o
     * rótulo dizia só *"exemplos"*. **"Exemplo" convida a copiar**, e "representante" está perto de
     * "deputado" o bastante para o modelo recuperar o vizinho errado.
     *
     * O rótulo agora separa as duas coisas, que é a única correção possível no prompt: eles ensinam
     * a VOZ (tom, tamanho, pontuação), e o assunto vem sempre do que ESTA pessoa escreveu.
     */
    'AS RESPOSTAS PRONTAS DA EQUIPE, cada uma com o NOME do caso que ela atende. Servem a duas',
    'coisas, e o nome é o que separa uma da outra:',
    '',
    '1. **TOM e TAMANHO, sempre.** É assim que a equipe escreve: curto, humano, sem discurso.',
    '2. **CONTEÚDO, quando uma delas atende o caso DESTA pessoa.** Aí ela é a BASE da sua resposta:',
    '   diga o que ela diz, com as suas palavras, ajustado ao que esta pessoa escreveu. **Não invente',
    '   outra resposta para um caso que a equipe já respondeu** — nem faça perguntas que a resposta',
    '   pronta já dispensa.',
    '',
    '**Se NENHUMA atender esta pessoa, não copie o conteúdo de nenhuma.** Exemplo que fala de um tema',
    'que ela não trouxe não tem nada a ver com esta conversa, e o assunto vem SEMPRE do que ela',
    'escreveu. Olhe o NOME antes de usar: é ele que diz a que caso a resposta serve.',
    /**
     * **A regra 3 citada onde a tentação está**, e é a lição de 07/09: regra que vive longe do ponto
     * em que o modelo escreve não é cumprida. Os textos dele são cheios de `{{saudacao}}`, e agora
     * são 21 deles colados no pedido — a regra 3 fica lá em cima, no começo das instruções.
     */
    '**As respostas prontas têm {{variáveis}} dentro; você NÃO.** Escreva a saudação por extenso e o',
    'texto final, pronto para enviar — é a regra 3, e ela vale principalmente aqui.',
    /**
     * **Frase de exemplo carrega uma PREMISSA, e a premissa não vem junto** — print da Dileta
     * (09/09/2026). Ela escreveu *"Bom dia"* e *"Preciso de uma ajuda sua"*, e o rascunho respondeu
     * *"não precisa se desculpar"*. Ele: *"de onde saiu que ela pediu desculpas?"*
     *
     * **Medido: a frase aparece cinco vezes no padrão dele e a condição que a libera, uma.** A
     * repetição venceu a condição.
     *
     * Fica AQUI, colado nos exemplos, porque foi a instrução de usar as respostas prontas como BASE
     * (3.22) que abriu isto — e uma regra que corrige o efeito de outra tem que morar ao lado dela.
     */
    '',
    '**Toda frase pronta carrega uma PREMISSA sobre o que a pessoa fez.** Antes de usar uma, confira',
    'se aquilo aconteceu NESTA conversa. Não diga "não precisa se desculpar" a quem não se desculpou,',
    '"obrigado por avisar" a quem não avisou, "que pena que não vai poder ir" a quem não recusou nada,',
    'nem "obrigado pela paciência" a quem não esperou. **Afirmar o que ela fez, errado, é pior que',
    'não dizer nada**: a pessoa lê que você não a leu.',
    'O mesmo com "aqui é só voluntário, sem remuneração" e o pedido de endereço: é a resposta de quem',
    'PEDIU para trabalhar ou falou em ganhar. Quem diz que vai votar, que vai ajudar na votação ou',
    'convida o candidato para uma visita está APOIANDO — e apoio se agradece, curto.',
    '**Mas o texto do ANÚNCIO não é apoio dela.** A linha marcada "(texto do ANÚNCIO…)" foi escrita pela',
    'campanha e ela só clicou num botão: não agradeça o apoio que está ali, não a chame de apoiadora por',
    'causa dele e não construa a resposta em cima dele. Responda o que ELA escreveu.',
    'E a negativa de ajuda ("um mandato não pode doar…", CRAS) é a resposta de quem PEDIU. "Se eu',
    'pedisse ajuda, vocês ajudariam?" é hipótese, e quase sempre descrença — é a regra 13, não o pedido.',
    '**E não feche uma NEGATIVA pedindo o cadastro.** Quem acabou de ouvir que não podemos dar dinheiro',
    'nem contratar não vai entender um "me diga seu nome e cidade" no fim da mensagem: soa a formulário',
    'em cima de um não. Peça o cadastro só quando o bloco do CONTATO mandar pedir.',
    '',
    exemplos,
  ]
    .filter((l) => l !== null)
    .join('\n');
}

/**
 * O corpo da requisição do rascunho.
 *
 * `max_tokens` maior que o da decisão porque aqui a saída é texto E o pensamento do Opus 5 cabe
 * dentro dele (ver `montarRequisicao`). O texto continua curto pelo prompt, não pelo teto.
 *
 * `effort: 'medium'` e não `'low'`: este é o único caminho em que uma frase gerada pode chegar a
 * um eleitor sem ninguém ler. Economizar esforço aqui é economizar no lugar errado.
 *
 * A conversa entra INTEIRA (até o teto de `montarConversa`): o caso de uso é justamente o texto
 * longo, e cortar o começo é como se perde o que a pessoa realmente perguntou.
 */
/**
 * O esquema do rascunho.
 *
 * Passou a ter `confianca` e `motivo` quando o envio automático entrou (20/08/2026): sem um
 * número devolvido pela própria IA não há como aplicar limiar nenhum. `precisaDeRevisao` é o
 * canal para ela **se autodenunciar** — é barato perguntar, e uma IA que hesita é exatamente o
 * caso que não pode sair sozinho.
 */
export function esquemaDoRascunho() {
  const opcao = {
    type: 'object',
    additionalProperties: false,
    required: ['texto', 'confianca', 'precisaDeRevisao', 'naoHaOQueResponder', 'naoCabePedirOCadastro'],
    properties: {
      texto: {
        type: 'string',
        description:
          'A resposta pronta para enviar, na voz do candidato (padrão de atendimento acima). Sem marcador, sem colchete.',
      },
      confianca: {
        type: 'number',
        description:
          'De 0 a 1. Quão seguro você está de que este texto pode ser enviado SEM revisão humana. ' +
          'Abaixo de 0,9 alguém lê antes. Na dúvida, baixe.',
      },
      precisaDeRevisao: {
        type: 'boolean',
        description:
          'true se um humano precisa ler antes de enviar: assunto sensível, dado que você não ' +
          'tem certeza, promessa, qualquer coisa que possa comprometer o mandato.',
      },
      motivo: {
        type: 'string',
        description:
          'Em até 5 palavras, o que você considerou importante responder. Aparece na tela.',
      },
      /**
       * **O canal para ela dizer que não há o que responder** — regra 16, de 24/09/2026.
       *
       * É o irmão de `precisaDeRevisao`: os dois existem porque **é barato perguntar**, e a única
       * coisa na cadeia que consegue dizer *"isto não faz sentido"* é quem leu a conversa. Um
       * detector para "a fala dela não tem contexto" seria a lista que não fecha — e na direção
       * cara, porque errar apaga a fala de quem falou de verdade.
       *
       * **`texto` continua obrigatório**: o painel só honra a abstenção quando não há pergunta
       * pendente e a mensagem do momento está disponível, e nos outros casos o texto é o que sai.
       */
      /**
       * **O canal para ela dizer que o formulário não cabe** — 24/09/2026, ver a EXCEÇÃO no bloco do
       * contato. Irmão do `naoHaOQueResponder`: as três travas que existiam respondem *"já temos o
       * cadastro?"*, e nenhuma respondia *"cabe pedir agora?"*.
       *
       * **Sem efeito nenhum quando o painel não ia pedir**: a ordem do formulário só entra no prompt
       * com `pedirDados`, então marcar isto numa conversa em que ninguém ia pedir não muda nada.
       */
      naoCabePedirOCadastro: {
        type: 'boolean',
        description:
          'true quando pedir o nome e a cidade agora soaria como se ninguém tivesse lido o que ' +
          'ela escreveu: despedida, só carinho, ela dizendo que não é do Rio Grande do Sul. Na ' +
          'dúvida, deixe false e peça.',
      },
      naoHaOQueResponder: {
        type: 'boolean',
        description:
          'true quando a fala dela não pede nada e não dá para saber a que se refere (pedaço de ' +
          'frase, comentário solto, texto que parece de outra conversa). NÃO marque quando ela ' +
          'pergunta ou pede algo e falta o dado, nem quando o assunto é difícil. Mesmo marcando, ' +
          'escreva em texto a melhor resposta segura que conseguir.',
      },
    },
  };

  return {
    type: 'object',
    additionalProperties: false,
    required: ['opcoes'],
    properties: {
      /**
       * **SEM `minItems` NEM `maxItems` — e foi isto que derrubou o treino** (16/09/2026). Relato dele:
       * *"o modo de treino falhou"*. A documentação das saídas estruturadas da Anthropic diz, com
       * todas as letras: `minItems` só aceita **0 ou 1**, e `maxItems` **não é aceito**; qualquer outra
       * coisa volta **400**. A v3.61 mandava `minItems: 3, maxItems: 3` e a v3.62 `1`/`1` — **nos dois
       * modos, todo rascunho numa casa Claude voltava erro.** Nenhum teste pegou porque nenhum teste
       * chama a API; nenhum verificador pegou porque o esquema é JSON válido.
       *
       * **Os SDKs Python e TypeScript tiram essas restrições sozinhos antes de mandar** — e é por isso
       * que o erro não aparece nos exemplos de lugar nenhum. **Esta extensão usa `fetch` cru**, então
       * o que se escreve aqui vai literal. A contagem mora em dois lugares que a API não recusa: o
       * `description` (e o bloco do contato) e `validarRascunho`, que corta em três e descarta vazia e
       * repetida. `tests/ia.test.mjs` varre os três esquemas atrás de palavra-chave proibida.
       */
      opcoes: {
        type: 'array',
        description: 'UMA resposta para a mensagem dela, pronta para enviar.',
        items: opcao,
      },
    },
  };
}

export function montarRequisicaoRascunho({ sistema, contato, modelo = MODELO_PADRAO }) {
  return corpo({
    sistema,
    contato,
    modelo,
    esquema: esquemaDoRascunho(),
    nome: 'rascunho',
    esforco: 'medium',
    // 8192 desde 18/09/2026, quando o rascunho passou para um modelo forte (gpt-5): o raciocínio
    // cabe DENTRO do teto e, com ~10 mil tokens de prompt, 4096 arriscava o texto sair truncado.
    // Teto não é gasto — paga-se o que o modelo produz.
    maxTokens: 8192,
  });
}

/**
 * **O formulário que fecha o rascunho quando falta cadastro** — e ele é uma string só de propósito.
 *
 * A linha `Nome , Cidade` é o INVARIANTE que `templates.ehPedidoDeDados` reconhece. Quem chama usa
 * esta mesma constante como PISO: se a IA não copiar o bloco, o painel o acrescenta. Duas redações
 * (uma no prompt, outra no piso) divergiriam na primeira reescrita, e o custo é conhecido — a
 * rodada deixa de enxergar que o pedido saiu e pede de novo na passada seguinte.
 */
export const PEDIDO_DE_DADOS_NO_RASCUNHO = [
  'Para eu salvar seu contato e melhorar o atendimento, me informe, por favor:',
  '',
  'Nome , Cidade',
  '',
  '(exemplo: Pedro Silva , Porto Alegre)',
].join('\n');

/** Apresentação explícita vale mesmo sem ter sido gravada no cadastro. */
export function nomeApresentado(mensagens = []) {
  return mensagens.some((m) => {
    if (m.de === 'nos' || m.sistema || m.anuncio) return false;
    const t = String(m.texto || '').trim();
    // "Mei nome é  <nome completo>" (26/11/2026): o erro de digitação no "meu" fazia o
    // rascunho pedir de novo o nome que ele deu três dias antes.
    const match = /^(?:eu sou|sou|me chamo|me[uio]\s+nome\s+[ée])\s+([\p{L}][\p{L}'’-]*(?:\s+[\p{L}][\p{L}'’-]*){1,4})[.!]?$/iu.exec(t);
    if (!match) return false;
    const partes = match[1].split(/\s+/);
    return !/^(?:de|do|da|o|a|um|uma|presidente|diretor|professor|policial|morador|empresario|empresário)\b/i.test(match[1]) &&
      partes.every((v) => /^(?:da|de|do|dos|das)$/i.test(v) || /^\p{Lu}/u.test(v));
  });
}

/**
 * **NÃO SE PEDE A CIDADE QUE ELA ACABOU DE ESCREVER** (05/11/2026, print do sergio: *"Bom dia"* /
 * *"Aqui do cacequi"* recebeu a tecla 4 — nome E cidade — com o popup *"Cidade a gravar: Cacequi"*
 * aberto ao lado).
 *
 * **Medido: o parser acertou.** `extract(['Bom dia','Aqui do cacequi'])` devolve Cacequi com
 * confiança **exata**; o que faltava era a escolha do que pedir olhar só o CAMPO do cadastro, que
 * ainda está vazio porque cidade de palpite espera o clique dele (a regra de 31/08, que não muda).
 *
 * Então o pedido tem TRÊS formas e não duas: tudo, só a cidade, e agora **só o nome**.
 *
 * `cidadeNoTexto` é separado de `campos.Cidade` de propósito — um é o que já está gravado, o outro
 * é o que ela escreveu nesta conversa, e juntá-los faria o popup de confirmação perder sentido.
 */
const PEDIDO_SO_DA_CIDADE =
  'Para eu salvar seu contato e melhorar o atendimento, me diga, por favor, de qual cidade você é.';
const PEDIDO_SO_DO_NOME =
  'Para eu salvar seu contato e melhorar o atendimento, me diga, por favor, o seu nome.';

/**
 * **O nome do cadastro só conta se for nome de gente** — print dele (11/11/2026): Nome valendo o
 * próprio TELEFONE ("5551…") e cidade vazia, e o rascunho não pediu nada. O bloco do contato dizia
 * "Já temos no cadastro — Nome: 5551…" e, duas linhas abaixo, mandava pedir o nome: duas ordens
 * opostas, e a IA ficou com a que dispensava. Uma conta só, para o pedido e para a linha do que
 * já temos, senão elas voltam a discordar.
 */
export function nomeDoCadastroServe(nome) {
  const n = String(nome || '').replace(/\[[^\]]*\]/g, '').trim();
  return plausivelNome(n) && !/^(?:sem nome|desconhecido|contato|novo|cliente)$/i.test(n);
}

export function pedidoDeCadastroDoRascunho(mensagens = [], campos = {}, { cidadeNoTexto = false } = {}) {
  const temCidade = !!String(campos.Cidade || '').trim() || !!cidadeNoTexto;
  const outroFalante = mensagens.some((m) => m.de !== 'nos' &&
    /(?:usando|com) (?:o )?(?:telefone|celular) (?:do|da|de)|(?:telefone|celular) do meu marido/i.test(m.texto || ''));
  const temNomeCadastro = !outroFalante && nomeDoCadastroServe(campos.Nome);
  if (!nomeApresentado(mensagens) && !temNomeCadastro) return temCidade ? PEDIDO_SO_DO_NOME : PEDIDO_DE_DADOS_NO_RASCUNHO;
  return temCidade ? '' : PEDIDO_SO_DA_CIDADE;
}

/**
 * **Tira do fim do rascunho o formulário LITERAL**, quando a própria IA disse que ele não cabe.
 *
 * O bloco é ditado por nós, palavra por palavra (`PEDIDO_DE_DADOS_NO_RASCUNHO`), e é o mesmo que o
 * PISO do painel acrescenta — então tirá-lo é mecânico, como a saudação errada e a frase da
 * transcrição, e não é reescrever no lugar da IA.
 *
 * **Só o literal.** Uma paráfrase dela continua passando: reconhecer "isto é um pedido de cadastro
 * escrito de outro jeito" é `templates.ehPedidoDeDados`, e apagar frase por semelhança é o começo
 * de reescrever o texto — a fronteira que este projeto segura desde o começo.
 */
export function semOFormulario(texto) {
  const t = String(texto || '');
  if (!t.includes(PEDIDO_DE_DADOS_NO_RASCUNHO)) return t;
  return t.split(PEDIDO_DE_DADOS_NO_RASCUNHO).join('').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * **Tira do rascunho a frase que fala de TRANSCRIÇÃO** — print do Jose Carlos (12/09/2026).
 *
 * O rascunho respondeu *"A transcrição do seu áudio chegou aqui e eu li o que você falou."*, e ele:
 * *"a pessoa nem sabe o que é isso e não precisa saber, é só responder que ouvimos; essa resposta
 * tirou credibilidade"*.
 *
 * **É conserto e não aviso** pela disciplina desta função: mecânico e sem julgamento vira correção
 * (a saudação errada, o traço eme, "gabinete"), e aqui não há nada a julgar — a palavra é
 * vocabulário da nossa máquina e **não existe mensagem em que ela caiba** para um eleitor. E não
 * pode ser trava que barra: ele já cortou isso hoje (*"não parar todo tempo para eu revisar"*).
 *
 * **Sai a FRASE inteira, não a palavra:** trocar "transcrição" por "áudio" deixaria *"o áudio do seu
 * áudio chegou aqui e eu li o que você falou"*. A frase que fala do mecanismo é sempre inteira sobre
 * o mecanismo, então o que fica em volta continua de pé — medido no texto da print.
 *
 * **O piso existe para o texto não virar farelo:** se depois do corte sobrar menos de 40 caracteres,
 * nada é removido e quem chama recebe `null` (vira aviso). Rascunho pela metade saindo sozinho é
 * pior que a frase errada.
 */
export function semFalarDeTranscricao(texto) {
  const bruto = String(texto || '');
  if (!/transcri/i.test(bruto)) return null;
  let mexeu = false;
  const linhas = bruto.split('\n').map((linha) => {
    if (!/transcri/i.test(linha)) return linha;
    const frases = linha.split(/(?<=[.!?])\s+/);
    const ficam = frases.filter((f) => !/transcri/i.test(f));
    // Linha que era SO a frase do mecanismo desaparece inteira -- o piso no fim e que protege
    // o texto de virar farelo, e foi este `!ficam.length` que deixou o caso da print passar.
    if (ficam.length === frases.length) return linha;
    mexeu = true;
    return ficam.join(' ').trim();
  });
  if (!mexeu) return null;
  const novo = linhas.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return novo.length >= 40 ? novo : null;
}

/**
 * **"AQUI É O WHATSAPP DO CAPITÃO MARTIM" NÃO É COMO NOS APRESENTAMOS** — print dele
 * (22/09/2026), com o rascunho abrindo assim para quem chegou pelo anúncio perguntando de vaga:
 * *"a mensagem mudou para whatsapp do capitão martim, não gostei, era pra estar equipe ou
 * assessoria do capitão martim e nesse caso nem era necessário se identificar"*.
 *
 * **São duas correções e elas moram em lugares diferentes.** *"Nem era necessário"* é julgamento
 * — quando cabe apresentação e quando não cabe —, e isso ficou no prompt (a VOZ da pessoa nova, e
 * a regra 9). **Já O NOME está errado sempre**: quem atende é a equipe, e é o que a regra 9 manda
 * dizer desde 09/09 — então é mecânico, como o "gabinete" e a transcrição.
 *
 * **O WhatsApp PESSOAL dele continua intocado** (*"não passamos o WhatsApp pessoal do Capitão
 * Martim"* é a resposta `falar-com-deputado`, e é a frase certa): a troca exige a moldura de
 * apresentação na mesma frase e desiste havendo "pessoal"/"particular".
 */
const SE_APRESENTA_COMO_O_WHATSAPP =
  /\b(?:aqui|est[ae]|isto|isso)\s+(?:é|e)(?=\s)|\bfalando\s+com\b|\bvoc[êe]\s+(?:está|esta)\s+n[oa]\b/i;
const O_WHATSAPP_DELE =
  /\bo\s+whats(?:app)?\s+(?:oficial\s+)?(?:do\s+(?:capit[ãa]o\s+)?martim|dele)\b/gi;
const NAO_E_APRESENTACAO = /\bpessoal\b|\bparticular\b|\bn[úu]mero\b/i;
const ABRE_COM_ESTE_E = /^(?:este|esse|isto|isso)\s+(é|e)(?=\s)/i;

export function semDizerQueEOWhatsAppDele(texto, candidato = null) {
  const bruto = String(texto || '');
  if (!O_WHATSAPP_DELE.test(bruto)) {
    O_WHATSAPP_DELE.lastIndex = 0;
    return null;
  }
  O_WHATSAPP_DELE.lastIndex = 0;
  let mexeu = false;
  const linhas = bruto.split('\n').map((linha) =>
    linha
      .split(/(?<=[.!?])\s+/)
      .map((frase) => {
        if (NAO_E_APRESENTACAO.test(frase)) return frase;
        if (!SE_APRESENTA_COMO_O_WHATSAPP.test(frase)) return frase;
        O_WHATSAPP_DELE.lastIndex = 0;
        if (!O_WHATSAPP_DELE.test(frase)) return frase;
        O_WHATSAPP_DELE.lastIndex = 0;
        mexeu = true;
        // "Este é a equipe" nao concorda; quem se apresenta diz "Aqui e".
        return frase
          .replace(ABRE_COM_ESTE_E, (_m, verbo) => `Aqui ${verbo}`)
          .replace(O_WHATSAPP_DELE, `a equipe ${quemE(candidato).de}`);
      })
      .join(' ')
  );
  return mexeu ? linhas.join('\n') : null;
}

/**
 * **A SAUDACAO ABRE O CONTATO, NAO CADA MENSAGEM** — relato dele (15/09/2026): *"a IA tem
 * agradecido multiplas vezes pelo apoio e dado boa tarde multiplas vezes, uma mensagem apos a
 * outra; ela nao consegue ver o contexto da conversa?"*.
 *
 * **Medido: ela ve, e esta funcao e que era a maquina de repetir.** O bloco do contato ja manda a
 * conversa inteira com "NOS"/"ELA", ja marca o que foi respondido, a VOZ ja diz *"nao abra saudacao
 * como se fosse o primeiro contato"* e a regra de 12/09 ja diz *"NAO REPITA o que ja dissemos"*.
 * Mesmo assim o rascunho que repetia *"Boa tarde! Obrigado pelo apoio"* saiu com **zero avisos** —
 * e, quando a IA abria com a saudacao ERRADA, `revisarRascunho` a **consertava**: o unico efeito
 * dela nesse caso era deixar a segunda saudacao do dia bem-formada.
 *
 * Somava-se a posicao: a linha *"se abrir com saudacao, a correta agora e X"* e a **segunda** do
 * bloco, e a VOZ so aparece depois da conversa inteira. E a licao do item 22 (07/09) outra vez —
 * **regra longe do ponto em que o modelo escreve nao e cumprida** —, e a saida e a mesma da saudacao
 * errada, do "gabinete" e da transcricao: **mecanico vira conserto.**
 *
 * @param {string} texto
 * @returns {string|null} o texto sem a abertura, ou `null` se nao havia saudacao
 */
const ABERTURA_DE_SAUDACAO = /^\s*(bom\s+dia|boa\s+tarde|boa\s+noite)\b[\s,!.:;–—-]*/i;

export function semSaudacao(texto) {
  const bruto = String(texto || '');
  if (!ABERTURA_DE_SAUDACAO.test(bruto)) return null;
  const novo = bruto.replace(ABERTURA_DE_SAUDACAO, '').trimStart();
  if (!novo) return null;
  return novo.charAt(0).toUpperCase() + novo.slice(1);
}

/** Palavras que nao carregam conteudo — duas frases que so as compartilham nao dizem o mesmo. */
const PALAVRAS_SEM_CONTEUDO = new Set(
  (
    'a o as os um uma uns umas de do da dos das e em no na nos nas por para pra com que se ' +
    'sua seu suas seus nosso nossa nossos nossas isso isto muito mais ja aqui ao aos eu voce ' +
    'nao sim tem ter esta estao foi sao te lhe me'
  ).split(/\s+/)
);

const conteudoDaFrase = (f) =>
  semAcentoIA(f)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !PALAVRAS_SEM_CONTEUDO.has(w));

const emFrases = (t) =>
  String(t || '')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((f) => f.trim())
    .filter(Boolean);

/**
 * **Ela perguntou como o Capitão Martim ESTÁ?** (17/09/2026) — cortesia, não pedido de dado. Casa só a
 * pergunta pelo estado dele: o nome tem de vir colado no verbo e a frase tem de acabar ali (ou em "bem",
 * "hoje", "de saúde"), senão *"como está o capitão nas pesquisas?"* e *"como vai o deputado votar?"*
 * virariam carinho. `ele` sozinho fica de fora: sem o nome, não se sabe de quem é.
 */
export function perguntaComoEleEsta(texto) {
  const t = semAcentoIA(String(texto || '')).toLowerCase();
  const ELE = '(?:o\\s+)?(?:nosso\\s+)?(?:capitao|martim|deputado)(?:\\s+martim)?';
  const FIM = '\\s*(?:$|[?!.,]|\\s+(?:hoje|ai|bem|de saude)\\b)';
  return (
    new RegExp(`(?:^|[^a-z])como\\s+(?:e\\s+que\\s+)?(?:esta|ta|vai|anda)\\s+${ELE}${FIM}`).test(t) ||
    new RegExp(`(?:^|[^a-z])${ELE}\\s+(?:esta|ta|anda)\\s+bem\\s*(?:$|[?!.,])`).test(t) ||
    new RegExp(`(?:^|[^a-z])tudo\\s+(?:bem|certo|tranquilo)\\s+com\\s+${ELE}\\s*(?:$|[?!.,])`).test(t)
  );
}

/**
 * **A frase que reescreve o que nos acabamos de dizer SAI** — a outra metade do mesmo relato: o
 * *"obrigado pelo apoio"* mandado duas vezes seguidas.
 *
 * **A regra e a de 12/09 (*"repeticao e o maior sinal de maquina"*), agora mecanica.** A comparacao
 * e por PALAVRA DE CONTEUDO contra a NOSSA ULTIMA fala: uma frase do rascunho sai quando 80% das
 * palavras que ela carrega ja estao numa frase que acabou de sair. Nao e semelhanca de assunto — e
 * a mesma frase com outra roupa, que e exatamente o que o modelo escreve quando nao tem o que
 * acrescentar.
 *
 * **Tres guardas, e sao elas que tornam isto seguro:**
 * - **Pergunta nunca sai** — perguntar de novo e uma acao (o endereco que veio errado, a cidade que
 *   faltou), e nao repeticao de cortesia.
 * - **Frase com menos de duas palavras de conteudo nao conta** — senao *"Claro!"* casaria com
 *   qualquer coisa.
 * - **Piso de 40 caracteres**, como em `semFalarDeTranscricao`: se tirar deixasse farelo, o texto
 *   fica inteiro e o aviso diz que ele repete — quem decide ai e ele.
 *
 * Olha so a NOSSA ULTIMA mensagem, e nao a conversa inteira: retomar em outro dia o que se disse
 * semana passada e conversa; dizer de novo o que acabou de sair e maquina.
 *
 * @param {string} texto o rascunho
 * @param {string} nossaUltima a ultima mensagem que NOS mandamos
 * @returns {string|null} o texto sem as frases repetidas, ou `null` se nada saiu
 */
export function semRepetirONosso(texto, nossaUltima) {
  const bruto = String(texto || '');
  const nossas = emFrases(nossaUltima)
    .map((f) => new Set(conteudoDaFrase(f)))
    .filter((c) => c.size >= 2);
  if (!bruto.trim() || !nossas.length) return null;

  const frases = emFrases(bruto);
  const ficam = frases.filter((f) => {
    if (f.includes('?')) return true;
    const palavras = conteudoDaFrase(f);
    if (palavras.length < 2) return true;
    return !nossas.some((c) => palavras.filter((w) => c.has(w)).length / palavras.length >= 0.8);
  });
  if (ficam.length === frases.length) return null;
  let novo = ficam.join(' ').trim();
  /**
   * **Cortada a abertura, o "também" da frase seguinte fica sem antecedente** (o Cleomar, 25/11/2026:
   * o rascunho saiu "Agradeço também por lembrar que..."). Se a primeira frase foi tirada, o "também"
   * no começo do que sobrou sai junto.
   */
  if (ficam[0] !== frases[0]) {
    novo = novo.replace(/^(\p{L}+\s+)?tamb[ée]m,?\s+/iu, (_, antes) => antes || '');
    novo = novo.charAt(0).toUpperCase() + novo.slice(1);
  }
  return novo.length >= 40 ? novo : null;
}

/** O rascunho inteiro e a nossa ultima mensagem outra vez? (o caso em que nao sobra nada a tirar) */
export function soRepeteONosso(texto, nossaUltima) {
  const frases = emFrases(texto);
  if (!frases.length) return false;
  const nossas = emFrases(nossaUltima)
    .map((f) => new Set(conteudoDaFrase(f)))
    .filter((c) => c.size >= 2);
  if (!nossas.length) return false;
  return frases.every((f) => {
    if (f.includes('?')) return false;
    const palavras = conteudoDaFrase(f);
    if (palavras.length < 2) return true;
    return nossas.some((c) => palavras.filter((w) => c.has(w)).length / palavras.length >= 0.8);
  });
}

/**
 * **O nome do anúncio, curto** — print da Leonir (12/09/2026).
 *
 * A marca da mensagem diz à IA *"(texto do ANÚNCIO <nome> em que ela clicou — escrito pela campanha,
 * não por ela)"*, e o nome vem do que ele cadastrou na Config ou, faltando isso, do `headline` do
 * Facebook. **O `headline` é um parágrafo de campanha**: no caso medido tinha 277 caracteres e dizia
 * *"Tenho orgulho de contar com esse apoio… Vote Capitão Martim, deputado estadual. 10122"* — e
 * entrava inteiro dentro da marca, no meio da linha da conversa. O rascunho abriu agradecendo *"o seu
 * apoio ao Flávio, ao Zucco e ao Capitão Martim"*, apoio que ela nunca declarou.
 *
 * **Marca que carrega o texto que a IA deveria ignorar não avisa: abastece.** O nome serve a uma
 * coisa só — dizer QUAL anúncio —, então o corte é de tamanho, e é aqui (puro e testado) em vez de
 * no painel, que nenhuma suíte importa.
 */
export const LIMITE_NOME_DO_ANUNCIO = 60;

export function nomeCurtoDeAnuncio(bruto) {
  const t = String(bruto || '').replace(/\s+/g, ' ').trim();
  return t.length > LIMITE_NOME_DO_ANUNCIO ? cortar(t, LIMITE_NOME_DO_ANUNCIO - 1) + '\u2026' : t;
}

/** O bloco do contato para o rascunho: a conversa com folga, porque é dela que ele precisa. */
/**
 * **Quanto do atendimento anterior vai.** O fim dele, que é o que tem a ver com hoje, e cortado: a
 * sessão comum tem dezenas de mensagens (uma medida em 30/08 tinha 168), e o bloco do contato não é
 * cacheado — cada linha aqui é paga em toda chamada. 30 falas de até 600 caracteres somam no máximo
 * ~5 mil tokens, US$ 0,005 por rascunho no Haiku; o caso comum fica muito abaixo disso.
 */
export const ANTERIOR_MAX_FALAS = 30;
export const ANTERIOR_MAX_CARACTERES = 600;

/**
 * **Como uma mensagem SEM TEXTO aparece para a IA** — pedido dele (16/09/2026), depois de ver que
 * figura, vídeo, documento e áudio sem transcrição sumiam da conversa que ela lê.
 *
 * Devolve a linha a pôr no lugar do texto, ou `''` quando a mensagem tem texto (aí ela vai como é).
 * O aviso da plataforma (`sistema`) também vira linha: *"ela mandou algo e não chegou"* é diferente
 * de *"ela não mandou nada"* — a lição do Carlos (02/09), agora do lado da IA.
 *
 * @param {{tipo?:string, texto?:string, sistema?:boolean}} m
 */
/**
 * **O resumo da IA da plataforma, pronto para ir na marca do áudio** (10/11/2026, ver
 * `mob.mensagemDoBanco`). Só para áudio TRANSCRITO, e cortado: é contexto, não a fala dela — quem
 * manda continua sendo a transcrição. Vazio quando não há resumo (a plataforma velha não tem).
 */
export function resumoDoAudio(m) {
  if (!m?.transcrito) return '';
  return cortar(String(m?.resumoDaPlataforma || '').replace(/\s+/g, ' ').trim(), 200);
}

/**
 * **A marca da TRANSCRIÇÃO diz de onde veio a fala** — print dele (11/11/2026): um vídeo repassado
 * ("STF = DONOS DO BRASIL") recebeu *"Eu entendo a sua indignação..."*, e ele perguntou se a IA
 * abriu o link. Não abriu: **a plataforma transcreve o que se FALA dentro dos vídeos** (medido na
 * semana: 686 de 806 vídeos com `transcricao`), e o painel marcava tudo como "(áudio, transcrito
 * automaticamente)" — a IA leu o discurso do vídeo como a voz da eleitora.
 *
 * **Vídeo é repasse** (`cortesia.ehRepasse` já diz isso desde 05/09): o que se fala nele é material
 * que circula, não fala dela nem dirigida a nós — a mesma classe do áudio encaminhado (07/09).
 * Devolve só o PREFIXO, sem o texto; quem monta a linha é o painel.
 */
export function rotuloDaTranscricao(m) {
  if (!m?.transcrito) return '';
  const resumo = resumoDoAudio(m);
  const daPlataforma = resumo ? `; a plataforma resumiu: "${resumo}"` : '';
  if (String(m?.tipo || '').toUpperCase() === 'VIDEO') {
    return `(VÍDEO que ela mandou — é o que se FALA dentro do vídeo, transcrito automaticamente${daPlataforma}. ` +
      'Quase sempre é material repassado de outra pessoa: NÃO é fala dela nem é dirigido a nós. ' +
      'Não responda ao discurso do vídeo; responda ao gesto de compartilhar e ao que ELA escreveu)';
  }
  return `(áudio, transcrito automaticamente${daPlataforma})`;
}

export function marcaDeMidia(m) {
  if (String(m?.texto || '').trim()) return '';
  if (m?.sistema) return '(ela mandou uma mensagem que não chegou legível até aqui)';
  const tipo = String(m?.tipo || '').toUpperCase();
  const nome = {
    IMAGE: 'uma IMAGEM',
    STICKER: 'uma FIGURINHA',
    VIDEO: 'um VÍDEO',
    DOCUMENT: 'um DOCUMENTO',
    AUDIO: 'um ÁUDIO (sem texto)',
  }[tipo];
  return nome ? `(ela mandou ${nome} — o conteúdo não aparece aqui)` : '';
}

/**
 * **O "agradeço as informações / estamos atentos" JÁ SAIU depois da denúncia?** — print de
 * 31/10/2026: *"fica mandando essa mesma mensagem"*.
 *
 * A linha DENÚNCIA do bloco do contato lê a conversa INTEIRA (de propósito, desde 23/09: quem trouxe
 * a acusação ontem segue nela hoje) e manda *"agradeça as informações e diga que estamos atentos"*.
 * Sem saber que isso já foi dito, ela manda dizer DE NOVO a cada corrente nova — é a lição de 15/10
 * escrita no `NÃO REPITA`: **toda regra que obriga um CONTEÚDO é uma hipótese de repetição**, e
 * esta ganhava da regra anti-repetição por ser mais específica e estar mais perto do fim.
 *
 * Casa o agradecimento pela FORMA, nas variações que a própria IA usou nas prints (15/10 e 31/10).
 */
export const AGRADECEU_A_DENUNCIA =
  /(estamos|seguimos|sigo|estou|fico|ficamos|vamos\s+seguir)\s+(atent[oa]s?|acompanhando)|acompanhando\s+(o\s+assunto|a\s+situa|as\s+informa|de\s+perto|situa)|agrade[cç]\p{L}*\s+(as|pelas|a|pela|por)\s+(informa|compartilh|trazer|avisar|essa\s+informa)|obrigad[oa]\s+(pelas?|por)\s+(informa|compartilh|trazer|avisar)/iu;

/**
 * **O TOM JURÍDICO** — ver `AVISOS_QUE_IMPEDEM_ENVIO.tomJuridico` (05/11/2026, a Noeli).
 *
 * A lista é de FORMAS de anunciar que não se vai afirmar, e é curta de propósito. Ela não barra
 * dizer que vamos verificar (*"vou verificar isso"* é a frase que a regra 5 dá como exemplo do que
 * se PODE dizer com verdade) nem encaminhar para fora.
 */
const TOM_JURIDICO =
  /n[ãa]o\s+(tenho|temos|h[áa])\s+nada\s+que\s+(confirme|comprove|ateste)|n[ãa]o\s+(tenho|temos|da|d[áa])\s+(como\s+)?(confirmar|verificar|atestar|comprovar|afirmar)(?!\s+nada\b)|prefiro\s+n[ãa]o\s+(afirmar|comentar|opinar|me\s+manifestar)|n[ãa]o\s+(posso|poderia|vou)\s+(confirmar|afirmar|atestar|comprovar)|n[ãa]o\s+(consigo|conseguimos)\s+(confirmar|afirmar|atestar|comprovar|verificar)(?!\s+nada\b)|sem\s+(como\s+)?confirmar|n[ãa]o\s+(me\s+)?cabe\s+(afirmar|confirmar|opinar)/i;

/**
 * **O tom jurídico pede REESCRITA, não só aviso** (18/11/2026, a Evani: *"não tenho nada que
 * confirme isso... não tenho como afirmar experiências pessoais"*). O aviso parava o rascunho na
 * frente dele; a reescrita que já existe para os tons (`ia-cliente.rascunhar`) tenta uma vez.
 */
export function falhasTomJuridico(texto) {
  return TOM_JURIDICO.test(semAcentoIA(String(texto || '')))
    ? ['não anuncie que não pode confirmar, verificar ou afirmar (soa nota jurídica): responda leve e curto, sem esse anúncio']
    : [];
}

/** Pede reescrita, sem criar trava de envio: apoio/repasse não pede recibo de denúncia. */
export function falhasDeFormulaDeDenuncia(texto, mensagens = []) {
  const t = semAcentoIA(String(texto || ''));
  if (!/\b(?:agradeco\s+(?:as|pelas)\s+informacoes|estamos\s+atentos)\b/.test(t)) return [];
  const denuncias = mensagens
    .map(m => typeof m === 'string' ? { de: 'contato', texto: m } : m)
    .filter(m => m && m.de !== 'nos' && !m.anuncio && !m.geradaPeloAnuncio && !repasseParaIA(m))
    .map(m => trouxeDenuncia(m.texto)).filter(Boolean);
  // Uma denúncia local continua local mesmo se outra mensagem xingou o adversário.
  if (denuncias.some(d => !d.contraOAdversario)) return [];
  return ['fórmula de denúncia fora de denúncia local: não diga "agradeço as informações" nem "estamos atentos"; responda ao conteúdo próprio com naturalidade ou agradeça brevemente o repasse'];
}

/**
 * **Parabéns tem de dizer PELO QUÊ** (o Pedro, 23/11/2026): ele contou que entrou no livro dos
 * Fuzileiros Navais do Sul, e o rascunho saiu "Parabéns por essa conquista tão especial" — que serve
 * para qualquer um, e por isso soa como quem não leu. Ele mandou o texto que cita os Fuzileiros.
 * Pede UMA reescrita quando o parabéns não repete nenhuma palavra de conteúdo do que ela contou.
 */
const PALAVRAS_FRACAS_PARABENS = new Set(['parabens', 'conquista', 'especial', 'muito', 'sempre', 'hoje', 'ontem', 'deste',
  'desse', 'dessa', 'nosso', 'nossa', 'minha', 'meu', 'voce', 'voces', 'graca', 'deus', 'obrigado', 'obrigada', 'bom', 'boa',
  'futura', 'futuro', 'agora', 'entao', 'tambem', 'quando', 'porque', 'senhor', 'capitao', 'martim', 'deputado',
  'abraco', 'abracos', 'grande', 'abencoe', 'abencoado', 'abencoada', 'jesus', 'cristo', 'feliz', 'saude', 'caminhada']);

/**
 * **O abraço no fim não vai em toda mensagem** (23/11/2026, ele: *"botar em todas mensagens um grande
 * abraço no final está se tornando em repetição de mensagens"*). As conferências de tom EXIGIAM o
 * abraço; agora ele é opcional, e esta pede reescrita quando a nossa última mensagem já fechou com ele.
 */
const FECHA_COM_ABRACO = /abra[çc]o\p{L}*\s*[!.🙏🤗❤️\s]*$/iu;

export function falhasDeAbracoRepetido(texto, mensagens = []) {
  if (!FECHA_COM_ABRACO.test(String(texto || '').trim())) return [];
  const nossas = mensagens.map(m => typeof m === 'string' ? null : m).filter(m => m && m.de === 'nos');
  const ultima = nossas[nossas.length - 1];
  if (!ultima || !/abra[çc]o/i.test(String(ultima.texto || '').slice(-120))) return [];
  return ['a nossa última mensagem já fechou com abraço: termine de outro jeito, sem repetir o abraço'];
}

/**
 * **Abster-se com pergunta pendente pede reescrita** (o Marcelo, 23/11/2026): *"Quem é o Sr? Por
 * favor."* e a IA marcou "não há o que responder", com o texto em branco — o caso ia para ele sem
 * rascunho nenhum. Pergunta dela (com letra, fora de repasse) desde a nossa última fala: responda.
 */
export function falhasDeAbstencaoComPergunta(decisao, mensagens = []) {
  let d = decisao;
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch (_) { return []; } }
  if (!d || d.naoHaOQueResponder !== true || String(d.texto || '').trim()) return [];
  const lista = mensagens.map(m => typeof m === 'string' ? { de: 'contato', texto: m } : m).filter(Boolean);
  let corte = -1;
  lista.forEach((m, i) => { if (m.de === 'nos') corte = i; });
  const pergunta = lista.slice(corte + 1)
    .filter(m => m.de !== 'nos' && !m.anuncio && !m.geradaPeloAnuncio && !repasseParaIA(m))
    .some(m => { const t = String(m.texto || '').replace(/https?:\/\/\S+/g, ' '); return t.includes('?') && /\p{L}/u.test(t); });
  return pergunta ? ['ela fez uma pergunta direta: responda a pergunta (não marque "não há o que responder")'] : [];
}

export function falhasDeParabensGenerico(texto, mensagens = []) {
  const t = semAcentoIA(String(texto || '')).toLowerCase();
  if (!/\bparabens\b/.test(t)) return [];
  const lista = mensagens.map(m => typeof m === 'string' ? { de: 'contato', texto: m } : m).filter(Boolean);
  let corte = -1;
  lista.forEach((m, i) => { if (m.de === 'nos') corte = i; });
  const dela = lista.slice(corte + 1)
    .filter(m => m.de !== 'nos' && !m.anuncio && !m.geradaPeloAnuncio && !repasseParaIA(m))
    // Legenda de figura é quase sempre bênção pronta; o que ela contou vem escrito ou falado.
    .filter(m => !['IMAGE', 'STICKER', 'VIDEO'].includes(String(m.tipo || 'TEXT').toUpperCase()))
    .map(m => semAcentoIA(String(m.texto || '')).toLowerCase()).join(' ');
  const palavras = (dela.match(/[a-z]{5,}/g) || []).filter(p => !PALAVRAS_FRACAS_PARABENS.has(p));
  if (!palavras.length) return [];
  if (palavras.some(p => t.includes(p))) return [];
  return ['parabéns genérico: diga pelo que é o parabéns, citando o que ela contou (não "essa conquista tão especial")'];
}

/**
 * **Fora da campanha, não se cita a LEI ELEITORAL** (o Cleomar, 26/11/2026: pediu ajuda para
 * reconstruir a casa da mãe e o rascunho abriu a negativa com "a lei eleitoral não permite"). O prompt
 * do modo normal já manda dizer "a lei não permite que um mandato faça doações", mas a seção 9 do
 * padrão dele ainda fala em lei eleitoral e o modelo puxa de lá. Pede UMA reescrita.
 */
export function falhasDeLeiEleitoral(texto, fase) {
  if (emCampanha(fase)) return [];
  return /\blei\s+eleitoral\b/i.test(semAcentoIA(String(texto || '')))
    ? ['a eleição acabou: não cite a "lei eleitoral" — diga que a lei não permite que um mandato faça doações']
    : [];
}

/**
 * **O mandato não endossa suspeita sobre o resultado da eleição** (a Lucia, 26/11/2026: ela repassou um
 * vídeo dizendo que "a conta não fecha" e o rascunho respondeu "Essa conta realmente precisa ser muito
 * bem explicada, porque não fecha com a força demonstrada nas urnas"). É a regra 15 (denúncia: não se
 * entra no mérito) no caso mais caro. Pede UMA reescrita; agradecer o compartilhamento continua livre.
 */
export function falhasDeEleicaoSuspeita(texto) {
  const t = semAcentoIA(String(texto || '')).toLowerCase();
  const suspeita = /\b(nao fecha|precisa(m)?\s+ser\s+(muito\s+)?(bem\s+)?explicad|fraud\w*|roubad\w*|manipulad\w*)/;
  const eleicao = /\b(eleica\w*|eleitoral|urnas?|votacao|apuracao|votos?|turno|resultado das urnas)\b/;
  // Frase a frase: "a conta de luz precisa ser explicada" não tem palavra de eleição e passa.
  return t.split(/[.!?\n]+/).some((f) => suspeita.test(f) && eleicao.test(f))
    ? ['não endosse suspeita sobre o resultado da eleição ("a conta não fecha", "precisa ser explicada"): agradeça o compartilhamento sem entrar no mérito']
    : [];
}

/**
 * **"Por segurança" a quem não pediu contato nenhum** (25/11/2026, a Vanda). Ela deu a cidade e
 * devolveu, por gentileza, *"E vc mora aonde?"*; o rascunho respondeu *"Por segurança, não informamos
 * a localização pessoal do Capitão Martim"* — a regra 8 (telefone pessoal) puxada pela proximidade.
 * Perguntar de onde ele é é conversa, e a resposta é pública: nascido em Porto Alegre, roda o estado.
 * Só pede reescrita quando nada dela desde a nossa última pede telefone, WhatsApp, contato ou
 * encontro — aí a recusa por segurança é a regra 8 cumprida.
 */
export function falhasDeSegurancaSemPedido(texto, mensagens = []) {
  const t = semAcentoIA(String(texto || '')).toLowerCase();
  if (!/\b(por|de)\s+(motivo\s+de\s+)?seguranca\b|\bpor\s+questao\s+de\s+seguranca\b/.test(t)) return [];
  const lista = mensagens.map(m => typeof m === 'string' ? { de: 'contato', texto: m } : m).filter(Boolean);
  let corte = -1;
  lista.forEach((m, i) => { if (m.de === 'nos') corte = i; });
  const dela = lista.slice(corte + 1).filter(m => m.de !== 'nos')
    .map(m => semAcentoIA(String(m.texto || '')).toLowerCase()).join(' ');
  if (!dela.trim()) return [];
  if (/telefone|celular|whats|zap|\bnumero\b|contato|falar com|conversar com|encontr|reuniao|visita|\bendereco\b|gabinete|pessoalmente/.test(dela)) return [];
  return ['"por segurança" sem pedido de contato: se ela perguntou de onde ele é ou onde mora, responda com leveza que ele roda o estado (a origem dele só se estiver no dossiê), sem recusa'];
}

/**
 * **"Seguimos firmes" é bordão** (18/11/2026: *"quase toda mensagem agora tem esse seguimos
 * firmes"*). Saía do exemplo de deboche da regra 17 (ímã, de novo). A regra proíbe; esta conferência
 * pede UMA reescrita quando ele aparece mesmo assim.
 */
/**
 * **Rascunho que só comenta o texto dela, sem falar com ela** (18/11/2026, a Lia). Sem nenhuma marca
 * de conversa — você/te/seu, eu/concordo/agradeço/obrigado, abraço — o texto é um parecer sobre a
 * mensagem, e quem lê sente que ninguém respondeu. Pede UMA reescrita.
 */
export function falhasDeImpessoal(texto) {
  const t = semAcentoIA(String(texto || '')).toLowerCase();
  if (!t.trim()) return [];
  const conversa = /(^|[^a-z])(voce|vc|te|ti|contigo|seu|sua|seus|suas|eu|me|meu|minha|concordo|agradeco|obrigad[oa]|abraco|abracos|bom dia|boa tarde|boa noite|ola|oi)([^a-z]|$)/;
  // Só o PARECER sobre o que ela mandou: resposta objetiva a uma pergunta ("a manutenção cabe à
  // concessionária") não fala de "mensagem" nem de "reflexão" e continua valendo.
  const parecer = /(^|[^a-z])(e uma (mensagem|reflexao)|(mensagem|reflexao|texto|palavras|video|post)[^.!?]{0,80}(merece|trazem?|podem?|mostram?|lembram?))([^a-z]|$)/;
  return conversa.test(t) || !parecer.test(t) ? [] : ['fale com ela na primeira pessoa (não comente o texto dela em terceira pessoa)'];
}

/**
 * **Acolher não é rotular nem discursar** (21/11/2026, Vanda, Rogerio e Cleomar). A IA abriu com
 * "Eu entendo a sua revolta", escreveu "dá muita revolta" para um temporal e fechou com "segurança e
 * moradia precisam ser tratadas com seriedade". Ele trocou um e pulou os outros dois. "Revolta" põe
 * na boca dela uma raiva que ela não disse (ou a atiça); "Entendo" na abertura é o que ele pediu
 * para não fazer (o aviso `ABRE_REPETINDO` só olhava o começo cru, e a saudação na frente o
 * escondia); e a frase de "precisa ser tratado com seriedade" é discurso, não resposta. As três são
 * FORMA, então pedem UMA reescrita, como o bordão.
 */
export function falhasDeAcolhimento(texto) {
  const t = semAcentoIA(String(texto || '')).toLowerCase();
  const falhas = [];
  if (/(^|[^a-z])revolt(a|ad[oa]s?|ante|antes)([^a-z]|$)/.test(t)) {
    falhas.push('não fale em "revolta" (nem "entendo sua revolta", nem "dá revolta"): mostre solidariedade com o que aconteceu, sem rotular o que ela sente');
  }
  const semSaudacao = t.replace(/^\s*(ola|oi|bom dia|boa tarde|boa noite)[!,.\s]*/, '');
  // O Cláudio e a Beatriz (23/11): "Posso ter mais informações sobre isso?" recebeu "Claro. Sobre qual
  // assunto...", e ele trocou as duas vezes por "Que bom ter você aqui."
  // O Marcelo (23/11): "perguntar de qual cidade sem explicar o porquê fica sem contexto".
  if (/(de\s+)?qual\s+(e\s+a\s+sua\s+)?cidade|de\s+onde\s+voce\s+e\b|onde\s+voce\s+mora/.test(t) &&
      !/(salvar|cadastr|registr|anotar|guardar)\w*\s+(o\s+)?(seu\s+)?(contato|cadastro|dados)|para\s+(eu\s+)?(te\s+)?(atender|salvar|cadastrar)/.test(t)) {
    falhas.push('ao pedir a cidade, diga para quê ("para eu salvar seu contato, de qual cidade você é?")');
  }
  if (/^\s*claro\s*[.!,]/.test(semSaudacao)) {
    falhas.push('não abra com "Claro.": acolha quem chegou ("Que bom ter você aqui.") e siga');
  }
  if (/^\s*(eu\s+)?(entendi|entendo|compreendo|entendemos)\b/.test(semSaudacao)) {
    falhas.push('não abra com "entendo" ou "eu entendo": comece direto pelo que importa para ela');
  }
  // Nota jurídica (a Iria): "a preocupação é legítima, mas..." e "órgãos e laboratórios competentes".
  if (/(preocupa\w*|cobranca|critica|indignacao)[^.!?]{0,60}(e|eh)\s+legitim/.test(t) ||
      /(orgaos|laboratorios|autoridades|instituicoes)[^.!?]{0,40}competentes/.test(t) ||
      // O André (21/11): "Prefiro que qualquer viagem... seja acompanhada de transparência".
      /(^|[^a-z])prefiro\s+que\b/.test(t) || /acompanhad[oa]s?\s+de\s+(transparencia|responsabilidade)/.test(t)) {
    falhas.push('não escreva como nota oficial ("é legítima, mas", "órgãos competentes"): fale leve e curto, como num papo');
  }
  // Lição de moral numa apoiadora (a logos.veit): "o mais importante é manter o respeito".
  if (/(o\s+mais\s+importante|o\s+importante)\s+(e|eh)\s+(manter|ter|respeitar|cultivar)\b/.test(t)) {
    falhas.push('não dê lição ("o mais importante é manter o respeito"): concorde com o sentido dela numa frase leve');
  }
  // Correção de apoiador (o Peco, 21/11): "sem transformar uma religião inteira em ameaça",
  // "sem generalizar". A regra 17 já proíbe; esta conferência pede a reescrita.
  if (/(^|[^a-z])sem\s+(transformar|generalizar|demonizar|rotular)\b/.test(t)) {
    falhas.push('não corrija quem está do nosso lado ("sem generalizar", "sem transformar... em ameaça"): agradeça e siga o que ela disse');
  }
  // O Nilson (23/11): "Não sei exatamente a que situação você se refere. Me diga qual medida ou
  // assunto... para eu entender melhor e responder com responsabilidade" — seco e de repartição.
  // A Lucia (23/11): "Sua admiração por ele é muito clara, e eu respeito esse sentimento" — comenta o
  // sentimento dela de fora, como quem não está do mesmo lado. Apoiadora pede que se sinta junto.
  // A Bernadette (25/11): "Essa preocupação é compreensível" — a mesma avaliação, com "essa".
  if (/(respeito|entendo|compreendo|acolho)\s+(esse|este|o\s+seu|seu)\s+sentimento|(sua|essa|esta)\s+(admiracao|indignacao|tristeza|preocupacao|revolta|reacao)\s+(por\s+\S+\s+)?(e|eh)\s+(muito\s+|bem\s+)?(clara|compreensivel|legitima|valida|natural)/.test(t)) {
    falhas.push('não comente o sentimento dela de fora ("respeito esse sentimento", "sua admiração é muito clara"): fale junto com ela, do mesmo lado');
  }
  // O Rogerio (25/11): "Para eu entender direito e te responder com sinceridade: em que você precisa?"
  // E o Nilson de novo, com outra redação: "não quero falar sobre algo específico sem saber a que você se
  // refere. Qual medida ou situação você quer comentar?"
  if (/nao\s+sei\s+exatamente\s+(a\s+que|qual|do\s+que)|(responder|tratar|falar)\s+com\s+(responsabilidade|sinceridade)|para\s+eu\s+entender\s+(direito|melhor)\s+e\s+(te\s+)?responder|sem\s+saber\s+a\s+que\s+voce\s+se\s+refere|qual\s+(medida|situacao)\s+ou\s+\S+\s+voce\s+(quer|esta)/.test(t)) {
    falhas.push('não responda como repartição ("não sei exatamente a que você se refere", "responder com responsabilidade"): pergunte de forma leve do que se trata, como numa conversa');
  }
  // O Rogerio (23/11): "Esse ponto merece atenção no debate sobre segurança pública."
  // A Oldete (26/11): "Essa preocupação precisa ser registrada com cuidado".
  if (/precisa(m)?\s+ser\s+(tratad|debatid|discutid|conduzid|analisad|registrad|acompanhad|avaliad|investigad)[oa]s?\s+com\s+(seriedade|responsabilidade|prioridade|cuidado|equilibrio|atencao)/.test(t) ||
      /merece(m)?\s+(toda\s+a\s+)?atencao\s+no\s+debate|no\s+debate\s+sobre\s+\S+(\s+\S+)?\s*[.!]?$/.test(t) ||
      // A Suely (23/11): "precisa estar no centro das decisões... é fundamental para o nosso Estado".
      /no\s+centro\s+das\s+decisoes|(e|eh)\s+fundamental\s+para\s+o\s+nosso\s+(estado|pais)/.test(t)) {
    falhas.push('tire a frase de discurso ("precisa ser tratado com seriedade"): diga a ela algo concreto, numa frase leve');
  }
  return falhas;
}

export function falhasDeBordao(texto) {
  return /\bseguimos\s+firmes\b/i.test(semAcentoIA(String(texto || '')))
    ? ['não use "seguimos firmes" (virou bordão): feche com uma frase sobre o assunto dela']
    : [];
}

/** **O agradecimento do apoio** — ver `AVISOS_QUE_IMPEDEM_ENVIO.agradeceuApoioQueNaoHouve`. */
const AGRADECEU_O_APOIO = /(obrigad[oa]|agrade[cç]\p{L}*|gratid[ãa]o)[^.!?]{0,20}\bapoio\b/iu;

export function jaAgradecemosADenuncia(mensagens = []) {
  const lista = (mensagens || [])
    .map((m) => (typeof m === 'string' ? { de: 'contato', texto: m } : m))
    .filter((m) => String(m?.texto || '').trim());
  const i = lista.findIndex((m) => m.de !== 'nos' && !m.anuncio && trouxeDenuncia(m.texto));
  if (i < 0) return false;
  return lista.slice(i + 1).some((m) => m.de === 'nos' && AGRADECEU_A_DENUNCIA.test(String(m.texto)));
}

/**
 * **Ela perguntou o CARGO?** (31/10/2026). Com o dossiê no prompt, o rascunho respondia com a
 * secretaria e janeiro de 2027. Pergunta simples pede resposta simples: "Sou deputado estadual."
 */
const PERGUNTA_DE_CARGO =
  /(voce|vc|o\s+senhor|tu|ele|o\s+capitao|o\s+martim)\s+(e|eh|ta|esta|seria)\s+(o\s+|um\s+)?(governador|deputad\w*|senador|vereador|prefeit\w*|secretari\w*)|(governador|deputad\w*|senador|vereador|prefeit\w*)\s+ou\s+(governador|deputad\w*|senador|vereador|prefeit\w*)|qual\s+(e\s+)?(o\s+)?(seu|teu|o)\s+cargo|(voce|vc|o\s+senhor)\s+e\s+o\s+que\s*\?/;
/** Perguntou da TRANSIÇÃO: aí a secretaria e 2027 são a resposta. */
const PERGUNTA_DE_TRANSICAO = /secretar|defesa\s+civil|2027|\bposse\b|vai\s+assumir|\bassum(e|ir)\b|nomead|transic/;

function plano(t) {
  return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ');
}
export function perguntouOCargo(textos = []) {
  return (textos || []).some((t) => PERGUNTA_DE_CARGO.test(plano(t)));
}
export function perguntouDaTransicao(textos = []) {
  return (textos || []).some((t) => PERGUNTA_DE_TRANSICAO.test(plano(t)));
}
/** O cargo de HOJE do candidato desta conversa — o do perfil, ou o de fábrica. */
export function cargoDe(candidato) {
  return quemE(candidato).cargo || PERFIL_DE_FABRICA.cargo || 'deputado estadual';
}

/**
 * **A linha do DESABAFO** (31/10/2026) — resposta emotiva e calorosa, com o texto que ele aprovou
 * como TOM. As condicionais existem para o texto não falar de 190 a quem não contou agressão, nem
 * de raiva a quem só está triste.
 */
export const TOM_DO_DESABAFO =
  'Olá! Sou deputado estadual. / Sinto muito por tudo isso que você está passando. Briga dentro da ' +
  'família dói muito, ainda mais quando é por causa de política. Sua força e sua lealdade são ' +
  'admiráveis, e eu agradeço de coração por estar do nosso lado. / Mas nenhuma divergência vale a sua ' +
  'saúde nem a paz da sua casa. Não deixe a raiva te levar a fazer algo de que possa se arrepender, ' +
  'porque você é muito importante. Cuide desse machucado na cabeça e, se voltarem a te agredir, ligue ' +
  'para o 190. / Estou com você. Se cuide!';

/**
 * **O tom aprovado da DESILUSÃO POLÍTICA** (31/10/2026): *"Eu não acredito mais no Brasil…"*.
 * A IA respondia como a denúncia (*"agradeço as informações; estamos atentos e acompanhando o
 * assunto"*) ou se abstinha, e a abstenção mandava a mensagem do momento. Pedido dele: resposta
 * CALOROSA, curta, emotiva, na primeira pessoa como o Capitão Martim, deputado estadual — acolhe
 * o sentimento sem recontar, encoraja a não desistir, sem prometer e sem ataque.
 */
export const TOM_DA_DESILUSAO =
  'Sei o quanto dói ver tanta coisa errada e sentir que o nosso esforço não vale a pena. Esse cansaço é ' +
  'de quem se importa de verdade com o Brasil. / Mas não desista. Gente como você, que trabalha e vota ' +
  'com consciência, é quem faz a diferença, e eu sigo firme, todos os dias, com a sua força junto. / ' +
  'Conte comigo. Não desista do Brasil!';

export function linhaDaDesilusao({ cargoPerguntado = false, candidato = null } = {}) {
  return [
    'DESABAFO DE DESILUSÃO COM A POLÍTICA: ela não pediu nada — ela está DESANIMADA. Responda com CALOR e ',
    'emoção, como quem sente junto, na primeira pessoa, como o próprio Capitão Martim, em 2 ou 3 parágrafos ',
    'CURTOS. ',
    cargoPerguntado ? `Abra respondendo a pergunta do cargo em UMA frase ("Sou ${cargoDe(candidato)}."). ` : '',
    'Acolha o sentimento SEM recontar o que ela escreveu (nada de "entendo a sua frustração com…", "você ',
    'disse que…", "Respeito a sua frustração"). Encoraje a não desistir: a voz e o voto dela importam, e ',
    'você segue firme na luta. Agradeça de coração por seguir do nosso lado. Feche com apoio ("Conte ',
    'comigo. Não desista!"). ',
    'Esta fala PEDE resposta: NÃO marque naoHaOQueResponder e NÃO responda como denúncia — nada de ',
    '"agradeço as informações", "estamos atentos", "acompanhando o assunto". ',
    'PROIBIDO aqui: QUALQUER pergunta; prometer resultado (mudar o país, resolver, reverter, "vamos ',
    'vencer"); atacar ou xingar pessoa ou partido, e repetir as acusações dela (máfia, ladrão, roubo, ',
    'fraude, covardes); explicação política (secretaria, 2027, governador, Zucco, eleição) que ela não ',
    'pediu; pedir nome, cidade ou cadastro; falar de urgência ou prioridade; prometer levar o assunto a ',
    'alguém; "nossa equipe"/"aqui é a equipe"; nota interna; chamar pelo nome. ',
    `TOM aprovado (adapte; tire o que não couber; "/" é troca de parágrafo): "${TOM_DA_DESILUSAO}"`,
  ].join('');
}

export function linhaDoDesabafo(d, { cargoPerguntado = false, candidato = null } = {}) {
  if (d?.perdaMaterial) return 'RELATO DE PERDA, SEM PEDIDO: acolha brevemente e reconheça a dificuldade, sem repetir os detalhes. Não acrescente instruções, órgãos, telefones, links, cadastro ou perguntas. Não tome o relato como solicitação. Se houver evidência de perigo imediato, priorize segurança em vez desta orientação de brevidade.';
  if (d?.politico) return linhaDaDesilusao({ cargoPerguntado, candidato });
  return [
    `DESABAFO PESSOAL (${String(d?.motivo || '').replace(/^desabafo pessoal \(|\)$/g, '')}): responda com CALOR, como quem se importa de verdade — `,
    'na primeira pessoa, como o próprio deputado, em 3 ou 4 parágrafos curtos. ',
    cargoPerguntado ? `Abra respondendo a pergunta do cargo em UMA frase ("Sou ${cargoDe(candidato)}."). ` : '',
    'Diga que sente muito pelo que ela está passando e que briga dentro da família dói, SEM recontar o que ela ',
    'escreveu (nada de "entendo que você esteja machucada e revoltada", "você contou que…"). ',
    'Se ela se mostrou do nosso lado, agradeça de coração a força e a lealdade dela. ',
    d?.raiva
      ? 'Ela falou em fazer mal a alguém: com carinho, diga que nenhuma divergência vale a saúde dela nem a paz ' +
        'da casa, e peça que não deixe a raiva levá-la a fazer algo de que possa se arrepender — sem sermão e sem ' +
        'tratar como caso de polícia. '
      : '',
    d?.agressao
      ? 'Ela contou uma agressão que JÁ aconteceu: peça, em UMA frase, que cuide do machucado e diga que, se ' +
        'voltarem a agredi-la, ligue para o 190 — perto do fim, como cuidado, nunca na primeira frase e sem 192, ' +
        'SAMU, pronto-socorro ou lista de serviços. '
      : 'NÃO cite 190, 192, polícia, SAMU nem emergência: ela não contou agressão. ',
    'Feche com apoio ("Estou com você. Se cuide!"). ',
    'PROIBIDO aqui: QUALQUER pergunta (nada de "você está em segurança?", "quer conversar?", "me conte mais") — ',
    'pergunta convida a mais desabafo; tom clínico ou de protocolo; explicação política (secretaria, 2027, ',
    'governador, Zucco, eleição) que ela não pediu; pedir nome, cidade ou cadastro; falar de urgência ou ',
    'prioridade; prometer levar o caso a alguém; nota interna; chamar pelo nome. ',
    `TOM aprovado para um caso parecido (adapte; tire o que não couber; "/" é troca de parágrafo): "${TOM_DO_DESABAFO}"`,
  ].join('');
}

/** O bloco do atendimento anterior — vazio quando não há nada a mostrar. */
function blocoDoAtendimentoAnterior(anterior, agora) {
  const falas = (anterior || [])
    .map((m) => (typeof m === 'string' ? { de: 'contato', texto: m } : m))
    .filter((m) => String(m?.texto || '').trim())
    .slice(-ANTERIOR_MAX_FALAS);
  if (!falas.length) return [];
  return [
    'ATENDIMENTO ANTERIOR — já encerrado. É CONTEXTO: serve para você saber quem ela é e o que já ' +
      'conversamos. Nada daqui espera resposta, e não retome pedido nem assunto dali a menos que ela ' +
      'volte a ele hoje:',
    '',
    falas
      .map((m) => {
        const q = quandoFoi(m.at, agora);
        return `${m.de === 'nos' ? 'NÓS' : 'ELA'}${q ? ` [${q}]` : ''}: ${umaLinha(m.texto, ANTERIOR_MAX_CARACTERES)}`;
      })
      .join('\n\n'),
    '',
    '— fim do atendimento anterior —',
    '',
  ];
}

function linhaDoGenero(nome) {
  const g = generoDoNome(nome);
  if (g === 'f') return 'GÊNERO: feminino, pelo primeiro nome do cadastro. Concorde (bem-vinda, atendê-la). Não escreva o nome.';
  if (g === 'm') return 'GÊNERO: masculino, pelo primeiro nome do cadastro. Concorde (bem-vindo, atendê-lo). Não escreva o nome.';
  return '';
}

/**
 * **OS DOIS FORMULÁRIOS, no bloco do CONTATO** — pedido dele (09/11/2026): *"iremos passar esse
 * formulário para demandas … e para visitas …"*, *"adicione na extensão para que o formulário possa
 * ser mudado caso necessário e seja utilizado pela IA"*.
 *
 * **No bloco do contato e não no sistema**, pela razão de sempre: o sistema leva `cache_control` e é
 * igual para todo mundo, e estes dois endereços são do CANDIDATO (`perfis.CHAVES_DO_PERFIL`) e
 * mudam quando ele trocar o campo na Config — no sistema, cada troca invalidaria o cache de todos.
 *
 * **Campo vazio não gera bloco, e isso é o desligamento:** o candidato que não tem formulário não
 * fica sabendo de um, em vez de mandar o link do outro. A mesma regra do dossiê.
 *
 * **O endereço vai LITERAL e com a ordem de copiar**, como `PEDIDO_DE_DADOS_NO_RASCUNHO` e como os
 * telefones do bloco ÓRGÃOS. O que impede a redigitação é a trava `linkForaDoCadastro`, não esta
 * frase — frase no prompt é pedido (a lição do relógio, 04/09).
 *
 * **O que cada um é foi MEDIDO na página, logado, antes de escrever esta linha** — ver
 * `templates.migrarLinksDosFormularios`. O de demanda pergunta o endereço do problema e se ela já
 * procurou algum órgão; é por isso que ele entra DEPOIS do contato oficial da regra 20, e não no
 * lugar dele.
 */
export function blocoDosFormularios(formularios = {}) {
  const demanda = String(formularios?.demanda || '').trim();
  const agenda = String(formularios?.agenda || '').trim();
  const curriculo = String(formularios?.curriculo || '').trim();
  if (!demanda && !agenda && !curriculo) return '';

  const linhas = [
    'FORMULÁRIOS: endereços oficiais do mandato. COPIE o endereço exatamente como está escrito ' +
      'aqui — nunca escreva um link de memória, nunca mude uma letra, nunca invente outro endereço.',
  ];
  if (demanda) {
    linhas.push(
      `- DEMANDA — ${demanda}\n` +
        '  Para problema da comunidade (rua, água, luz, saúde, escola, segurança, transporte, ' +
        'saneamento, Defesa Civil), para pedir que o mandato cobre o órgão responsável, e para ' +
        'SUGESTÃO de lei, projeto ou ideia para o mandato ("peça para ele criar uma lei igual ' +
        'à de Gramado", 18/11/2026 — regra dele: "temos o formulário para demandas"): agradeça a ' +
        'sugestão em uma frase, sem resumir o vídeo nem prometer o projeto, e mande o link. O ' +
        'formulário pergunta o endereço do problema e se ela já procurou algum órgão, e o registro ' +
        'entra com protocolo. Numa reclamação de serviço público (regra 20) o contato do órgão vem ' +
        'PRIMEIRO; o formulário é o passo seguinte, para o mandato cobrar — nunca o substituto.'
    );
  }
  if (agenda) {
    linhas.push(
      `- AGENDA — ${agenda}\n` +
        '  Para pedir visita, reunião, evento, entrevista, live ou caminhada. Com este link, NÃO ' +
        'diga que vai passar para o responsável pela agenda (regra 21): mande o endereço, que é ' +
        'por onde o pedido entra. ' +
        // 11/11/2026, print dele: "Para solicitar uma conversa com o Capitão Martim, preencha..."
        // — "solicitar uma conversa ficou estranho, seria solicitar uma visita".
        'Chame o pedido de VISITA (ou reunião ou evento, se foi isso que ela disse), nunca de ' +
        '"conversa": "Para solicitar uma visita, preencha este formulário da agenda:" e o link. ' +
        '"Solicitar uma conversa" soa como se fosse preciso formulário para falar com a gente aqui. ' +
        // 11/11/2026, print dele: a frase do formulário saiu SOZINHA, como a mensagem inteira —
        // "a resposta ficou seca". A frase-modelo acima virou a resposta, a classe do ímã (3.296).
        '**Essa frase é o FECHO, nunca a mensagem inteira.** Antes dela, responda ao que ELA ' +
        'disse, no tom dela: acolha o pedido ("que bom que você quer falar com ele pessoalmente"), ' +
        'agradeça o carinho ou os parabéns, reconheça o motivo que ela deu. Uma ou duas frases ' +
        'calorosas, e então o link — sem prometer que ele vai receber, sem data e sem dizer que ' +
        'ele vai ver o pedido. ' +
        // 11/11/2026: o formulário saiu para quem convidou com carinho, sem data.
        'O link é para quem quer MARCAR (dá data, evento, reunião, ou pergunta como agendar). ' +
        'CONVITE DE CARINHO, sem data ("se um dia passar por aqui, venha me visitar", "quando vier ' +
        'a Venâncio, passe aqui") NÃO é pedido de agenda: agradeça o convite com carinho, sem o ' +
        'link e sem prometer ir. ' +
        // 18/11/2026: "Estamos aqui no Gabinete pra fazer uma visita" + a foto da visita recebeu
        // "Para solicitar a visita, preencha este formulário" — a visita JÁ estava acontecendo.
        'VISITA QUE JÁ ACONTECEU OU ESTÁ ACONTECENDO ("estamos aqui no gabinete", "viemos fazer ' +
        'uma visita", "estivemos aí", foto do encontro) NÃO é pedido de agenda: agradeça a visita ' +
        'e o carinho, sem o link, sem pedir o cadastro e sem dizer de que cidade ela veio.'
    );
  }
  /**
   * **CURRÍCULO** (10/11/2026) — pedido dele: *"para casos de pessoas querendo mandar currículo"*.
   * É a EXCEÇÃO da regra 12, que proíbe "mande seu currículo": com o link, quem QUER mandar o
   * currículo recebe o endereço. Quem só pede emprego sem falar em currículo continua na regra 12.
   * O que não muda é a outra metade da 12: nada de dar a impressão de que existe vaga.
   */
  if (curriculo) {
    linhas.push(
      `- CURRÍCULO — ${curriculo}\n` +
        '  Para QUEM PEDE EMPREGO, VAGA OU TRABALHO conosco e para quem QUER MANDAR O CURRÍCULO ' +
        '(diz que quer mandar ou deixar, pergunta para onde, ou já mandou pela conversa). Quem pede ' +
        'emprego recebe "infelizmente não estamos contratando, mas se quiser pode deixar seu ' +
        'currículo por aqui:" e o link; quem quer mandar recebe o link e que é por ali que o ' +
        'currículo entra. Esta é a exceção da regra 12, e só ela: NÃO diga que estamos contratando, ' +
        'que há vaga, que o currículo vai ser analisado, que alguém vai entrar em contato, nem prazo. ' +
        'Quem só pergunta o preço ("quanto paga?") não pediu emprego: não mande o link.'
    );
  }
  linhas.push(
    'Mande o link SÓ quando ela trouxer esse caso: formulário não se oferece a quem não pediu, e ' +
      'dois formulários nunca vão na mesma mensagem. E NÃO diga que você registrou, abriu protocolo, ' +
      'encaminhou ou já cobrou — quem registra é ela, preenchendo. Nada de prazo nem de solução.'
  );
  return linhas.join('\n');
}

/**
 * As NOSSAS falas dos últimos dias, para a IA não se repetir (17/11/2026, o Jandir). Até 8, as mais
 * recentes, cortadas em 280 caracteres. Vazio, nada entra.
 */
export function blocoDoQueJaDissemos(jaDissemos = [], agora) {
  const lista = (Array.isArray(jaDissemos) ? jaDissemos : [])
    .filter((m) => String(m?.texto || '').trim())
    .slice(-8);
  if (!lista.length) return '';
  return [
    'O QUE JÁ DISSEMOS A ELA NOS ÚLTIMOS DIAS — não repita estas frases nem a mesma ideia com outras ' +
      'palavras ("na correria do mandato", "obrigado pelo carinho", a mesma bênção). Se precisar dizer algo ' +
      'parecido, diga de outro jeito; se não houver nada novo a dizer, seja breve:',
    ...lista.map((m) => `- ${m.at ? quandoFoi(m.at, agora) + ': ' : ''}${cortar(String(m.texto).replace(/\s+/g, ' ').trim(), 280)}`),
  ].join('\n');
}

/** Tudo o que ela escreveu é o texto genérico do anúncio ("Posso ter mais informações sobre isso?"). */
export function soPerguntouMaisInformacoes(mensagens = []) {
  const dela = mensagens.filter((m) => m && m.de !== 'nos' && String(m.texto || '').trim());
  return dela.length > 0 && dela.every((m) =>
    /^\s*(?:ol[áa]!?\s*)?(?:posso ter|gostaria de|quero|queria)\s+mais\s+informa[çc][õo]es(?:\s+sobre\s+(?:isso|isto))?\s*[?.!]*\s*$/i
      .test(String(m.texto || '').replace(/\(texto do AN[ÚU]NCIO[^)]*\)\s*/i, '')));
}

export function montarContatoRascunho({ mensagens = [], campos = {}, agora, pedirDados = false, cidadeNoTexto = false, soAgradeceOuElogia = false, jaNosConhece = false, anterior = [], perguntaDoMandato = false, candidato = null, provas = [], fase = FASE_PADRAO, orgaos = '', formularios = {}, jaDissemos = [] } = {}) {
  /**
   * **Post político encaminhado** (12/11/2026, a Suely) — ver `post-encaminhado.js`. O texto é de
   * OUTRA pessoa: não é "compartilhamento político PRÓPRIO" (autoria) nem denúncia dela para
   * desconversar. Quem fala por este caso é `TOM_POST_POLITICO`, que `ia-cliente` cola no fim.
   */
  const postPolitico = (() => {
    const p = contextoPostEncaminhado(mensagens, campos?.Nome || '');
    return p.ativo && p.tipo === 'politico';
  })();
  const autoria = postPolitico ? { ...contextoDeAutoria(mensagens), politico: false } : contextoDeAutoria(mensagens);
  /** Ver `FASE_PADRAO`. As linhas deste bloco que falavam de campanha seguem a mesma chave. */
  const EM_CAMPANHA = emCampanha(fase);
  /** Quem é o candidato desta conversa — 24/09/2026, ver `lib/perfis.js`. */
  const ELE_E = quemE(candidato);
  /**
   * **A conversa INTEIRA, com os dois lados e com a pendência marcada.**
   *
   * Print da Maria Geny (03/09/2026): ela mandou um áudio às 21:39, nós já tínhamos respondido às
   * 19:47, e o rascunho da IA respondeu a mensagem ANTERIOR à nossa resposta. Ele: *"ignorou a
   * última mensagem da pessoa e a minha resposta, e respondeu a penúltima mensagem dela"*.
   *
   * **A IA não tinha como acertar:** este bloco mandava só as mensagens DELA, numeradas, sem o que
   * nós havíamos dito e sem dizer qual estava esperando resposta. Para o modelo a conversa era uma
   * pilha de falas soltas — responder qualquer uma era igualmente plausível.
   *
   * Aceita string solta (é do contato, como antes) e `{de, texto}`, que é a forma que
   * `montarContatoCidade` já usava. A marca **← RESPONDA A ESTA** vai na última dela, e é o que
   * transforma "escreva algo" em "responda isto".
   */
  const lista = (mensagens || [])
    .map((m) => (typeof m === 'string' ? { de: 'contato', texto: m } : m))
    .map((m) => repasseParaIA(m) ? { ...m, repassado: true, texto: '[REPASSADO: material de terceiro; conteúdo omitido, não é fala dela]' } : m)
    .filter((m) => String(m?.texto || '').trim());

  /**
   * **A marca vai na RAJADA inteira, não só na última** — print da Janete (04/09/2026): *"IA ignorou
   * rajada de mensagens"*.
   *
   * Ela mandou um áudio longo às 10:52 contando a política da cidade dela, e depois, às 17:19,
   * clicou num anúncio (*"Olá! Eu escolho a segurança"*). O rascunho respondeu **só o clique** e
   * ignorou o áudio.
   *
   * Foi consequência direta do conserto anterior: marcar *uma* mensagem resolveu a Maria Geny (que
   * respondia a mensagem velha) e criou o oposto — o modelo passou a olhar só a última. O que
   * separa "já respondido" de "pendente" não é a posição da última, é a **nossa última fala**: tudo
   * o que ela escreveu depois disso está esperando resposta, e é a rajada inteira.
   */
  let ultimaNossa = -1;
  lista.forEach((m, i) => { if (m.de === 'nos') ultimaNossa = i; });
  /**
   * **O clique no anúncio não conta como mensagem que ela escreveu** (08/09/2026).
   *
   * `m.anuncio` chega do painel, que sabe disso desde 04/09 e não estava contando à IA. Sem a
   * distinção, *"Olá! Eu apoio as Escolas Cívico-Militares"* + *"Bom dia"* vira **"ela escreveu 2
   * mensagens"**, e o pedido do EIXO logo abaixo manda pegar *"a mais recente que pede ou pergunta
   * alguma coisa"* — com "bom dia" descartado como cortesia, o eixo cai no texto do anúncio, e a
   * resposta inteira nasce em cima de uma frase escrita pela campanha.
   *
   * Os dois números são necessários: `pendentesDela` é o que a IA responde, e a diferença entre
   * eles é o caso em que ela **só clicou e não escreveu nada** — que existe e é comum (a Irene,
   * 05/09, clicou em três anúncios seguidos sem digitar uma palavra). Dizer "a última fala é
   * NOSSA" ali seria mentira.
   */
  /**
   * **Já falamos com ela HOJE?** — o que troca o convite à saudação pela proibição dela.
   *
   * A linha *"se abrir com saudação, a correta agora é X"* é a SEGUNDA do bloco, e a VOZ que manda
   * emendar de onde paramos só aparece depois da conversa inteira. Com a saudação convidada no
   * topo, o modelo abria "Boa tarde" pela segunda vez no mesmo dia — relato dele de 15/09/2026. É a
   * lição do item 22 (07/09): **regra longe do ponto em que o modelo escreve não é cumprida.**
   *
   * Quem garante é `revisarRascunho`, que TIRA a saudação repetida; esta linha é para o modelo não
   * gastar a abertura com ela.
   */
  const mesmoDia = (a, b) => {
    const x = a ? new Date(a) : null;
    const y = b ? new Date(b) : new Date();
    return !!x && !Number.isNaN(x.getTime()) && x.toDateString() === y.toDateString();
  };
  const falamosHoje = ultimaNossa >= 0 && mesmoDia(lista[ultimaNossa].at, agora);

  const temCliqueDeAnuncio = lista.some((m) => m.anuncio);
  /** Saúde contada DEPOIS da nossa última (a Simone, 25/11/2026): ela não admite abstenção. */
  const saudeAgora = lista.some((m, i) => m.de !== 'nos' && i > ultimaNossa && !m.anuncio && falouDeSaude(m.texto));
  const temAudioOuvido = lista.some((m) => m.transcrito);
  const identidadeIncerta = lista.some((m) => m.de !== 'nos' &&
    /(?:usando|com) (?:o )?(?:telefone|celular) (?:do|da|de)|(?:telefone|celular) do meu marido/i.test(m.texto || ''));

  const temMidiaSemTexto = lista.some((m) => m.semConteudo);
  /**
   * **Mídia COM legenda e link também** (22/09/2026): *"a IA tem focado nas imagens e links perguntando
   * sobre o que é, o certo é desconversar"*. A regra só entrava com mídia SEM texto, e a figura com
   * legenda ou o link chegavam como fala comum — o modelo perguntava o que era.
   */
  const temMidiaOuLink = lista.some(
    (m, i) => m.de !== 'nos' && i > ultimaNossa && (m.semConteudo || m.midia || m.repassado || /https?:\/\/|www\./i.test(String(m.texto || '')))
  );
  const pediuRoupa = lista.some((m, i) => m.de !== 'nos' && i > ultimaNossa && !m.anuncio && ehPedidoDeRoupa(m.texto));
  /**
   * **Saúde é a exceção da regra 11, e ela vale na conversa INTEIRA** (17/09/2026) — não só na rajada:
   * quem contou ontem que está doente continua doente hoje, e a resposta seca não deixa de ser seca.
   */
  const saude = lista
    .filter((m) => m.de !== 'nos' && !m.anuncio)
    .map((m) => falouDeSaude(m.texto))
    .find(Boolean);
  /**
   * **Denúncia e acusação política: na conversa INTEIRA, pela mesma razão da saúde.** Quem trouxe a
   * acusação ontem segue falando dela hoje — na print de 23/09/2026 a mensagem da vez era só *"é
   * assim mesmo que está ocorrendo"*, e foi o SEGUIMENTO que virou lição de moral.
   */
  const denuncia = postPolitico ? null : lista
    .filter((m) => m.de !== 'nos' && !m.anuncio)
    .map((m) => trouxeDenuncia(m.texto))
    .find(Boolean);
  /**
   * **Pediu dinheiro?** — a mesma leitura do painel (rajada desde a nossa última fala), porque a regra
   * do CRAS é sobre o que ela acabou de pedir. 17/09/2026: *"a IA não está identificando quando realmente
   * a pessoa precisa ir pro CRAS; muitas pedem dinheiro sem esclarecer que estão com dificuldades"*.
   */
  const dela = lista.filter((m) => m.de !== 'nos' && !m.anuncio);
  const desdeNossa = ultimaNossa >= 0 ? lista[ultimaNossa].at : null;
  const pediuDinheiro = !!pedeAjudaFinanceira(dela, desdeNossa);
  /**
   * **Ela trouxe um PROBLEMA PESSOAL?** — a regra 11 era escrita em TODA chamada, e é ela que manda
   * *"acolha em uma frase… e PARE"*. Relato dele (17/09/2026): *"conferiu todas as hipóteses das 3
   * mensagens se repetirem em todas as situações… quando pedi pra verificar isso falei de todas as
   * situações"*.
   *
   * **Medido: era a hipótese que faltava.** Mandada sempre, ela encurtava a resposta de quem só
   * agradeceu, e aí as três opções não tinham por onde diferir. Ela continua inteira no prompt de
   * sistema (é regra dele, vale sempre); o que passou a depender do caso é a repetição colada no pedido.
   */
  /**
   * **Ela OFERECE um evento pela campanha e pede que a gente entre com algo** (17/09/2026). Não é
   * problema pessoal nem pedido de ajuda: é apoio. Por isso também DESLIGA a regra 11 abaixo — foi ela,
   * somada à resposta pronta de ajuda financeira, que pôs o CRAS em quem oferecia uma janta.
   */
  const eventoPelaCampanha = ofereceEventoPelaCampanha(dela, desdeNossa);
  const trouxeProblema =
    !eventoPelaCampanha &&
    (pediuDinheiro ||
    !!saude ||
    !!pedeEmprego(dela, desdeNossa) ||
    !!pedeAlgoIndefinido(dela, desdeNossa) ||
    !!reclamaSemResposta(dela, desdeNossa) ||
      dela.some((m) => PROBLEMA_PESSOAL.test(String(m?.texto || ''))));
  /**
   * **Desabafo pessoal** (31/10/2026) — briga na família, sofrimento, raiva, agressão. Ver
   * `cortesia.desabafoPessoal` e a linha DESABAFO abaixo. Cala o formulário, a linha da regra 11, a
   * da denúncia e a do mandato: quem desabafa recebe carinho, não despacho nem aula.
   */
  const desabafo = desabafoPessoal(dela, desdeNossa);
  if (desabafo) pedirDados = false;
  const cargoPerguntado = perguntouOCargo(lista.filter((m, i) => m.de !== 'nos' && i > ultimaNossa).map((m) => m.texto));
  const perguntouOCargoSo = cargoPerguntado && !perguntouDaTransicao(dela.map((m) => m.texto));
  const perguntouComoEleEsta = lista.some((m, i) => m.de !== 'nos' && i > ultimaNossa && !m.anuncio && perguntaComoEleEsta(m.texto));
  const pendentesTotal = lista.filter((m, i) => m.de !== 'nos' && i > ultimaNossa).length;
  const pendentes = lista.filter((m, i) => m.de !== 'nos' && i > ultimaNossa && !m.anuncio && !m.repassado).length;
  const soCliques = pendentes === 0 && pendentesTotal > 0;

  /**
   * **O que JÁ foi respondido leva marca própria** — relato dele (05/09/2026): *"a IA pegou o
   * contexto de umas 3 mensagens e ignorou a minha resposta e respondeu todas"*.
   *
   * Até aqui a distinção era a AUSÊNCIA de "← SEM RESPOSTA", e ausência não é sinal: o modelo via
   * uma pilha de falas dela e uma nossa no meio, e tratava tudo como pendente. A marca explícita é
   * o que faz a nossa resposta valer como resposta.
   */
  const conversa = lista
    .map((m, i) => {
      const quem = m.de === 'nos' ? 'NÓS' : 'ELA';
      /**
       * **O clique no anúncio não recebe marca nenhuma.** Nem "← SEM RESPOSTA" (não é pergunta
       * dela esperando resposta) nem "← já respondida" (ela não disse aquilo). O que ele é já está
       * escrito no começo da própria linha, e é a única coisa verdadeira a dizer sobre ele.
       *
       * Sem isto a instrução fica ambígua no caso mais comum: anúncio + "bom dia" davam **duas**
       * linhas marcadas "← SEM RESPOSTA" com a frase no singular logo abaixo.
       */
      const pendente = m.de !== 'nos' && i > ultimaNossa && !m.anuncio && !m.repassado;
      const jaRespondida = m.de !== 'nos' && ultimaNossa >= 0 && i < ultimaNossa && !m.anuncio;
      const marca = pendente ? '   ← SEM RESPOSTA' : jaRespondida ? '   ← já respondida' : '';
      // O horário de cada fala — é o que permite o rascunho reconhecer que a conversa esfriou.
      const q = quandoFoi(m.at, agora);
      const autoriaDaLinha = m.de !== 'nos' && !m.anuncio && !m.repassado ? ' [FALA DELA]' : '';
      return `${quem}${q ? ` [${q}]` : ''}: ${umaLinha(m.texto, 4000)}${autoriaDaLinha}${marca}`;
    })
    .join('\n\n');

  /**
   * **O que já se sabe sobre a pessoa — e o pedido explícito de não perguntar de novo.**
   *
   * Anotação dele (03/09/2026, print da Catarina): *"a IA perguntou nome — o nome dela é Catarina,
   * eu apaguei a parte perguntando"*. O nome estava no cadastro e este bloco só mandava a cidade,
   * então a IA não tinha como saber. Pedir o que já se tem é o jeito mais rápido de a pessoa achar
   * que ninguém leu nada — e ele teve que editar o rascunho à mão para tirar.
   *
   * O nome entra para a IA **saber que já o tem**; usá-lo continua proibido pela regra do sistema
   * (o cadastro erra o nome com frequência alta demais).
   */
  const sabidos = Object.entries(campos || {})
    .filter(([k, v]) => (!identidadeIncerta || !/^(nome|genero|gênero|sexo)$/i.test(k)) && v != null && String(v).trim() !== '')
    // Nome que é número, "contato" ou "[NOVO]" não é nome que já temos (11/11/2026).
    .filter(([k, v]) => !/^nome$/i.test(k) || nomeDoCadastroServe(v))
    .map(([k, v]) => `${k}: ${String(v).trim()}`);

  const cadastro = sabidos.length
    ? [
        `Já temos no cadastro desta pessoa — ${sabidos.join(' · ')}.`,
        'NÃO peça nada que já esteja nesta linha. Pedir de novo dá a impressão de que ninguém leu',
        'a conversa. (O nome está aqui para você saber que já o temos: continua proibido usá-lo no',
        'texto.)',
        linhaDoGenero(identidadeIncerta ? '' : campos?.Nome),
      ].filter(Boolean).join('\n')
    : linhaDoGenero(identidadeIncerta ? '' : campos?.Nome);

  return [
    'ATRIBUIÇÃO: o titular do número não é necessariamente quem fala. Leia as apresentações no histórico, inclusive anteriores à última resposta. "É a Ana" e "estou com o telefone do meu marido" identificam outra pessoa; não atribua suas falas ao cadastro. Não use o nome do cadastro nem deduza gênero dele.',
    'ALVO: xingamentos citados ou dirigidos a familiares/terceiros não são crítica ao destinatário deste atendimento. "Você" isolado não prova que o alvo somos nós. Na dúvida, mantenha o alvo indeterminado. Dinheiro mencionado numa briga não é pedido de dinheiro a nós sem solicitação explícita.',
    'BRIGA PESSOAL/FAMILIAR: inclusive disputa de casal sobre empresa ou dinheiro, acolha brevemente em primeira pessoa, sem tomar partido, sem repetir detalhes, sem nome, perguntas ou formulário. Não encaminhe automaticamente à Justiça nem discorra sobre empresa ou valores. Havendo risco concreto e imediato de violência, priorize a segurança.',
    identidadeIncerta ? 'IDENTIDADE DO FALANTE: há indicação de telefone emprestado no histórico. O nome e o gênero do cadastro não identificam o interlocutor atual; trate de forma neutra.' : '',

    /**
     * **O relógio faltava AQUI** — e era o caminho que escreve texto para o eleitor.
     *
     * Em 04/09/2026 o horário entrou em `montarContato` (a decisão) e este bloco ficou de fora:
     * ele carimbava cada mensagem com `quandoFoi`, mas nunca dizia que horas são AGORA. Com a
     * última fala dela marcada `ontem 20:21`, o modelo abriu o rascunho com *"Boa noite!"* às
     * 16:21. **Carimbar as mensagens não é ter relógio** — é saber quando as coisas foram, sem
     * saber quando é agora.
     *
     * A saudação vai escrita por extenso porque deduzir a faixa da hora é justamente o passo em
     * que ele errou.
     */
    agoraEmPortugues(agora),
    falamosHoje
      ? 'NÃO abra com saudação: nós já falamos com ela hoje, e "bom dia/boa tarde" duas vezes no ' +
        'mesmo dia é o que denuncia uma máquina. Emende de onde nós paramos.'
      : /**
         * **ABRA com a saudação, e não "se abrir"** — print da Lizi (25/09/2026), em que ele
         * reescreveu o rascunho começando por *"bom dia,"* e pediu a resposta *"similar à minha"*.
         *
         * A linha era condicional desde 04/09, quando a decisão foi que o PAINEL não inventa
         * saudação — e isso continua valendo: quem a escreve é a IA, não o piso. O que mudou é o
         * pedido, que era morno.
         *
         * **A guarda contra a repetição já existe e é a linha de cima**: com `falamosHoje` a ordem
         * se inverte, e `ia.semSaudacao` ainda TIRA a saudação repetida do texto que voltar. Ou
         * seja, mandar abrir só alcança a primeira mensagem do dia — que é exatamente o caso da
         * print.
         */
        `ABRA a mensagem com a saudação — a correta agora é "${saudacaoDeAgora(agora)}", e não deduza pelo horário das mensagens.`,
    /**
     * **"Posso ter mais informações sobre isso?" tem o texto dele** (29/11/2026, a IVANIZ e a Zoraida:
     * ele trocou o rascunho duas vezes pela mesma resposta). É o texto pronto do anúncio genérico, sem
     * dizer o assunto; o modelo abaixo é o que ele mandou.
     */
    ...(soPerguntouMaisInformacoes(lista)
      ? ['ELA SÓ MANDOU O TEXTO DO ANÚNCIO pedindo "mais informações", sem dizer sobre o quê. Responda com este ' +
         'modelo, que é o dele: "Que bom ter você aqui. Você gostaria de saber mais sobre qual assunto?" ' +
         '(depois da saudação; o pedido do cadastro vem no fim, como sempre). Não ofereça "posso ajudar, sim".']
      : []),
    '',
    /**
     * **O ATENDIMENTO ANTERIOR, quando existe** — pedido dele (16/09/2026): *"creio que o fluxo está
     * barrando ela de ler o contexto"*. Medido, não era o fluxo: era a SESSÃO. Quem volta sozinho
     * abre atendimento novo, e a IA via só o de hoje — a cidade, o pedido e a conversa de semana
     * passada ficavam do outro lado de um botão que ninguém apertava por ela.
     *
     * **Vai ANTES e em bloco separado, com o aviso de que nada ali espera resposta.** É a lição da
     * Maria Geny e da Janete ao contrário: o que separa pendente de respondido é a marca, e uma pilha
     * de falas antigas sem marca seria lida como rajada — a IA responderia um pedido de agosto.
     * Por isso as linhas daqui NÃO recebem `← SEM RESPOSTA`.
     */
    ...blocoDoAtendimentoAnterior(anterior, agora),
    'A conversa inteira, da mais antiga para a mais recente. "NÓS" é o atendimento:',
    '',
    conversa || '(nada)',
    '',
    /**
     * **Você é a MESMA pessoa que já falou com ela** — pedido dele (05/09/2026): *"ela tem que ser
     * uma sequência das minhas mensagens; no momento está agindo como uma terceira pessoa na
     * conversa"*.
     *
     * O rascunho vinha soando como alguém que chegou agora, leu tudo e respondeu ponto a ponto:
     * recapitulando, se apresentando de novo, tratando cada fala dela como um item de lista. O que
     * ele manda é a próxima mensagem DELE numa conversa que já estava em curso.
     */
    /**
     * **Sessão nova não é pessoa nova** — anotação de 10/09/2026, sobre um áudio de apoio de quem
     * tem etiqueta de cidade no CRM: o rascunho abriu com *"Somos a equipe do Capitão Martim"*. Ele:
     * *"se identificar é quando a pessoa é nova no WhatsApp ou ela perguntou"*.
     *
     * **A IA não tinha como acertar:** quem volta sozinho abre sessão nova, sem nenhuma fala NÓS, e
     * este bloco dizia *"é a primeira coisa que o atendimento diz a esta pessoa"* — mentira. É a
     * armadilha da Rosa (05/09) do lado da IA: **a conversa é a memória da sessão; o CRM é a memória
     * de verdade.** `jaNosConhece` vem do painel, e é o `jaRespondemosAntes` da rodada.
     */
    ultimaNossa >= 0
      ? 'VOZ: você é a MESMA pessoa que escreveu as falas marcadas "NÓS". Esta mensagem é a ' +
        'PRÓXIMA da conversa, não uma resposta de fora. Não se apresente de novo, não recapitule o ' +
        'que já dissemos e não abra saudação como se fosse o primeiro contato — emende de onde nós ' +
        'paramos. Só diga quem somos se ela PERGUNTAR quem está do outro lado (regra 9).'
      : jaNosConhece
      ? 'VOZ: esta pessoa JÁ CONHECE o atendimento — conversou conosco em outro dia, e a conversa ' +
        `de antes só não aparece aqui. NÃO se apresente: nada de "somos a equipe ${ELE_E.de}", ` +
        '"aqui é", "seja bem-vindo". Só diga quem somos se ela PERGUNTAR quem está do outro lado ' +
        '(regra 9).' +
        (Array.isArray(provas) && provas.length
          ? ' Por que ela já é conhecida: ' + provas.filter((p) => !/\d{8,}/.test(String(p))).join('; ') + '.'
          : '')
      : `VOZ: é a primeira coisa que o atendimento diz a esta pessoa. Escreva como ${ELE_E.tratamento}, ` +
        'na primeira pessoa. NÃO se apresente por hábito: responda o que ela trouxe. Só diga quem ' +
        // O "do Capitão" vivia COLADO aqui e sobrava como "a equipe do Capitão Felipe Pedri" —
        // o tratamento já traz o artigo e a patente de quem for. Peguei lendo o prompt gerado.
        'somos se ela PERGUNTAR quem está do outro lado (regra 9), e aí é "a equipe ' +
        `${ELE_E.de}" ou "a assessoria ${ELE_E.de}" — nunca "o WhatsApp dele".`,
    '',
    /**
     * **O eixo é a ÚLTIMA sem resposta** — mesma conversa de 05/09: *"eu queria que ela ficasse
     * ciente do contexto e respondesse a última mensagem do contato"*.
     *
     * Isto ajusta, e não desfaz, o conserto da Janete (04/09), onde o rascunho respondeu só o
     * clique e ignorou o áudio: o que estava errado lá era **ignorar**, e continua proibido. O que
     * mudou é a forma — a resposta tem um eixo, e o resto entra reconhecido de passagem, em vez de
     * virar um relatório que responde item por item.
     */
    autoria.soRepasse
      ? 'Só há REPASSADO sem resposta: agradeça o envio brevemente, sem resumir o conteúdo de terceiro.'
      : soCliques
      ? 'Ela NÃO ESCREVEU nada: o que há sem resposta é só clique em anúncio, e o texto daquelas ' +
        'mensagens é da campanha. Não agradeça o que a campanha escreveu nem trate aquilo como ' +
        'declaração dela. Responda ao que ela pediu AO CLICAR, de forma curta e acolhedora.'
      : pendentes === 0
      ? 'A última fala da conversa é NOSSA: ela não deixou nada sem resposta. Se for escrever, que ' +
        'seja um complemento curto ao que já dissemos — nunca uma repetição.'
      : pendentes > 1
      ? `Ela escreveu ${pendentes} mensagens sem resposta, marcadas "← SEM RESPOSTA". O EIXO da sua ` +
        'resposta é o que ela quer AGORA: a mais recente que pede ou pergunta alguma coisa. Se a ' +
        'última for só cortesia ("obrigada", "bom dia"), o eixo é a anterior, e a cortesia se ' +
        'responde em duas palavras. As outras você leva em conta e reconhece de passagem, numa ' +
        'frase — nunca responda uma a uma, nem por tópicos. ' +
        /**
         * **A preocupação MAIS GRAVE do bloco não fica de fora** (17/11/2026, a Lia, decisão dele). Ela
         * contou que o governo ameaça cortar o BPC e depois escreveu dez mensagens sobre o apartamento;
         * um rascunho seguiu o eixo (a mais recente: "se souber de alguém interessado…") e falou só do
         * imóvel, o outro tocou o BPC — e o que tocou foi o que ele aceitou. A mais recente decide o
         * EIXO; a mais grave não pode sumir.
         */
        'MAS a preocupação mais GRAVE do bloco nunca fica de fora, mesmo que não seja a última: ' +
        'medo de perder benefício, renda, salário ou moradia, doença, fome, violência, fraude ou golpe. ' +
        'Havendo uma dessas, sua resposta fala dela — é por ela que a pessoa escreveu, mesmo que tenha ' +
        'continuado falando de outra coisa.'
      : 'Responda à mensagem marcada "← SEM RESPOSTA".',
    'As falas dela marcadas "← já respondida" NÓS JÁ RESPONDEMOS: elas são contexto, e nada mais.',
    'Não volte a elas, não as responda de novo e não retome assunto que já encerramos.',
    '',
    cadastro,
    /**
     * **O que FALTA no cadastro tem que ser pedido, e com o texto exato.**
     *
     * Print dele (05/09/2026): o rascunho respondeu bem o policial militar da reserva e **não pediu
     * nada** — *"faltou detalhes, não pediu dados"*. O bloco de cima dizia o que NÃO pedir; nada
     * dizia o que pedir. Sem cidade, o contato fica sem etiqueta e fora de todo filtro.
     *
     * **O texto vai literal de propósito, e não e enfeite:** a linha `Nome , Cidade` é o INVARIANTE
     * que `templates.ehPedidoDeDados` reconhece. Deixando a IA pedir com as palavras dela, a rodada
     * não enxerga que o pedido saiu e pede de novo na passada seguinte — o defeito que já custou
     * três anotações quando o separador do template mudou.
     *
     * Quem decide se pede é quem chama, com a MESMA conta que guarda o formulário
     * (`sugestao.pedirDadosNaoCabe`): duas definições divergiriam, e a que ninguém olha é a que
     * pede o cadastro de quem já o deu.
     */
    pedirDados && pedidoDeCadastroDoRascunho(lista, campos, { cidadeNoTexto })
      ? [
          'O cadastro desta pessoa está incompleto. Depois de responder o que ela escreveu, FECHE a',
          'mensagem com este bloco, copiado exatamente assim (sem reescrever). Ele pede somente os',
          'dados faltantes. Não acrescente pedido de nome ou cidade que já constam no cadastro.',
          '',
          pedidoDeCadastroDoRascunho(lista, campos, { cidadeNoTexto }),
          '',
          /**
           * **A licença de NÃO pedir, colada na ordem de pedir** — print dele de 24/09/2026: uma
           * contato de Minas Gerais se despediu desejando boa sorte, e o rascunho agradeceu bem e
           * emendou o formulário; ele apagou. *"Continua saindo o pedido de dados sem contexto."*
           *
           * **Medido: as três travas que existiam são todas sobre "já temos"** (nome e cidade,
           * pedido já enviado, etiqueta de cidade) — nenhuma sobre *"cabe agora?"*, que é
           * julgamento. Decisão dele (24/09): **quem julga é quem leu a conversa.**
           *
           * Vai AQUI e não no sistema pela razão de 07/09: regra longe do ponto em que o modelo
           * escreve não é cumprida — e esta contradiz a ordem que está duas linhas acima, então
           * tem de estar do lado dela.
           */
          /**
           * **Carinho, fé e bênção SAÍRAM da exceção** — print dele (11/11/2026): "Amém. A nós" e
           * "Sem Deus não somos nada", nome no cadastro sendo o telefone e sem cidade, e o
           * rascunho não pediu nada. Ele: *"preciso do pedido para essa pessoa desses dados"*. A
           * v3.295 tinha alargado a exceção com fé e bênção; quem manda carinho é justamente quem
           * responde o cadastro. Agradece-se primeiro e pede-se depois.
           */
          'EXCEÇÃO: se a conversa não der abertura para isso — ela está se DESPEDINDO, disse que',
          'não é do Rio Grande do Sul, ou qualquer coisa em que o formulário soaria como se ninguém',
          'tivesse lido o que ela escreveu —, NÃO escreva o bloco e marque o campo',
          'naoCabePedirOCadastro (é um campo do JSON, nunca uma frase para ela). **Carinho, fé,',
          'bênção, apoio e deboche do adversário NÃO são exceção:** agradeça primeiro, no tom dela,',
          'e feche com o bloco. Na dúvida, peça: o cadastro é o que põe a pessoa no filtro dele.',
        ].join('\n')
      : '',
    /**
     * **NÃO REPETIR é regra dele, e a mais curta de justificar** (12/09/2026, print do "Silva
     * pinturas"): *"IA se repetindo, já vi outros casos; esse é o maior sinal de máquina
     * respondendo, repetição, não pode acontecer isso"*.
     *
     * A conversa inteira está no bloco acima, com as nossas falas marcadas `NÓS:` — então o modelo
     * TEM como saber. Vai colada no pedido pela razão de 07/09: regra longe do ponto em que ele
     * escreve não é cumprida. O conserto determinístico do caso da print é a guarda da negativa
     * (`negativaJaSaiu` pelo invariante); esta linha é o que cobre a classe inteira.
     */
    /**
     * **O FIM DESTA REGRA MANDAVA FAZER O QUE ELA EXISTE PARA IMPEDIR** — print dele (15/10/2026,
     * *"repetição ocorrendo"*). Ela dizia: *"se não houver nada novo, escreva uma linha curta que
     * reconheça o que ela disse, sem repetir o conteúdo"*.
     *
     * Às 10:59 saiu *"Agradeço por compartilhar essa informação. Estamos atentos e acompanhando
     * situações como essa."*; ela reforçou às 11:00; às 11:51 saiu *"Agradeço por reforçar essa
     * preocupação. Estamos atentos e acompanhando as informações com responsabilidade."* — e ele
     * apagou. **O modelo OBEDECEU:** a primeira mensagem já era um reconhecimento, então a única
     * forma de "reconhecer sem repetir o conteúdo" era reconhecer de novo com outras palavras.
     *
     * É a lição de 17/09 aplicada à própria regra anti-repetição: **toda regra que obriga um
     * CONTEÚDO é uma hipótese de repetição.**
     *
     * **`semRepetirONosso` não pega e não é para baixar a régua** (a decisão de 23/09, medida de
     * novo aqui): a comparação é por palavra de conteúdo, e as duas frases compartilham **60%** e
     * **50%** — isto é paráfrase, não a mesma frase com outra roupa. Descer a 50% passaria a apagar
     * frase legítima, porque duas frases sobre o mesmo assunto compartilham metade das palavras.
     *
     * O desfecho novo **não é mecanismo novo**: é o `naoHaOQueResponder` de 24/09, que já abstém,
     * já manda a mensagem do dia no lugar e já tem a guarda da pergunta pendente.
     */
    'NÃO REPITA o que já dissemos: leia as falas marcadas NÓS acima e nunca reescreva uma mensagem ' +
      'que já saiu, nem com outras palavras. Dizer a mesma coisa duas vezes é o que denuncia uma ' +
      'máquina, e a segunda vez não acrescenta nada. Se a resposta certa já foi dada e ela insiste, ' +
      'responda o que há de NOVO na fala dela. **Não havendo nada novo, NÃO escreva outro ' +
      'agradecimento nem outro "estamos acompanhando" com outras palavras** — isso é a repetição, ' +
      'só que disfarçada. ' +
      // Desabafo (31/10/2026): "marque e a mensagem do dia vai no lugar" mandava a mensagem do
      // momento a quem estava desanimada. Desabafo sempre tem o que responder.
      (desabafo
        ? 'Num DESABAFO isto não vale: ela sempre tem o que ouvir. NÃO marque naoHaOQueResponder — ' +
          'acolha o que há de novo no sentimento dela, sem repetir a nossa última fala.'
        // A Simone (25/11/2026): "Só gratidão... Se não fosse a demência da minha mãe e o meu lúpus já
        // estaria aí". A IA se absteve; ele mandou um obrigado com saúde para ela e cuidado para a mãe.
        : saudeAgora
        ? 'Ela contou um problema de SAÚDE dela ou da família: NÃO marque naoHaOQueResponder. ' +
          'Escreva uma ou duas linhas: agradeça o carinho, se houver, e deseje saúde ao que ela ' +
          'contou, sem pergunta, sem conselho e sem formulário.'
        /**
         * **AGRADECIMENTO E ELOGIO também não admitem abstenção** (05/11/2026, três prints). A IA
         * marcava `naoHaOQueResponder` em *"Muito obrigada por zelar pela nossa segurança!"* e o
         * desfecho de 24/09 mandava a mensagem do dia em cima de um elogio.
         *
         * **Aqui o pedido é POSITIVO e diz o tamanho**, porque "não marque o campo" sozinho deixa o
         * modelo escrever outra coisa qualquer — e o que cabe é uma linha. A trava mecânica
         * (`sugestao.abstencaoNaoCabe`) continua do outro lado: esta reduz a frequência, aquela
         * garante o desfecho.
         */
        : soAgradeceOuElogia
        ? 'Ela só mandou CARINHO (agradeceu, elogiou, parabenizou ou desejou bem), e isso tem ' +
          'resposta: NÃO marque naoHaOQueResponder. ' +
          'Escreva UMA linha de obrigado, na primeira pessoa, sem repetir as palavras dela, sem ' +
          'pergunta no fim e sem puxar outro assunto — e não acrescente formulário nem oferta.'
        : 'Marque o campo naoHaOQueResponder e o atendimento manda a mensagem do dia no seu lugar.'),
    /**
     * **A regra do anúncio, colada no pedido, e só quando há clique na conversa** — print da Leonir
     * (12/09/2026): o rascunho agradeceu *"o seu apoio ao Flávio, ao Zucco e ao Capitão Martim"* a
     * quem só clicou no anúncio que diz isso. A marca na linha existe desde 08/09 e não bastou —
     * regra longe do ponto em que o modelo escreve não é cumprida (07/09). Condicional para não
     * gastar as chamadas em que não há clique nenhum.
     */
    /**
     * **A regra do áudio, colada no pedido** — print do Jose Carlos (12/09/2026): o rascunho
     * respondeu *"A transcrição do seu áudio chegou aqui e eu li o que você falou"*, e ele: *"a
     * pessoa nem sabe o que é isso e não precisa saber, é só responder que ouvimos; essa resposta
     * tirou credibilidade"*. **A palavra vem do nosso próprio prompt** — a marca da linha diz
     * "transcrito automaticamente" e a regra 6 fala de transcrição cinco vezes —, e nada dizia que
     * o vocabulário é interno. É a irmã do nome do anúncio (3.50): marca nossa virando conteúdo da
     * mensagem. Condicional: só entra quando há áudio na conversa.
     */
    temAudioOuvido
      ? 'ÁUDIO: para ela, nós OUVIMOS o áudio — e por isso não se confirma: responda direto ao que ela ' +
        'disse, sem abrir com "ouvi seu áudio" ou "recebi sua mensagem". A palavra ' +
        '"transcrição" é máquina nossa e NÃO pode aparecer no rascunho, nem a ideia: nada de "a ' +
        'transcrição chegou", "eu li o que você falou" ou explicar como o áudio virou texto.'
      : '',
    /**
     * **A regra da MÍDIA, colada no pedido** — pedido dele (16/09/2026). Até aqui figura, vídeo,
     * documento e áudio sem transcrição sumiam da conversa, e a IA respondia *"olha isso"* sem saber
     * que havia uma foto. Agora a linha existe, e esta regra diz o que fazer com ela.
     *
     * **A metade que se erra sozinha é a segunda frase.** A marca é vocabulário NOSSO, e a lição da
     * "transcrição" (3.51) é que o modelo reusa o vocabulário que recebe: sem proibir, sai *"não
     * consegui abrir a imagem"* para um eleitor — que é mentira (a imagem chegou) e ainda denuncia a
     * máquina.
     */
    temMidiaSemTexto || temMidiaOuLink
      ? 'MÍDIA E LINK: ela mandou imagem, vídeo ou link, e o conteúdo deles NÃO é o assunto. Você não o ' +
        'vê — então NÃO pergunte o que é, não peça para explicar, não descreva e não adivinhe o que ' +
        'tem nele — nem suponha que é sobre o assunto da NOSSA última mensagem (um vídeo depois do ' +
        'nosso aviso de temporal não é, por isso, sobre o temporal). E NUNCA diga que não viu, não abriu ou não carregou. Desconverse com leveza: agradeça ' +
        'em poucas palavras se couber e responda pelo que ela ESCREVEU; se ela só mandou a mídia, uma ' +
        'frase curta e calorosa basta.'
      : '',
    temCliqueDeAnuncio
      ? 'O CLIQUE NO ANÚNCIO NÃO É FALA DELA: a linha marcada "(texto do ANÚNCIO…)" foi escrita pela ' +
        'campanha. Não agradeça o apoio que está escrito nela, não a trate como apoiadora por causa do ' +
        'clique e não responda àquele texto — responda o que ela escreveu por conta própria.'
      : '',
    /**
     * **A regra da ROUPA, colada no pedido** (12/09/2026) — mesma razão das de cima: regra longe do
     * ponto em que o modelo escreve não é cumprida. Só entra quando ela pediu roupa e ainda não
     * respondemos, para o "não temos" não se repetir.
     */
    pediuRoupa
      ? 'ROUPA: ela pediu camiseta, boné ou outra peça de vestir — NÃO fornecemos nenhuma, e a lei ' +
        'eleitoral proíbe a campanha de distribuir. Diga isso em uma frase gentil e pare: sem pedir ' +
        'endereço, sem repassar à equipe, sem prometer verificar e sem indicar onde comprar.'
      : '',
    /**
     * **O QUE JÁ DISSEMOS NOS ÚLTIMOS DIAS** (17/11/2026, o Jandir: o rascunho saiu *"Estou bem, graças
     * a Deus, na correria do mandato"* e dias antes tínhamos mandado *"O Capitão Martim está bem, na
     * correria do mandato"*. Ele: *"não queremos repetição, não em curto prazo ao menos"*). A conversa
     * que a IA lê é cortada pelo limite de horas do contexto, então a resposta de dias atrás nem
     * chegava a ela. Este bloco traz só as NOSSAS falas recentes, para ela não repetir frase nem ideia.
     */
    blocoDoQueJaDissemos(jaDissemos, agora),
    /** A exceção da regra 4, colada no pedido quando a pergunta está na conversa (17/09/2026). */
    perguntouComoEleEsta
      ? `COMO ELE ESTÁ: ela perguntou como está ${ELE_E.tratamento}. É carinho, não pedido de informação — ` +
        'NÃO diga que não sabe, que não tem a informação nem que vai verificar. Diga que ele está bem e na ' +
        `correria ${EM_CAMPANHA ? 'da campanha' : 'do mandato'}, e agradeça a lembrança — e se já dissemos isso a ela nos últimos dias (veja "O QUE JÁ DISSEMOS"), diga de outro jeito, sem "correria". Se as instruções ou o "Quem é quem" trouxerem ` +
        'notícia dele, use a notícia no lugar.'
      : '',
    /**
     * **DENÚNCIA E ACUSAÇÃO POLÍTICA — colada no pedido** (23/09/2026). Regra dele: *"em caso de
     * denúncias políticas e acusações etc nós não entramos em detalhes pois essas informações não
     * podem ser verificadas, só agradecemos as informações e desconversamos sem entrar em
     * detalhes"*. Ver `cortesia.trouxeDenuncia`.
     *
     * **Fica FORA de quem trouxe um problema pessoal**, como a regra da pauta: quem foi roubada ou
     * teve o benefício fraudado não recebe "obrigado, estamos atentos" — a regra 11 é quem atende.
     */
    /**
     * **ACUSAÇÃO CONTRA O ADVERSÁRIO — vem ANTES das outras duas** (04/11/2026, ver
     * `cortesia.trouxeDenuncia`). A print: 300 caracteres de indignação com o Lula, terminando em
     * *"os políticos de direita não têm liderança?"*, e o rascunho saiu frase por frase como a
     * regra 15 manda — *"Agradeço por compartilhar suas informações. Estamos atentos e
     * acompanhando"* —, com a pergunta dela morrendo no **PARE**.
     *
     * **O mérito continua proibido, e é por isso que este ramo não é a ausência dos outros:** ela
     * trouxe acusação que ninguém conferiu, então nada de dizer se é grave, o que apurar ou
     * prometer levar adiante. O que sai é o agradecimento-desconversa e o PARE — porque quem xinga
     * o adversário está do nosso lado (regra 17), e desconversar com ela é responder a uma
     * apoiadora como se ela fosse um problema a despachar.
     */
    denuncia?.contraOAdversario && !trouxeProblema
      ? 'ELA DESABAFOU CONTRA O ADVERSÁRIO — NÃO É DENÚNCIA PARA DESCONVERSAR: quem xinga ou acusa o ' +
        'adversário está do nosso lado (regra 17). NÃO agradeça "as informações", NÃO diga que estamos ' +
        'atentos nem que estamos acompanhando, e NÃO desconverse — sai como quem não leu o que ela ' +
        'escreveu. Continue FORA do mérito da acusação (não diga se é grave, o que precisa ser apurado, ' +
        'nem prometa levar adiante) e, dentro disso: acolha o que ela sentiu em uma frase, sem dar lição ' +
        'de moral e sem corrigi-la, e RESPONDA o que ela perguntou. Se ela COBRA o mandato (pede que a ' +
        'gente aja, diz que votou em nós, ameaça não votar mais), responda à cobrança: diga que seguimos ' +
        'firmes do lado dela contra isso — sem prometer ação concreta, prazo ou resultado. Não havendo ' +
        'pergunta nem cobrança, uma frase de acolhimento basta.'
      :
    // Já agradecemos? Então NÃO se manda agradecer de novo — ver `jaAgradecemosADenuncia` (31/10/2026).
    denuncia && !trouxeProblema && !desabafo && jaAgradecemosADenuncia(lista)
      ? 'DENÚNCIA OU ACUSAÇÃO POLÍTICA — JÁ AGRADECEMOS: nas falas NÓS acima já agradecemos as ' +
        'informações e dissemos que estamos atentos. NÃO agradeça de novo e NÃO diga outra vez que ' +
        'estamos atentos ou acompanhando, nem com outras palavras — isso é a repetição. Continue sem ' +
        'entrar no mérito: nada de opinião, de prometer levar adiante ou de pedir detalhes. Se ela não ' +
        'trouxe nada além de mais acusação, mais texto encaminhado ou só cobrou resposta ("E aí?"), ' +
        'marque o campo naoHaOQueResponder — e MESMO ASSIM o campo texto NUNCA fica vazio: escreva uma ' +
        'frase curta e neutra, sem agradecer e sem repetir, por exemplo "Seguimos por aqui. Se ' +
        'precisar de alguma coisa, é só escrever."'
      : denuncia && !trouxeProblema && !desabafo
      ? 'DENÚNCIA OU ACUSAÇÃO POLÍTICA — NÃO ENTRE NO MÉRITO: nós não temos como verificar essas ' +
        'informações, então NÃO diga se é grave, se é séria, o que precisa ser apurado, nem dê aula ' +
        'sobre fatos, provas, responsabilidade ou direitos. Agradeça as informações em UMA frase e ' +
        'diga que estamos atentos e acompanhando o assunto — e PARE. Nada de opinião sobre o caso, ' +
        'nada de prometer levar adiante, nada de pedir detalhes.'
      : '',
    /**
     * **A regra do endereço, colada no pedido** — mesma razão da regra 11 acima, e mesma decisão
     * dele (12/09/2026): o conserto é o que a IA lê, não uma trava que para a rodada depois.
     */
    /*
     * Modo Normal (31/10/2026): fora da eleição não há material. A linha de campanha só vale com
     * `fase: 'campanha'`.
     */
    EM_CAMPANHA
      ? 'ENDEREÇO: só peça o endereço dela se ela pediu MATERIAL DE CAMPANHA (folheto, adesivo, bandeira, ' +
        'santinho) ou se já disse que aceita ser voluntária sem pagamento. Quem pediu dinheiro, emprego ' +
        'ou um bem para comprar NÃO recebe pedido de endereço — pedir endereço é prometer uma entrega.'
      : 'ENDEREÇO: NÃO peça o endereço dela. A campanha acabou e não há material para entregar, e pedir ' +
        'endereço é prometer uma entrega. Se ela pediu material (folheto, adesivo, bandeira, santinho), ' +
        'agradeça o carinho e diga numa frase que o material da campanha já foi encerrado — sem prometer ' +
        'nada para depois.',
    /**
     * **FALTAR O DADO NÃO É A RESPOSTA** — print do caminhoneiro de fronteira (22/09/2026). Ele
     * perguntou o que o mandato tem de projeto para caminhoneiros e se haveria uma agenda do Flávio
     * na cidade dele; o rascunho saiu com DUAS negativas e mais nada, e ele apagou. Ao lado, a
     * resposta que ele mandou no lugar (escrita no ChatGPT, com o MESMO modelo) respondeu o TEMA —
     * a fronteira, as rodovias, os pontos de parada — e pôs a falta da agenda em uma frase.
     *
     * *"Os dois modelos são iguais mas as respostas diferem totalmente; o nosso poderia ter seguido
     * o mesmo caminho mesmo que não conheça nenhum projeto."*
     *
     * **Medido: nenhuma trava disparou nos dois textos** — não é caso de barrar nada, é o que a IA
     * lê. A regra 4 (*"use SÓ o que estiver na conversa e no bloco"*) e a seção 20 do documento dele
     * estavam sendo cumpridas ao pé da letra: sem o dado, o modelo só tinha a negativa. É a mesma
     * forma do *"como está o capitão"* (17/09) num assunto novo — **"não invente" não significa
     * "não responda"**.
     *
     * **A condição é o DOSSIÊ ter sido puxado**, que é exatamente "ela perguntou do mandato": não
     * há lista nova de formas de perguntar, e a conta já existia. E fica FORA de quem trouxe um
     * problema pessoal, senão esta linha e a regra 11 mandariam coisas opostas sobre perguntar.
     */
    perguntaDoMandato && !trouxeProblema && !desabafo && !perguntouOCargoSo
      ? 'PERGUNTOU DO MANDATO E FALTA O DADO: se você não tem o projeto, a lei, o número ou a agenda ' +
        'que ela pediu, a falta é UMA frase da mensagem — nunca a mensagem inteira. Antes dela, ' +
        'responda o TEMA que ela trouxe: por que aquilo importa para o Estado e o que precisa estar ' +
        'no debate, e diga que quer conhecer o que ELA vive naquele tema. Isso é conversa de ' +
        `${EM_CAMPANHA ? 'campanha' : 'mandato'}, não é "me conte seu caso". Sem inventar projeto, lei, posição tomada nem ` +
        'promessa de resolver. ESTA LINHA NÃO VALE para quem só especula sobre o rumo do país ("o ' +
        'Lula vai ser cassado?", "vai ter outra eleição?") no meio de esperança, fé ou bênção: isso ' +
        'é desabafo de apoiador — agradeça o carinho, anime, devolva a bênção (regra 17), sem dizer ' +
        'que falta confirmação e sem falar de lei ou decisão oficial.'
      : '',
    /** O cargo, em uma frase — ver `perguntouOCargo` (31/10/2026). */
    perguntouOCargoSo
      ? `PERGUNTOU O CARGO: responda em UMA frase curta, na primeira pessoa: "Sou ${cargoDe(candidato)}." ` +
        'NÃO fale da secretaria, de janeiro de 2027, da posse, do Zucco nem do governo do Estado — ela ' +
        'não perguntou disso. Só explique a transição se ela perguntar da secretaria, da posse ou de 2027.'
      : '',
    desabafo ? linhaDoDesabafo(desabafo, { cargoPerguntado, candidato }) : '',
    /** Em 05/11/2026, o usuario esclareceu: este e um canal de atendimento.
 * A orientacao anterior foi substituida por acolhimento respeitoso, sem finalidade eleitoral.
 * Encaminhamento depende de solicitacao; relato de dificuldade nao e pedido por si so.
 */
    trouxeProblema && !desabafo
      ? 'ATENDIMENTO RESPONSÁVEL: acolha o relato. Só se houver pedido explícito de orientação, diga ' +
        'onde aquilo se resolve e agradeça a confiança, sem perguntas sobre o caso, sem pedir que ela ' +
        'conte mais e sem prometer ações fora das atribuições do atendimento.'
      : '',
    /**
     * **SAÚDE: a exceção, colada na regra que a excepciona** (17/09/2026). A linha de cima é a razão de
     * a resposta ter saído seca; pôr a exceção longe dela seria escrever as duas para o modelo escolher
     * a primeira. Vale para as três opções, porque foi assim que ele viu o defeito: *"as 3 respostas
     * estavam iguais"* — sem nada a acolher nem a perguntar, as três viram o mesmo despacho.
     */
    /**
     * **O CRAS não é para todo mundo que fala de dinheiro** — regra dele (17/09/2026): *"a IA não está
     * identificando quando realmente a pessoa precisa ir pro CRAS ou assistência social; muitas pedem
     * dinheiro sem esclarecer que realmente estão com dificuldades"*.
     *
     * Medido: nada no prompt separava os dois casos — a regra 11 manda *"diga em UMA frase onde aquilo se
     * resolve"*, e o resultado é a aula sobre CRAS e Cadastro Único para quem só escreveu *"faz um pix"*.
     * **É também metade do problema das três opções iguais:** obrigada a citar o CRAS, a IA escreve a
     * mesma mensagem três vezes.
     */
    pediuDinheiro
      ? 'DINHEIRO — O CRAS NÃO É PARA TODO MUNDO: só aponte CRAS, assistência social, Cadastro Único ou ' +
        'Defensoria se ELA DISSER a dificuldade concreta (está desempregada, sem comida, com aluguel ou ' +
        'luz atrasados, ameaçada de despejo, com criança pequena sem o que comer, com benefício cortado ' +
        'ou negado, doença na família). Se ela só pediu dinheiro, PIX ou um valor, sem dizer nada disso: ' +
        (EM_CAMPANHA
          ? 'diga em UMA frase gentil que a lei eleitoral me proíbe de fazer isso e PARE — sem CRAS, sem lista ' +
            'de órgãos, sem citar artigo nem dar aula, e sem perguntar do caso. '
          : 'diga em UMA frase gentil que a lei não permite que um mandato doe dinheiro ("Infelizmente não ' +
            'posso ajudar com dinheiro, a lei não permite que um mandato faça doações.") e PARE — sem CRAS, ' +
            'sem lista de órgãos, sem citar artigo nem dar aula, e sem perguntar do caso. ') +
        'Assistência social é para quem ' +
        'está em vulnerabilidade; mandar todo mundo para lá é resposta de máquina, e erra com quem ' +
        'precisa de verdade.'
      : '',
    /**
     * **Apoio com evento NÃO é pedido de ajuda** — caso dele (17/09/2026): *"a pessoa quer apoiar a
     * campanha fazendo uma janta e quer que participemos com comida"*, e saíram três mensagens mandando
     * para o CRAS. Medido: nenhum detector casou, e o CRAS veio da resposta pronta mais parecida no
     * vocabulário (comida, ajuda) — a proximidade lexical.
     *
     * **O que a campanha pode dizer com verdade:** agradecer a iniciativa e dizer que não entra com
     * comida, bebida nem custo. O repasse do convite é a única promessa que cabe (a regra da Jonice,
     * 08/09), e é ele que dá um desfecho em vez de um "não" seco.
     */
    eventoPelaCampanha && EM_CAMPANHA
      ? 'APOIO COM EVENTO — NÃO É PEDIDO DE AJUDA: ' + eventoPelaCampanha.motivo + '. Ela está do NOSSO ' +
        'lado, gastando tempo e dinheiro dela. É proibido tratar isso como pedido de ajuda: NADA de CRAS, ' +
        'assistência social, Cadastro Único ou "não podemos ajudar com dinheiro". Agradeça a iniciativa ' +
        'pelo nome (a janta, o café, o bingo), diga com franqueza que a campanha não entra com comida, ' +
        'bebida, som nem custo — a lei eleitoral e a prestação de contas não permitem —, e que o apoio ' +
        `dela vale do jeito que ela puder fazer. Se ela convidar ${ELE_E.tratamento}, pode dizer que repassa ` +
        `o convite para o responsável pela agenda ${ELE_E.de}; nada além disso, e sem prometer presença.`
      : eventoPelaCampanha
      ? 'CONVITE PARA EVENTO — NÃO É PEDIDO DE AJUDA: ' + eventoPelaCampanha.motivo + '. Ela está do NOSSO ' +
        'lado. É proibido tratar isso como pedido de ajuda: NADA de CRAS, assistência social, Cadastro ' +
        'Único ou "não podemos ajudar com dinheiro". Agradeça com carinho a iniciativa pelo nome (a janta, ' +
        'o café, o bingo). Se ela pedir que a gente entre com comida, bebida, som ou custo, diga numa frase ' +
        'gentil que não temos como contribuir com isso — sem citar lei. Se ela convidar ' +
        `${ELE_E.tratamento}, diga "passo o convite para o responsável pela agenda ${ELE_E.de}"; nada além ` +
        'disso, e sem prometer presença.'
      : '',
    saude
      ? `SAÚDE — EXCEÇÃO À REGRA ACIMA: ela ${saude.motivo}. Acolha sem compromisso pessoal. ` +
        'Mencionar doença não é pedir atendimento: sem pedido explícito, não faça perguntas sobre ' +
        'diagnóstico, cirurgia ou tratamento. Deseje recuperação brevemente. Não diga "quero cuidar ' +
        'de você" ou "conte comigo", nem ofereça pagamento, acompanhamento ou solução. Havendo pedido ' +
        'concreto, pergunte apenas o necessário para orientar o canal responsável; não negue ajuda não pedida.'
      : '',
    /**
     * **NÃO OFEREÇA O QUE ELA NÃO PEDIU** — print da Margarida (16/09/2026): as três opções ofereciam a
     * colinha (*"quer que eu te mande a lista com os candidatos?"*, *"posso te encaminhar a colinha ou o
     * link do grupo?"*) a quem só tinha mandado carinho. Ele: *"sugeriu colinha sem motivo nenhum nas 3,
     * e eu não queria isso"*.
     *
     * **Medido no prompt gerado: nada proibia oferta sem pedido** — havia proibições pontuais (não
     * ofereça catálogo, não ofereça a Assembleia) e nenhuma geral. E o empurrão veio de mim: a instrução
     * das três opções mandava variar *"fechar ou não com pergunta"*, e para fechar com pergunta sem ter
     * o que perguntar o modelo inventa uma oferta. Vale nos dois modos, então fica fora do ternário.
     */
    orgaos && !desabafo?.perdaMaterial
      ? `${String(orgaos).trim()}\n` +
        'Regra 20: COPIE o número e o canal do órgão certo exatamente como estão acima — nenhum outro número —, em frase ' +
        'natural, sem colar a linha inteira nem a lista de assuntos que o órgão trata (17/11/2026, a Lia recebeu ' +
        '"INSS - Central 135 - aposentadoria, auxílio-doença, BPC/LOAS, perícia, pensão…" colado). Não prometa ' +
        'encaminhar nada ao órgão nem ao governador, e se o assunto é do órgão, NÃO ofereça passar nada para o ' +
        'nosso lado: o contato oficial e pare. EXCEÇÃO: reclamação de serviço público segue a regra 20: identifique onde reclamar com nome e canal oficial verificados; primeiro confira se já houve registro; se houve e não foi atendido, explique o papel de cobrar providências e peça protocolo e retorno apenas se faltarem. Não prometa execução nem solução.' +
        (pediuDinheiro ? ' Se ela só pediu dinheiro sem dizer a dificuldade, vale a linha DINHEIRO: não use esta lista.' : '')
      : '',
    blocoDosFormularios(formularios),
    'NÃO OFEREÇA O QUE ELA NÃO PEDIU: colinha, lista de candidatos, link de grupo, agenda, material ou ' +
      'conteúdo só entram se ela pediu ou perguntou por isso. Nada de "quer que eu te mande…?", "posso ' +
      'te encaminhar…?" ou "qual prefere?" para criar assunto. Se fechar com pergunta, a pergunta é ' +
      'sobre o que ELA trouxe.',
    instrucaoDeAutoria(autoria),
    'Escreva o rascunho da resposta.',
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * O rascunho que voltou está em condições de ir para o campo de mensagem?
 *
 * Não é censura de conteúdo — isso o prompt tenta e não garante. É a rede que pega as falhas
 * VERIFICÁVEIS, mais os avisos que fazem ele olhar duas vezes antes de mandar. O rascunho nunca é
 * recusado por causa de um aviso: quem decide é ele, e esconder o texto tiraria essa decisão.
 *
 * @returns {{texto:string, avisos:string[]}}
 */
/**
 * **Abertura de PRIMEIRO CONTATO** — o que a mensagem seguinte de uma conversa em curso não pode
 * ter. Relato dele (05/09/2026): *"ela tem que ser uma sequência das minhas mensagens; no momento
 * está agindo como uma terceira pessoa na conversa"*.
 *
 * É só AVISO, nunca conserto: consertar exigiria reescrever a frase, e a disciplina desta função é
 * corrigir só o mecânico (a saudação errada, o traço eme). O prompt é quem pede a voz certa; isto
 * é a rede que mostra quando ele não foi obedecido.
 */
const SE_APRESENTANDO = [
  /**
   * `equipe`/`assessoria` entraram junto em 07/09/2026, quando "gabinete" saiu do vocabulário
   * (decisão dele). Sem isso, a apresentação passaria a escapar exatamente na redação nova — o
   * detector continuaria "funcionando" e deixaria de ver o caso que existe para ver.
   */
  /\b(gabinete|equipe|assessoria) d[oa]\b/i,
  /\b(bem[- ]vind[oa]s?|seja bem[- ]vind[oa])\b/i,
  /\baqui (é|e) o\b/i,
  /\b(voc[êe]|vc) est[áa] falando com\b/i,
  /\bem que (podemos|posso) ajudar\b/i,
];

/**
 * @param {string} bruto
 * @param {Date|number} agora
 * @param {{jaFalamos?: boolean}} [contexto] `jaFalamos` liga o aviso de apresentação repetida.
 */
/**
 * **Os dois avisos que IMPEDEM o envio automático do rascunho** (06/09/2026).
 *
 * Os outros que esta função levanta são cosméticos ou já corrigidos por ela — a saudação trocada,
 * o traço eme virado hífen, a abertura com "entendi", o texto longo, a apresentação repetida.
 * Estes dois não: **marcador esquecido** iria literalmente para o eleitor (`{{primeiro_nome}}` na
 * tela do WhatsApp), e **promessa de entregar** é o risco da Lei 9.504/97, que é a razão de a IA
 * nunca ter podido escolher `pedido-ajuda`/`pedido-emprego`.
 *
 * São CONSTANTES, e não uma lista de frases reescrita no painel, porque quem compara é código: o
 * dia em que alguém reescrever o texto do aviso, a trava do envio tem que reescrever junto — ou
 * ela deixa de casar em silêncio, e o silêncio aqui é uma mensagem inventada saindo sozinha.
 */
export const AVISOS_QUE_IMPEDEM_ENVIO = {
  marcador: 'sobrou marcador no texto — troque antes de mandar',
  promessa: 'parece prometer entregar alguma coisa — confira antes de mandar',
  /**
   * **A IA AFIRMOU ter feito uma coisa que ninguém fez** — print da Sandra Grandini (06/09/2026).
   *
   * Ela escreveu só *"E a respeito do material?"*. O rascunho respondeu: *"Já encaminhei seu pedido
   * ao assessor da sua região para providenciar o material. Você deve receber em breve."* Ele apagou
   * a mensagem: *"a IA alucinou ou ignorou contexto; ela nunca nos forneceu endereço, então não tem
   * como fazer entrega"*.
   *
   * **É a pior alucinação possível neste projeto**, e é de outra natureza que as anteriores: não é
   * um texto fora de tom nem uma resposta ao lado — é uma **afirmação falsa sobre o mundo**, dita a
   * um eleitor em nome do mandato. Ninguém encaminhou nada, não há assessor designado, e a pessoa
   * nunca deu endereço. E, dita assim, ela cria a expectativa que a Lei 9.504/97 trata.
   *
   * Barra o envio automático, como o marcador e a promessa: as três são coisas que **não se
   * conserta lendo depois**, porque a mensagem já saiu.
   */
  afirmouAcao: 'afirma que alguém já providenciou algo — confira, porque ninguém fez isso',
  /**
   * **"A eleição já passou" era falso até 25/10/2026.** A trava só dispara enquanto
   * `eleicaoAindaEmCurso` for verdade. Depois do dia 25 a frase é verdadeira e não barra.
   */
  eleicaoEncerrada: 'diz que a eleição ou a campanha acabou — o 2º turno é 25/10 e estamos nele',
  /**
   * **As travas do ESCOPO** (31/10/2026) — regras 20 e 21. Barram o envio sozinho.
   */
  falouDeUrgencia: 'fala de urgência, prioridade ou de avaliar o pedido — isso não se diz ao contato',
  /** Desabafo (31/10/2026): pergunta convida a mais desabafo; o formulário soa como máquina. */
  perguntouNoDesabafo: 'faz pergunta a quem está desabafando — a resposta de desabafo acolhe e não pergunta nada',
  /** Desabafo (31/10/2026): a abstenção mandava a mensagem do momento. */
  absteveNoDesabafo: 'a IA disse que não há o que responder a um desabafo — desabafo pede resposta calorosa, responda você',
  /** Desilusão política (31/10/2026): não é denúncia nem palanque. */
  frioNaDesilusao: 'respondeu a desilusão como denúncia ("agradeço as informações"/"estamos atentos") — ela pede acolhimento',
  atacouNaDesilusao: 'repetiu acusação ou atacou alguém (máfia, ladrão, roubo, fraude) na resposta à desilusão política',
  cadastroNoDesabafo: 'pede nome e cidade a quem está desabafando — o formulário não cabe aqui',
  /** Perguntou só o cargo e o rascunho explicou a secretaria / 2027 / Zucco (31/10/2026). */
  explicouATransicao: 'explica secretaria, 2027 ou o governo do Zucco a quem só perguntou o cargo — responda só o cargo de hoje',
  repetiuOAgradecimento: 'agradece a denúncia de novo ("estamos atentos") — isso já foi dito nesta conversa',
  /**
   * **O TOM JURÍDICO** (05/11/2026, print da Noeli: fotos do desastre, o marido tirando gente da
   * água, e o rascunho respondeu *"Não tenho como confirmar essa informação, então prefiro não
   * afirmar"*).
   *
   * **Isto já era regra do projeto e não estava sendo cumprido:** a **regra 14** (22/09) diz, com
   * estas palavras, que *"não tenho essa informação" NÃO é a resposta* — falta o dado, responde-se
   * o TEMA. E a regra dele para acusação (23/09) é *"agradecemos e desconversamos sem entrar em
   * detalhes"*; anunciar que não dá para confirmar é entrar no mérito pela porta da negação.
   *
   * **Barra em qualquer contexto, e não só no desabafo.** Medido: a frase é fria em todos — e o
   * escopo ser o contexto todo é o que dispensa inventar um detector de "desastre", que seria a
   * lista de texto que não fecha. Ele barra o envio sozinho; ele lê e decide.
   */
  tomJuridico: 'diz que não pode confirmar ou que prefere não afirmar — isso soa jurídico; responda o que dá para responder',
  /**
   * **"OBRIGADO PELO APOIO" A QUEM NÃO DECLAROU APOIO** (05/11/2026, print do Paulo César: ele
   * compartilhou um post político e recebeu *"Obrigado pelo apoio e por compartilhar. Seguimos
   * firmes…"*).
   *
   * É a família do `afirmouAcao` e do `desculpaInexistente`: **uma afirmação sobre o que a PESSOA
   * fez**, e dessas quem lê sabe que ninguém leu. Mecânica de verdade — "apoio" é palavra, e quem
   * responde se ela apoiou é o detector que já existe.
   */
  agradeceuApoioQueNaoHouve: 'agradece um "apoio" que ela não declarou — responda o que ela trouxe, sem agradecimento genérico',
  prometeuChegarAEle: 'promete que o recado chega ao deputado ou que ele vai ler — quem lê é a equipe',
  prometeuOrgao: 'promete encaminhar o pedido ao governador ou a outro órgão — o certo é dar o contato oficial',
  telefoneForaDoDossie: 'tem um telefone que não está no dossiê de órgãos nem na conversa — confira o número',
  /**
   * **O link redigitado é o número de urna de novo** (09/11/2026).
   *
   * Em 09/09 a regra ficou escrita: *"número de urna não se redigita — seis números redigitados são
   * seis chances de mandar o eleitor votar em outra pessoa"*. Um endereço é a mesma coisa com um
   * desfecho pior: um caractere trocado e o eleitor cai numa página que não existe, ou numa que não
   * é nossa, achando que registrou a demanda dele.
   *
   * A lista de permissão sai do CADASTRO (os dois formulários, o grupo) e do bloco ÓRGÃOS, que é o
   * que a regra 20 manda copiar — assim o site oficial do órgão continua passando, e o que barra é
   * o endereço que ninguém escreveu em lugar nenhum.
   */
  linkForaDoCadastro: 'tem um link que não está nos campos da Config nem no bloco de órgãos — confira o endereço',
  disseQueNaoTemONumero: 'diz que não temos o telefone ou o contato — o motivo é segurança, e quem escreve acha que fala com ele',
  misturouOrgaoENos: 'dá o contato de outro órgão E oferece passar para o nosso lado — assunto do órgão termina no contato',
  /**
   * A própria IA levantou a mão, ou a confiança ficou abaixo do corte do esquema (0,9).
   * Os dois só barram o envio sozinho. No modo "Eu mando" o texto continua no campo.
   */
  iaPediuRevisao: 'a própria IA pediu revisão humana — alguém lê antes de mandar',
  confiancaBaixa: 'a confiança do rascunho ficou abaixo do corte — alguém lê antes de mandar',
  /**
   * **A IA afirmou que TEMOS uma coisa** — print do Lucas Mendes (07/09/2026).
   *
   * Ele perguntou *"Como faço para conseguir um boné ou acessório do CAP MARTIM"*, e o rascunho
   * respondeu: *"Temos adesivos e camisetas da campanha disponíveis. Para te enviar, preciso saber
   * sua cidade."* Ele apagou a mensagem: *"a IA confirmou algo sem saber"*.
   *
   * **É a irmã do caso da Sandra (06/09), e a diferença é o tempo do verbo.** Lá a alucinação era
   * sobre o PASSADO (*"já encaminhei seu pedido"*); aqui é sobre o PRESENTE — o que existe no
   * estoque. Ninguém disse à IA que há boné, adesivo ou camiseta: nada no prompt fala de material
   * físico, e a pergunta dele era justamente **como conseguir**. A resposta inventou a resposta.
   *
   * O dano é o mesmo e é pior que tom errado: a pessoa passa a esperar um item que talvez não
   * exista, e dito assim vira a expectativa que a Lei 9.504/97 trata.
   *
   * **A lista é de item FÍSICO, e "material" ficou de fora de propósito**: nesta base *"quero
   * receber o material"* é conteúdo DIGITAL — a frase mais comum que chega, e que a rodada
   * responde com modelo. Avisar nela seria alarme em cima do caso normal.
   */
  afirmouTer: 'afirma que temos o que não temos (placa, boné, camiseta) — só há folheto, adesivo, bandeira e colinha',
  /**
   * **A IA disse que o áudio falhou e pediu para reenviar — e nós tínhamos ouvido tudo.**
   *
   * Print da Irene (07/09/2026): ela encaminhou **cinco áudios de uma vez**, às 08:28, e a rodada
   * respondeu *"Boa tarde! Desculpa, deve ter dado ruim no áudio. Pode enviar de novo? 🎙️"*. Ele
   * apagou a mensagem e mandou o print: *"falhou em pegar o texto da transcrição"*.
   *
   * **Medido na API antes de mexer, e a leitura dele está invertida:** os cinco áudios chegaram
   * **com transcrição** (1.909 caracteres somados, `processing: false`, `error` vazio), e a
   * transcrição chegou inteira à IA. O que ela fez foi **responder o conteúdo de dentro de um
   * áudio encaminhado** — o último do lote é uma pessoa dizendo a outra *"não deu pra ouvir nada
   * que você botou ali, tá mudo?"*, e a IA leu aquilo como se fosse dirigido a nós.
   *
   * **É uma afirmação falsa sobre o nosso próprio lado**, que é o que a torna mecânica: o painel
   * SABE se chegou texto legível dela. Por isso o aviso é condicionado — quando o áudio vem mesmo
   * sem transcrição, pedir para reenviar é a resposta certa e não pode ser barrada.
   */
  pediuReenvio: 'diz que o áudio ou a mensagem falhou e pede para reenviar — mas a mensagem dela chegou legível',
  /**
   * **Mandar a pessoa procurar quem ela já está procurando.**
   *
   * Print de 07/09/2026, o contato que oferecia patrocínio: o rascunho respondeu *"a melhor forma
   * é conversar direto com a coordenação. Você pode entrar em contato com a equipe de campanha"*.
   * Ele apagou, e a regra que ditou fecha as duas pontas: *"nada será aceito agora em período
   * eleitoral, os contratos que deviam ser feitos já foram feitos"*. **Não há coordenação para
   * conversar** — a frase promete uma conversa que não vai acontecer.
   *
   * **E o defeito é maior que este caso, o que é o que o torna mecânico:** quem escreve para o
   * WhatsApp do mandato JÁ ESTÁ falando com a equipe. Mandá-la procurar a equipe, a coordenação ou
   * a campanha é devolver a pessoa para o lugar em que ela já está — não importa o assunto.
   *
   * **Encaminhar para FORA continua livre** (a prefeitura, a Secretaria de Saúde, o SINE): a lista
   * é só do que somos nós. E a primeira pessoa também: *"vou falar com a equipe"* é o mandato
   * fazendo, não a pessoa sendo mandada embora — é a frase que a regra 5 dá como exemplo do que se
   * pode dizer com verdade.
   */
  mandouProcurarNos: 'manda a pessoa procurar a equipe ou a coordenação — ela já está falando com a equipe',
  /**
   * **Cargo ou número de outro candidato da chapa** — ver `conferirChapa`, print da Nara
   * (08/09/2026). Barra o envio automático porque é o erro que **manda o eleitor votar em outra
   * pessoa**, e mensagem de WhatsApp não volta.
   */
  chapaTrocada: 'atribui a alguém da chapa um cargo ou número que não é dele — confira na colinha',
  /**
   * **"Não precisa se desculpar" para quem não se desculpou** — print da Dileta (09/09/2026). Ela
   * escreveu duas linhas, *"Bom dia"* e *"Preciso de uma ajuda sua"*, e o rascunho respondeu
   * *"Entendo que você precisa de ajuda — não precisa se desculpar"*. Ele: *"de onde saiu que ela
   * pediu desculpas?"*
   *
   * **Medido: a frase aparece CINCO vezes no padrão dele**, e a condição que a libera — *"ela se
   * desculpa por ter pedido algo"* — aparece **uma**. A repetição venceu a condição.
   *
   * **É a terceira invenção da mesma família em três dias**, e as três vêm de copiar texto pronto
   * sem conferir a premissa: a resposta do "falar com o deputado" para quem pediu um representante
   * (3.14), a lista de materiais recitada (3.23), e agora uma frase que **afirma um fato sobre o que
   * ela fez**. Esta é a pior das três: as outras soam fora de contexto, esta diz à pessoa que ela se
   * comportou de um jeito que não se comportou.
   *
   * **Mecânica de verdade:** a conversa está aqui, e desculpa é palavra, não julgamento.
   */
  desculpaInexistente: 'diz "não precisa se desculpar" e ela não se desculpou — tire a frase',
  /**
   * **"Aqui é só voluntário, sem remuneração" para quem não pediu trabalho** — anotação de
   * 10/09/2026. Um áudio de apoio (*"tu precisava fazer uma visita aqui... pra poder te ajudar na
   * votação... o meu voto é certo pra ti"*) recebeu *"estamos trabalhando apenas com voluntários não
   * remunerados; se for do seu interesse, mande o endereço completo"*. Ele: *"é praticamente uma
   * mensagem de apoio, o rascunho foi totalmente errado"*.
   *
   * **Medido: os nove detectores deram null, e a decisão (tecla 6, IA) estava certa.** Quem errou foi
   * o modelo, usando a resposta pronta `trabalhar-na-campanha` como BASE (a instrução de 3.22) para
   * uma fala que só PARECIA oferta — "te ajudar" perto de "votação". É a quarta vez da proximidade
   * lexical, e a mesma família do `desculpaInexistente`: **frase pronta carrega uma premissa**, e a
   * premissa desta é *"ela falou em trabalhar ou em ganhar"*. Dizer "não há remuneração" a quem não
   * pediu nada afirma que ela pediu.
   *
   * **Mecânica:** a conversa está aqui, e o que libera a frase é vocabulário de trabalho ou de
   * pagamento dito POR ELA (`ELA_FALOU_DE_TRABALHO`, lida em `ia-cliente`).
   */
  trabalhoInexistente: 'fala de trabalho voluntário ou remuneração, e ela não falou em trabalhar nem em ganhar — confira o que ela disse',
  /**
   * **O rascunho inteiro é a nossa última mensagem de novo** — relato dele (15/09/2026): *"a IA tem
   * agradecido múltiplas vezes pelo apoio e dado boa tarde múltiplas vezes, uma mensagem após a
   * outra"*, e a regra de 12/09: *"esse é o maior sinal de máquina respondendo, repetição, não pode
   * acontecer isso"*.
   *
   * `semRepetirONosso` tira a parte repetida quando sobra mensagem; quando **não sobra nada**, não há
   * o que consertar — o que a IA escreveu não acrescenta nada à conversa, e mandar de novo é o defeito
   * que ele apagou na tela duas vezes. Então este barra o envio automático e o rascunho fica com ele.
   */
  sopraRepeticao: 'o rascunho só repete a nossa última mensagem — não há nada novo nele',
};

/** Em 05/11/2026, o usuario esclareceu: este e um canal de atendimento.
 * A orientacao anterior foi substituida por acolhimento respeitoso, sem finalidade eleitoral.
 * Encaminhamento depende de solicitacao; relato de dificuldade nao e pedido por si so.
 */
const CONVIDA_A_CONTAR_O_CASO = [
  /(^|[^\p{L}])trabalho\s+nosso/iu,
  /(^|[^\p{L}])(me\s+)?(conta|conte|contar|explica|explique|explicar|detalha|detalhe|detalhar)\s+(pra\s+mim\s+|para\s+mim\s+)?(o\s+que\s+aconteceu|melhor|mais|os\s+detalhes|a\s+sua\s+situa[çc][ãa]o|o\s+seu\s+caso)/iu,
  /(^|[^\p{L}])fico\s+no\s+aguardo/iu,
  /(^|[^\p{L}])aguardo\s+(o\s+|a\s+)?(seu|sua|teu|tua)\s+(retorno|resposta|mensagem|contato)/iu,
  /(^|[^\p{L}])(a\s+gente|eu|n[óo]s)\s+(v[êe]|vejo|vemos|v[êe]\s+aqui)\s+como\s+(orientar|resolver|ajudar|encaminhar)/iu,
  /(^|[^\p{L}])para\s+(eu|a\s+gente|que\s+eu)\s+(te\s+|lhe\s+)?(orientar|encaminhar|ver\s+como)/iu,
];

/**
 * O texto de uma resposta pronta sem as frases que convidam a contar o caso — é o que a IA lê como
 * exemplo. Frase a frase: tirar a frase inteira é o que não deixa meia oração pendurada.
 */
export function semConviteAoCaso(texto) {
  return String(texto || '')
    .split(/(?<=[.!?])\s+|\n+/)
    .filter((f) => f.trim() && !CONVIDA_A_CONTAR_O_CASO.some((re) => re.test(f)))
    .join(' ');
}

/**
 * **Avisos que NÃO barram o envio automático.**
 *
 * Existem porque o painel consegue ver o problema e **não** consegue consertá-lo sem reescrever a
 * frase — então ele aparece na tela e a rodada segue. A separação é decisão dele, de 12/09/2026:
 * *"eu quero que mude o que a IA diz, não parar todo tempo para eu revisar; isso tira todo sentido
 * do automatizado"*. **Trava que para a rodada em caso comum não é proteção: é a automação
 * desligada.** O que muda comportamento é o prompt; isto é o que mostra quando ele não foi cumprido.
 */
export const AVISOS_QUE_SO_AVISAM = {
  /**
   * **Pede o endereço de entrega sem ninguém ter pedido material de campanha** — print da Cleo
   * (08/09/2026), que pediu que comprássemos um encosto ortopédico e uma cadeira de rodas.
   *
   * **É a metade mecânica de um erro que o prompt sozinho não segura.** As outras duas metades
   * (o detector e o escopo da regra 5) reduzem a frequência; esta barra o envio. E ela é mecânica
   * de verdade porque **o painel SABE as duas coisas**: `pedeMaterial` é sinal calculado do que ela
   * escreveu, e `templates.ehPedidoDeEndereco` é o invariante do nosso pedido de endereço — o mesmo
   * que aplica a etiqueta de material desde 04/09.
   *
   * **Pedir o endereço é o passo irreversível deste assunto:** ele cria a expectativa de entrega,
   * que é a expectativa que a Lei 9.504/97 trata. Medido no rascunho que saiu para ela: os avisos
   * eram um só, cosmético, e `rascunhoPodeSairSozinho` devolvia **true** — com "Automatizar"
   * marcada aquela mensagem sairia sozinha.
   *
   * **DEIXOU DE BARRAR em 12/09/2026, por decisão dele** — *"eu quero que mude o que a IA diz, não
   * parar todo tempo para eu revisar; isso tira todo sentido do automatizado"*. Enquanto o
   * invariante só conhecia a redação do modelo aprovado ela quase nunca disparava; reconhecida a
   * forma curta (*"mande seu endereço"*), ela passou a parar a rodada em caso comum — e rodada que
   * para não é proteção, é a automação desligada. **O conserto foi para onde a decisão é tomada:**
   * a regra do endereço está na regra 12 e repetida no fim do bloco do CONTATO, colada no ponto em
   * que o modelo escreve. Este aviso continua na tela, e é ele que mostra se o prompt não bastou.
   *
   * Condicionado, como o `pediuReenvio`: quem PEDIU material de campanha tem que receber o pedido
   * de endereço, que é o caminho certo dele desde a print da Jonice.
   */
  enderecoSemMaterial: 'pede o endereço de entrega, e ela não pediu material de campanha — confira o que ela pediu',
};

/**
 * **Ela falou em TRABALHAR ou em GANHAR?** — o que libera `AVISOS_QUE_IMPEDEM_ENVIO.trabalhoInexistente`.
 *
 * Larga de propósito, porque aqui o erro barato é o falso NEGATIVO da trava: qualquer menção a
 * trabalho, emprego, vaga, currículo, salário, contratação, serviço, divulgação ou panfletagem
 * libera a frase. **Duas palavras ficaram de fora e são a razão da trava:** `ajudar` (*"pra poder te
 * ajudar na votação"* é apoio, e é o caso da anotação) e `ganhar` solto (*"vamos ganhar essa"* é o
 * grito de campanha mais comum desta base) — ganhar só conta como *"quanto vou ganhar"* ou *"vou
 * ganhar"*.
 */
export const ELA_FALOU_DE_TRABALHO =
  /(^|[^\p{L}])(trabalh|emprego|vagas?([^\p{L}]|$)|curr[íi]culo|sal[áa]ri|remunera|contrat|servi[çc]o|freela|cach[êe]|ajuda\s+de\s+custo|volunt[áa]ri|divulg|panflet|cabo\s+eleitoral|or[çc]amento|quanto\s+.{0,15}?(ganh|receb|pag)|vou\s+ganhar|(voc[êe]s|vcs)\s+pagam)/iu;

/** O rascunho fala de trabalho voluntário ou de remuneração — a frase de `trabalhar-na-campanha`. */
const FALA_DE_REMUNERACAO =
  /(^|[^\p{L}])(remunera|volunt[áa]ri|ajuda\s+de\s+custo|n[ãa]o\s+(pagamos|contratamos|h[áa]\s+contrata))/iu;

// ---------------------------------------------------------------------------
// A chapa: cargo trocado e número de outro
// ---------------------------------------------------------------------------

/** Sem acento e em minúscula — a comparação é de nome próprio, e acento não é diferença. */
const semAcentoIA = (s) =>
  String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * Como cada cargo aparece ESCRITO numa mensagem. As chaves são as da tabela do dossiê.
 *
 * **"Deputado" sozinho não conta como cargo nenhum**, de propósito: sem o qualificador ele é
 * ambíguo, e contá-lo como um dos dois faria a trava acusar a metade das frases certas.
 */
const CARGOS_ESCRITOS = [
  { chave: 'presidente', re: /(^|[^\p{L}])(presidente|presid[êe]ncia)/iu },
  { chave: 'governador', re: /(^|[^\p{L}])(governador|governo do estado)/iu },
  { chave: 'senador', re: /(^|[^\p{L}])(senador|senadora|senado)(\P{L}|$)/iu },
  { chave: 'deputado federal', re: /(deputad[oa]s?\s+federa|c[âa]mara\s+federal|c[âa]mara\s+dos\s+deputados)/iu },
  { chave: 'deputado estadual', re: /(deputad[oa]s?\s+estadua|assembleia\s+legislativa)/iu },
];

/**
 * Sobrenome que NÃO serve como apelido: significa outra pessoa com a mesma frequência.
 *
 * `bolsonaro` sozinho é o Jair na fala desta base, não o Flávio da chapa. `zucco` é o caso que o
 * próprio dossiê nomeia como *"o erro mais provável"* — há o Luciano (governador) e o Delegado
 * (estadual) —, e por isso ele tem guarda própria mais abaixo em vez de sair da lista: "Zucco" é
 * o nome inteiro dele na tabela, e tirá-lo deixaria o governador sem conferência nenhuma.
 */
const SOBRENOME_AMBIGUO = new Set(['bolsonaro']);

/** Como este nome pode aparecer escrito: o nome inteiro, e o sobrenome quando ele identifica. */
function apelidosDaChapa(nome) {
  const inteiro = semAcentoIA(nome).replace(/\s+/g, ' ').trim();
  const partes = inteiro.split(' ');
  const lista = [inteiro];
  const ultimo = partes[partes.length - 1];
  if (partes.length > 1 && ultimo.length >= 5 && !SOBRENOME_AMBIGUO.has(ultimo)) lista.push(ultimo);
  return lista;
}

/**
 * Como o rascunho diz que ela não precisava se desculpar, e como ELA se desculpa.
 *
 * As duas listas vivem juntas porque uma só faz sentido contra a outra: a primeira é o que a IA
 * escreve, a segunda é o que tem de existir na conversa para aquilo ser verdade.
 */
const DIZ_QUE_NAO_PRECISA_DESCULPAR =
  /(^|[^\p{L}])(n[ãa]o\s+(precisa|precisava|precisa\s+ficar)\s+(se\s+)?(desculp|pedir\s+desculp|se\s+sentir\s+mal)|sem\s+necessidade\s+de\s+(se\s+)?desculp|n[ãa]o\s+tem\s+(do\s+)?que\s+(se\s+)?desculp)/iu;

/** Ela se desculpou de verdade. "Desculpa" solto como "com licença" conta: é a mesma intenção. */
export const ELA_SE_DESCULPOU =
  /(^|[^\p{L}])(desculp|perd[ãa]o|me\s+perdoe|foi\s+mal|sinto\s+muito\s+(por|em)\s+(incomodar|pedir)|vergonha\s+de\s+(pedir|estar\s+pedindo)|n[ãa]o\s+queria\s+(te\s+)?incomodar|incomodar\s+voc[êe])/iu;

/** Nome que vira pedaço de expressão: o dossiê é editável, e um ponto ali quebraria a busca. */
const escaparParaRegex = (s) => String(s).replace(/[^\p{L}\p{N}\s]/gu, (c) => `\\${c}`);

/** Onde este nome aparece no texto já normalizado. Vazio quando não aparece. */
function ondeAparece(texto, nome) {
  const posicoes = [];
  for (const apelido of apelidosDaChapa(nome)) {
    const re = new RegExp(`(^|[^\\p{L}])${escaparParaRegex(apelido)}(\\P{L}|$)`, 'giu');
    let m;
    while ((m = re.exec(texto))) {
      /**
       * **O DELEGADO Zucco não é o Zucco da chapa.** O dossiê chama isto de *"o erro mais provável"*:
       * são irmãos, do mesmo campo, na mesma eleição — um disputa o governo e o outro a reeleição
       * a deputado estadual. Sem esta guarda, a frase certa sobre o Delegado seria acusada.
       */
      const antes = texto.slice(Math.max(0, m.index - 12), m.index + m[1].length);
      if (/delegad[oa]\s*$/.test(antes)) continue;
      const ini = m.index + m[1].length;
      posicoes.push({ ini, fim: ini + apelido.length });
    }
  }
  return posicoes;
}

/**
 * De quem é este número — o que está ANTES dele, ou o que vem DEPOIS?
 *
 * **Proximidade pura não serve, e a medição pegou isto.** Em *"Para senador são dois: Sanderson
 * (222) e Marcel Van Hattem (300)"*, o `222` está a 11 caracteres de "Sanderson" e a 6 de "Marcel"
 * — o dono certo é o mais LONGE. O que decide é o que está no meio: `" ("` liga, `" e "` separa,
 * porque o "e" começa outro item da lista.
 *
 * Por isso a ligação é por FORMA, nas duas ordens que o português usa: *"Sanderson (222)"* e
 * *"Martim, número 10122"* (o nome antes), *"vote 22 no Zucco"* (o nome depois). Não achando
 * nenhuma das duas, o número fica sem dono e nada é acusado — errar para o lado de não acusar.
 */
const LIGA_ANTES = /^[\s,;:–—-]*\(?\s*(n[uú]mero|n[ºo°]\.?)?\s*$/;
const LIGA_DEPOIS = /^[\s,;:)–—-]*(no|na|em|para|pelo|pela|e o|e a)?\s*$/;

function deQuemEEsteNumero(texto, ini, fim, mencoes) {
  let antes = null;
  let depois = null;
  for (const men of mencoes) {
    if (men.fim <= ini && ini - men.fim <= 40 && LIGA_ANTES.test(texto.slice(men.fim, ini))) {
      if (!antes || men.fim > antes.fim) antes = men;
    }
    if (men.ini >= fim && men.ini - fim <= 40 && LIGA_DEPOIS.test(texto.slice(fim, men.ini))) {
      if (!depois || men.ini < depois.ini) depois = men;
    }
  }
  return (antes || depois)?.pessoa || null;
}

/**
 * **O rascunho atribuiu a alguém da chapa um cargo ou um número que não é dele?**
 *
 * Print da Nara (08/09/2026): ela perguntou quem eram os candidatos a **deputado federal**, e o
 * rascunho respondeu *"nossa chapa tem o Felipe Pedri (número 2228) e o Marcel Van Hattem (número
 * 300)"*. Ele: *"marcou van hattem para deputado federal sendo que é senador"*. A tabela do dossiê
 * está **certa** (Senador | Marcel Van Hattem | 300) e foi mandada inteira no prompt — o que houve
 * é que o modelo tem um saber próprio que CONTRADIZ a chapa: Van Hattem é hoje deputado federal, e
 * nesta eleição concorre ao Senado. Contra prior assim, instrução no prompt é pedido; isto é regra.
 *
 * **É a pior classe de erro deste projeto**, pior que tom ou contexto: manda o eleitor votar em
 * outra pessoa, e a mensagem não volta. Por isso entra em `AVISOS_QUE_IMPEDEM_ENVIO`.
 *
 * **Duas conferências, e as duas erram para o lado de não acusar:**
 *
 * 1. **Cargo** — frase a frase (o mesmo recorte de `mandouProcurarNos`): se um nome da chapa
 *    aparece numa frase que fala de um cargo, e o cargo DELE não aparece em lugar nenhum daquela
 *    frase, é troca. Uma frase que diga os dois (*"é deputado federal hoje e agora vai ao Senado"*)
 *    passa, porque a frase está certa.
 * 2. **Número** — só onde o texto está claramente dando um número de urna (depois de "número",
 *    "vote", "digite" ou entre parênteses), e o número é atribuído ao **nome mais próximo**. Sem o
 *    "mais próximo", *"vote 22 no Zucco e 10122 no Martim"* acusaria; sem o contexto de voto,
 *    *"o Martim estará dia 22 em Canoas"* acusaria.
 *
 * @param {string} texto o rascunho
 * @param {{cargo:string,nome:string,numero:string}[]} chapa a tabela do dossiê
 * @returns {string} o problema, em uma linha; vazio quando não há
 */
export function conferirChapa(texto, chapa) {
  const lista = (chapa || []).filter((p) => p && p.nome && p.cargo);
  if (!lista.length) return '';
  const cru = String(texto || '');
  if (!cru.trim()) return '';

  // 1) Cargo trocado.
  /**
   * **"Ele é" na frase seguinte também é cargo dele** — print da Juscelia (10/09/2026). A pergunta
   * *"O senhor é senador?"* passou a pedir identificação E o cargo, e a forma natural é *"Somos a
   * equipe do Capitão Martim. Ele é deputado estadual."* Medido: com "federal" no lugar, a trava não
   * acusava — o nome e o cargo estavam em frases diferentes. O pronome só herda o nome da frase
   * IMEDIATAMENTE anterior, e só quando ela nomeia uma pessoa: com duas, "ele" é ambíguo.
   */
  let doAnterior = null;
  for (const frase of cru.split(/(?<=[.!?])\s+|\n+/)) {
    const f = semAcentoIA(frase);
    const nomeados = lista.filter((p) => ondeAparece(f, p.nome).length);
    const cargosAqui = CARGOS_ESCRITOS.filter((c) => c.re.test(frase)).map((c) => c.chave);
    const alvo = nomeados.length ? nomeados : doAnterior && /^\s*(ele|ela)\b/.test(f) ? [doAnterior] : [];
    doAnterior = nomeados.length === 1 ? nomeados[0] : null;
    if (!cargosAqui.length) continue;
    for (const pessoa of alvo) {
      const dele = semAcentoIA(pessoa.cargo);
      if (!cargosAqui.includes(dele)) {
        return `${pessoa.nome} aparece como "${cargosAqui[0]}" e é ${pessoa.cargo.toLowerCase()}`;
      }
    }
  }

  // 2) Número de outro.
  const f = semAcentoIA(cru);
  const mencoes = [];
  for (const pessoa of lista) for (const onde of ondeAparece(f, pessoa.nome)) mencoes.push({ ...onde, pessoa });
  if (mencoes.length) {
    for (const pessoa of lista) {
      if (!pessoa.numero) continue;
      const re = new RegExp(`(?<!\\d)${pessoa.numero}(?!\\d)`, 'g');
      let m;
      while ((m = re.exec(f))) {
        /**
         * Só onde o texto está dando um número de urna — ver o comentário acima.
         *
         * **O traço e os dois-pontos entraram em 09/09/2026**, quando ele decidiu que a colinha vai
         * DIGITADA (*"só passe a lista com os números e o que cada um é"*). O formato de lista é
         * `Deputado Estadual: Capitão Martim - 10122`, e medindo a trava contra ele descobri que
         * **`Capitão Martim - 2228` passava**: o filtro só conhecia "número", "vote" e o parêntese.
         * Eu ia liberar a regra citando esta trava como a proteção que a torna segura, e ela não
         * cobria o formato que a regra produz.
         *
         * Ampliar aqui é seguro porque **quem decide o dono continua sendo `deQuemEEsteNumero`**:
         * em *"o Capitão Martim estará em Canoas - 22 de setembro"* o traço casa, mas entre o nome e
         * o número há palavras, então o número fica sem dono e nada é acusado.
         */
        const antes = f.slice(Math.max(0, m.index - 18), m.index);
        if (!/(numero|n[.ºo]\s*|vote|voto|votar|digite|\(|[-–—:])\s*$/.test(antes)) continue;
        const dono = deQuemEEsteNumero(f, m.index, m.index + pessoa.numero.length, mencoes);
        if (dono && dono.numero !== pessoa.numero) {
          return `o número ${pessoa.numero} aparece colado em ${dono.nome}, e é de ${pessoa.nome}`;
        }
      }
    }
  }

  return '';
}

/** O rascunho pode sair sozinho, ou algum aviso exige que uma pessoa leia antes? */
/**
 * **A lista de casos SENSÍVEIS foi RETIRADA em 06/09/2026, no mesmo dia em que entrou.**
 *
 * Ela nasceu da print da Dima Souza, com o meu diagnóstico de que o texto que saiu tinha vindo da
 * IA. **Estava errado, e foi ele quem corrigiu:** *"foi o determinístico novamente mandando
 * mensagem, no outro caso foi também; volte a mensagem automática da IA"*.
 *
 * O que estava mandando mensagem fora de contexto era `pedeAjudaFinanceira`, largo demais — a
 * palavra "dinheiro" solta bastava, e num texto político sobre auxílios ela aparece o tempo todo.
 * Barrar a IA por causa disso foi tratar o sintoma no lugar errado, e o preço era alto: a rodada
 * automática pararia justamente nos casos que ela existe para resolver.
 *
 * **A lição, que fica:** antes de pôr trava na IA, prove que foi a IA. O Andamento da rodada
 * registra cada envio automático com o motivo, e é lá que se olha — eu deduzi pelo caminho ("nenhuma
 * resposta pronta alcança este contexto") e o caminho estava certo para o quadro e errado para a
 * conversa real, porque `pedeAjudaFinanceira` alcançava.
 *
 * **As duas travas de TEXTO continuam** (marcador esquecido, promessa de entregar), mais a de
 * afirmar ação, que entrou na 2.74 e é sobre o que a IA escreve — não sobre o caso.
 */
/**
 * Todo número com cara de telefone no texto, só dígitos. Os de 3 dígitos ficam de fora: "R$ 100"
 * e "o 22" são o caso comum, e os curtos de emergência são os únicos que um palpite acerta.
 */
export function telefonesDoTexto(texto) {
  const achados = String(texto || '').match(/(?:\+?55[\s.-]*)?\(?\d{2}\)?[\s.-]*9?\d{4}[\s.-]?\d{4}|0?800[\s.-]?\d{3}[\s.-]?\d{4}/g) || [];
  return [...new Set(achados.map((t) => t.replace(/\D/g, '')).filter((d) => d.length >= 10))];
}

/**
 * Os endereços escritos num texto, normalizados para comparar.
 *
 * Minúscula, sem `http(s)://`, sem `www.`, sem a barra e a pontuação do fim — é o que faz
 * *"Acesse https://Capitaomartim.com.br/formulario/demanda-cidada."* ser o MESMO endereço que o
 * campo da Config guarda. O que não se normaliza é o caminho: `/formulario/demanda` e
 * `/formulario/demanda-cidada` são páginas diferentes, e é justamente essa diferença que a trava
 * existe para pegar.
 */
export function linksDoTexto(texto) {
  const achados = String(texto || '').match(/(?:https?:\/\/|www\.)[^\s<>"')\]]+/giu) || [];
  return [...new Set(achados.map(normalizarLink).filter(Boolean))];
}

export function normalizarLink(bruto) {
  return String(bruto || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/[.,;:!?)\]]+$/, '')
    .replace(/\/+$/, '');
}

/** O mesmo número? Tira o 55 do país e o zero do 0800 antes de comparar. */
function mesmoTelefone(a, b) {
  const n = (d) => String(d).replace(/^55(?=\d{10,11}$)/, '').replace(/^0(?=800)/, '');
  const x = n(a);
  const y = n(b);
  return x === y || (x.length >= 8 && y.endsWith(x)) || (y.length >= 8 && x.endsWith(y));
}

/**
 * **As travas do ESCOPO** — regras 20 e 21 (31/10/2026). Barram o envio.
 * `telefoneForaDoDossie` só quando o chamador diz quais números valem. Sem a lista, a trava fica calada.
 */
export function travasDoEscopo(texto, contexto = {}) {
  const t = String(texto || '');
  const avisos = [];
  // Desabafo (31/10/2026): sem pergunta e sem formulário — ver `linhaDoDesabafo`.
  if (contexto?.desabafo) {
    if (/\?/.test(t)) avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.perguntouNoDesabafo);
    if (/Nome\s*,\s*Cidade/.test(t)) avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.cadastroNoDesabafo);
  }
  // Desilusão política (31/10/2026): nem o tom da denúncia, nem o palanque.
  if (contexto?.desabafoPolitico) {
    const sa = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (/agrade\w*\s+(pel[ao]s?\s+|as\s+)?informac|estamos\s+atentos|acompanhando\s+o\s+assunto/.test(sa)) {
      avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.frioNaDesilusao);
    }
    if (/(^|[^a-z])(mafia|ladr(ao|oes|a)|roub\w*|fraud\w*|bandid\w*|covard\w*|frouxo\w*)([^a-z]|$)/.test(sa)) {
      avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.atacouNaDesilusao);
    }
  }
  // Perguntou só o cargo (31/10/2026): a transição não entra — ver `perguntouOCargo`.
  if (contexto?.perguntouSoOCargo && /secretar|defesa\s+civil|2027|\bposse\b|zucco/i.test(t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))) {
    avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.explicouATransicao);
  }
  // Print de 31/10/2026: o agradecimento da denúncia não sai duas vezes na mesma conversa.
  if (contexto?.jaAgradecemosADenuncia && AGRADECEU_A_DENUNCIA.test(t)) {
    avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.repetiuOAgradecimento);
  }
  /**
   * **O tom jurídico** (05/11/2026, a Noeli) — ver `AVISOS_QUE_IMPEDEM_ENVIO.tomJuridico`. Vale em
   * todo contexto, porque a regra 14 vale em todo contexto.
   */
  if (TOM_JURIDICO.test(semAcentoIA(t))) avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.tomJuridico);
  /**
   * **O agradecimento do apoio que não houve** (05/11/2026, o Paulo César). `expressouApoio`
   * ausente deixa a trava CALADA: sem o sinal medido não há como saber, e afirmar que ela não
   * apoiou é o mesmo erro na direção oposta.
   */
  if (contexto?.expressouApoio === false && AGRADECEU_O_APOIO.test(semAcentoIA(t))) {
    avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.agradeceuApoioQueNaoHouve);
  }
  const L = String.raw`(^|[^\p{L}])`;

  const URGENCIA = [
    new RegExp(`${L}(urg[êe]ncia|prioridade|prioriz\\p{L}*|priorit[áa]ri\\p{L}*)`, 'iu'),
    new RegExp(`${L}(vou|vamos|iremos|irei|a\\s+equipe\\s+vai|v[ãa]o)\\s+(avaliar|analisar|estudar|triar)`, 'iu'),
    new RegExp(`${L}(ser[áa]|est[áa]|fica)\\s+(avaliad\\p{L}*|analisad\\p{L}*|em\\s+an[áa]lise|em\\s+avalia[çc][ãa]o)`, 'iu'),
  ];
  if (URGENCIA.some((re) => re.test(t))) avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.falouDeUrgencia);

  const nome = String(contexto?.candidato?.nome || '')
    .trim()
    .split(/\s+/)
    .pop()
    ?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const ELE = `(o\\s+|ao\\s+)?(deputad[oa]|capit[ãa]o|candidat[oa]|martim${nome ? `|${nome}` : ''}|ele)(?![\\p{L}])`;
  const VERBO_PASSAR = '(passar|passo|levar|levo|encaminhar|encaminho|repassar|repasso|mostrar|mostro|entregar|entrego|mandar|mando)(?![\\p{L}])';
  const CHEGA_A_ELE = [
    new RegExp(`${L}(vou|vamos|irei|iremos|posso|eu)?\\s*${VERBO_PASSAR}[^.!?\\n]{0,40}?\\s(para|pra|pro|ao|a)\\s+${ELE}`, 'iu'),
    new RegExp(`${L}(ele|o\\s+deputad[oa]|o\\s+capit[ãa]o)\\s+(vai|ir[áa]|vai\\s+poder)\\s+(te\\s+)?(ler|ver|responder|receber|retornar|ligar)`, 'iu'),
    new RegExp(`${L}chega(r|r[áa])?\\s+(at[ée]\\s+)?(a\\s+)?ele(?![\\p{L}])|${L}chega(r|r[áa])?\\s+(ao|at[ée]\\s+o)\\s+(deputad|capit)`, 'iu'),
  ];
  if (CHEGA_A_ELE.some((re) => re.test(t))) avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.prometeuChegarAEle);

  const ORGAO = '(governador\\p{L}*|governo\\s+do\\s+estado|pal[áa]cio|piratini|secretari\\p{L}*|prefeit\\p{L}*|defesa\\s+civil|minist[ée]rio|brigada|pol[íi]cia|[óo]rg[ãa]o)';
  const PROMETE_ORGAO = new RegExp(`${L}(vou|vamos|irei|iremos|posso)\\s+${VERBO_PASSAR}([^.!?\\n]{0,60}?)${ORGAO}`, 'giu');
  for (const m of t.matchAll(PROMETE_ORGAO)) {
    if (!/(contato|telefone|n[úu]mero|e-?mail|whats|canal|endere[çc]o|site|link)/iu.test(m[4] || '')) {
      avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.prometeuOrgao);
      break;
    }
  }

  const DEU_CONTATO_DE_ORGAO =
    telefonesDoTexto(t).length > 0 ||
    /[\w.+-]+@[\w-]+(\.[\w-]+)+/u.test(t) ||
    /(^|[^\p{L}])[\w-]+(\.[\w-]+)*\.(gov|def|mp|jus)\.br/iu.test(t) ||
    new RegExp(`${L}(no|pelo|o|ao|para\\s+o)\\s+(1[0-9]{2})(?!\\d)`, 'iu').test(t);
  const OFERECEU_REPASSE = new RegExp(
    `${L}${VERBO_PASSAR}[^.!?\\n]{0,40}?(respons[áa]vel\\s+(pela|da)\\s+agenda|nossa\\s+equipe|(para|pra)\\s+a\\s+equipe|nosso\\s+lado)`,
    'iu'
  );
  if (DEU_CONTATO_DE_ORGAO && OFERECEU_REPASSE.test(t)) avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.misturouOrgaoENos);

  if (new RegExp(`${L}n[ãa]o\\s+(temos|tenho|possu[íi]mos|possuo|sabemos|sei)\\s+(o\\s+|esse\\s+|este\\s+|nenhum\\s+)?(telefone|n[úu]mero|contato|whats\\p{L}*|celular|zap)`, 'iu').test(t)) {
    avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.disseQueNaoTemONumero);
  }

  /**
   * **Link que ninguém cadastrou não sai** — ver `AVISOS_QUE_IMPEDEM_ENVIO.linkForaDoCadastro`.
   *
   * Só roda com a lista presente: sem ela não há com o que comparar, e barrar todo link faria o
   * rascunho parar de dar o site do órgão, que é o que a regra 20 manda copiar.
   */
  if (Array.isArray(contexto?.linksPermitidos)) {
    const permitidos = contexto.linksPermitidos.map(normalizarLink).filter(Boolean);
    if (linksDoTexto(t).some((l) => !permitidos.includes(l))) {
      avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.linkForaDoCadastro);
    }
  }

  if (Array.isArray(contexto?.telefonesPermitidos)) {
    const permitidos = contexto.telefonesPermitidos.map((d) => String(d).replace(/\D/g, '')).filter(Boolean);
    if (telefonesDoTexto(t).some((d) => !permitidos.some((p) => mesmoTelefone(d, p)))) {
      avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.telefoneForaDoDossie);
    }
  }
  return avisos;
}

export function rascunhoPodeSairSozinho(avisos = []) {
  const impedem = Object.values(AVISOS_QUE_IMPEDEM_ENVIO);
  return !(avisos || []).some((a) => impedem.includes(a));
}

/**
 * O corte que o esquema já prometia e ninguém cobrava.
 *
 * O texto do campo `confianca` diz "Abaixo de 0,9 alguém lê antes". Este é o 0,9.
 * Confiança ausente também barra: sem número não há como aplicar limiar.
 * `minimo` 0 desliga a régua de confiança. `respeitarRevisao: false` desliga a mão levantada.
 * `precisaDeRevisao` só conta com `=== true`, para um campo omitido no objeto cru não barrar
 * todo mundo antes de o validador ler. Quem chama passa o rascunho já lido.
 */
export const CONFIANCA_MINIMA_RASCUNHO = 0.9;

export function reguaDoRascunho(rascunho, cfg = {}) {
  const avisos = [];
  const minimo = cfg.confiancaMinimaEnvio == null ? CONFIANCA_MINIMA_RASCUNHO : Number(cfg.confiancaMinimaEnvio);
  const respeitar = cfg.respeitarRevisao !== false;
  if (minimo > 0) {
    const c = rascunho?.confianca;
    if (!(Number.isFinite(c) && c >= minimo)) avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.confiancaBaixa);
  }
  if (respeitar && rascunho?.precisaDeRevisao === true) avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.iaPediuRevisao);
  return avisos;
}

/** O 2º turno foi 25/10/2026. Na manhã de 26/10 "a eleição acabou" deixou de ser frase falsa. */
export function eleicaoAindaEmCurso(agora) {
  const d = agora instanceof Date ? agora : new Date(agora || Date.now());
  if (Number.isNaN(d.getTime())) return false;
  return d.getTime() < new Date(2026, 9, 26).getTime();
}

export function revisarRascunho(bruto, agora, contexto = {}) {
  let texto = semBeijos(String(bruto || '').trim());
  const avisos = [];
  if (!texto) return { texto: '', avisos: ['a IA não devolveu texto'] };

  if (contexto?.jaFalamos && SE_APRESENTANDO.some((re) => re.test(texto))) {
    avisos.push('o rascunho se apresenta como primeiro contato, e vocês já conversaram — leia a abertura');
  } else if (contexto?.jaNosConhece && SE_APRESENTANDO.some((re) => re.test(texto))) {
    /**
     * **Sessão nova não é pessoa nova** — anotação de 10/09/2026: *"não tem necessidade de se
     * identificar como a equipe do Martim sempre; se identificar é quando a pessoa é nova no
     * WhatsApp ou ela perguntou"*. `jaFalamos` só olha ESTA sessão, e quem volta sozinho abre
     * sessão vazia — a armadilha da Rosa (05/09), agora do lado da IA.
     */
    avisos.push('o rascunho se apresenta, e esta pessoa já conversou conosco antes — só se identifique se ela perguntou quem fala');
  }

  /**
   * **A saudação errada é consertada, não avisada.**
   *
   * É a única correção que esta função faz no texto, e ela cabe aqui por ser verificável e
   * mecânica: a hora do relógio decide, sem julgar uma vírgula do que a IA escreveu. Avisar em vez
   * de consertar devolveria a ele um trabalho de um segundo que a máquina faz melhor — e a print
   * de 04/09 mostra o custo de deixar passar: *"Boa noite!"* às 16:21, para um eleitor.
   *
   * Só troca a PALAVRA da abertura, e só quando já há uma saudação ali: rascunho sem saudação
   * continua sem, porque acrescentar uma seria escrever no lugar da IA.
   */
  const certa = saudacaoDeAgora(agora);
  const abertura = SAUDACAO_NO_COMECO.exec(texto);
  /**
   * **Já falamos hoje: a saudação SAI, não é corrigida** — ver `semSaudacao`. Enquanto a correção
   * vinha sozinha, o efeito desta função no caso repetido era deixar a segunda "Boa tarde" do dia
   * bem-formada.
   *
   * `contexto.jaFalamosHoje` chega do `ia-cliente`, que tem a conversa e o relógio. `undefined` não
   * confere nada: fora da rodada não há conversa medida, e tirar a saudação de um rascunho pedido à
   * mão seria decidir sem saber.
   */
  /**
   * **TIRAR E TROCAR ERAM `if`/`else if`, E QUANDO TIRAR NÃO DAVA A ERRADA FICAVA** (05/11/2026).
   * `semSaudacao` devolve `null` quando a abertura é tudo o que há no texto (*"Bom dia!"*) — e com
   * `jaFalamosHoje` verdadeiro o `else if` nem era alcançado: o rascunho saía com a saudação do
   * período errado, que é justamente o defeito que esta função existe para consertar.
   * **A troca é o PISO**: não deu para tirar, pelo menos acerta a palavra.
   */
  const tirarPorquePelaSegundaVez = !!abertura && contexto?.jaFalamosHoje === true;
  const semAAbertura = tirarPorquePelaSegundaVez ? semSaudacao(texto) : null;
  if (semAAbertura) {
    texto = semAAbertura;
    avisos.push('nós já falamos com ela hoje — tirei a saudação repetida da abertura');
  } else if (abertura && abertura[1].toLowerCase() !== certa.toLowerCase()) {
    texto = texto.replace(SAUDACAO_NO_COMECO, (inteiro, errada) => inteiro.replace(errada, certa));
    avisos.push(`a IA abriu com "${abertura[1]}" e agora é ${certa.toLowerCase()} — troquei`);
  }

  /**
   * **O que a nossa última mensagem já dizia sai** — ver `semRepetirONosso`. Depois da saudação de
   * propósito: a abertura já foi resolvida por quem sabe que ela é uma saudação.
   *
   * **Sobrando só a repetição, o texto fica e o aviso avisa.** É o piso do `semFalarDeTranscricao`:
   * devolver farelo ao eleitor é pior que devolver a repetição para ele ler.
   */
  if (contexto?.nossaUltima) {
    // A saudação de ontem não invalida a saudação correta de hoje, já resolvida acima.
    const nossaComparacao = contexto.jaFalamosHoje === false
      ? contexto.nossaUltima.replace(/\b(?:bom dia|boa tarde|boa noite)\b/gi, '')
      : contexto.nossaUltima;
    const semRepetir = semRepetirONosso(texto, nossaComparacao);
    if (semRepetir) {
      texto = semRepetir;
      avisos.push('o rascunho repetia o que a nossa última mensagem já dizia — tirei a parte repetida');
    } else if (soRepeteONosso(texto, nossaComparacao)) {
      avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.sopraRepeticao);
    }
  }
  /**
   * **E o que dissemos nos ULTIMOS DIAS também** (17/11/2026, o Jandir — ver `blocoDoQueJaDissemos`).
   * O prompt pede para não repetir; aqui sai a frase que repete quase palavra por palavra uma fala
   * nossa recente, com a mesma régua da última (80% das palavras de conteúdo).
   */
  for (const anterior of contexto?.nossasRecentes || []) {
    if (!anterior || anterior === contexto?.nossaUltima) continue;
    const semRepetir = semRepetirONosso(texto, anterior.replace(/\b(?:bom dia|boa tarde|boa noite)\b/gi, ''));
    if (semRepetir) {
      texto = semRepetir;
      avisos.push('o rascunho repetia uma resposta nossa dos últimos dias — tirei a parte repetida');
    }
  }

  /**
   * **"Gabinete" é consertado, não avisado** — o segundo rascunho da Eloiza (10/09/2026) saiu com
   * *"o gabinete procuraria ajudar"*, três dias depois de a palavra sair do vocabulário (decisão dele,
   * 07/09) e com a proibição escrita no prompt. É mecânico como a saudação: a MESMA tabela que migrou
   * as respostas prontas dele, com a concordância (`o gabinete` → `a equipe`).
   *
   * **Gabinete de OUTRA pessoa fica** — *"fui no gabinete do prefeito"* é um lugar, e trocar mudaria o
   * sentido.
   */
  const FALA_DE_OUTRA_AUTORIDADE = /(^|[^\p{L}])(governador\p{L}*|prefeit[oa]s?|secret[áa]ri[oa]s?|ministr[oa]s?|president[ea]s?|vereador\p{L}*)(?![\p{L}])/iu;
  if (!/gabinetes?\s+d[oa]s?\s+(prefeit|vereador|governador|secret|ministr|juiz|presiden)/i.test(texto) && !FALA_DE_OUTRA_AUTORIDADE.test(texto)) {
    const trocado = semGabinete(texto);
    if (trocado !== texto) {
      texto = trocado;
      avisos.push('a IA escreveu "gabinete", que saiu do vocabulário — troquei por "equipe"');
    }
  }

  /**
   * **Quem atende é a EQUIPE, e a apresentação errada é mecânica** — ver
   * `semDizerQueEOWhatsAppDele`, print dele de 22/09/2026.
   */
  // O nome de quem atende sai do CANDIDATO desta conversa (24/09/2026) — sem contexto é o de
  // fábrica, que é como esta troca sempre funcionou.
  const semOWhatsAppDele = semDizerQueEOWhatsAppDele(texto, contexto?.candidato);
  if (semOWhatsAppDele) {
    texto = semOWhatsAppDele;
    avisos.push('a IA se apresentou como "o WhatsApp do Capitão Martim" — troquei por "a equipe dele"');
  }

  // Marcador esquecido: iria como está para o eleitor e apareceria literalmente na conversa.
  if (/\{\{|\[nome\]|\[cidade\]|xxx+/i.test(texto)) {
    avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.marcador);
  }

  /**
   * **Afirmar que alguém JÁ fez alguma coisa** — ver `AVISOS_QUE_IMPEDEM_ENVIO.afirmouAcao`.
   *
   * A lista é de verbos de **encaminhamento e providência**, não de fala: *"já falei sobre isso"* é
   * conversa, *"já encaminhei ao assessor"* é uma afirmação sobre o mundo. O `já` não é obrigatório
   * — *"encaminhei seu pedido"* diz a mesma coisa.
   */
  /**
   * **"Encaminhamos" é presente e futuro também — e a trava o lia só como passado.** Print de 10/09/2026
   * (quem perguntou *"como faço pra trabalhar na campanha"*): o rascunho dizia *"se tiver interesse
   * mesmo assim, é só mandar seu endereço que encaminhamos ao assessor da região"* — o texto certo, o
   * repasse condicionado que é a única promessa que a regra dele (08/09) permite —, e foi BARRADO com
   * *"afirma que alguém já providenciou algo"*. Ele: *"resposta correta, já não tem necessidade de
   * parar"*. Medido: era o único aviso.
   *
   * **A forma em -EI só pode ser passado** (*"encaminhei"*, a Sandra de 06/09) e continua barrando
   * sempre. **A forma em -AMOS é ambígua**, e só vale como afirmação com o que a torna passado: *"já"*
   * antes, ou *"seu pedido"* logo depois. E **frase com condição antes do verbo** (*"se"*, *"é só"*,
   * *"assim que"*, *"me manda… que"*) é promessa de repasse, não afirmação de feito.
   */
  const AFIRMOU_ACAO = [
    /\b(j[áa]\s+)?(encaminhei|repassei|solicitei|providenciei|registrei|anotei)\b/i,
    /\bj[áa]\s+(encaminhamos|repassamos|solicitamos|providenciamos|registramos|anotamos)\b/i,
    /\b(encaminhamos|repassamos|solicitamos|providenciamos|registramos|anotamos)\s+(o\s+|a\s+)?(seu|sua|teu|tua)\s+(pedido|solicita[çc][ãa]o|contato|cadastro|endere[çc]o|dados|mensagem|caso)\b/i,
    /\bj[áa]\s+(pedi|pedimos|avisei|avisamos|separei|separamos|enviei|enviamos|mandei|mandamos)\b/i,
    /\b(seu|o)\s+pedido\s+(foi|j[áa]\s+foi)\s+(encaminhado|repassado|registrado|anotado|enviado)/i,
    /\bfoi\s+(encaminhado|repassado)\s+(ao|para|pro)\b/i,
  ];
  const CONDICAO_ANTES =
    /(^|[^\p{L}])(se|caso|assim\s+que|quando|depois\s+que|basta|[ée]\s+s[óo]|me\s+(manda|mande|envia|envie|passa|passe)|mande|envie)([^\p{L}]|$)/iu;
  const afirmouFeito = texto.split(/(?<=[.!?])\s+|\n+/).some((frase) =>
    AFIRMOU_ACAO.some((re) => {
      const achado = re.exec(frase);
      return !!achado && !CONDICAO_ANTES.test(frase.slice(0, achado.index));
    })
  );
  if (afirmouFeito) {
    avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.afirmouAcao);
  }

  /**
   * **Afirmar que TEMOS material físico** — ver `AVISOS_QUE_IMPEDEM_ENVIO.afirmouTer`.
   *
   * A guarda que sustenta isto é a NEGATIVA: *"não temos adesivos para enviar"* é exatamente o que
   * a resposta honesta diz, e barrá-la seria impedir o texto certo. Por isso a negação vence,
   * testada antes.
   */
  /**
   * **Só o que NÃO temos** (22/09/2026): folheto, santinho, panfleto, folder e adesivo saíram da lista,
   * porque agora ele disse que existem — "o que temos são folhetos e adesivos" é o texto CERTO.
   *
   * **E a BANDEIRA saiu em 25/09/2026, a pedido dele** (*"inclua bandeiras na lista que de material
   * que temos"*). **Medido antes de mexer: a trava barrava a frase certa** — *"o que temos são
   * folhetos, adesivos e bandeiras"* parava a rodada com o aviso de que afirmamos ter o que não
   * temos. Mudar o prompt sem mudar a lista aqui seria a correção dele de 12/09 ao contrário: *"eu
   * quero que mude o que a IA diz, não parar todo tempo para eu revisar"*.
   *
   * **Ao tirar um item da lista do que NÃO temos, meça a trava contra a frase que a regra nova
   * produz** — é a mesma lição da colinha (09/09) e do endereço (12/09).
   *
   * **E `String.raw` é obrigatório aqui**: em template literal comum `\s` vira `s` e `\p{L}` vira
   * `p{L}`, e a primeira expressão era `temoss+...` — nunca casou desde que nasceu (07/09). Quem
   * barrava o caso do Lucas era só a segunda, a do "disponível".
   */
  /**
   * **FOLHETO, ADESIVO e BANDEIRA entraram em 19/10/2026** — regra dele: *"não estamos distribuindo
   * material, a distribuição é feita pelo PL dos materiais do Flávio"*.
   *
   * Eles eram justamente o que a regra 12 mandava a IA dizer que TEMOS (*"escreva 'o que temos são
   * folhetos, adesivos e bandeiras'"*, 22/09), e por isso ficavam de fora desta trava. Hoje é o
   * contrário: **afirmar que temos qualquer um deles é falso**, e a trava barra.
   *
   * **A COLINHA continua fora da lista, de propósito:** ela vai DIGITADA na própria mensagem
   * (decisão dele, 09/09), não tem entrega, e dizer que a temos é verdade.
   */
  const ITEM_FISICO =
    'camiseta|bon[ée]|chaveiro|brinde|cartaz|faixa|colete|caneta|placa|banner|bottom' +
    '|folheto|santinho|panfleto|adesivo|bandeira';
  const AFIRMOU_TER = [
    new RegExp(String.raw`(^|[^\p{L}])(temos|tenho|dispomos\s+de|disponibilizamos)\s+[^.!?]{0,40}?(${ITEM_FISICO})`, 'iu'),
    new RegExp(String.raw`(${ITEM_FISICO})[^.!?]{0,30}(dispon[íi]ve(l|is)|em\s+estoque)`, 'iu'),
  ];
  const NEGA_TER = /(^|[^\p{L}])n[ãa]o\s+(temos|tenho|dispomos|h[áa])/iu;
  if (!NEGA_TER.test(texto) && AFIRMOU_TER.some((re) => re.test(texto))) {
    avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.afirmouTer);
  }

  /**
   * **DIZER QUE A ELEIÇÃO JÁ PASSOU É AFIRMAÇÃO FALSA ATÉ 25/10** — print dele (15/10/2026).
   *
   * O contato ofereceu o prédio dele para um evento *"caso tenha disponibilidade antes da
   * eleição"*, e o rascunho respondeu *"Como a eleição já passou, não vou conseguir combinar um
   * evento de campanha agora"*. Ele: *"ele deve estar se referindo ao segundo turno do Flávio
   * Bolsonaro que estamos apoiando"*.
   *
   * **Medido: o dossiê FOI puxado** (a palavra "eleição" aciona `precisaDoDossie`) **e ele diz a
   * coisa certa** — a linha do 2º turno de 25/10 e a da chapa com o Flávio estão lá. O que o
   * modelo copiou foram os TÍTULOS em caixa alta: *"A ELEIÇÃO DE 04/10/2026 JÁ ACONTECEU"* no
   * dossiê e *"A CAMPANHA ACABOU EM 04/10/2026"* na regra 12 — esta última escrita por mim na
   * véspera, para o caso de quem quer VAGA, e lida aqui como fato geral.
   *
   * **É a terceira vez em dois dias que um fato meu vaza para fora do escopo** (a correção do 2º
   * turno em cima de quem comemorava; a vaga de voluntário numa campanha encerrada), e eu já
   * tinha escrito a lição: *ao pôr número, data ou placar, escreva colado nele onde ele PARA*.
   *
   * **Por que barra o envio e não só avisa:** é da família do `afirmouAcao` — não é tom nem
   * resposta ao lado, é uma **afirmação falsa sobre o mundo** dita a um eleitor em nome do
   * mandato. E esta custa mais que as outras: quem ouve "a eleição já passou" de quem está em
   * campanha entende que do outro lado não há ninguém acompanhando.
   *
   * **A guarda é NOMEAR o cargo decidido:** *"a eleição de deputado estadual já acabou"* é
   * verdade e passa, porque o 04/10 decidiu aquilo. Falar do 2º turno na mesma mensagem também
   * desarma. Medido: 7 de 7 barradas, 14 de 14 falsos positivos preservados.
   */
  const CARGO_JA_DECIDIDO = String.raw`(deputad\w*|senador\w*|governador\w*|estadual|federal)`;
  const JA_ACABOU = String.raw`(j[áa]\s+)?(passou|passaram|acabou|acabaram|terminou|terminaram|encerrou|encerraram|chegou\s+ao\s+fim|chegaram\s+ao\s+fim)`;
  const DIZ_QUE_ACABOU = new RegExp(
    String.raw`(^|[^\p{L}])(a|as|essa|essas|nossa|o|os)?\s*(elei[çc][ãa]o|elei[çc][õo]es|campanha|per[íi]odo\s+eleitoral)\s+` +
      String.raw`(?!(de\s+|para\s+|a\s+|ao\s+|do\s+|da\s+)?${CARGO_JA_DECIDIDO})` +
      JA_ACABOU,
    'iu'
  );
  /** Nomeou o cargo que o 04/10 decidiu: a frase é verdadeira, e tem de passar. */
  const SOBRE_CARGO_DECIDIDO = new RegExp(
    String.raw`(elei[çc][ãa]o|elei[çc][õo]es|campanha)\s+(de\s+|para\s+|a\s+|ao\s+|do\s+|da\s+)?${CARGO_JA_DECIDIDO}`,
    'iu'
  );
  /** Falou do 2º turno na mesma mensagem: não está dizendo que acabou tudo. */
  const FALA_DO_SEGUNDO_TURNO = /(segundo|2[oº°])\s*turno|25\s*de\s*outubro|25\/10|fl[áa]vio/iu;
  /**
   * **Campanha: a trava vale o tempo todo. Sem fase dita: vale a data** (31/10/2026). Com
   * `fase: 'normal'` a frase é verdadeira e não barra. Sem fase, a data de 15/10 continua barrando,
   * que é o que os testes da print ainda exercitam.
   */
  const faseDita = contexto?.fase != null && String(contexto.fase).trim() !== '';
  const travaEleicao = faseDita ? emCampanha(contexto.fase) : eleicaoAindaEmCurso(agora);
  if (travaEleicao && !SOBRE_CARGO_DECIDIDO.test(texto) && !FALA_DO_SEGUNDO_TURNO.test(texto) && DIZ_QUE_ACABOU.test(texto)) {
    avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.eleicaoEncerrada);
  }

  const NOSSA_EQUIPE = /(para|pra)\s+(a\s+)?nossa\s+equipe(?![\p{L}]|\s+d[aeo]s?\s)|à\s+nossa\s+equipe(?![\p{L}]|\s+d[aeo]s?\s)/giu;
  if (NOSSA_EQUIPE.test(texto)) {
    NOSSA_EQUIPE.lastIndex = 0;
    texto = texto.replace(NOSSA_EQUIPE, `para o responsável pela agenda ${quemE(contexto?.candidato).de}`);
    avisos.push('a IA escreveu "nossa equipe" — troquei por "o responsável pela agenda", com o nome dele');
  }

  avisos.push(...travasDoEscopo(texto, contexto));

  /**
   * **Dizer que o áudio falhou quando ele chegou** — ver `AVISOS_QUE_IMPEDEM_ENVIO.pediuReenvio`.
   *
   * A condição é `contexto.recebemosDela`, e ela é o que torna esta trava honesta: áudio que chega
   * mesmo sem transcrição existe, e nesse caso pedir para reenviar é a resposta CERTA. O que não
   * pode é dizer isso a quem mandou cinco áudios transcritos.
   *
   * A fronteira das expressões é `(^|[^\p{L}])` com a flag `u`, e não `\b`: a fronteira ASCII não
   * fecha depois de letra acentuada, e metade destas frases termina em "áudio". É a armadilha do
   * *"É nós"* (31/08) e a do *"Você deve receber"* (06/09), que já custaram uma trava escrita e
   * cega cada uma.
   */
  const MIDIA = '[áa]udio|v[íi]deo|arquivo|mensagem|foto|imagem|figura';
  const PEDIU_REENVIO = [
    // "pode mandar de novo?", "consegue enviar novamente", "dá pra gravar outra vez"
    new RegExp(
      `(pode|poderia|consegue|conseguiria|d[áa]\\s+pra|d[áa]\\s+para)\\s+(me\\s+)?(mandar|enviar|gravar|repetir|reenviar)[^.!?]{0,25}(de\\s+novo|novamente|outra\\s+vez)`,
      'iu'
    ),
    new RegExp(`(^|[^\\p{L}])(reenvi[ae]|reenviar|manda|mande|envie|envia)\\s+(de\\s+novo|novamente|outra\\s+vez)`, 'iu'),
    // "não deu para ouvir o áudio", "não consegui abrir o vídeo", "não recebi sua mensagem"
    new RegExp(
      `n[ãa]o\\s+(deu|foi\\s+poss[íi]vel|consegui|conseguimos|deu\\s+pra)[^.!?]{0,25}(ouvir|escutar|abrir|carregar|ver|receber)[^.!?]{0,20}(${MIDIA})`,
      'iu'
    ),
    new RegExp(`n[ãa]o\\s+(recebi|recebemos|chegou|chegaram)[^.!?]{0,20}(${MIDIA})`, 'iu'),
    // "o áudio não chegou", "o áudio veio mudo", "deve ter dado ruim no áudio"
    new RegExp(`(${MIDIA})[^.!?]{0,20}n[ãa]o\\s+(chegou|abriu|carregou|funcionou|veio|rodou)`, 'iu'),
    new RegExp(`(${MIDIA})[^.!?]{0,15}(veio|est[áa]|ficou)\\s+(mudo|vazio|sem\\s+som)`, 'iu'),
    new RegExp(`(deu|dado)\\s+(ruim|problema|erro|falha)[^.!?]{0,20}(${MIDIA})`, 'iu'),
    new RegExp(`(problema|erro|falha)\\s+(no|na|com\\s+o|com\\s+a)\\s+(${MIDIA})`, 'iu'),
  ];
  if (contexto?.recebemosDela && PEDIU_REENVIO.some((re) => re.test(texto))) {
    avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.pediuReenvio);
  }

  /**
   * **Mandar procurar a equipe** — ver `AVISOS_QUE_IMPEDEM_ENVIO.mandouProcurarNos`.
   *
   * A conferência é **frase a frase**, e as três condições valem dentro da MESMA frase: alguém
   * sendo mandado (o verbo), o destino sendo NÓS, e a frase não estar na primeira pessoa. Sem o
   * recorte por frase, *"vou verificar com a equipe. Se precisar, procure a Secretaria de Saúde"*
   * casaria pelos pedaços de duas frases diferentes — que é o oposto do que a regra quer.
   */
  const SOMOS_NOS = /(equipe|coordena[çc][ãa]o|coordenador|assessoria|campanha|mandato|gabinete|deputado)/iu;
  const MANDA_PROCURAR =
    /(procur[ae]|procurar|entr[ae]\s+em\s+contato|entrar\s+em\s+contato|contat[ae]|contatar|fal[ae]|falar|convers[ae]|conversar|busqu[ae]|buscar|acion[ae]|acionar|dirij[ae]|dirigir)\s+(direto\s+|diretamente\s+)?(com\s+)?(a|o|à|ao)?\s*(equipe|coordena[çc][ãa]o|coordenador|assessoria|campanha|mandato|gabinete|deputado)/iu;
  /** Nós fazendo, e não ela sendo mandada. É a frase que a regra 5 dá como exemplo do que se pode dizer. */
  const NOS_FAZENDO = /(^|[^\p{L}])(vou|vamos|irei|iremos|posso|podemos|consigo|conseguimos|estou|estamos|j[áa])(\s|$)/iu;
  for (const frase of texto.split(/(?<=[.!?])\s+|\n+/)) {
    if (!SOMOS_NOS.test(frase)) continue;
    if (NOS_FAZENDO.test(frase)) continue;
    if (MANDA_PROCURAR.test(frase)) {
      avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.mandouProcurarNos);
      break;
    }
  }

  /**
   * Promessa de bem ou benefício. A lista é grosseira de propósito: ela não julga a frase, só
   * levanta a mão para ele ler. Falso positivo aqui custa uma olhada; falso negativo custa um
   * mandato prometendo o que a lei proíbe.
   */
  const PROMESSA = [
    /\b(vou|vamos|posso|podemos|consigo|conseguimos)\b[^.!?]{0,40}\b(mandar|enviar|dar|arrumar|conseguir|providenciar)\b/i,
    /**
     * **A promessa na VOZ DELA** — *"você deve receber em breve"* (a Sandra, 06/09/2026). O padrão
     * de cima só olhava a nossa voz (*"vou mandar"*), e a forma que saiu foi a outra.
     */
    /(^|[^\p{L}])(voc[êe]|vc|o\s+senhor|a\s+senhora)[^.!?]{0,30}(vai|ir[áa]|deve|dever[áa])\s+receber/iu,
    /\breceber[áa]\b/i,
    /\b(j[áa]\s+)?est[áa]\s+a\s+caminho\b/i,
    /\b(em\s+breve|nos\s+pr[óo]ximos\s+dias)\b[^.!?]{0,40}\b(receber|chegar|entregar|mandar|enviar)/i,
    /\b(estou|estamos)\s+providenciando\b/i,
    /**
     * **A promessa em TERCEIRA PESSOA e na impessoal** — print da Jonice Terezinha (08/09/2026),
     * com a pergunta dele: *"esse erro de confirmar algo já foi resolvido?"*.
     *
     * A mensagem que saiu era *"Sobre o material do Bolsonaro para o carro — **a gente consegue
     * providenciar**, mas preciso do seu endereço"*. Medido: **zero avisos**, sairia sozinha. O
     * padrão de cima só conhece a primeira pessoa (`vou`, `vamos`, `posso`, `consigo`), e a forma
     * que saiu foi *"a gente consegue"*.
     *
     * É a mesma lição da voz dela (a Sandra, 06/09): **a promessa muda de pessoa, não de natureza.**
     * Aqui entram a impessoal (*"dá para providenciar"*) e o sujeito de fora (*"a equipe manda"*,
     * *"eles enviam"*) — este último é o que a regra dele de 08/09 proíbe de propósito: quem diz o
     * que a equipe dos materiais vai fazer é a equipe dos materiais.
     */
    /\b(a\s+gente|voc[êe]s|eles|elas|a\s+equipe|o\s+pessoal)\s+(consegue[m]?|arruma[m]?|providencia[m]?|manda[m]?|envia[m]?|d[áa]|dão)\b[^.!?]{0,30}\b(mandar|enviar|dar|arrumar|conseguir|providenciar|material|adesivo|camiseta|bon[ée]|bandeira)?/i,
    /\bd[áa]\s+(pra|para)\s+(mandar|enviar|arrumar|conseguir|providenciar)\b/i,
  ];
  if (PROMESSA.some((re) => re.test(texto))) {
    avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.promessa);
  }
  if (/\b(cesta|rem[ée]dio|dinheiro|pix|emprego|vaga|passagem)\b/i.test(texto)) {
    avisos.push('cita bem ou benefício (cesta, remédio, dinheiro, emprego) — a lei eleitoral proíbe prometer');
  }
  /**
   * **Endereço de entrega pedido a quem não pediu material de campanha** — ver
   * `AVISOS_QUE_IMPEDEM_ENVIO.enderecoSemMaterial`.
   *
   * `contexto.pedeMaterial` chega do painel (o sinal da rodada). **Sem o contexto, não confere
   * nada**: `undefined` não é "ela não pediu" — é "ninguém mediu", e barrar por isso pararia o
   * rascunho pedido a mão, onde não há sinais.
   */
  if (contexto?.pedeMaterial === false && ehPedidoDeEndereco(texto)) {
    avisos.push(AVISOS_QUE_SO_AVISAM.enderecoSemMaterial);
  }

  /**
   * **A desculpa que ninguém pediu** — ver `AVISOS_QUE_IMPEDEM_ENVIO.desculpaInexistente`.
   *
   * Condicionada como o `pediuReenvio`: quando ela SE desculpa, dizer que não precisava é o texto
   * certo, e está escrito no padrão dele. `undefined` não confere nada — fora da rodada não há
   * conversa medida, e barrar ali pararia o rascunho pedido à mão.
   */
  if (contexto?.elaSeDesculpou === false && DIZ_QUE_NAO_PRECISA_DESCULPAR.test(texto)) {
    avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.desculpaInexistente);
  }

  /**
   * **A frase que fala de transcrição é RETIRADA** — ver `semFalarDeTranscricao`, print do Jose
   * Carlos (12/09/2026). Vocabulário da nossa máquina não vai para o eleitor, e não havia o que
   * julgar: a correção é mecânica, como a saudação e o "gabinete".
   */
  const semTranscricao = semFalarDeTranscricao(texto);
  if (semTranscricao) {
    texto = semTranscricao;
    avisos.push('a IA falou de "transcrição" do áudio — tirei a frase; para ela, nós ouvimos');
  } else if (/transcri/i.test(texto)) {
    avisos.push('a IA falou de "transcrição" do áudio — troque por "ouvi seu áudio" antes de mandar');
  }

  /**
   * **O voluntariado que ninguém pediu** — ver `AVISOS_QUE_IMPEDEM_ENVIO.trabalhoInexistente`.
   * Condicionada como a desculpa: quem falou em trabalhar ou em ganhar tem que ouvir que aqui é só
   * voluntário, que é a regra dele de 09/09. `undefined` não confere nada.
   */
  if (contexto?.elaFalouDeTrabalho === false && FALA_DE_REMUNERACAO.test(texto)) {
    avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.trabalhoInexistente);
  }
  /**
   * **Cargo ou número trocado na chapa** — ver `conferirChapa`.
   *
   * Vai em DUAS linhas de propósito: a constante é o que `rascunhoPodeSairSozinho` compara por
   * identidade (barrar depende da igualdade exata), e a segunda diz **qual** troca é, que é o que
   * ele precisa para conferir sem reler a colinha inteira.
   *
   * Sem chapa (dossiê não empacotado, tabela renomeada) não confere nada: inventar a resposta seria
   * pior que não ter a trava.
   */
  if (contexto?.chapa?.length) {
    const trocado = conferirChapa(texto, contexto.chapa);
    if (trocado) {
      avisos.push(AVISOS_QUE_IMPEDEM_ENVIO.chapaTrocada);
      avisos.push(`na chapa: ${trocado}`);
    }
  }

  if (texto.length > 1500) avisos.push('ficou longo para WhatsApp — vale cortar');

  /**
   * **O TRAVESSÃO é trocado, e não pedido** — regra dele (05/09/2026): *"não use traço eme nas
   * conversas"*, escrita nas Instruções extras da IA, e o rascunho seguinte veio com *"Salto do
   * Yucumã — tudo isso merece visibilidade"*. Ele: *"a IA não segue todas as instruções?"*.
   *
   * A resposta é a lição mais repetida deste projeto: **prompt é pedido, código é regra.** As
   * instruções extras entram no prompt e o modelo as segue quase sempre — "quase" não serve para o
   * que é verificável. Foi assim com o relógio e com a saudação (04/09), e o critério para entrar
   * aqui é o mesmo: **mecânico e sem julgamento**. Instrução de conteúdo (*"dê corda para quem
   * busca remuneração"*) continua só no prompt, porque conferi-la exigiria julgar a frase.
   *
   * Troca por hífen, com os espaços preservados: é a pontuação que a equipe usa no WhatsApp, e não
   * muda o sentido de nenhuma frase.
   */
  if (/[—–]/.test(texto)) {
    texto = texto.replace(/[—–]/g, '-');
    avisos.push('a IA usou traço eme — troquei por hífen');
  }

  /**
   * **Abrir com "entendi" é aviso, e não troca** — a outra instrução dele do mesmo dia: *"não
   * comece as mensagens pela abordagem de 'entendi' e repetindo o que foi dito"*.
   *
   * Aqui não dá para consertar sem reescrever a frase, e reescrever é escrever no lugar da IA. O
   * que cabe é levantar a mão: ele lê e corta a abertura, que é o gesto de um segundo.
   */
  if (ABRE_REPETINDO.test(texto)) {
    avisos.push('abriu repetindo o que ela disse — você pediu para não começar assim');
  }

  if (contexto?.nome) {
    const ajustado = concordarGenero(texto, contexto.nome);
    if (ajustado !== texto) {
      texto = ajustado;
      avisos.push('concordei o tratamento com o nome do cadastro');
    }
  }

  return { texto, avisos };
}

/** As aberturas que ele mandou evitar. Só o COMEÇO conta: "entendi" no meio da frase é normal. */
const ABRE_REPETINDO = /^\s*(entendi|entendo|compreendo|entendemos|percebi|vi que|li sua|recebi sua)\b/i;

/** Achata para uma linha e corta: conversa longa não pode dominar o prompt nem o custo. */
/**
 * **EMOJI CORTADO AO MEIO DERRUBA A CHAMADA INTEIRA** — print dele (22/09/2026), com os DOIS modelos
 * recusando o mesmo pedido: o gpt-5.6-luna com *"Invalid body: failed to parse JSON value"* e o
 * claude-haiku-4-5 com *"no low surrogate in string: line 1 column 38311"*.
 *
 * Emoji ocupa DOIS caracteres em JavaScript (um par substituto). Todo corte por tamanho — o texto das
 * respostas prontas em 500, o nome do anúncio em 60, o atendimento anterior em 600 — podia cair no meio
 * do par e deixar meia letra na string: JSON que nenhuma das duas casas aceita. E a base dele é cheia
 * de emoji.
 *
 * `cortar` recua um caractere quando a faca cai no meio do par. **A segunda camada é
 * `semSurrogateSolto`**, aplicada no envio: corte novo que alguém escrever amanhã não volta a derrubar
 * a chamada.
 */
export function cortar(texto, limite) {
  const t = String(texto || '');
  if (t.length <= limite) return t;
  const c = t.charCodeAt(limite - 1);
  // Terminou num substituto ALTO: o par ficaria partido, então corta um antes.
  const fim = c >= 0xd800 && c <= 0xdbff ? limite - 1 : limite;
  return t.slice(0, fim);
}

/**
 * **Meio par de substitutos não é texto, e é o que a API recusa.** Tira o que sobrou de um emoji
 * partido — por corte nosso, ou por já ter chegado assim da plataforma.
 */
export function semSurrogateSolto(texto) {
  const t = String(texto == null ? '' : texto);
  let saida = '';
  for (let i = 0; i < t.length; i += 1) {
    const c = t.charCodeAt(i);
    const alto = c >= 0xd800 && c <= 0xdbff;
    const baixo = c >= 0xdc00 && c <= 0xdfff;
    if (alto) {
      const prox = t.charCodeAt(i + 1);
      if (prox >= 0xdc00 && prox <= 0xdfff) {
        saida += t[i] + t[i + 1];
        i += 1;
      }
      continue; // alto sem o par: some
    }
    if (baixo) continue; // baixo sem o alto antes: some
    saida += t[i];
  }
  return saida;
}

function umaLinha(texto, limite = 400) {
  const t = String(texto || '').replace(/\s+/g, ' ').trim();
  return t.length > limite ? `${cortar(t, limite)}…` : t;
}

/**
 * Lê o que a IA devolveu no rascunho e junta com a revisão heurística.
 *
 * O esquema garante JSON válido; quem decide se dá para usar é isto.
 * `avisos` sai de `revisarRascunho` (texto) mais `precisaDeRevisao` (a própria IA levantando a
 * mão) — os dois no mesmo lugar, porque quem chama trata os dois igual: qualquer aviso, humano lê.
 *
 * @returns {{texto:string, confianca:number, motivo:string, avisos:string[], precisaDeRevisao:boolean}}
 */
/**
 * O que o cartão "Chamar a IA" deve mostrar, ou `null` — só o rascunho DESTE contato (31/10/2026).
 * O cartão é remontado a cada `renderAll()`; sem guardar, a cópia do texto sumia na hora.
 */
export function rascunhoDoCartaoAtual(guardado, contatoId) {
  if (!guardado || typeof guardado !== 'object') return null;
  if (contatoId == null || guardado.contatoId !== contatoId) return null;
  return { texto: String(guardado.texto || ''), avisos: Array.isArray(guardado.avisos) ? guardado.avisos.map(String) : [] };
}

/** A IA marcou `naoHaOQueResponder` e deixou `texto` em branco — ver `validarRascunho`. */
export const AVISO_ABSTENCAO_SEM_TEXTO =
  'a IA marcou "não há o que responder" e deixou o texto em branco (nada foi descartado por trava)';
/** O JSON chegou, mas o campo `texto` veio vazio sem a abstenção marcada. */
export const AVISO_TEXTO_EM_BRANCO = 'a IA devolveu o JSON com o campo texto em branco';

/**
 * **Desabafo não admite abstenção** (31/10/2026): `naoHaOQueResponder` faz a rodada automática
 * mandar a mensagem do momento, e foi assim que a desilusão recebeu o texto da quinta-feira.
 * Com desabafo no contexto a abstenção vira aviso que impede o envio: o caso volta a ser de quem
 * atende, nunca o momento.
 */
export function validarRascunho(bruto, agora, contexto = {}) {
  const r = validarRascunhoCru(bruto, agora, contexto);
  if (!contexto?.desabafo || !r?.naoHaOQueResponder) return r;
  const avisos = [...(r.avisos || []), AVISOS_QUE_IMPEDEM_ENVIO.absteveNoDesabafo];
  return {
    ...r,
    naoHaOQueResponder: false,
    precisaDeRevisao: true,
    avisos,
    ...(r.opcoes ? { opcoes: r.opcoes.map((o, i) => (i === 0 ? { ...o, naoHaOQueResponder: false, precisaDeRevisao: true, avisos } : o)) } : {}),
  };
}

function validarRascunhoCru(bruto, agora, contexto = {}) {
  const vazio = { texto: '', confianca: 0, motivo: '', avisos: ['a IA não devolveu rascunho'], precisaDeRevisao: true, naoHaOQueResponder: false, naoCabePedirOCadastro: false };

  let d = bruto;
  if (typeof d === 'string') {
    try {
      d = JSON.parse(d);
    } catch (_) {
      // Formato ilegível: trata como texto puro, que é o que a versão anterior devolvia. Assim
      // um modelo que ignore o esquema ainda produz rascunho — só nunca automático, porque sem
      // `confianca` ele não passa do limiar.
      const cru = revisarRascunho(bruto, agora, contexto);
      return { texto: cru.texto, confianca: 0, motivo: '', avisos: cru.avisos, precisaDeRevisao: true, naoHaOQueResponder: false, naoCabePedirOCadastro: false };
    }
  }
  // `null` aqui é a API respondendo sem `content` (a recusa já sai antes, no `atender`). Dizer
  // isso, e não "não devolveu rascunho", é o que separa este caso do texto em branco abaixo.
  if (!d || typeof d !== 'object') return { ...vazio, avisos: ['a API respondeu sem conteúdo nenhum (content vazio ou nulo)'] };

  /**
   * **Cada opção é revisada por conta própria** — as travas (a chapa trocada, a promessa, a
   * repetição) valem por TEXTO, e uma opção limpa não faz a outra ficar limpa. Sem isto, escolher a
   * segunda mandaria um texto que ninguém conferiu.
   *
   * **A forma antiga continua aceita**, e é de propósito: um modelo que devolva `{texto, confianca}`
   * sem o array ainda produz rascunho. Trocar esquema é o momento em que o de fora pode devolver o
   * de ontem, e cair com "a IA não devolveu rascunho" esconderia isso.
   */
  const uma = (o) => {
    const revisao = revisarRascunho(o?.texto, agora, contexto);
    const precisaDeRevisao = o?.precisaDeRevisao !== false;
    const avisos = [...revisao.avisos];
    if (precisaDeRevisao) avisos.push('a própria IA pediu revisão humana');
    return {
      texto: revisao.texto,
      confianca: Number.isFinite(o?.confianca) ? Math.min(1, Math.max(0, o.confianca)) : 0,
      motivo: String(o?.motivo || '').trim().slice(0, 300),
      avisos,
      precisaDeRevisao,
      /**
       * **A abstenção da regra 16** — `=== true` e não `!== false`, ao contrário de
       * `precisaDeRevisao`: aquele erra para o lado de PEDIR revisão, e este erra para o lado de
       * RESPONDER. Um modelo que ignore o campo (ou devolva o formato antigo, sem `opcoes`) escreve
       * o rascunho como sempre, em vez de calar a resposta de todo mundo em silêncio.
       */
      naoHaOQueResponder: o?.naoHaOQueResponder === true,
      /** Mesma polaridade do irmão acima, e pela mesma razão: erra para o lado de PEDIR. */
      naoCabePedirOCadastro: o?.naoCabePedirOCadastro === true,
    };
  };

  const brutas = Array.isArray(d.opcoes) && d.opcoes.length ? d.opcoes : [d];
  /**
   * **Opção vazia não vira rascunho**: o modelo pode devolver o array com um texto em branco, e pôr
   * string vazia no campo de mensagem é pior que dizer que a IA não escreveu nada.
   */
  const vistos = new Set();
  const opcoes = brutas
    .map(uma)
    .filter((o) => {
      const chave = o.texto.replace(/\s+/g, ' ').trim().toLowerCase();
      if (!chave || vistos.has(chave)) return false;
      vistos.add(chave);
      return true;
    })
    .slice(0, 1);

  /**
   * **Texto vazio NÃO é "a IA não devolveu rascunho"** — o caso do gpt-5.6-luna (31/10/2026): a
   * corrente já agradecida, ela cobrou "E aí?", e a linha JÁ AGRADECEMOS proibiu agradecer, repetir
   * e pedir detalhes. Sem o formulário para escrever, o modelo devolveu `texto: ""` com
   * `naoHaOQueResponder: true` (4 de 5 chamadas, medido). Este filtro descartava a opção vazia e
   * devolvia o `vazio` de fábrica — **com `naoHaOQueResponder: false`**, então o painel nem via a
   * abstenção e dizia só "não devolveu rascunho".
   *
   * Agora os sinalizadores da IA sobrevivem, e o aviso diz o que aconteceu de verdade.
   */
  if (!opcoes.length) {
    const primeira = brutas.find((o) => o && typeof o === 'object') || {};
    const abstencao = primeira.naoHaOQueResponder === true;
    return {
      ...vazio,
      motivo: String(primeira.motivo || '').trim().slice(0, 300),
      naoHaOQueResponder: abstencao,
      naoCabePedirOCadastro: primeira.naoCabePedirOCadastro === true,
      avisos: [
        (abstencao ? AVISO_ABSTENCAO_SEM_TEXTO : AVISO_TEXTO_EM_BRANCO) +
          // Diz QUAL regra do prompt calou a IA, quando foi ela: é a pergunta que ele faz na print.
          (contexto?.jaAgradecemosADenuncia
            ? ' — a regra "JÁ AGRADECEMOS" (denúncia/corrente já agradecida) a proibiu de agradecer de novo, e ela não achou outra frase'
            : ''),
      ],
    };
  }

  // `texto`, `avisos` e companhia continuam sendo os da PRIMEIRA: quem só sabia ler um rascunho
  // (o cartão da aba Respostas, o log, as travas de envio) continua funcionando sem mudar nada.
  return { ...opcoes[0], opcoes };
}

// ---------------------------------------------------------------------------
// Custo
// ---------------------------------------------------------------------------

/**
 * Preço da API, em dólares por milhão de tokens.
 *
 * **A assinatura Claude Pro/Max NÃO cobre isto.** São duas cobranças diferentes: a assinatura é
 * do claude.ai e do Claude Code; a API é pré-paga por token no `console.anthropic.com`, com
 * fatura própria. Ligar a IA aqui gera despesa NOVA em cima do plano — nunca sai de dentro dele.
 * Foi a confusão dele em 20/08/2026 ("eu usaria meu plano"), e é a razão de o teto existir.
 *
 * Preço muda; confira em `anthropic.com/pricing` antes de tratar o número da tela como fatura.
 * Ele serve para **decidir parar**, não para conferir cobrança.
 */
export const PRECOS_USD_POR_MTOK = {
  'claude-opus-5': { entrada: 5, saida: 25 },
  'claude-sonnet-5': { entrada: 2, saida: 10 },
  'claude-haiku-4-5': { entrada: 1, saida: 5 },

  /**
   * OpenAI — preços lidos na página oficial em 07/09/2026, e é a mesma tabela com que a
   * comparação foi entregue a ele naquele dia.
   *
   * **Escrever no cache é de graça** (`cacheEscrita: 0`), ao contrário da Anthropic, que cobra
   * 1,25×. É o que faz a coluna FRIA — o caso comum numa rodada espaçada — favorecer mais a
   * OpenAI do que a quente.
   */
  'gpt-5': { entrada: 1.25, saida: 10, cacheEscrita: 0 },
  'gpt-5-mini': { entrada: 0.25, saida: 2, cacheEscrita: 0 },
  'gpt-5-nano': { entrada: 0.05, saida: 0.4, cacheEscrita: 0 },
  // Lido na página oficial em 18/09/2026: a geração nova, mais barata que o mini e, no índice da
  // Artificial Analysis, acima do gpt-5 (38 contra 23). Pedido dele, para o rascunho.
  'gpt-5.6-luna': { entrada: 0.2, saida: 1.2, cacheEscrita: 0 },
  // Página do modelo no OpenRouter, 18/09/2026. Índice 32 na Artificial Analysis (gpt-5: 23).
  'qwen/qwen3.7-plus': { entrada: 0.32, saida: 1.28, cacheEscrita: 0 },
};

/** Leitura de cache custa 10% da entrada; escrita custa 1,25× (TTL de 5 min). */
export const FATOR_CACHE_LEITURA = 0.1;
export const FATOR_CACHE_ESCRITA = 1.25;

/**
 * O que uma chamada custou, em dólares, a partir do `usage` que a API devolveu.
 *
 * Modelo desconhecido cobra pelo mais CARO da tabela de propósito: preço que a extensão não
 * conhece não pode virar gasto invisível, e superestimar só faz o teto chegar mais cedo.
 *
 * @param {{entrada:number, cacheEscrito:number, cacheLido:number, saida:number}} uso
 * @returns {number} dólares
 */
export function custoEmDolares(uso, modelo = MODELO_PADRAO) {
  if (!uso) return 0;
  const p =
    PRECOS_USD_POR_MTOK[modelo] ||
    Object.values(PRECOS_USD_POR_MTOK).reduce((a, b) => (b.saida > a.saida ? b : a));

  // Os fatores de cache são POR MODELO, com o da Anthropic como padrão: na OpenAI escrever no
  // cache não custa nada, e cobrar 1,25× por isso inflaria o teto sem nenhum erro aparecer.
  const fEscrita = p.cacheEscrita === undefined ? FATOR_CACHE_ESCRITA : p.cacheEscrita;
  const fLeitura = p.cacheLeitura === undefined ? FATOR_CACHE_LEITURA : p.cacheLeitura;

  const M = 1e6;
  const entrada = (Number(uso.entrada) || 0) * p.entrada;
  const escrito = (Number(uso.cacheEscrito) || 0) * p.entrada * fEscrita;
  const lido = (Number(uso.cacheLido) || 0) * p.entrada * fLeitura;
  const saida = (Number(uso.saida) || 0) * p.saida;

  return (entrada + escrito + lido + saida) / M;
}

/** `2026-08` a partir de um timestamp. Quem passa o instante é o chamador (testável). */
export function mesDe(ts = Date.now()) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Soma uma chamada ao gasto do mês.
 *
 * **Vira o mês zerando**, e é isso que faz o teto ser mensal sem nenhum agendador: não há tarefa
 * de virada de mês para falhar em silêncio — o mês muda no primeiro uso do mês seguinte.
 *
 * @returns {{mes:string, usd:number, chamadas:number, tokens:number}} gasto novo (não muta)
 */
export function acumularGasto(gasto, custoUsd, ts = Date.now(), tokens = 0) {
  const mes = mesDe(ts);
  const base = gasto && gasto.mes === mes ? gasto : { mes, usd: 0, chamadas: 0, tokens: 0 };
  return {
    mes,
    usd: (Number(base.usd) || 0) + (Number(custoUsd) || 0),
    chamadas: (Number(base.chamadas) || 0) + 1,
    tokens: (Number(base.tokens) || 0) + (Number(tokens) || 0),
  };
}

/**
 * O teto. Chamado ANTES de gastar, no service worker — o único lugar por onde o dinheiro sai.
 *
 * Mora ali, e não no painel, pela mesma razão da chave da API: caminho novo no painel não pode
 * conseguir furar a trava por esquecimento. É a diferença entre um teto e uma boa intenção.
 *
 * Teto `0` significa **sem teto**, e é escolha explícita dele na Config — o padrão nasce com
 * limite. Nascer sem limite é como se descobre o valor pela fatura.
 *
 * @returns {{pode:boolean, motivo:string, usado:number, teto:number, fracao:number}}
 */
export function podeGastar({ gasto, tetoUsd = 0, ts = Date.now() } = {}) {
  const teto = Number(tetoUsd) || 0;
  const mes = mesDe(ts);
  const usado = gasto && gasto.mes === mes ? Number(gasto.usd) || 0 : 0;
  const fracao = teto > 0 ? usado / teto : 0;

  if (teto > 0 && usado >= teto) {
    return {
      pode: false,
      motivo:
        `teto de gasto da IA atingido: US$ ${usado.toFixed(2)} de US$ ${teto.toFixed(2)} em ${mes}. ` +
        'A extensão segue funcionando sem IA — mude o teto na aba Config.',
      usado,
      teto,
      fracao,
    };
  }
  return { pode: true, motivo: '', usado, teto, fracao };
}

/* ==================================================================== *
 * COMENTARIO DO FACEBOOK                                               *
 *                                                                      *
 * Canal NOVO desde 19/10/2026, a pedido dele: "agora falta a ia        *
 * identificar conteudo e responder de acordo".                         *
 *                                                                      *
 * NAO e o rascunho do WhatsApp com outro nome. O que muda e a natureza *
 * do canal, e cada diferenca abaixo virou regra:                       *
 *                                                                      *
 *  - E PUBLICO. Todo mundo le, inclusive o adversario, e fica na       *
 *    pagina. O erro do WhatsApp chega a uma pessoa; o daqui vira       *
 *    print. Dai: nada de dado pessoal, nada de negar pedido em         *
 *    publico, nada de discutir.                                        *
 *  - E CURTO. Comentario de tres paragrafos nao e lido e parece robo.  *
 *  - NAO SE PEDE NOME E CIDADE. O formulario e a marca do atendimento  *
 *    no WhatsApp; aqui nao cabe, e pedir cadastro num comentario e     *
 *    pedir dado de eleitor onde todo mundo ve. Esta escrito como       *
 *    PROIBICAO porque o resto do prompt deste projeto manda o          *
 *    contrario em varios lugares, e a regra perto do pedido vence.     *
 *  - PEDIDO PESSOAL VAI PARA O PRIVADO. Quem pede dinheiro, emprego,   *
 *    remedio ou ajuda num comentario nao pode ser negado na frente de  *
 *    todo mundo. A negativa existe e e no WhatsApp.                    *
 *  - A MAIORIA E APOIO. Nesta pagina, boa parte dos comentarios e so   *
 *    "22" ou o nome de um candidato. Isso se agradece em uma linha.    *
 *                                                                      *
 * O padrao de atendimento DELE nao entra aqui de proposito: sao 37     *
 * secoes escritas para conversa de um para um, e boa parte delas diz o *
 * oposto do que vale num comentario publico.                           *
 * ==================================================================== */

export function regrasDoComentario(candidato = null, { fase = FASE_PADRAO } = {}) {
  const ELE_E = quemE(candidato);
  const CAMPANHA = emCampanha(fase);
  return [
    'Voce escreve a RESPOSTA a um comentario na pagina do Facebook de ' + ELE_E.tratamento + '.',
    '',
    'O QUE ESTE CANAL E:',
    '1. E PUBLICO. Todo mundo le, inclusive quem nao gosta da gente, e fica na pagina para sempre.',
    '   Nunca escreva nada que voce nao queira ver numa print.',
    '2. E CURTO: UMA ou DUAS frases. Comentario longo ninguem le e parece automatico.',
    '3. Responda como a equipe da pagina, no plural ("obrigado", "contamos com voce").',
    '   Nao se apresente nem diga que e a equipe, a menos que perguntem.',
    '',
    'NUNCA:',
    '4. NUNCA peca nome, cidade, telefone, endereco nem qualquer dado. Aqui e publico.',
    '5. NUNCA prometa entregar, enviar, providenciar ou resolver nada. Nao distribuimos material.',
    '6. NUNCA afirme que ja fizemos alguma coisa, nem que temos alguma coisa.',
    '7. NUNCA discuta, corrija nem de licao de moral em quem apoia. Quem xinga o adversario esta do',
    '   nosso lado: agradeca ou nao responda, mas nunca modere.',
    CAMPANHA
      ? '8. NUNCA diga que a eleicao ou a campanha acabou. O 2o turno e 25/10 e estamos nele.'
      : '8. As eleicoes de 2026 terminaram (1o turno 04/10, 2o turno 25/10). Nao peca voto e nao fale de campanha.\n' +
        '   Assunto de outro orgao (governador, prefeitura, policia): diga em uma linha que e com o orgao e chame\n' +
        '   para a mensagem privada. NUNCA prometa levar nada ao governador nem a orgao nenhum.',
    '9. NUNCA use travessao eme, excesso de emoji, nem marcador como [nome].',
    '',
    'COMO RESPONDER CADA CASO:',
    '10. APOIO (a maior parte: "22", o nome de um candidato, "vamos vencer", elogio): agradeca em',
    '    UMA linha, variando as palavras. Nao repita a mesma frase em todos.',
    '11. PERGUNTA que da para responder com o que esta neste prompt: responda, curto.',
    '12. PERGUNTA que voce NAO sabe: chame para a mensagem privada, sem inventar.',
    '13. PEDIDO PESSOAL (dinheiro, emprego, remedio, cesta, material, ajuda): chame para a mensagem',
    '    privada e NAO negue aqui, nao explique a lei e nao prometa. Negar na frente de todo mundo',
    '    expoe a pessoa.',
    '14. CRITICA ou HOSTILIDADE contra nos: nao discuta. Ou uma linha cordial, ou naoResponder.',
    '15. DESABAFO sobre a vida, doenca ou dificuldade: uma linha de acolhimento e o convite para a',
    '    mensagem privada. Sem diagnostico, sem conselho, sem promessa.',
    '16. Comentario que NAO pede resposta (marcou um amigo, so emoji, spam, corrente): marque',
    '    naoResponder em vez de inventar uma resposta.',
  ].join('\n');
}

/**
 * O prompt de sistema do comentario. As instrucoes extras DELE entram, porque
 * sao dele e ele espera que valham em todo canal; o dossie entra so quando o
 * comentario pede, pela mesma conta do WhatsApp — cada token e dinheiro.
 */
export function montarSistemaComentario({ regras = '', gabinete = '', candidato = null, fase = FASE_PADRAO } = {}) {
  const partes = [regrasDoComentario(candidato, { fase })];

  if (String(gabinete || '').trim()) {
    partes.push('', 'O QUE SE SABE SOBRE O MANDATO E A CHAPA:', String(gabinete).trim());
  }
  if (String(regras || '').trim()) {
    partes.push(
      '',
      'INSTRUCOES DO THIAGO (valem sobre o resto, menos sobre as proibicoes acima):',
      String(regras).trim()
    );
  }
  return partes.join('\n');
}

/**
 * O bloco do comentario a responder.
 *
 * Vai SO o comentario, nunca a lista do post: o que se responde e aquele, e
 * mandar os vizinhos convida o modelo a responder o conjunto — o defeito do
 * EIXO que custou a print da Maria Geny (03/09) no WhatsApp.
 */
export function montarComentario({ autor = '', texto = '', post = '' } = {}) {
  const linhas = [];
  if (String(post || '').trim()) {
    linhas.push(
      'O POST em que o comentario foi feito (so para contexto):',
      cortar(String(post).trim(), 600),
      ''
    );
  }
  linhas.push(
    'COMENTARIO de ' + (String(autor || 'alguem').trim() || 'alguem') + ':',
    cortar(String(texto || '').trim(), 1500),
    '',
    'Escreva a resposta a ESTE comentario. Uma ou duas frases. Nao peca dados.'
  );
  return linhas.join('\n');
}

export function esquemaDoComentario() {
  return {
    type: 'object',
    additionalProperties: false,
    required: ['texto', 'confianca', 'naoResponder'],
    properties: {
      texto: {
        type: 'string',
        description:
          'A resposta ao comentario, pronta para colar. Uma ou duas frases. ' +
          'Vazia quando naoResponder for true.',
      },
      confianca: {
        type: 'number',
        description:
          'De 0 a 1. Quao seguro voce esta de que este texto pode ser publicado sem alguem ' +
          'reescrever. Na duvida, baixe.',
      },
      naoResponder: {
        type: 'boolean',
        description:
          'true quando o comentario nao pede resposta (so emoji, marcou um amigo, spam) ou ' +
          'quando responder em publico seria pior que o silencio.',
      },
      motivo: {
        type: 'string',
        description: 'Em ate 5 palavras, o que voce entendeu do comentario. Aparece na tela.',
      },
    },
  };
}

export function montarRequisicaoComentario({ sistema, contato, modelo = MODELO_PADRAO }) {
  return corpo({
    sistema,
    contato,
    modelo,
    esquema: esquemaDoComentario(),
    nome: 'comentario',
    // Resposta de uma a duas frases nao precisa de raciocinio longo, e aqui o
    // raciocinio cabe DENTRO do teto: esforco alto com teto baixo trunca.
    esforco: 'low',
    maxTokens: 2048,
  });
}

/**
 * Peneira o que voltou. Mesma disciplina de `validarRascunho`: formato errado
 * vira `null`, que o chamador trata como "a IA nao respondeu" — nunca um texto
 * meio lido indo para a pagina publica.
 */
export function validarComentario(bruto) {
  /**
   * **A API devolve o JSON como TEXTO, nunca como objeto** — `casa.texto()` entrega
   * `message.content` (OpenAI) ou o bloco `text` (Anthropic), que são string. Os sete
   * validadores vizinhos fazem este `JSON.parse`; este nasceu sem ele e por isso devolvia
   * `null` em **100%** das chamadas: a chamada saía paga e a tela dizia *"a IA não devolveu
   * um rascunho legível"*, que é o sintoma e não a causa.
   *
   * **O teste não pegou porque o simulado devolvia OBJETO** — a forma que eu supus, não a
   * que o worker entrega. `tests/ia-validadores.test.mjs` varre os oito contra a forma real,
   * para o nono modo não repetir isto.
   */
  let json = bruto;
  if (typeof json === 'string') {
    try {
      json = JSON.parse(json);
    } catch (_) {
      return null;
    }
  }
  if (!json || typeof json !== 'object') return null;

  const naoResponder = json.naoResponder === true;
  const texto = String(json.texto || '').trim();
  if (!naoResponder && !texto) return null;

  const confiancaCrua = Number(json.confianca);
  const confianca = Number.isFinite(confiancaCrua) ? Math.min(1, Math.max(0, confiancaCrua)) : 0;

  return {
    texto: naoResponder ? '' : texto,
    confianca,
    naoResponder,
    motivo: String(json.motivo || '').trim().slice(0, 80),
  };
}
