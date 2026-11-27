/**
 * ia-cliente.js — a ponte entre o painel e a API do modelo (Anthropic ou OpenAI).
 *
 * **A chave da API nunca entra na página, e essa é a razão de este arquivo existir.**
 * O `page-hook.js` roda no mundo MAIN, o mesmo contexto JS do Angular do mobiliza. Tudo o que
 * está na página, a plataforma (e qualquer script que ela carregue) consegue ler. Uma chave de
 * API ali é uma chave publicada. Por isso a requisição sai do **service worker**: ele tem as
 * `host_permissions`, roda fora de qualquer página, e o painel só lhe manda o pedido.
 *
 * O painel usa `avaliar()`. O service worker usa `atender()`. As duas metades da mesma conversa.
 */

import {
  montarSistema,
  montarContato,
  montarRequisicao,
  validarDecisao,
  montarSistemaRascunho,
  montarContatoRascunho,
  montarRequisicaoRascunho,
  validarRascunho,
  jaAgradecemosADenuncia,
  perguntouOCargo,
  perguntouDaTransicao,
  telefonesDoTexto,
  linksDoTexto,
  tokensAproximados,
  ANTERIOR_MAX_FALAS,
  ELA_SE_DESCULPOU,
  ELA_FALOU_DE_TRABALHO,
  montarSistemaCidade,
  montarContatoCidade,
  montarRequisicaoCidade,
  validarCidade,
  montarSistemaMaterial,
  montarContatoMaterial,
  montarRequisicaoMaterial,
  validarMaterial,
  montarSistemaEtiqueta,
  montarRequisicaoEtiqueta,
  validarEtiqueta,
  montarSistemaEncerramento,
  montarRequisicaoEncerramento,
  validarEncerramento,
  montarSistemaComentario,
  montarComentario,
  montarRequisicaoComentario,
  validarComentario,
  revisarRascunho,
  conferirChapa,
  AVISOS_QUE_IMPEDEM_ENVIO,
  TIPOS_DE_ETIQUETA,
  MODELO_PADRAO,
  PROVEDOR_OPENAI,
  NOME_DO_PROVEDOR,
  provedorDoModelo,
  semSurrogateSolto,
  falhasTomJuridico,
  falhasDeBordao,
  falhasDeAcolhimento,
  falhasDeImpessoal,
  falhasDeFormulaDeDenuncia,
  falhasDeParabensGenerico,
  falhasDeSegurancaSemPedido,
  falhasDeLeiEleitoral,
  falhasDeEleicaoSuspeita,
  falhasDeAbracoRepetido,
  falhasDeAbstencaoComPergunta,
} from './ia.js';

import { desabafoPessoal } from './cortesia.js';
import { contextoPublico, TOM_PUBLICO, falhasTomPublico } from './tom-publico.js';
import { contextoCortesia, TOM_CORTESIA, falhasTomCortesia, primeirasFrases } from './tom-cortesia.js';
import { repasseParaIA, contextoDeAutoria, falhasDeAutoria } from './repasse-ia.js';
import { contextoAnexo, TOM_ANEXO, falhasTomAnexo } from './tom-anexo.js';
import { contextoPostEncaminhado, TOM_POST_POLITICO, falhasTomPost } from './post-encaminhado.js';

export const MSG_IA = 'whatsfill-ia';

const VERSAO_API = '2023-06-01';

/**
 * **Quanto tempo a IA pode demorar antes de virar falha** — relato dele (08/09/2026): *"IA travou
 * em dois casos, não carrega a resposta"*, com a rodada parada em "Andando…".
 *
 * **Não havia timeout em lugar nenhum** — nem no `fetch` do service worker, nem na ponte
 * painel→worker. E são dois jeitos de pendurar, com a mesma cara na tela:
 *
 *  1. a API não responde (rede pendurada, servidor sem resposta): o `fetch` espera para sempre;
 *  2. **o service worker do MV3 é encerrado no meio da chamada** — e aí o
 *     `chrome.runtime.sendMessage` **nunca recebe resposta**, e a promessa do painel fica pendente
 *     sem erro nenhum. É o caso que só o timeout do lado do painel resolve, porque não há mais
 *     ninguém do outro lado para responder.
 *
 * A regra deste projeto é *"falha de IA nunca para a rodada"* — e **pendurar é pior que falhar**:
 * falha vira linha de aviso e a fila anda; pendurar não vira nada.
 *
 * O da PONTE é maior que o do `fetch` de propósito: assim o motivo específico ("a API demorou
 * demais", "conta sem crédito") chega à tela quando o worker está vivo, e o genérico só aparece
 * quando o worker morreu.
 *
 * **Os dois relógios foram reajustados na 3.5.0** para o RESERVA caber: com o failsafe, uma
 * chamada ruim pode virar duas (o titular e o reserva), e a ponte tem que esperar as duas — senão o
 * painel desiste antes de o reserva responder, e o failsafe nunca chega à tela.
 *
 *     45s (titular) + 45s (reserva) = 90s  <  100s da ponte
 */
const TIMEOUT_FETCH_MS = 45_000;
const TIMEOUT_PONTE_MS = 100_000;

/**
 * Pede ao service worker e **desiste na hora certa**, em vez de esperar para sempre.
 *
 * Devolve `{ok:false, motivo}` no lugar de lançar: os três chamadores já tratam isso como falha de
 * IA, que é exatamente o que um timeout é.
 *
 * `prazo` é parâmetro para o teste poder provar a corrida em milissegundos em vez de em minutos —
 * o valor de produção é o padrão, e ninguém o passa.
 */
export async function pedirAoWorker(mensagem, prazo = TIMEOUT_PONTE_MS) {
  let acabou;
  const relogio = new Promise((res) => {
    acabou = setTimeout(
      () => res({ ok: false, motivo: 'a IA não respondeu a tempo (o serviço da extensão pode ter sido encerrado) — tente de novo' }),
      prazo
    );
  });
  try {
    return await Promise.race([chrome.runtime.sendMessage(mensagem), relogio]);
  } finally {
    clearTimeout(acabou);
  }
}

/**
 * **As duas casas, lado a lado** — endpoint, cabeçalhos, onde está o texto e onde está a conta.
 *
 * Tudo o que difere entre a Anthropic e a OpenAI cabe nesta tabela: o resto do arquivo (e todo o
 * `ia.js` que monta prompt) não sabe qual das duas está atendendo. Foi a estimativa dada a ele em
 * 07/09 — *"a troca de API é contida: são 7 pontos"* — e é isto aqui.
 */
export const PROVEDORES = {
  anthropic: {
    url: 'https://api.anthropic.com/v1/messages',
    /**
     * `anthropic-dangerous-direct-browser-access` é necessário porque a origem aqui é a da
     * extensão, não um servidor. O nome do cabeçalho é um aviso legítimo — chamar a API direto do
     * navegador expõe a chave a quem tiver acesso ao navegador. Vale aqui porque a extensão é
     * interna, é carregada descompactada e a chave fica no armazenamento da própria extensão, que
     * outra extensão não lê. **Não vale para nada que seja distribuído.**
     */
    cabecalhos: (chave) => ({
      'content-type': 'application/json',
      'x-api-key': chave,
      'anthropic-version': VERSAO_API,
      'anthropic-dangerous-direct-browser-access': 'true',
    }),
    // A decisão vem como texto no primeiro bloco; o esquema garante que é JSON válido, mas quem
    // decide se dá para usar é o `validar*` do lado do painel.
    texto: (dados) => (dados.content || []).find((b) => b.type === 'text')?.text ?? null,
    /**
     * `cache_read` separado de propósito: é o número que diz se o cache está funcionando. Zero
     * nele em chamadas seguidas significa que alguma coisa no prompt de sistema passou a variar, e
     * a conta fica 3,5× maior sem nenhum erro aparecer.
     */
    uso: (u) => ({
      entrada: u.input_tokens || 0,
      cacheEscrito: u.cache_creation_input_tokens || 0,
      cacheLido: u.cache_read_input_tokens || 0,
      saida: u.output_tokens || 0,
    }),
    truncou: (dados) => (dados.stop_reason || '') === 'max_tokens',
  },

  openai: {
    // Chat Completions, e não a Responses API: é a rota com o formato mais estável para
    // `response_format: json_schema`, que é a trava de formato deste projeto.
    url: 'https://api.openai.com/v1/chat/completions',
    cabecalhos: (chave) => ({
      'content-type': 'application/json',
      authorization: `Bearer ${chave}`,
    }),
    /**
     * `refusal` vira `null`, e `null` vira `incerto` do outro lado.
     *
     * O strict mode tem um canal próprio para o modelo se recusar a responder, e ele NÃO vem em
     * `content`: ler só o `content` deixaria uma recusa parecer resposta vazia. `incerto` é o
     * painel se comportando como antes da IA existir, que é o desfecho certo.
     */
    texto: (dados) => {
      const m = dados.choices?.[0]?.message;
      if (!m || m.refusal) return null;
      return m.content ?? null;
    },
    /**
     * **A recusa tem nome** (31/10/2026). Antes ela virava `null` e, no rascunho, a tela dizia
     * "a IA não devolveu rascunho" — o sintoma no lugar da causa. `atender` lê isto primeiro.
     */
    recusa: (dados) => {
      const r = dados.choices?.[0]?.message?.refusal;
      return r ? String(r) : '';
    },
    /**
     * **`prompt_tokens` INCLUI o que veio do cache; `input_tokens` da Anthropic NÃO.**
     *
     * É a diferença mais fácil de errar entre as duas contas, e errar aqui cobra o prompt inteiro
     * duas vezes: com ~5.300 tokens de sistema, cada chamada cacheada apareceria quase 10× mais
     * caro do que é — e o teto de gasto, que é a única trava de dinheiro do projeto, fecharia
     * sozinho no meio de uma rodada. Por isso a subtração.
     */
    uso: (u) => {
      const lido = u.prompt_tokens_details?.cached_tokens || 0;
      return {
        entrada: Math.max(0, (u.prompt_tokens || 0) - lido),
        // Não existe: na OpenAI o cache é automático e escrever nele não custa nada.
        cacheEscrito: 0,
        cacheLido: lido,
        // Já inclui os tokens de raciocínio, que é como a OpenAI os cobra.
        saida: u.completion_tokens || 0,
      };
    },
    truncou: (dados) => (dados.choices?.[0]?.finish_reason || '') === 'length',
  },
};

/**
 * **OpenRouter fala o formato da OpenAI** — a resposta, a conta (`prompt_tokens` inclui o cacheado)
 * e o fim por tamanho são lidos igual. Muda o endereço, e só.
 */
PROVEDORES.openrouter = {
  ...PROVEDORES.openai,
  url: 'https://openrouter.ai/api/v1/chat/completions',
  cabecalhos: (chave) => ({
    'content-type': 'application/json',
    authorization: `Bearer ${chave}`,
    // Identifica a origem no painel do OpenRouter; não carrega dado nenhum.
    'X-Title': 'WhatsFill',
  }),
};

// ---------------------------------------------------------------------------
// Lado do painel
// ---------------------------------------------------------------------------

/**
 * Pede ao service worker que avalie este contato.
 *
 * O **teto de gasto** é conferido do outro lado, no service worker, antes da chamada sair: é
 * o único ponto por onde o dinheiro passa, e trava que mora no painel é trava que um caminho
 * novo esquece de chamar. Teto atingido chega aqui como qualquer outra falha — `incerto`.
 *
 * Nunca lança: falha de IA não pode derrubar rodada. Sem resposta, sem rede, sem chave, sem
 * crédito — tudo vira `{acao: 'incerto'}`, que é o painel se comportando como antes da IA
 * existir. É a mesma disciplina do resto: na dúvida, quem decide é ele.
 *
 * **SEM CHAMADOR desde 06/09/2026, e isto é uma escolha registrada.** O papel da IA mudou naquele
 * dia (*"quando nenhuma resposta serve, ela dá uma resposta personalizada; essa é a função dela"*):
 * ela deixou de ESCOLHER resposta pronta, e com isso saíram a tecla 0, o botão "Avaliar o contato
 * aberto" e o `avaliarComIA` do painel.
 *
 * O que sobrou aqui — este cliente, o `modo: 'decisao'` do service worker e a metade da decisão em
 * `ia.js` — **não foi apagado junto de propósito**: é código puro, coberto por `tests/ia.test.mjs`,
 * e leva as travas que impedem a IA de escolher `pedido-ajuda`/`pedido-emprego` (`RESTRITOS`, Lei
 * 9.504/97). Apagar tudo no mesmo turno seria deletar guarda testada por causa de uma mudança de
 * produto de horas antes.
 *
 * **Se a decisão por IA não voltar, isto sai** — e sai inteiro: cliente, modo do service worker,
 * `montarSistema`, `esquemaDaDecisao`, `validarDecisao` e os testes deles. Ficar meio apagado é
 * pior que os dois lados.
 *
 * @returns {Promise<{acao:string, templateId:string, motivo:string, confianca:number,
 *                    aviso:string, custo?:object}>}
 */
export async function avaliar({ templates, regras, gabinete, mensagens, campos, etiquetas, modelo, agora }) {
  const ids = (templates || []).map((t) => t.id);
  try {
    const r = await pedirAoWorker({
      type: MSG_IA,
      sistema: montarSistema({ templates, regras, gabinete }),
      contato: montarContato({ mensagens, campos, etiquetas, agora }),
      ids,
      modelo: modelo || MODELO_PADRAO,
    });

    if (!r?.ok) {
      return { acao: 'incerto', templateId: '', motivo: '', confianca: 0, aviso: r?.motivo || 'a IA não respondeu' };
    }
    return { ...validarDecisao(r.decisao, ids), custo: r.custo, custoUsd: r.custoUsd, gastoMes: r.gastoMes, usouReserva: r.usouReserva, motivoDoTitular: r.motivoDoTitular };
  } catch (err) {
    return { acao: 'incerto', templateId: '', motivo: '', confianca: 0, aviso: err?.message || String(err) };
  }
}

/**
 * Pede um RASCUNHO de resposta para este contato — o caso da transcrição longa, do relato
 * comprido, da pergunta específica que nenhuma resposta pronta cobre.
 *
 * O que volta vai para o **campo de mensagem**, para ele editar e mandar. Nunca é enviado daqui.
 *
 * Nunca lança, pelo mesmo motivo do `avaliar`: falha de IA não pode parar o atendimento.
 */
export async function rascunhar({ templates, regras, gabinete, mensagens, campos, modelo, agora, pedirDados, chapa, pedeMaterial, expressouApoio = null, cidadeNoTexto = false, soAgradeceOuElogia = false, jaNosConhece, anterior = [], candidato = null, provas = [], fase, orgaos = '', telefonesPermitidos = null, linksPermitidos = null, formularios = {}, jaDissemos = [] }) {
  /**
   * **O QUE A IA LEU, guardado para a tela mostrar** — pergunta dele (16/09/2026): *"preciso saber
   * qual a visão da IA sobre a conversa, o que ela tem acesso e o que não tem"*.
   *
   * A resposta honesta não é uma lista escrita por mim: é o TEXTO que foi mandado. `contato` vai
   * inteiro (é a parte que muda de contato para contato, e é nela que mora a conversa); o sistema,
   * que tem ~10 mil tokens e é igual para todos, vai como RESUMO do que contém. **Montado aqui, antes
   * da chamada**, para aparecer também quando a chamada falha — é justamente aí que ele mais precisa
   * ver o que foi pedido.
   *
   * Fica só em memória, no painel. Nunca vai para armazenamento nem para arquivo: tem dado de eleitor.
   */
  // O CANDIDATO desta conversa — 24/09/2026. Nulo é o de fábrica, então com um perfil só o
  // prompt sai como sempre saiu. Ver `lib/perfis.js`.
  const sistema = montarSistemaRascunho({ templates, regras, gabinete, candidato, fase });
  /**
   * **`perguntaDoMandato` é "o dossê foi puxado"** — `gabinete` só vem preenchido quando
   * `precisaDoDossie` reconheceu que a conversa pergunta do candidato, da chapa ou das pautas.
   * Reaproveitar a conta existente evita a lista nova de formas de perguntar, que nunca fecha.
   */
  const autoria = contextoDeAutoria(mensagens);
  const falasProprias = (mensagens || []).filter(m => !repasseParaIA(m));
  const tomPublico = contextoPublico(falasProprias);
  const tomCortesia = contextoCortesia(falasProprias);
  if (autoria.politico) tomCortesia.ativo = false;
  if (tomCortesia.ativo || tomCortesia.demanda) tomPublico.ativo = false;
  // Arquivo com texto próprio (12/11/2026): responde ao texto e agradece o material. O tom de
  // cortesia exige "carinho" e bênção, e aqui o que ele mandou foi apresentação e apoio.
  const tomAnexo = contextoAnexo(mensagens);
  if (tomAnexo.ativo) { tomCortesia.ativo = false; tomPublico.ativo = false; }
  // Post político encaminhado (12/11/2026, a Suely): o texto é de outra pessoa. Os outros tons
  // leriam o post como fala dela; a autoria o leria como "compartilhamento político PRÓPRIO".
  const tomPost = contextoPostEncaminhado(mensagens, campos?.Nome || '');
  if (tomPost.ativo && tomPost.tipo === 'politico') {
    tomCortesia.ativo = false; tomPublico.ativo = false; tomAnexo.ativo = false;
    autoria.politico = false;
  } else tomPost.ativo = false;
  const contato = montarContatoRascunho({
    mensagens, campos, agora, pedirDados, cidadeNoTexto, soAgradeceOuElogia, jaNosConhece, anterior, candidato, provas, fase, orgaos, formularios, jaDissemos,
    perguntaDoMandato: !!String(gabinete || '').trim(),
  }) + (tomPublico.ativo ? '\n\n' + TOM_PUBLICO : '')
    + (tomCortesia.ativo ? '\n\n' + TOM_CORTESIA : '')
    + (tomAnexo.ativo ? '\n\n' + TOM_ANEXO : '')
    + (tomPost.ativo ? '\n\n' + TOM_POST_POLITICO : '')
    + '\nNunca use beijo, bjs ou beijão no rascunho. O abraço no fim é opcional e NÃO vai em toda mensagem (virou repetição, 23/11/2026): se a nossa última mensagem já fechou com abraço, termine de outro jeito ou no próprio conteúdo.';
  const lidoPelaIA = {
    contato,
    sistemaTokens: tokensAproximados(sistema),
    contatoTokens: tokensAproximados(contato),
    // Quantas falas do atendimento anterior foram junto - zero quando nao havia ou nao foi buscado.
    anterior: Math.min((anterior || []).length, ANTERIOR_MAX_FALAS),
    respostasProntas: (templates || []).length,
    instrucoesExtras: !!String(regras || '').trim(),
    dossie: !!String(gabinete || '').trim(),
  };
  try {
    let r = await pedirAoWorker({
      type: MSG_IA,
      modo: 'rascunho',
      sistema,
      contato,
      modelo: modelo || MODELO_PADRAO,
    });

    if (!r?.ok) return { texto: '', avisos: [r?.motivo || 'a IA não respondeu'], custo: null, lidoPelaIA };
    const conferirTom = (resposta) => {
      const texto = validarRascunho(resposta.decisao, agora, {}).texto || '';
      return [...falhasTomPublico(texto, tomPublico), ...falhasTomCortesia(texto, tomCortesia), ...falhasTomAnexo(texto, tomAnexo), ...falhasTomPost(texto, tomPost), ...falhasDeAutoria(texto, autoria), ...falhasTomJuridico(texto), ...falhasDeBordao(texto), ...falhasDeAcolhimento(texto), ...falhasDeImpessoal(texto), ...falhasDeFormulaDeDenuncia(texto, tomPost.ativo ? [] : mensagens), ...falhasDeParabensGenerico(texto, mensagens), ...falhasDeSegurancaSemPedido(texto, mensagens), ...falhasDeLeiEleitoral(texto, fase), ...falhasDeEleicaoSuspeita(texto), ...falhasDeAbracoRepetido(texto, mensagens), ...falhasDeAbstencaoComPergunta(resposta.decisao, mensagens)];
    };
    const falhasTom = conferirTom(r);
    if (falhasTom.length) {
      const primeira = r;
      r = await pedirAoWorker({
        type: MSG_IA, modo: 'rascunho', sistema, modelo: modelo || MODELO_PADRAO,
        contato: contato + '\n\nREESCREVA: a tentativa anterior falhou em: ' + falhasTom.join('; ') + '. Gere uma nova resposta obedecendo todas as regras.',
      });
      const custo = primeira.custo || r?.custo
        ? Object.fromEntries([...new Set([...Object.keys(primeira.custo || {}), ...Object.keys(r?.custo || {})])]
          .map((chave) => [chave, (primeira.custo?.[chave] || 0) + (r?.custo?.[chave] || 0)]))
        : null;
      r = { ...r, custo, custoUsd: (primeira.custoUsd || 0) + (r?.custoUsd || 0) };
      let restantes = r.ok ? conferirTom(r) : [r.motivo || 'a reescrita não respondeu'];
      // Só sobrou o TAMANHO (a Ledy, 27/11/2026): corta nas três primeiras frases em vez de descartar.
      if (restantes.length && restantes.every((f) => f === 'máximo de 3 frases')) {
        let d = r.decisao;
        if (typeof d === 'string') { try { d = JSON.parse(d); } catch { d = null; } }
        if (d && typeof d === 'object' && typeof d.texto === 'string') {
          const cortado = { ...r, decisao: { ...d, texto: primeirasFrases(d.texto, 3) } };
          if (cortado.decisao.texto && !conferirTom(cortado).length) { r = cortado; restantes = []; }
        }
      }
      if (restantes.length) return { texto: '', avisos: restantes, precisaDeRevisao: true, confianca: 0, custo: r.custo, custoUsd: r.custoUsd, gastoMes: r.gastoMes, lidoPelaIA };
    }
    // `validarRascunho` e não `revisarRascunho`: o rascunho passou a vir com esquema (texto +
    // confianca + precisaDeRevisao), e é a confiança que o envio automático precisa. Resposta
    // sem esquema ainda vira rascunho: o texto continua servindo para ele ler e mandar.
    // `jaFalamos` liga o aviso de apresentação repetida: a mesma conversa que o prompt usa para
    // pedir a VOZ de continuação (05/09/2026, *"está agindo como uma terceira pessoa"*).
    const jaFalamos = (mensagens || []).some((m) => m && typeof m === 'object' && m.de === 'nos');
    /**
     * **Chegou texto legível dela no que ainda não respondemos?**
     *
     * É o que condiciona `AVISOS_QUE_IMPEDEM_ENVIO.pediuReenvio` — print da Irene (07/09/2026), em
     * que a rodada respondeu *"deve ter dado ruim no áudio, pode enviar de novo?"* a quem tinha
     * mandado cinco áudios, todos transcritos.
     *
     * A conta é sobre a **rajada pendente**, e não sobre a conversa inteira: "o que ela mandou
     * agora chegou legível" é a afirmação que a trava desmente. Quem monta a lista já descartou
     * texto vazio (mídia sem transcrição não chega aqui), então a presença da mensagem é a prova.
     */
    const lista = (mensagens || []).filter((m) => m && typeof m === 'object' && String(m.texto || '').trim());
    let ultimaNossa = -1;
    lista.forEach((m, i) => { if (m.de === 'nos') ultimaNossa = i; });
    // A MIDIA sem texto (a linha "ela mandou uma IMAGEM") NAO conta: audio sem transcricao existe, e
    // ai pedir para reenviar e a resposta certa - contar a marca como "chegou legivel" barraria o texto
    // certo (16/09/2026).
    const recebemosDela = lista.some((m, i) => m.de !== 'nos' && i > ultimaNossa && !m.semConteudo);
    /**
     * Ela se desculpou em algum momento desta conversa? Liga a trava desculpaInexistente.
     * Le a CONVERSA INTEIRA dela, e nao a rajada: quem se desculpou no comeco continua tendo se
     * desculpado, e a frase que reconhece isso e a certa mais tarde tambem.
     */
    const elaSeDesculpou = lista.some((m) => m.de !== 'nos' && !m.semConteudo && ELA_SE_DESCULPOU.test(String(m.texto || '')));
    /**
     * Ela falou em trabalhar ou em ganhar? Liga a trava trabalhoInexistente. Conversa inteira e sem
     * o clique do anúncio: o texto do anúncio é da campanha, não dela.
     */
    const elaFalouDeTrabalho = lista.some((m) => m.de !== 'nos' && !m.anuncio && !m.semConteudo && ELA_FALOU_DE_TRABALHO.test(String(m.texto || '')));
    /**
     * **A NOSSA última fala, e se ela foi HOJE** — relato dele (15/09/2026): *"a IA tem agradecido
     * múltiplas vezes pelo apoio e dado boa tarde múltiplas vezes, uma mensagem após a outra"*.
     *
     * São os dois campos que tornam a regra de 12/09 (*"não repita o que já dissemos"*) mecânica em
     * vez de pedido no prompt: `nossaUltima` é o texto contra o qual `ia.semRepetirONosso` compara, e
     * `jaFalamosHoje` é o que faz a saudação SAIR em vez de ser corrigida (`ia.semSaudacao`).
     *
     * **O corte é o DIA LOCAL**, como em `cortesia.deOutroDia`: é o que ele lê na tela, e "boa tarde"
     * repetido às 14h depois de um "bom dia" às 9h é o caso que ele mandou. Sem `at` na nossa última
     * mensagem, `jaFalamosHoje` é falso — inventar a hora faria a saudação sumir por dedução.
     */
    const nossaUltima = ultimaNossa >= 0 ? String(lista[ultimaNossa].texto || '') : '';
    const quandoFalamos = ultimaNossa >= 0 ? lista[ultimaNossa].at : null;
    const jaFalamosHoje =
      !!quandoFalamos &&
      !Number.isNaN(new Date(quandoFalamos).getTime()) &&
      new Date(quandoFalamos).toDateString() === new Date(agora || Date.now()).toDateString();
    const desabafoDela = desabafoPessoal(
      lista.filter((m, i) => m.de !== 'nos' && i > ultimaNossa && !m.anuncio).map((m) => ({ texto: m.texto, at: m.at })),
      null
    );
    return {
      /**
       * `chapa` liga a conferência de cargo e número — ver `ia.conferirChapa`. Ela **não depende
       * de `dossieAtivo`**: o modelo tem saber próprio sobre estes nomes, e foi ele que trocou o
       * cargo do Van Hattem na print da Nara. Trava não pode depender de uma caixa marcada.
       */
      ...validarRascunho(r.decisao, agora, {
        jaFalamos, jaNosConhece, recebemosDela, chapa, pedeMaterial, elaSeDesculpou, elaFalouDeTrabalho,
        nossaUltima, jaFalamosHoje, candidato, nome: campos?.Nome || '', fase,
        // As NOSSAS falas dos ultimos dias (17/11/2026, o Jandir): a repeticao literal sai como a da ultima.
        nossasRecentes: (jaDissemos || []).map((m) => String(m?.texto || '')).filter(Boolean),
        /** Print de 31/10/2026: o agradecimento da denúncia não sai duas vezes. */
        jaAgradecemosADenuncia: jaAgradecemosADenuncia(mensagens),
        /**
         * **Ela declarou apoio?** (05/11/2026, o Paulo César) — liga a trava do agradecimento
         * genérico. `null` deixa a trava CALADA: sem medicao nao se afirma nem o contrario.
         */
        ...(expressouApoio === null ? {} : { expressouApoio: !!expressouApoio }),
        /** Desabafo e pergunta de cargo (31/10/2026) — as travas de `travasDoEscopo`. */
        desabafo: !!desabafoDela,
        /** Desilusão com a política (31/10/2026) — ver `ia.linhaDaDesilusao`. */
        desabafoPolitico: !!desabafoDela?.politico,
        perguntouSoOCargo:
          perguntouOCargo(lista.filter((m, i) => m.de !== 'nos' && i > ultimaNossa).map((m) => m.texto)) &&
          !perguntouDaTransicao(lista.filter((m) => m.de !== 'nos').map((m) => m.texto)),
        /**
         * Lista nula deixa a trava de telefone calada. Lista (mesmo vazia) soma o que já está na
         * conversa, no dossiê, nas regras e nas respostas prontas — número que ela mesma escreveu
         * não é palpite da IA.
         */
        /**
         * **Os endereços que podem sair** (09/11/2026) — mesma mecânica da linha de baixo, e pela
         * mesma razão: lista nula deixa a trava calada; lista (mesmo vazia) soma o que JÁ está
         * escrito na conversa, no dossiê, nas regras e nas respostas prontas, porque link que ela
         * mesma mandou não é palpite da IA. O que barra é o endereço que ninguém escreveu em lugar
         * nenhum — ver `ia.AVISOS_QUE_IMPEDEM_ENVIO.linkForaDoCadastro`.
         */
        linksPermitidos: Array.isArray(linksPermitidos)
          ? [
              ...linksPermitidos,
              ...linksDoTexto([
                ...(mensagens || []).map((m) => m?.texto),
                ...(anterior || []).map((m) => m?.texto),
                gabinete,
                regras,
                orgaos,
                ...(templates || []).flatMap((t) => [t?.text, ...(t?.variantes || [])]),
              ].join('\n')),
            ]
          : null,
        telefonesPermitidos: Array.isArray(telefonesPermitidos)
          ? [
              ...telefonesPermitidos,
              ...telefonesDoTexto([
                ...(mensagens || []).map((m) => m?.texto),
                ...(anterior || []).map((m) => m?.texto),
                gabinete,
                regras,
                ...(templates || []).flatMap((t) => [t?.text, ...(t?.variantes || [])]),
              ].join('\n')),
            ]
          : null,
      }),
      custo: r.custo,
      custoUsd: r.custoUsd,
      gastoMes: r.gastoMes,
      // Quem atendeu, quando o titular falhou: a linha do Andamento tem que dizer, senão o log
      // fala de um modelo que não é o que está escolhido na tela. E `motivoDoTitular` é o POR QUÊ
      // — sem ele a tela mostra "RESERVA" e ninguém sabe o que houve com a casa escolhida.
      usouReserva: r.usouReserva,
      motivoDoTitular: r.motivoDoTitular,
      lidoPelaIA,
    };
  } catch (err) {
    return { texto: '', avisos: [err?.message || String(err)], custo: null, lidoPelaIA };
  }
}

/**
 * Pede à IA que confira a cidade que o parser achou — o popup "Está correta?" sem o clique.
 *
 * Só a rodada automatizada chama isto. No dia a dia quem confere é ele, e continua sendo.
 *
 * `municipios` é a lista oficial do IBGE, e vai daqui: `validarCidade` é pura de propósito, e a
 * lista vive no `cities.js`, que precisa de armazenamento. Sem ela, correção nenhuma passa.
 *
 * Nunca lança. Falha vira `incerto`, e `incerto` não grava nada — o campo fica como estava.
 */
export async function conferirCidade({ regras, mensagens, candidato, origem, substituiria, municipios, normalizar, modelo }) {
  try {
    const r = await pedirAoWorker({
      type: MSG_IA,
      modo: 'cidade',
      sistema: montarSistemaCidade({ regras }),
      contato: montarContatoCidade({ mensagens, candidato, origem, substituiria }),
      modelo: modelo || MODELO_PADRAO,
    });

    if (!r?.ok) {
      return { acao: 'incerto', cidade: '', motivo: '', confianca: 0, aviso: r?.motivo || 'a IA não respondeu' };
    }
    return { ...validarCidade(r.decisao, { municipios, normalizar }), custo: r.custo, custoUsd: r.custoUsd, gastoMes: r.gastoMes, usouReserva: r.usouReserva, motivoDoTitular: r.motivoDoTitular };
  } catch (err) {
    return { acao: 'incerto', cidade: '', motivo: '', confianca: 0, aviso: err?.message || String(err) };
  }
}

/**
 * **A IA confere se é mesmo caso de MATERIAL antes da etiqueta** — pedido dele (16/09/2026). Ver
 * `ia.montarSistemaMaterial`. Nunca lança: falha vira `incerto`, e `incerto` não marca.
 */
export async function conferirMaterial({ regras, mensagens, gatilho, acabamosDeMandar, modelo }) {
  try {
    const r = await pedirAoWorker({
      type: MSG_IA,
      modo: 'material',
      sistema: montarSistemaMaterial({ regras }),
      contato: montarContatoMaterial({ mensagens, gatilho, acabamosDeMandar }),
      modelo: modelo || MODELO_PADRAO,
    });
    if (!r?.ok) return { acao: 'incerto', motivo: '', confianca: 0, aviso: r?.motivo || 'a IA não respondeu' };
    return { ...validarMaterial(r.decisao), custoUsd: r.custoUsd };
  } catch (err) {
    return { acao: 'incerto', motivo: '', confianca: 0, aviso: err?.message || String(err) };
  }
}

/**
 * A IA confere a etiqueta de PEDIDO ou de SEM INTERESSE antes de o painel a pôr (17/09/2026) — ver
 * `ia.TIPOS_DE_ETIQUETA`. O bloco do contato é o mesmo da conferência de material. Nunca lança: falha
 * vira `incerto`, e `incerto` não marca.
 */
export async function conferirEtiqueta({ tipo, regras, mensagens, gatilho, modelo }) {
  if (!TIPOS_DE_ETIQUETA[tipo]) return { acao: 'incerto', motivo: '', confianca: 0, aviso: `tipo de etiqueta desconhecido: ${tipo}` };
  try {
    const r = await pedirAoWorker({
      type: MSG_IA,
      modo: 'etiqueta',
      sistema: montarSistemaEtiqueta({ tipo, regras }),
      contato: montarContatoMaterial({ mensagens, gatilho }),
      modelo: modelo || MODELO_PADRAO,
    });
    if (!r?.ok) return { acao: 'incerto', motivo: '', confianca: 0, aviso: r?.motivo || 'a IA não respondeu' };
    return { ...validarEtiqueta(r.decisao), custoUsd: r.custoUsd };
  } catch (err) {
    return { acao: 'incerto', motivo: '', confianca: 0, aviso: err?.message || String(err) };
  }
}

/**
 * **Ela está encerrando a conversa?** — decisão dele (15/10/2026): *"determinístico para encerrar
 * tem dado errado demais, a IA terá que assumir o encerramento"*.
 *
 * Só é chamada quando NÓS já respondemos, ela escreveu algo depois e o vocabulário de despedida
 * **não** reconheceu nada — ou seja, exatamente nos casos em que hoje sairia mensagem. Falha, JSON
 * ilegível e certeza baixa viram `incerto`, que se comporta como antes de a IA existir: manda.
 *
 * @returns {Promise<{acao:'sim'|'nao'|'incerto', motivo:string, confianca:number, aviso:string, custoUsd?:number}>}
 */
export async function conferirEncerramento({ regras, mensagens, gatilho, modelo }) {
  try {
    const r = await pedirAoWorker({
      type: MSG_IA,
      modo: 'encerramento',
      sistema: montarSistemaEncerramento({ regras }),
      contato: montarContatoMaterial({ mensagens, gatilho }),
      modelo: modelo || MODELO_PADRAO,
    });
    if (!r?.ok) return { acao: 'incerto', motivo: '', confianca: 0, aviso: r?.motivo || 'a IA não respondeu' };
    return { ...validarEncerramento(r.decisao), custoUsd: r.custoUsd };
  } catch (err) {
    return { acao: 'incerto', motivo: '', confianca: 0, aviso: err?.message || String(err) };
  }
}

// ---------------------------------------------------------------------------
// Lado do service worker
// ---------------------------------------------------------------------------

/**
 * Faz a chamada de verdade. Só o service worker executa isto.
 *
 * **Quem escolhe a casa é o MODELO** (`provedorDoModelo`), e não um parâmetro à parte: o service
 * worker usa a mesma função para saber qual chave ler. Uma fonte de verdade — a alternativa
 * (provedor guardado separado do modelo) diverge em silêncio e o sintoma é um 400 sem explicação.
 *
 * @param {object} pedido    o que o painel montou
 * @param {string} chave     a chave da API do provedor deste modelo, lida pelo chamador
 * @returns {Promise<{ok:boolean, decisao?:object, custo?:object, motivo?:string}>}
 */
export async function atender(pedido, chave) {
  const provedor = provedorDoModelo(pedido.modelo || MODELO_PADRAO);
  const casa = PROVEDORES[provedor];

  // Diz QUAL chave falta: com dois provedores, "sem chave da API" mandaria procurar no campo
  // errado — e o campo do outro provedor pode estar preenchido, o que faz parecer defeito.
  if (!chave) {
    return { ok: false, motivo: `sem a chave da ${NOME_DO_PROVEDOR[provedor]} — preencha na aba Config` };
  }

  // Três formas de pedido pelo mesmo canal: decisão (JSON com esquema), rascunho (texto) e
  // conferência de cidade (JSON, esquema próprio e teto de saída baixo).
  const corpo =
    pedido.modo === 'rascunho'
      ? montarRequisicaoRascunho({ sistema: pedido.sistema, contato: pedido.contato, modelo: pedido.modelo })
      : pedido.modo === 'cidade'
      ? montarRequisicaoCidade({ sistema: pedido.sistema, contato: pedido.contato, modelo: pedido.modelo })
      : pedido.modo === 'material'
      ? montarRequisicaoMaterial({ sistema: pedido.sistema, contato: pedido.contato, modelo: pedido.modelo })
      : pedido.modo === 'etiqueta'
      ? montarRequisicaoEtiqueta({ sistema: pedido.sistema, contato: pedido.contato, modelo: pedido.modelo })
      // **Modo novo precisa de ramo AQUI, no mesmo commit.** Sem ele o pedido cai no `montarRequisicao`
      // do fim, que é o esquema da DECISÃO — a chamada sairia paga e voltaria num formato que o
      // `validarEncerramento` não lê, virando `incerto` em silêncio. É a lição da tecla 0 (31/08).
      : pedido.modo === 'encerramento'
      ? montarRequisicaoEncerramento({ sistema: pedido.sistema, contato: pedido.contato, modelo: pedido.modelo })
      : pedido.modo === 'comentario'
      ? montarRequisicaoComentario({ sistema: pedido.sistema, contato: pedido.contato, modelo: pedido.modelo })
      : montarRequisicao({
          sistema: pedido.sistema,
          contato: pedido.contato,
          ids: pedido.ids,
          modelo: pedido.modelo,
        });

  let resposta;
  /**
   * **O `fetch` desiste** — ver `TIMEOUT_FETCH_MS`. Sem o abort, a chamada que a API deixa pendurada
   * segura a rodada inteira: o painel espera o worker, e o worker espera a rede.
   */
  const corta = new AbortController();
  const relogio = setTimeout(() => corta.abort(), TIMEOUT_FETCH_MS);
  try {
    resposta = await fetch(casa.url, {
      method: 'POST',
      headers: casa.cabecalhos(chave),
      /**
       * **Nenhum meio-emoji sai daqui** (22/09/2026): as duas casas recusaram o mesmo pedido com 400
       * por causa de um par de substitutos partido. O `replacer` cobre TODA string do corpo —
       * prompt, conversa, esquema —, e este e o ponto unico por onde toda chamada passa.
       */
      body: JSON.stringify(corpo, (_chave, valor) =>
        typeof valor === 'string' ? semSurrogateSolto(valor) : valor
      ),
      signal: corta.signal,
    });
  } catch (err) {
    const demorou = err?.name === 'AbortError';
    return {
      ok: false,
      motivo: demorou
        ? `a API não respondeu em ${Math.round(TIMEOUT_FETCH_MS / 1000)}s — tente de novo`
        : `não consegui falar com a API: ${err?.message || err}`,
    };
  } finally {
    clearTimeout(relogio);
  }

  if (!resposta.ok) {
    const texto = await resposta.text().catch(() => '');
    return { ok: false, motivo: traduzirErro(resposta.status, texto) };
  }

  let dados;
  try {
    dados = await resposta.json();
  } catch (_) {
    return { ok: false, motivo: 'a API devolveu algo que não é JSON' };
  }

  const custo = dados.usage ? casa.uso(dados.usage) : null;

  /**
   * **Truncada é chamada PAGA que devolve nada — e o `custo` vai junto do erro.**
   *
   * `background.js` contabiliza sempre que houver `custo`, independentemente do `ok`: a API cobra
   * pela chamada, não pelo acerto. Gasto que só conta o que deu certo subestima a fatura, e este
   * é justamente o caso em que ela cresce sem nada aparecer na tela.
   *
   * Nos modelos que raciocinam o teto é o suspeito número um, porque o raciocínio é cobrado como
   * saída e cabe DENTRO dele — a armadilha do Opus 5, que aqui tem o piso de 2.048 como defesa.
   */
  if (casa.truncou(dados)) {
    return { ok: false, motivo: 'a resposta foi truncada no teto de saída — nada dela pôde ser usado', custo };
  }

  const recusa = casa.recusa ? casa.recusa(dados) : '';
  if (recusa) {
    return { ok: false, motivo: `o modelo se recusou a responder: ${recusa.slice(0, 200)}`, custo };
  }

  return { ok: true, decisao: casa.texto(dados), custo };
}

/** Erro de API vira frase que diz o que fazer, não código HTTP. */
function traduzirErro(status, texto) {
  if (status === 401) return 'a chave da API foi recusada — confira na aba Config';
  // `insufficient_quota` é 429 na OpenAI e significa conta sem saldo, não excesso de velocidade:
  // "espere um pouco" mandaria esperar por uma coisa que não passa sozinha.
  if (/insufficient_quota/i.test(texto)) return 'a conta da API está sem saldo — recarregue no painel do provedor';
  if (status === 429) return 'limite de uso da API atingido — espere um pouco';
  if (status === 400 && /credit balance|insufficient/i.test(texto)) return 'a conta da API está sem crédito';
  /**
   * **Modelo que não existe é o erro esperado ao trocar de provedor**, e a mensagem crua não diz
   * o que fazer: as duas APIs respondem 404/400 com "model not found" para o nome da outra casa.
   */
  if (/model.*(not found|does not exist)|invalid.*model/i.test(texto)) {
    return 'esse modelo não existe nesta API — confira o modelo escolhido na aba Config';
  }
  if (/unsupported_parameter|unknown_parameter|unrecognized/i.test(texto)) {
    return `a API recusou um parâmetro que mandamos (${status}) — o modelo escolhido não aceita algo do pedido`;
  }
  if (status >= 500) return `a API está com problema (${status}) — tente de novo daqui a pouco`;

  let detalhe = '';
  try {
    detalhe = JSON.parse(texto)?.error?.message || '';
  } catch (_) {
    detalhe = texto.slice(0, 200);
  }
  return `a API recusou (${status})${detalhe ? `: ${detalhe}` : ''}`;
}

/**
 * **O rascunho da resposta a um COMENTARIO do Facebook** (19/10/2026).
 *
 * Diferenca de fundo para `rascunhar`: la o prompt carrega o padrao de
 * atendimento dele e a conversa inteira; aqui vai um prompt curto (~550 tokens)
 * e UM comentario. O canal e publico, e as regras estao em
 * `ia.regrasDoComentario`.
 *
 * **A revisao e a MESMA `revisarRascunho`, de proposito.** As travas que
 * importam aqui — promessa, afirmar que ja fizemos, afirmar que temos, dizer
 * que a eleicao acabou — sao as mesmas, e duplica-las faria as duas listas
 * divergirem na primeira correcao. O que nao se aplica simplesmente nao e
 * passado no contexto: sem `jaFalamos`, `jaNosConhece` nem `nossaUltima`, os
 * avisos do WhatsApp nao disparam.
 *
 * **O que esta funcao NAO faz: publicar.** Ela devolve texto; quem poe na caixa
 * e o painel, e quem envia e ele.
 */
export async function rascunharComentario({
  autor,
  texto,
  post = '',
  regras = '',
  gabinete = '',
  candidato = null,
  chapa = [],
  modelo,
  agora = new Date(),
  fase,
}) {
  const sistema = montarSistemaComentario({ regras, gabinete, candidato, fase });
  const contato = montarComentario({ autor, texto, post });

  const lidoPelaIA = {
    contato,
    sistemaTokens: tokensAproximados(sistema),
    contatoTokens: tokensAproximados(contato),
    instrucoesExtras: !!String(regras || '').trim(),
    dossie: !!String(gabinete || '').trim(),
  };

  const r = await pedirAoWorker({
    type: MSG_IA,
    modo: 'comentario',
    sistema,
    contato,
    modelo: modelo || MODELO_PADRAO,
  });

  if (!r?.ok) {
    return { texto: '', avisos: [r?.motivo || 'a IA não respondeu'], custo: null, lidoPelaIA };
  }

  const lido = validarComentario(r.decisao);
  if (!lido) {
    return { texto: '', avisos: ['a IA não devolveu um rascunho legível'], custo: r.custo || null, lidoPelaIA };
  }

  // A IA decidiu que este comentário não pede resposta. Não é falha: é o irmão
  // do `naoHaOQueResponder` do WhatsApp, e quem decide se concorda é ele.
  if (lido.naoResponder) {
    return {
      texto: '',
      naoResponder: true,
      confianca: lido.confianca,
      motivo: lido.motivo,
      avisos: [],
      custo: r.custo || null,
      lidoPelaIA,
    };
  }

  const revisto = revisarRascunho(lido.texto, agora, { fase });
  const avisos = [...revisto.avisos];

  /**
   * **A chapa é conferida aqui também**, e é a trava mais cara de não ter: num
   * comentário o erro é público. Ela não depende de o dossiê ter ido no prompt
   * — o modelo escreve os nomes de cabeça (a lição de 08/09, em que ele disse
   * que o Van Hattem era deputado federal porque hoje ele é).
   */
  const chapaErrada = conferirChapa(revisto.texto, chapa);
  if (chapaErrada) avisos.push(chapaErrada);

  return {
    texto: revisto.texto,
    naoResponder: false,
    confianca: lido.confianca,
    motivo: lido.motivo,
    avisos,
    custo: r.custo || null,
    lidoPelaIA,
  };
}
