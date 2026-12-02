/**
 * cortesia.js — quem só cumprimentou, mandou um link ou mandou uma figura.
 *
 * **O problema que isto resolve:** na rodada dos Novos, quem não trazia a frase do aceite do
 * anúncio era assumido e não recebia nada — a rodada abria a conversa e não mandava coisa
 * nenhuma. Essas pessoas falaram com o gabinete; o silêncio é a pior resposta possível, e o
 * formulário de nome/cidade não é resposta a "bom dia". A mensagem do momento é.
 *
 * **E havia um caso pior:** `api.getIncomingText` só devolve mensagem COM texto. Quem mandava só
 * uma figura — o "bom dia" ilustrado, comum nesta base — chegava à rodada como *"não escreveu
 * nada"*. Por isso a decisão aqui recebe `{texto, tipo}`, e não só o texto.
 *
 * **Por que a regra é conservadora:** aqui o erro caro é o FALSO POSITIVO. Mandar "Feliz Dia dos
 * Pais" para quem perguntou outra coisa é responder ao lado. Por isso **todas** as mensagens da
 * janela precisam ser cortesia: sobrando qualquer substância, isto devolve `null` e o contato
 * segue o caminho de antes. Errar para o silêncio custa um contato na pilha dele; errar para o
 * outro lado é uma resposta fora de contexto saindo de um mandato.
 *
 * Puro e sem dependência, como o resto do que decide sobre mensagem de gente real.
 */

import { contextoCortesia } from './tom-cortesia.js';
import { ehBoletimDeComentarista } from './repasse-ia.js';
import { contextoAnexo } from './tom-anexo.js';
import { contextoPostEncaminhado, ofertaDeFornecedor } from './post-encaminhado.js';

/**
 * **Post encaminhado** (12/11/2026, a Suely) — ver `post-encaminhado.js`. O texto longo é publicação
 * de outra pessoa (assinatura, chamada de canal, link de rede), e o tamanho dele não é fala dela.
 * Político vira rascunho da IA; comercial conclui sem enviar (`sugestao.decisaoDoPostEncaminhado`).
 */
export function postEncaminhado(entrantes, nossaUltimaAt, nomeDoContato = '') {
  const pendentes = desdeNossaUltima(entrantes, nossaUltimaAt);
  const ctx = contextoPostEncaminhado(pendentes, nomeDoContato);
  if (!ctx.ativo) {
    // Oferta de fornecedor sem forma de post (a "Licitação Berflex", 29/11/2026): mesmo desfecho do
    // post comercial — conclui sem enviar.
    const oferta = ofertaDeFornecedor(pendentes);
    if (oferta) return { ...oferta, motivo: 'mandou oferta comercial de fornecedor — conclui sem enviar' };
    // Fornecedor JÁ identificado na conversa e, agora, só bom-dia (a Berflex nas Minhas, 30/11/2026:
    // a oferta foi em 26/11 e a IA escreveu "obrigado pelo carinho" ao "Muito Bom Diaaa!!!"). Ele
    // resolveu sem enviar. Pergunta de verdade continua indo para o fluxo.
    const antes = (Array.isArray(entrantes) ? entrantes : []).filter((m) => !pendentes.includes(m));
    if (pendentes.length && ofertaDeFornecedor(antes) && !perguntaPendente(entrantes, nossaUltimaAt)) {
      return { tipo: 'comercial', marcas: [], motivo: 'fornecedor já identificado na conversa, e agora só cumprimentou — conclui sem enviar' };
    }
    return null;
  }
  return {
    tipo: ctx.tipo,
    marcas: ctx.marcas,
    motivo: ctx.tipo === 'comercial'
      ? `encaminhou propaganda comercial (${ctx.marcas.join(', ')}) — conclui sem enviar`
      : `encaminhou um post político de outra pessoa (${ctx.marcas.join(', ')}) — rascunho da IA, não é fala dela`,
  };
}

/**
 * **Ela respondeu ao FORMULÁRIO que mandamos** (17/11/2026, o Itamar: a nossa última fala era o
 * link do formulário da agenda, ele escreveu *"Já fiz agendamento"* e o fluxo mandaria a mensagem
 * do momento — o alerta de tempestade — por `ja-respondemos-antes`). A resposta a um formulário é
 * sobre o formulário, e nenhuma resposta pronta sabe disso; chamada à mão, a IA escreveu certo
 * (*"Que bom que você conseguiu fazer o agendamento"*).
 *
 * Exige a NOSSA última mensagem com um link de `/formulario/` (agenda, demanda, currículo — todos
 * moram nesse caminho) e uma fala dela depois com letra de verdade: link, emoji ou figura sozinhos
 * não são resposta, e quem só agradeceu cai no fecho por cortesia antes (`sugestao`).
 */
const LINK_DE_FORMULARIO = /https?:\/\/\S*\/formulario\/\S+/i;

export function respostaAoFormulario(entrantes, nossas, nossaUltimaAt) {
  const lista = Array.isArray(nossas) ? nossas : [];
  if (!lista.length || !nossaUltimaAt) return null;
  const corte = new Date(nossaUltimaAt).getTime();
  // As falas NOSSAS do último bloco (o link pode vir numa mensagem logo depois do texto).
  const ultimas = lista.filter((m) => {
    const t = new Date(m?.at || 0).getTime();
    return Number.isFinite(t) && corte - t <= 10 * 60 * 1000 && t <= corte;
  });
  if (!ultimas.some((m) => LINK_DE_FORMULARIO.test(String(m?.texto || '')))) return null;
  const dela = desdeNossaUltima(entrantes, nossaUltimaAt)
    .filter((m) => !m?.sistema && !m?.geradaPeloAnuncio);
  const links = new RegExp(LINK.source, 'gi');
  const escreveu = dela.some((m) => /\p{L}{2,}/u.test(String(m?.texto || '').replace(links, ' ')));
  if (!escreveu) return null;
  return { motivo: 'ela respondeu ao formulário que mandamos — a resposta é sobre o formulário, a IA escreve' };
}

/**
 * **A ÚLTIMA fala dela é sobre ELA, em primeira pessoa** (17/11/2026, a Lia: etiqueta ENGAJADO, já
 * respondida no dia, e *"Eu estou impossibilitada de exercer um ganho extra porque [...] está
 * ameaçando cortar o BPC"* — o fluxo concluía sem responder).
 *
 * Medido antes: dos detectores, só `falouAlgoProprio` casava, e ele casa também com o texto
 * repassado sobre dieta que ela mandou antes — engajado manda isso o dia inteiro, então usá-lo
 * faria toda passada de engajado pagar a IA. O que separa é a PESSOA da frase: primeira pessoa
 * ("eu", "estou", "meu", "minha", "tô"), na ÚLTIMA mensagem, curta (até 400), sem link, e que não
 * seja só agradecimento, apoio, despedida ou cortesia — esses têm o fecho.
 *
 * **Só a regra do engajado lê este sinal**, e ele só troca o desfecho de "conclui" para "a IA
 * escreve" (tecla 6). A IA ainda pode dizer que não há o que responder — e aí, já tendo falado
 * hoje, a rodada conclui sem enviar.
 */
const PRIMEIRA_PESSOA = /(^|[^\p{L}])(eu|estou|t[ôo]|meu|minha|meus|minhas|comigo|preciso|consigo|tenho)(?![\p{L}])/iu;

export function falaPessoalDela(entrantes, nossaUltimaAt) {
  const dela = desdeNossaUltima(entrantes, nossaUltimaAt)
    .filter((m) => m?.de !== 'nos' && !m?.sistema && !m?.geradaPeloAnuncio && String(m?.texto || '').trim());
  const ultima = dela[dela.length - 1];
  if (!ultima) return null;
  const texto = String(ultima.texto || '');
  if (ultima.transcrito || texto.length > 400 || texto.length < 15) return null;
  if (new RegExp(LINK.source, 'i').test(texto)) return null;
  if (!PRIMEIRA_PESSOA.test(texto)) return null;
  if (mensagemDeFecho(ultima)) return null;
  if (soAgradeceOuElogia([ultima], null) || soExpressaApoio([ultima], null)) return null;
  // Declaração de voto e de fé também é carinho, mesmo em primeira pessoa ("minha família é toda
  // 22"): errar aqui devolve à IA a última palavra que o fecho tirou dela.
  if (/(^|[^\p{L}\p{N}])(22|10122|vot\p{L}*|apoi\p{L}*|am[ée]m|deus)(?![\p{L}\p{N}])/iu.test(texto)) return null;
  return { motivo: 'a última fala dela é sobre ela mesma, em primeira pessoa — pede resposta, não conclusão' };
}

/** Cortesia elaborada: conteúdo antes do tamanho, sem esconder pendências reais. */
export function cortesiaParaRascunho(entrantes, nossaUltimaAt) {
  const todas = desdeNossaUltima(entrantes, nossaUltimaAt).filter(m => !m?.sistema && !m?.geradaPeloAnuncio);
  /**
   * **A cortesia é do DIA da última fala dela** (21/11/2026, a Bernardete: *"obrigada pelo carinho"*
   * em 17/11, só 🌹🙏 hoje, e a rodada pediu à IA "obrigado pelo carinho" em vez da mensagem do
   * momento). O agradecimento de dias atrás não responde mais nada; virou o dia, o que ela mandou
   * HOJE é que decide — e só emoji é caso do fluxo (a mensagem do momento, regra dele de 19/11).
   */
  const datadas = todas.filter(m => m?.at && Number.isFinite(new Date(m.at).getTime()));
  const diaDaUltima = datadas.length ? new Date(datadas[datadas.length - 1].at).toDateString() : null;
  const pendentes = diaDaUltima
    ? todas.filter(m => !m?.at || new Date(m.at).toDateString() === diaDaUltima)
    : todas;
  if (!pendentes.length) return null;
  /**
   * **Arquivo com texto próprio que basta** (12/11/2026, o Tenente Fraga) — ver `tom-anexo.js`. O
   * arquivo deixa de travar o rascunho: a IA responde ao texto e só agradece o material. As mesmas
   * guardas da cortesia valem (saúde, denúncia, desabafo, queixa, hostilidade); só o arquivo sozinho
   * ou um pedido sobre ele continuam indo para você.
   */
  const anexo = contextoAnexo(pendentes);
  if (anexo.temAnexo) {
    if (!anexo.ativo) return null;
    if (falouDeSaude(anexo.texto) || trouxeDenuncia(anexo.texto) || desabafoPessoal(pendentes, null) ||
        reclamaSemResposta(pendentes, null) || semInteresse(pendentes, null) || denunciaOuCorrente(pendentes, null)) return null;
    return { motivo: 'mandou um arquivo com texto próprio — o rascunho responde ao texto e agradece o material, sem dizer que leu', anexo: true };
  }
  if (pendentes.some(m => TIPOS_QUE_PEDEM_VOCE.has(String(m?.tipo || 'TEXT').toUpperCase()) && !(m?.transcrito && String(m.texto || '').trim()))) return null;
  const texto = pendentes.map(m => m?.texto || '').join('\n');
  if (!contextoCortesia(pendentes).ativo) return null;
  // Agradecer antes de contar da própria vida não torna o relato inteiro uma cortesia.
  if (/\b(?:tenho|tinha|estou falando|aconteceu|fui|fiz|moro|trabalho|trabalhei|fome)\b/i.test(semAcentos(texto))) return null;
  if (falouDeSaude(texto) || trouxeDenuncia(texto) || desabafoPessoal(pendentes, null) ||
      reclamaSemResposta(pendentes, null) || semInteresse(pendentes, null) || denunciaOuCorrente(pendentes, null)) return null;
  // Cumprimentos simples já têm caminho próprio; esta exceção cobre a cortesia elaborada.
  if (soCortesia(pendentes)) return null;
  /**
   * **Opinião ou bandeira dela não é cortesia** (18/11/2026, a Gabriela: *"Boa tarde Capitão
   * Martim, lamentável que coisas desse tipo continuem acontecendo 😥 Por mais Escolas Cívico
   * Militares"* virou "Agradeço o carinho e a mensagem", porque o "Boa tarde" acendia a cortesia e
   * o tom dela obriga a agradecer o carinho). Quem lamenta, critica ou defende uma causa quer
   * posição, e esse caso segue para o rascunho comum.
   */
  const semLink = semAcentos(texto.replace(LINKS, ' ')).toLowerCase();
  PUXA_OPINIAO.lastIndex = 0;
  if (PUXA_OPINIAO.test(semLink) || COMENTARIO_POLITICO.test(semLink) || /\bpor mais\b|\bescolas? civic/.test(semLink)) return null;
  return { motivo: 'saudação, bênção ou carinho sem pedido — gerar um rascunho curto de cortesia' };
}

/**
 * **UM link com texto que puxa a nossa opinião** — regra dele (12/11/2026): *"viu isso?"*, *"o que
 * acha?"*, *"absurdo né"*, *"olha o que fizeram"*, ou comentário político sobre o que o link mostra.
 * A resposta não opina, não resume e não comenta o tema do link: agradece e diz que vai olhar
 * (`sugestao.respostaLinkComOpiniao`).
 *
 * **O que fica FORA, e cada um já tem caminho:** link sem texto (conclui sem enviar), dois ou mais
 * links (a resposta de hoje), link com só saudação ou bênção (a cortesia), e qualquer PEDIDO ou
 * pergunta que não seja de opinião (*"isso é verdade?"*, *"quando é o evento?"*) — esses pedem
 * resposta ao conteúdo, e "darei uma olhada" responderia ao lado.
 *
 * Lê o que veio desde a NOSSA última fala: respondido o link, ele deixa de contar.
 */
const LINKS = /https?:\/\/\S+|\bwww\.\S+|\b[a-z0-9-]+\.(?:com|br|net|org|me|tv|app|io)(?:\/\S*)?(?=\s|$)/gi;

/** Formas de puxar a nossa opinião. O "?" colado vai junto: "viu isso?" não é pergunta de conteúdo. */
const PUXA_OPINIAO = /\b(?:(?:voce|vc|vcs|voces|o senhor|ja|ce)\s+)?(?:viu|viram|vio|ve|veja|vejam|olha|olhem|olhe|olhai|oia)\s+(?:so\s+)?(?:isso|isto|so|ai|esse|essa|este|esta|o que|que)\b[^?\n]{0,40}\??|\b(?:o\s+)?que\s+(?:voce|vc|vcs|voces|o senhor|tu)?\s*(?:acha|acham|achou|achas)\b[^?\n]{0,30}\??|\bque acha\w*\b[^?\n]{0,30}\??|\b(?:um\s+|que\s+|e\s+um\s+)?(?:absurdo|vergonha|lamentavel|inacreditavel|revoltante|ridiculo|palhacada|nojo|nojento|escandalo|safadeza|bandidagem|roubalheira)\b[^?\n]{0,20}\??|\bn[ae]\s*\?|\bpode\s+(?:isso|uma coisa dessas)\b\s*\??|\bta\s+vendo\b\s*\??|\bo\s+que\s+(?:e|eh)\s+isso\b[^?\n]{0,30}\??|\be\s+agora\s*\??|\bonde\s+(?:vamos|vai)\s+parar\b\s*\??/g;

/** Comentário político sobre o conteúdo também puxa opinião, mesmo sem a forma de pergunta. */
const COMENTARIO_POLITICO = /\b(?:lula|pt|petista\w*|stf|moraes|xandao|governo|esquerd\w*|comunis\w*|bolsonar\w*|direita|corrup\w*|ladr\w*|alcolumbre|motta|congresso|senado|ministr\w*|presidente|impost\w*|eleica\w*|urna\w*|democracia|ditadura|censura)\b/;

/** Pedido de verdade: com ele a pessoa espera resposta ao conteúdo, não um "darei uma olhada". */
const PEDIDO_NO_LINK = /\b(?:quero|queria|gostaria|preciso|precisamos|me (?:manda|mande|envia|envie|passa|passe|ajud\w*|diga|explica)|como (?:faco|eu faco|consigo|posso)|onde (?:fica|consigo|posso)|quando (?:vai|e|sera)|voces podem|o senhor pode|pode(?:m)? me)\b/;

export function linkComOpiniao(entrantes, nossaUltimaAt) {
  const pendentes = desdeNossaUltima(entrantes, nossaUltimaAt).filter((m) => !m?.sistema && !m?.geradaPeloAnuncio);
  if (!pendentes.length) return null;
  // Áudio sem transcrição, documento, contato: algo para abrir, e esta resposta não abre nada.
  if (pendentes.some((m) => TIPOS_QUE_PEDEM_VOCE.has(String(m?.tipo || 'TEXT').toUpperCase()) && !(m?.transcrito && String(m.texto || '').trim()))) return null;
  const bruto = pendentes.map((m) => String(m?.texto || '')).join('\n');
  const links = bruto.match(LINKS) || [];
  if (links.length !== 1) return null;
  const resto = semAcentos(bruto.replace(LINKS, ' ')).toLowerCase();
  if (!/[a-z]/.test(resto)) return null; // link sozinho: conclui sem enviar, como hoje
  if (resto.length > 280) return null;   // texto longo dela é conversa, não comentário de link
  if (PEDIDO_NO_LINK.test(resto)) return null;
  PUXA_OPINIAO.lastIndex = 0;
  const puxa = PUXA_OPINIAO.test(resto);
  const politico = COMENTARIO_POLITICO.test(resto);
  if (!puxa && !politico) return null;     // saudação, bênção ou outra coisa: outros caminhos
  // Sobrou pergunta depois de tirar as formas de opinião? Então é pergunta de conteúdo.
  if (resto.replace(PUXA_OPINIAO, ' ').includes('?')) return null;
  if (falouDeSaude(resto) || desabafoPessoal(pendentes, null) || reclamaSemResposta(pendentes, null) ||
      semInteresse(pendentes, null)) return null;
  return { motivo: `mandou um link ${puxa ? 'puxando a nossa opinião' : 'com comentário político'} — agradecer e dizer que vai olhar, sem opinar` };
}

/** Tipos que a plataforma usa para figura. Conferidos no bundle do app (29/08/2026). */
/**
 * Mídia que a pessoa **repassa**, e não produz: figura, figurinha e vídeo.
 *
 * O vídeo entrou aqui em 31/08, a pedido dele, com a print do Odone — que mandou um reel do
 * Instagram e um vídeo do Facebook de 631 mil visualizações. A caixa sugeria *"mandou um vídeo
 * — só dá para responder depois de abrir. Responda à mão"*, e a resposta dele foi:
 * *"são centenas de mensagens e crescendo, não existe essa de parar pra ver vídeos e responder,
 * é ignorar dando bom dia ou enrolar com outro assunto"*.
 *
 * **O áudio continua fora desta lista, e a diferença é quem está falando.** Áudio é a pessoa
 * gravando para ele — o caso que criou a regra foi 1min13 sobre a família e a igreja, e mandar
 * modelo ali parece deboche. Vídeo compartilhado é conteúdo de terceiro chegando pela décima
 * vez no dia; abrir cada um não escala, e não abrir não ofende ninguém.
 */
const TIPOS_COMPARTILHADOS = new Set(['IMAGE', 'STICKER', 'VIDEO']);

/** "bom dia", "boa tarde", "boa noite", "boa madrugada" — com ou sem acento, com ou sem espaço. */
const SAUDACAO = /\b(bom\s*dia|boa\s*(tarde|noite|madrugada))\b/i;

/** Endereço na mensagem. Pega o "www." e o domínio solto, não só o que começa com http. */
const LINK = /(https?:\/\/\S+|www\.\S+|\b[a-z0-9-]+\.(com|br|net|org|me|tv|app|io)(\/\S*)?\b)/i;

/**
 * **O ENDEREÇO não é escrita dela** — relato dele (05/09/2026): *"vários casos da pessoa mandando
 * link e reconhece como conversa e passa pra mim"*.
 *
 * Medido: três mensagens do tipo *"olha isso aqui <link do Instagram>"* somam **224 caracteres** e
 * caem em `conversaPedeRespostaPessoal` como *"escreveu 3 mensagens próprias"* — tecla 6. Mas ela
 * escreveu quinze caracteres; o resto é URL. O tamanho existe para medir **quanto ela falou**, e
 * URL colada não é fala — é o mesmo critério que já tira o texto gerado pelo anúncio da conta.
 *
 * Vale para as duas pontas: o corte de "mensagem própria" e a soma da rajada.
 */
/**
 * **A LEGENDA de um repasse nao e pergunta para nos** — regra dele (06/09/2026), com a print do
 * Eraldo.
 *
 * Ele encaminhou um video com a legenda *"Voce e Patriota? Entao coloque este Video nos grupos !"*,
 * a interrogacao fez a caixa cair em `pergunta-aberta` (tecla 6), e a IA escreveu uma resposta
 * longa explicando que nao pode fazer campanha com recursos de terceiros. Ele apagou. *"a pessoa
 * esta encaminhando links e legendas, a resposta ficou fora de contexto; seria uma excecao a regra
 * da pergunta: pergunta com link usa a regra de mandar mensagem do momento ou agradecer as
 * informacoes e encerrar"*.
 *
 * **A "pergunta" da legenda e retorica, e nem e dirigida a nos** — ela veio escrita no proprio
 * material que circula em grupo. Responde-la e responder ao autor do video, nao a pessoa.
 *
 * **Isto NAO e o conserto de 05/09** (`semLinks`), que tirava o "?" da query string da URL. Aqui a
 * interrogacao esta no texto de verdade; o que a desqualifica e o que ela acompanha.
 *
 * O custo conhecido: pergunta de verdade colada num link (*"olha isso, voces vao apoiar?"*) deixa
 * de ir para a tecla 6 e recebe a mensagem do momento. Foi a troca que ele escolheu, e o erro e
 * recuperavel — ele ve a linha na rodada.
 */
function ehLegendaDeRepasse(msg) {
  if (ehBoletimDeComentarista(msg?.texto)) return true;
  /**
   * **VÍDEO ou LINK — e FIGURA não**, que é o mesmo corte que `ehRepasse` já fazia.
   *
   * `TIPOS_COMPARTILHADOS` tem IMAGE dentro por causa do "bom dia ilustrado", mas figura nesta base
   * também é a foto do exame, da rua esburacada, do documento — coisa DELA, não conteúdo de
   * terceiro. Uma pergunta colada numa figura *("olha meu exame, vocês ajudam?")* continua sendo
   * pergunta; colada num vídeo encaminhado, não.
   */
  if (String(msg?.tipo || 'TEXT').toUpperCase() === 'VIDEO') return true;
  /**
   * **A pergunta que está DENTRO de um áudio encaminhado também não é para nós** — print da Irene
   * (07/09/2026). O último áudio do lote dela é uma pessoa perguntando a outra *"não deu pra ouvir
   * nada que você botou ali, tá mudo?"*, e a rodada tratou aquilo como pergunta pendente.
   *
   * É a regra dele de 06/09 (o Eraldo) aplicada onde ela ainda não chegava: ali o repasse se
   * reconhecia pelo TIPO da mensagem; aqui, pela aritmética de `marcarLoteEncaminhado`.
   */
  if (msg?.encaminhado) return true;
  return LINK.test(String(msg?.texto || ''));
}

function semLinks(texto) {
  return String(texto || '')
    .replace(LINK, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * **Interrogação COLADA entre letras não é pergunta: é rabisco.**
 *
 * Print dele (24/09/2026): a contato clicou no anúncio e escreveu *"Cla?niquê..graca.gonho.olho.
 * pranos"* — *"escreveu algo totalmente sem contexto e ininteligível"*. Medido: `perguntaPendente`
 * e `conversaTemPerguntaAberta` devolviam **pergunta**, pelo "?" no meio de `Cla?niquê`.
 *
 * **Isso desligava o conserto da véspera.** A abstenção da IA (v3.110, *"não há o que responder →
 * mensagem do momento"*) tem UMA guarda mecânica, e é justamente `perguntaPendente`: com ela
 * verdadeira, a abstenção é ignorada e o rascunho vai para o campo. Ou seja, o rabisco fazia a
 * regra dele não valer no caso que ele criou a regra para resolver.
 *
 * **É a terceira vez que um "?" que ninguém digitou como pergunta custa uma print** — as duas
 * anteriores foram a query string do link (`?igsh=`, `?v=`, 05/09), consertada com `semLinks`.
 * O invariante é o mesmo: **ninguém escreve uma pergunta com letra colada dos dois lados do "?"**.
 *
 * **Vira ESPAÇO e não some** — a lição de 01/09: pontuação que some COLA as palavras e destrói a
 * fronteira que os padrões usam.
 *
 * **Só o "?" entre letras, e só com MINÚSCULA depois.** `"Qual o partido?"` (fim),
 * `"Tudo bem? Obrigada"` (espaço depois) e `"E aí?!"` continuam perguntas — e a maiúscula é a
 * peça que a medição obrigou: **`"O senhor e senador?Obrigada"` é pergunta de verdade com o
 * espaço comido**, e é uma das formas mais comuns desta base (a Juscelia, 10/09). Maiúscula depois
 * do "?" é frase nova; minúscula colada é rabisco.
 *
 * O falso negativo que sobra é a pergunta emendada em minúscula (*"qual o partido?nao sei se
 * voce viu"*), e ele custa pouco: o texto continua sendo fala dela, e `falouAlgoProprio` o leva
 * para a tecla 6 do mesmo jeito.
 */
const INTERROGACAO_COLADA = /(?<=[\p{L}\p{N}])\?(?=[\p{Ll}\p{N}])/gu;
export function semInterrogacaoColada(texto) {
  return semEnfaseDeCumprimento(String(texto || '').replace(INTERROGACAO_COLADA, ' '));
}

/**
 * **"!??" no fim de um bom-dia é ênfase, não pergunta** (o Lauro, 30/11/2026: *"Bom dia e ótima
 * semana de muito Aché....!??"* virou pergunta pendente; a IA disse que não havia o que responder,
 * o painel manteve o rascunho por causa do "?" e saiu só "Bom dia!"). Vale só quando a mensagem
 * ABRE com bom dia / boa tarde / boa noite e não tem palavra de pergunta antes do "!?" — *"Bom dia,
 * vai ter evento amanhã!?"* e *"Bom dia, tudo bem!?"* continuam perguntas.
 */
const PALAVRA_DE_PERGUNTA = /\b(?:qu[eê]|qual|quais|quem|quando|onde|aonde|como|quanto|quanta|quantos|quantas|cad[eê]|porque|por\s?qu[eê]|pq|ser[aá]|tem|t[eê]m|vai|vao|vão|pode|posso|podem|tudo\s+(?:bem|bom|certo)|t[aá]\s+bem|e\s+a[ií])\b/i;
function semEnfaseDeCumprimento(texto) {
  const t = String(texto || '');
  if (!/!\s*\?/.test(t) || !/^\s*(?:ol[áa][\s!,.]*)?(?:bom\s*dia|boa\s*(?:tarde|noite|madrugada))\b/i.test(t)) return t;
  const antes = t.slice(0, t.search(/!\s*\?/));
  if (PALAVRA_DE_PERGUNTA.test(antes)) return t;
  return t.replace(/!\s*\?[?!]*/g, '!');
}

/**
 * Só emoji (e o modificador de tom de pele / seletor de variação que costuma vir junto).
 *
 * São DUAS: a com `g` serve para apagar, a sem `g` para testar. `RegExp` com `g` guarda o
 * `lastIndex` entre chamadas, então `test()` na mesma instância global devolve resultado
 * diferente na segunda vez com o mesmo texto — bug que só aparece no segundo contato da rodada.
 */
const EMOJI_TODOS = /[\p{Emoji_Presentation}\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\u{FE0F}\u{200D}]/gu;
const TEM_EMOJI = /[\p{Emoji_Presentation}\p{Extended_Pictographic}]/u;

/**
 * O que sobra depois de tirar saudação, link, pontuação, emoji e o vocabulário de cortesia.
 * Não sobrou nada? Então a mensagem era só cortesia.
 *
 * **ESTE ARQUIVO TEM DUAS LISTAS DE PALAVRA-SEM-CONTEÚDO, E ELAS DISCORDAVAM** — print dele
 * (15/10/2026). Ela escreveu *"Tudo certo obrigado"* e recebeu `agradecer-info`; ele apagou:
 * *"terceira vez seguida que manda a mensagem rápida"*.
 *
 * **Medido: `ehDespedida` VIA o "obrigado"** — o que falhou foi esta peneira. Tirada a despedida,
 * sobrava *"tudo certo"*, e `certo` contava como conteúdo. *"Tudo **bem** obrigado"* fechava e
 * *"Tudo **certo** obrigado"* não: a diferença era uma palavra.
 *
 * **E essa palavra já estava registrada como vazia três mil linhas abaixo**, em
 * `PALAVRAS_SEM_CONTEUDO` (a lista de `falouAlgoProprio`), junto de `ok`, `beleza`, `blz`, `sim`,
 * `claro`, `ta`, `bom`, `boa`, `grato` e `grata`. Duas listas respondendo à mesma pergunta —
 * *"esta palavra carrega assunto?"* — e divergindo, que é o defeito registrado quatro vezes neste
 * projeto. As que faltavam entraram aqui.
 *
 * **Não foram FUNDIDAS numa só de propósito:** esta roda no texto CRU (com acento, e por isso o
 * padrão tem `abenç?oe` e `ótim[oa]`) e a outra roda no texto já sem acento, palavra a palavra.
 * Fundir exige normalizar antes, e isso mexe em `soCortesia` e `ehSoReacao`, que são outras duas
 * decisões. O que vale é: **ao pôr palavra numa, procure a outra.**
 *
 * **Medido depois:** 13 de 14 formas de encerrar passaram a fechar e os 11 falsos positivos da
 * bateria continuam barrados (*"Obrigado, mas preciso do material"*, *"Valeu, me manda o link"*,
 * *"Tudo certo, quando é o evento?"*). No caso da print o desfecho vira **tecla 3 — conclui sem
 * enviar nada**, nos DOIS motores.
 */
function restoDaMensagem(texto) {
  return String(texto || '')
    .replace(LINK, ' ')
    .replace(SAUDACAO, ' ')
    .replace(
      /\b(a|as|o|os|que|para|pra|pro|todos|todas|voce|vocês|voces|amigos?|amigas?|amado|amada|deputado|mestre|chefe|guerreir[oa]|campe(ã|a)o|parceir[oa]|irm(ã|ao|a|as|aos)|meu|minha|nobre|querid[oa]|obrigad[oa]|abraç?o|abracos?|abraços?|tudo|bem|certo|ok|okay|beleza|blz|sim|claro|ta|bom|boa|isso|grato|grata|tenha[m]?|um|uma|otim[oa]|ótim[oa]|excelente|feliz|semana|final|fds|deus|abenç?oe|abencoe)\b/gi,
      ' '
    )
    .replace(/[\p{P}\p{S}\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Uma mensagem sozinha é cortesia? */
function mensagemDeCortesia(msg) {
  const tipo = String(msg?.tipo || 'TEXT').toUpperCase();
  const texto = String(msg?.texto || '');

  // Figura sem legenda é o caso que sumia da conta.
  if (TIPOS_COMPARTILHADOS.has(tipo) && !texto.trim()) return true;
  if (TIPOS_COMPARTILHADOS.has(tipo)) return !restoDaMensagem(texto);

  if (!texto.trim()) return false;
  if (!SAUDACAO.test(texto) && !LINK.test(texto)) return false;

  // "bom dia, preciso falar com o deputado" tem substância: não é cortesia.
  return !restoDaMensagem(texto);
}

/**
 * A mensagem é só uma REAÇÃO — figura, figurinha, emoji solto ou link?
 *
 * Diferente de `soCortesia`, que olha a janela inteira e exige cumprimento/link/figura em todas:
 * aqui a pergunta é sobre UMA mensagem, e "bom dia" **escrito** não conta. O caso é a pessoa que
 * manda um 👍, uma figurinha ou um link e fica esperando — não há o que responder ao conteúdo,
 * mas ignorar também não serve.
 *
 * @param {{texto?:string, tipo?:string}} msg
 * @returns {boolean}
 */
export function ehSoReacao(msg) {
  const tipo = String(msg?.tipo || 'TEXT').toUpperCase();
  const texto = String(msg?.texto || '');

  if (TIPOS_COMPARTILHADOS.has(tipo)) return !texto.trim() || !restoDaMensagem(texto);
  if (!texto.trim()) return false;

  // Link e nada mais.
  if (LINK.test(texto) && !texto.replace(LINK, ' ').replace(/\s+/g, ' ').trim()) return true;

  // Emoji, pontuação e espaço — e nada além disso: o "👍" e o "🙏🙏🙏".
  const semEmoji = texto
    .replace(EMOJI_TODOS, '')
    .replace(/[\p{P}\p{S}\s]/gu, '')
    .trim();

  // Só conta se REALMENTE havia emoji: "..." ou "!!!" sozinho é outra coisa, e não merece a
  // mensagem do momento.
  return !semEmoji && TEM_EMOJI.test(texto);
}

/**
 * Como a pessoa fecha a conversa por aqui.
 *
 * Vocabulário do lugar, não de manual: *"é nós"*, *"abraço"*, *"valeu"*, *"amém"*. É despedida de
 * apoiador, e a resposta certa a ela é fechar o atendimento — não mandar mais uma mensagem.
 *
 * **Só "tamo junto", "tmj" e "estamos juntos" saíram daqui em 31/08** — estavam também em
 * `EXPRESSOES_DE_APOIO`, e como esta regra vem antes, o apoio nunca era alcançado. Print do
 * Izaak: última mensagem *"Tamojuntos"*, e a caixa sugeriu concluir. *"nesse caso vou usar a
 * mensagem 8, a última mensagem foi tamojuntos, seria estamos juntos"*.
 *
 * A linha: **fecho é fecho; solidariedade é apoio.** "Valeu, abraço" encerra a conversa;
 * "tamo junto" afirma que a pessoa está com ele, e isso pede reconhecimento.
 *
 * `sucesso`, `boa sorte` e a bênção **ficaram aqui**: ele não pediu para mexer nelas, e
 * "Que Deus abençoe" sozinho é fecho. Mexer no que não foi apontado é como se perde o que já
 * estava certo.
 */
/**
 * `(^|[^\p{L}])` em vez de `\b`, e em vez de `(^|\s)`.
 *
 * **Duas armadilhas, uma em cima da outra:**
 *
 * 1. `\b` é fronteira de `\w`, e `é` não é `\w`: `/\bé nós/` **nunca** casa no começo da
 *    string. Foi assim que "É nós." — a frase exata da print dele — passou batido.
 * 2. `(^|\s)`, que foi o conserto da primeira, **não casa depois de pontuação**. Print da
 *    Gessi (31/08): *"Itaqui Rs...sempre com vocês capitão"* — o "sempre" vem depois de três
 *    pontos, sem espaço, e nenhum padrão pegava. No WhatsApp se escreve assim o tempo todo.
 *
 * `[^\p{L}]` é "qualquer coisa que não seja letra": espaço, ponto, vírgula, emoji, quebra de
 * linha. Exige a flag `u`. Não casa dentro de palavra ("desempre" continua fora), que é o
 * ponto de ter uma fronteira.
 */
const DESPEDIDA =
  /(^|[^\p{L}])(e|é)\s*n(ó|o)(s|is)\b|\b(forte\s*)?abra(ç|c)o(s)?\b|\bvaleu\b|\bvlw\b|\bobrigad[oa]\b|\bbrigad[oa]\b|(^|[^\p{L}])am(é|e)m\b|\bboa\s*sorte\b|\bdeus\s*(te\s*)?aben(ç|c)oe\b|\bfica\s*com\s*deus\b|\bsucesso\b/iu;

/**
 * A mensagem é SÓ uma despedida?
 *
 * Pedido dele (31/08), com a print de quem escreveu apenas *"É nós."* e recebeu a sugestão de
 * mandar o modelo: *"a pessoa só fechou a conversa… eu concluo a conversa"*.
 *
 * **Exige que não sobre nada além da despedida.** *"Valeu, me manda o material"* tem pedido
 * dentro, e concluir ali seria fechar a porta na cara de quem pediu algo. É a mesma disciplina
 * do resto deste arquivo: sobrando substância, a resposta é `false`.
 *
 * @param {{texto?:string, tipo?:string}} msg
 * @returns {boolean}
 */
export function ehDespedida(msg) {
  const texto = String(msg?.texto || '');
  if (!texto.trim()) return false;

  /**
   * A despedida AMARGA fecha a conversa igual — ver `DESPEDIDA_AMARGA`. Vale sem a conferência do
   * "sobrou conteúdo": *"Então deixa muito obrigada por nada"* tem o "então deixa" antes, e exigir
   * que nada sobre faria a frase inteira deixar de contar justamente por ser uma frase.
   */
  if (DESPEDIDA_AMARGA.test(texto)) return true;

  if (!DESPEDIDA.test(texto)) return false;

  // Tira a despedida (todas as ocorrências) e vê o que sobrou de conteúdo.
  const resto = restoDaMensagem(texto.replace(new RegExp(DESPEDIDA.source, 'gi'), ' '));
  return !resto;
}

/** A última mensagem do contato é só uma despedida? */
export function ultimaEhDespedida(entrantes) {
  const lista = Array.isArray(entrantes) ? entrantes : [];
  if (!lista.length) return false;
  return ehDespedida(lista[lista.length - 1]);
}

/**
 * Tipos que sempre pedem você em pessoa: não dá para responder sem abrir.
 *
 * **`VIDEO` saiu daqui em 31/08** e foi para `TIPOS_COMPARTILHADOS` — ver o comentário de lá.
 * O que sobrou é o que a pessoa produziu ou endereçou a ele: a voz dela, um arquivo que ela
 * anexou, um contato que ela passou, o lugar onde ela está.
 */
const TIPOS_QUE_PEDEM_VOCE = new Set(['AUDIO', 'DOCUMENT', 'CONTACT', 'LOCATION']);

/** Como cada um desses tipos se chama na frase que aparece na caixa. */
const NOME_DO_TIPO = {
  AUDIO: 'um áudio',
  DOCUMENT: 'um arquivo',
  CONTACT: 'um contato',
  LOCATION: 'uma localização',
};

/**
 * A partir de quantos caracteres uma mensagem deixa de caber numa resposta pronta.
 *
 * 400 e não 200: mensagem de apoiador animado passa fácil de 200 e ainda é o caso normal da
 * rodada. A transcrição de um áudio de 1 minuto passa de 600 — é essa a fronteira que interessa.
 */
const TEXTO_LONGO = 400;

/**
 * **A RAJADA pede gente por outro caminho: várias mensagens próprias, sem ninguém responder.**
 *
 * Print dele (03/09/2026, Porto Alegre): o contato escreveu *"Vocês viram a propaganda denegrindo
 * o Flávio Bolsonaro nos canais Globo / RBS e Band do RS?"*, *"Simplesmente horrível! Insinuando
 * q. ele é bandido"*, *"Já tomaram providências?"*, *"??"* e *"Agora com o Vorcaro X careca…msg
 * reveladoras."* — e recebeu **o modelo, com o atendimento concluído**. Ele: *"mandou modelo e
 * concluiu; quando tiver mensagens assim, ao menos tem que deixar aberta a conversa"*.
 *
 * Pelo caminho antigo nada pegava: a rajada tem ~230 caracteres (longe dos 400), não é reação, não
 * é despedida, e as perguntas dela não estão nas listas de `conversaTemPerguntaAberta` — ninguém
 * cadastra "já tomaram providências". Mesma coisa na anotação do jairoc (~255).
 *
 * **O número de mensagens é o sinal que faltava.** Quem escreve quatro vezes seguidas sem
 * resposta está conversando, não reagindo — e o tamanho de cada uma não muda isso. Os dois cortes
 * abaixo são calibrados nesses dois casos reais, e é bom saber que são: mexer neles muda quanta
 * gente sai da automação.
 */
const RAJADA_LONGA = 250;

/**
 * **Áudio transcrito é conversa mais cedo que texto escrito.**
 *
 * Anotação da Maria Genoli (03/09/2026): ela mandou um áudio de sete minutos explicando por que
 * não consegue ir ao evento — doente, com falta de ar, pedindo desculpas — e a rodada ofereceu a
 * **resposta pronta do anúncio**. Ele: *"mandou 7min de áudio que foi transcrito; a IA assume e
 * responde, ou eu"*.
 *
 * A transcrição tem ~300 caracteres, e o corte de texto longo é 400. Mas quem grava sete minutos
 * está conversando de um jeito que nenhuma resposta pronta cobre — e a transcrição é um resumo do
 * que foi dito, não a fala inteira. Por isso o corte é mais baixo quando veio de áudio.
 */
const TEXTO_FALADO = 150;
const RAJADA_MUITAS = 3;

/**
 * Mensagem com substância PRÓPRIA — nem cortesia, nem reação, nem "??" solto.
 *
 * **O texto do ANÚNCIO não conta**, e essa é a metade que evita o falso positivo mais caro: quem
 * clica em três anúncios manda três mensagens compridas que ela não escreveu (*"Olá! Eu apoio as
 * Escolas Cívico-Militares 🤝"*), e sem isto a rodada mandaria a Eroni para atendimento manual em
 * vez de entregar o modelo que ela pediu. É o mesmo critério de `soExpressaApoio`, e pela mesma
 * razão — medido nos dois casos.
 */
function temSubstancia(msg, padroesDeAnuncio) {
  if (mensagemDeCortesia(msg) || ehSoReacao(msg)) return false;
  if (ehMensagemDeAnuncio(msg, padroesDeAnuncio)) return false;
  return semLinks(msg?.texto).length >= 20;
}

/**
 * Esta mensagem pede uma resposta ESCRITA POR VOCÊ?
 *
 * Áudio, vídeo e documento entram sempre: não dá para responder sem abrir. Texto entra por
 * tamanho — quem escreveu (ou falou) três parágrafos contando da família e da igreja não recebe
 * modelo aprovado sem que isso pareça deboche.
 *
 * A transcrição do áudio, quando a plataforma a devolve no texto da mensagem, cai no mesmo laço
 * pelo tamanho. Quando não devolve, o tipo já resolve.
 *
 * @param {{texto?:string, tipo?:string}} msg
 * @returns {{motivo:string}|null}
 */
export function pedeRespostaPessoal(msg) {
  const tipo = String(msg?.tipo || 'TEXT').toUpperCase();
  const texto = String(msg?.texto || '');

  /**
   * **Áudio TRANSCRITO já é legível, e dizer o contrário é mentir na tela.**
   *
   * O motivo "só dá para responder depois de abrir" nasceu quando áudio chegava vazio. Hoje a
   * plataforma manda a transcrição na própria mensagem (`transcrito: true`), o painel a exibe, e
   * o parser a lê — então a caixa aparecia com a transcrição inteira do lado e ainda afirmando
   * que era preciso abrir para saber o conteúdo (print de 01/09/2026).
   *
   * Transcrição existindo, o áudio segue pelo mesmo caminho de um texto: se for longo, é conversa
   * e continua pedindo você; se for curto, as outras regras decidem. O que muda é que a decisão
   * passa a considerar o CONTEÚDO em vez de parar no formato.
   */
  const temTranscricao = !!msg?.transcrito && !!texto.trim();

  /**
   * **Não há o que abrir quando foi a PLATAFORMA que avisou que não deu.**
   *
   * Anotação do Clovis (07/09/2026, v2.93): a conversa inteira era
   * *"*Atenção:* o tipo da mensagem enviada pelo contato não é suportado."*, e a caixa recomendou a
   * tecla 6 dizendo *"mandou um áudio — só dá para responder depois de abrir"*. Ele: *"mandar
   * mensagem do momento"*.
   *
   * O ruído da plataforma **já era** reconhecido — `prepararEntrantes` esvazia o texto e marca
   * `sistema: true` (o conserto do Carlos e da Vera, 02/09). O que faltava era esta metade: a
   * mensagem continua carregando o `tipo`, e o teste de formato disparava por ele.
   *
   * **E o motivo alegado era falso na tela**, que é a mesma razão do conserto do áudio transcrito
   * três parágrafos acima: não existe áudio para abrir — a plataforma disse que **não conseguiu
   * entregar** a mensagem. Medido no fluxo padrão: com este sinal falso, o caso desce para
   * `contexto-de-outro-dia` e recebe a **tecla 5**, que é o que ele pediu.
   *
   * `sistema` não some do resto: a mensagem continua na lista com o tipo dela, e quem quiser
   * saber que houve algo ali continua vendo — o que ela não é é um arquivo esperando alguém abrir.
   */
  if (msg?.sistema) return null;

  if (TIPOS_QUE_PEDEM_VOCE.has(tipo) && !temTranscricao) {
    const comoChama = NOME_DO_TIPO[tipo] || 'um arquivo';
    return { motivo: `mandou ${comoChama} — só dá para responder depois de abrir` };
  }
  // O corte é mais baixo para o que foi FALADO — ver `TEXTO_FALADO`.
  if (cortesiaParaRascunho([msg], null)) return null;
  if (texto.trim().length >= (temTranscricao ? TEXTO_FALADO : TEXTO_LONGO)) {
    // "Falou" quando veio de áudio: o motivo aparece na tela, e dizer que a pessoa "escreveu"
    // 700 caracteres que ela falou faz quem lê procurar uma mensagem de texto que não existe.
    const verbo = temTranscricao ? 'falou' : 'escreveu';
    return { motivo: `${verbo} ${texto.trim().length} caracteres — é conversa, não é caso de modelo` };
  }
  return null;
}

/**
 * Quanto tempo entre duas mensagens ainda é a MESMA rajada.
 *
 * Rajada é a pessoa digitando de uma vez — o caso que criou isto foram três mensagens em dois
 * minutos. Meia hora é folga larga para quem escreve devagar, e ainda separa isso de quem manda
 * uma coisa hoje e outra amanhã.
 */
const INTERVALO_DA_RAJADA_MS = 30 * 60 * 1000;

/**
 * A última rajada do contato: mensagens seguidas, próximas no tempo, sem resposta nossa depois.
 *
 * **Duas paradas, e a segunda foi aprendida caro** (31/08, print do Odone):
 *
 *  1. **a nossa última mensagem** — o que veio antes dela já foi respondido;
 *  2. **um buraco de mais de 30 minutos** entre duas mensagens dela.
 *
 * Sem a segunda, quem nunca foi respondido tinha como "rajada" o histórico INTEIRO. O Odone
 * compartilha vídeo o dia todo: 76 mensagens ao longo de semanas, 3.254 caracteres somados — e
 * a caixa anunciou *"escreveu 76 mensagens somando 3254 caracteres — é conversa"*. Não era
 * conversa: era **43 caracteres por mensagem**, links e repasses, acumulados porque ninguém
 * respondeu.
 *
 * O erro foi de definição, não de número: eu tratei "tudo que não respondemos" como se fosse
 * "tudo que ela escreveu de uma vez". São coisas diferentes, e a diferença é o relógio.
 *
 * Mensagem sem `at` não quebra a corrente: sem horário não dá para afirmar que houve buraco, e
 * o lado seguro de errar aqui é manter na rajada (ver `conversaPedeRespostaPessoal`).
 */
/**
 * **A última coisa que ela escreveu é de um dia anterior?**
 *
 * Critério dele (03/09/2026), decidindo o que fazer com quem volta só dizendo que apoia: *"a
 * questão é o contexto, a mensagem tem quanto tempo que mandou dando apoio; se foi no dia
 * anterior, é mensagem do momento; se foi recente, mensagem de apoio"*.
 *
 * O corte é o **dia local**, e não um número de horas, porque foi assim que ele descreveu (*"já é
 * outro dia"*, anotação do Tere e Gilmar) e porque é o que ele enxerga na tela da conversa: a
 * plataforma separa as mensagens por data. Horas contadas dariam resultados diferentes dos que ele
 * lê ali — 23h e 1h da manhã são "ontem e hoje" para quem olha, e três horas para quem conta.
 *
 * Mensagem sem `at` não decide nada: devolve `false`, que é o lado que **não** manda material.
 */
/**
 * **Faz mais de X horas que ela escreveu — o contexto passou.** Pedido dele (14/10/2026):
 * *"estou respondendo mensagens de 12 dias atrás, preciso que mande só mensagem do momento; bote um
 * limite de 48 horas para seguir o fluxo normalmente, senão mandar mensagem do momento"*.
 *
 * **É o mesmo conceito de `deOutroDia`, com outra régua, e a régua é dele.** Em 04/09 ele definiu o
 * corte como o **DIA LOCAL** — *"se foi no dia anterior, é mensagem do momento"* —, e a razão
 * escrita era que é o que ele LÊ: a plataforma separa a conversa por data. Em HORAS a conta é
 * outra: 23h de ontem contra 1h de hoje são "ontem e hoje" para quem olha e **duas horas** para
 * quem conta. As duas coisas são verdade, e **ele escolheu horas** — então a régua mudou e o motivo
 * de a antiga existir fica escrito aqui, não apagado.
 *
 * **O limite é DELE e vive na Config** (`auto.horasContextoPerdido`, nasce em 48): número que ele
 * ditou num dia não pode virar constante no código, senão volta como trava que ele não alcança —
 * foi o que custou o teto de 45 por número em 02/10.
 *
 * **Sem horário não é "passou".** Mensagem sem `at` devolve `false`: inventar que o contexto
 * esfriou mandaria a mensagem do momento por cima de uma conversa de agora.
 */
export function contextoPerdido(entrantes, horas, agora = new Date()) {
  const limite = Number(horas);
  if (!Number.isFinite(limite) || limite <= 0) return false;

  const lista = Array.isArray(entrantes) ? entrantes : [];
  for (let i = lista.length - 1; i >= 0; i -= 1) {
    const t = lista[i]?.at ? new Date(lista[i].at) : null;
    if (t && !Number.isNaN(t.getTime())) {
      return (new Date(agora).getTime() - t.getTime()) / 3600000 > limite;
    }
  }
  return false;
}

export function deOutroDia(entrantes, agora = new Date()) {
  const lista = Array.isArray(entrantes) ? entrantes : [];
  for (let i = lista.length - 1; i >= 0; i -= 1) {
    const t = lista[i]?.at ? new Date(lista[i].at) : null;
    if (t && !Number.isNaN(t.getTime())) return t.toDateString() !== new Date(agora).toDateString();
  }
  return false;
}

/**
 * **Tudo o que ela escreveu desde a NOSSA última mensagem** — sem o corte de tempo da rajada.
 *
 * É a metade de `rajadaFinal` que responde *"o que ainda não respondemos?"*. A outra metade dela —
 * o buraco de 30 minutos — responde *"o que ela digitou de uma vez?"*, e as duas perguntas são
 * diferentes: uma mensagem de 40 minutos atrás continua pendente, mesmo não sendo da mesma rajada.
 *
 * Use esta quando o sinal for um ESTADO que fica esperando (confirmou presença, pediu material) e
 * `rajadaFinal` quando for uma FALA do momento (só cumprimentou, mandou só uma reação).
 */
export function desdeNossaUltima(entrantes, nossaUltimaAt) {
  const lista = Array.isArray(entrantes) ? entrantes : [];
  if (!lista.length) return [];
  const corte = nossaUltimaAt ? new Date(nossaUltimaAt).getTime() : NaN;
  if (!Number.isFinite(corte)) return lista.slice();
  return lista.filter((m) => {
    const t = m?.at ? new Date(m.at).getTime() : NaN;
    // Mensagem sem horário fica: descartá-la esconderia fala que ninguém respondeu.
    return !Number.isFinite(t) || t > corte;
  });
}

/**
 * **Ela só AGRADECEU ou RETRIBUIU depois da nossa resposta — a conversa fechou** (31/10/2026).
 * Recebeu a mensagem do momento, respondeu "Boa tarde obrigado igualmente" e ficou em
 * "Aguardando atendente". Pedido dele: *"preciso que resolva caso já tenha sido respondido ou o
 * fluxo assumir que pode ser resolvido"*.
 *
 * `ehDespedida` e `soCortesia` deixavam "igualmente" e "gratidão" sobrando como conteúdo. Esta
 * conta é mais estreita:
 *
 *  - exige uma mensagem NOSSA antes (é resposta ao que mandamos, nunca a chegada — emoji na
 *    primeira visita continua com a mensagem do momento);
 *  - a primeira dela depois da nossa vem dentro de `janelaHoras` (passado disso, é conversa nova);
 *  - TODAS as mensagens dela desde a nossa são só cumprimento, agradecimento, retribuição, bênção,
 *    despedida, emoji, figura ou figurinha — sem "?", sem link, sem áudio/arquivo, e curtas.
 *    Sobrando qualquer palavra fora desse vocabulário, devolve `null`.
 *
 * Cumprimento sozinho ("Boa tarde") entra de propósito: é o que a lista chama de cumprimento
 * depois da nossa, e é o que permite "Boa tarde obrigado igualmente" não sobrar palavra.
 */
const FECHO_DE_CORTESIA = new RegExp(
  '(?<![\\p{L}\\p{N}])(?:' + [
    // "Bom diaaa": a letra esticada é carinho, não palavra nova (17/11/2026).
    String.raw`bo[am]\s*(dia+|tarde+|noite+|madrugada)s?`,
    /**
     * **RETRIBUIR O CARINHO TAMBÉM FECHA** (17/11/2026, pedido dele: *"eu mando o bom dia, a pessoa
     * responde bom dia de volta e a IA responde obrigado pelo carinho; se a pessoa só correspondeu o
     * bom dia e carinho de volta não tem necessidade de responder"*). Medido em 21 respostas comuns
     * ao nosso "bom dia": só 7 fechavam, e as outras 14 iam para o rascunho PAGO da IA, que
     * escrevia "obrigado pelo carinho" — a IA querendo a última palavra. O que sobrava em cada uma
     * era isto: carinho, saudade, bênção, ilumine, "uma ótima semana", "tenha um abençoado dia",
     * "querido", "tudo de bom", "sucesso", "sua semana", "toda sua equipe".
     * **As guardas não mudaram:** pergunta, pedido, link, mídia que pede você e texto acima de 160
     * caracteres continuam fora — a cortesia LONGA (com conteúdo) segue para o rascunho.
     */
    String.raw`carinhos?|saudades?|aten(ç|c)(ã|a)o|lembran(ç|c)a|mensagem`,
    String.raw`b(ê|e)n(ç|c)(ã|a)os?`,
    String.raw`(bom|boa|[óo]tim[oa]|feliz|aben(ç|c)oad[oa]|maravilhos[oa]|excelente|lind[oa]|santo|santa)\s+(s(á|a)bado|domingo|fim\s+de\s+semana|final\s+de\s+semana|fds|semana|dia|tarde|noite|feriado|descanso)`,
    String.raw`(tenha|tenham|tenhas|desejo)`,
    String.raw`(sua|seu|tua|teu|meu|minha|nossa|nosso|o|os|as|ao|aos|com|no|na|pelo|pela|toda|todo|te|ti)`,
    String.raw`(querid[oa]s?|amad[oa]s?|equipe|time|senhor|sucessos?|tudo\s+de\s+bom)`,
    String.raw`(semana|vida|caminhada|dias?|fam(í|i)lias?)`,
    /**
     * **O DIA DA SEMANA TAMBÉM** (17/11/2026, print dele no mesmo dia, depois da v3.312: *"Bom dia
     * Deus no comando boa terça feira pra você também querido obrigada pelo carinho"* recebeu o
     * rascunho "Eu que agradeço pelo carinho"). A lista só conhecia sábado e domingo — "boa terça",
     * "ótima quinta-feira" e "sexta abençoada" sobravam como conteúdo. Sozinhos, sem o adjetivo,
     * de propósito: "na quinta tem reunião?" continua aberta pelo "?" e pelo que sobra.
     */
    String.raw`(segunda|ter(ç|c)a|quarta|quinta|sexta)(\s*-?\s*feiras?)?|s(á|a)bado|domingo|feriado`,
    String.raw`bo[am]s?|aben(ç|c)oad[oa]s?|iluminad[oa]s?|maravilhos[oa]s?|feliz(es)?|[óo]tim[oa]s?|lind[oa]s?`,
    String.raw`(muito\s+)?(obrigad[oa]s?|obg|brigad[oa]|grat[oa]s?|gratid(ã|a)o|agrade(ç|c)o|agradecid[oa])`,
    String.raw`(igualmente|idem|tamb(é|e)m|tb|tbm)`,
    String.raw`(pra|para|p\/|a|pro)\s+(voc(ê|e)|vc|o\s+senhor|senhor|tu|ti)`,
    String.raw`(voc(ê|e)|vc|o\s+senhor)`,
    String.raw`am(é|e)m`,
    String.raw`(que\s+)?deus\s+(te\s+|lhe\s+|o\s+|nos\s+)?(aben(ç|c)o(e|a)|proteja|guarde|ilumine|ilumina|abencoe|acompanhe|fortale(ç|c)a|conceda|derrame)`,
    String.raw`(fica|fique)\s+com\s+deus`,
    String.raw`deus\s+(no\s+comando|(é|e)\s+fiel)`,
    String.raw`(valeu|vlw|tmj|tamo\s+junto|tamos\s+juntos|estamos\s+juntos|(é|e)\s+n(ó|o)is|(é|e)\s+n(ó|o)s)`,
    String.raw`(abra(ç|c)os?|beijos?|bjs?|bj(o|ão)s?)`,
    String.raw`(ok|okay|blz|beleza|show|top|perfeito|certo|combinado|entendi|t(á|a)\s+bom|tudo\s+bem|tudo\s+certo)`,
    String.raw`(bom|[óo]timo|feliz|abençoado|abencoado)\s+(s(á|a)bado|domingo|fim\s+de\s+semana|final\s+de\s+semana|fds|semana|dia|feriado)`,
    // "Meu dep. Martin" (21/11/2026, a Isabel): o tratamento abreviado e o nome com "n" também.
    String.raw`(capit(ã|a)o|cap|martim|martin|deputad[oa]|dep|amigo|amiga|irm(ã|ao))`,
    String.raw`((a\s+)?(sua|tua)\s+fam(í|i)lia|voc(ê|e)s|vcs)`,
    String.raw`(e|pra|para|de|da|do|um|uma|muito|mt|mto|sempre|tudo|a\s+todos|todos|todas|s(ó|o))`,
  ].join('|') + ')(?![\\p{L}\\p{N}])',
  'giu'
);
const PEDIDO_NO_FECHO = /\?|(?<![\p{L}\p{N}])(quero|queria|preciso|precisava|pode|podem|poderia|gostaria|me\s+(manda|envia|passa|liga)|como\s+fa(ç|c)o|quando|onde|qual|quanto)(?![\p{L}\p{N}])/iu;

function mensagemDeFecho(msg) {
  if (msg?.sistema) return true;
  const tipo = String(msg?.tipo || 'TEXT').toUpperCase();
  const texto = String(msg?.texto || '');
  if (TIPOS_QUE_PEDEM_VOCE.has(tipo)) return false;
  if (LINK.test(texto)) return false;
  if (TIPOS_COMPARTILHADOS.has(tipo) && !texto.trim()) return true;
  if (!texto.trim()) return false;
  if (texto.length > 160) return false;
  if (PEDIDO_NO_FECHO.test(texto)) return false;
  const resto = texto
    .replace(FECHO_DE_CORTESIA, ' ')
    .replace(/[\p{P}\p{S}\p{Emoji_Presentation}\p{Extended_Pictographic}\u200d\ufe0f\d]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return !resto;
}

/**
 * **EMOJI DE SOFRIMENTO NÃO É CORTESIA, E MUITO MENOS MOTIVO PARA PEDIR CADASTRO** (05/11/2026,
 * print da Rosicler: ela respondeu 😢 à nossa mensagem e a rodada ofereceu a tecla 4 — *"me diga
 * seu Nome, Cidade"*).
 *
 * Medido antes de mexer: `ehSoReacao` e `cortesiaDeFechamento` davam os dois VERDADEIROS para o
 * 😢 — ou seja, o projeto o tratava como quem *"só agradeceu ou retribuiu o cumprimento"* (a
 * regra de 31/10). **Não é a mesma coisa:** o 👍 e o 🙏 fecham a conversa, e o 😢 a abre.
 *
 * A lista é **curta e só do que não tem leitura dupla**. Fora dela de propósito: 😅 e 😭 de riso,
 * ❤️, e o 😔 em *"que pena, não vou poder ir"*, que é recusa de presença e tem caminho próprio.
 */
const EMOJI_DE_SOFRIMENTO =
  /[\u{1F622}\u{1F62D}\u{1F61E}\u{1F614}\u{1F628}\u{1F630}\u{1F97A}\u{1F915}\u{1F494}]/u;

/**
 * A fala dela desde a nossa última mensagem é **só reação, e ela carrega sofrimento**.
 *
 * Duas coisas e não uma: o emoji sozinho não diz nada sobre o que fazer (`ehSoReacao` já responde
 * isso), e emoji de sofrimento no MEIO de um texto é o texto que decide — ali quem atende é
 * `desabafoPessoal`.
 */
export function reacaoDeTristeza(entrantes, nossaUltimaAt) {
  const dela = desdeNossaUltima(entrantes, nossaUltimaAt).filter((m) => !m?.sistema);
  if (!dela.length) return null;
  if (!dela.every((m) => ehSoReacao(m))) return null;
  if (!dela.some((m) => EMOJI_DE_SOFRIMENTO.test(String(m?.texto || '')))) return null;
  return { motivo: 'ela respondeu com um emoji de tristeza — isso pede acolhimento, não formulário' };
}

/**
 * **AGRADECIMENTO E ELOGIO: a IA se abstinha e saía a MENSAGEM DO MOMENTO** (05/11/2026, três
 * prints). *"Muito obrigada por zelar pela nossa segurança!"* e *"Parabéns Capitão Martim! O
 * Zucco está escolhendo ótimos auxiliares!"* caíam na tecla 6, a IA respondia *"não há o que
 * responder"*, e o desfecho de 24/09 mandava o texto do dia em cima de um elogio.
 *
 * **Medido: dos doze detectores, só `falouAlgoProprio` casava** — nenhum sabia que aquilo era
 * agradecimento. `soExpressaApoio` não serve e não foi alargado: *"parabéns"* é voto de boa
 * vontade e só conta como a mensagem inteira (a medição de 06/09, 15 falsos em 19).
 *
 * **A ASSIMETRIA é o que permite um detector simples, e ela é a razão do desenho:** este sinal
 * NUNCA envia e NUNCA conclui. Ele só (1) impede a abstenção de virar a mensagem do momento e
 * (2) diz à IA para escrever um obrigado curto. Falso positivo custa ele ler o caso; falso
 * negativo devolve o comportamento de hoje.
 *
 * As guardas: nada de pergunta (quem pergunta é respondido), nada de pedido, e nada que já tenha
 * caminho próprio — desabafo, denúncia e hostilidade. **O tamanho NÃO é guarda** (ver o corpo da
 * função): felicitação é longa, e foi o teto de 200 que deixou a print de 05/11 passar batido.
 */
const AGRADECE_OU_ELOGIA = [
  /(^|[^\p{L}])(muito\s+)?(obrigad[oa]|brigad[oa]|agradec\p{L}*|gratid[ãa]o|grat[oa])([^\p{L}]|$)/iu,
  /(^|[^\p{L}])(parab[ée]ns|felicitac\p{L}*|felicito)([^\p{L}]|$)/iu,
  /(^|[^\p{L}])(excelente|[óo]tim[oa]|maravilhos[oa]|orgulho|admir\p{L}*)([^\p{L}]|$)/iu,
  /(^|[^\p{L}])(bom|[óo]tim[oa]|excelente)\s+trabalho([^\p{L}]|$)/iu,
  /(^|[^\p{L}])continu\p{L}*\s+assim([^\p{L}]|$)/iu,
];

/**
 * **VOTO DE BEM: desejar sucesso é carinho, e não havia detector nenhum para isso** (05/11/2026,
 * print do Maurício — 462 caracteres felicitando pela nova missão, e a rodada mandou para a mão
 * dele depois de a IA dizer que não havia o que responder).
 *
 * **Medido: a mensagem não casa NENHUMA das cinco formas acima** — ela nunca diz "obrigado" nem
 * "parabéns". Ela diz *"tenho plena confiança"*, *"sucesso nessa nova missão"*, *"um forte
 * abraço"*. Não é agradecimento nem elogio: é **voto de bem**, a classe que o anúncio da Defesa
 * Civil (29/10) passou a trazer todo dia.
 *
 * **Isto NÃO contradiz a medição de 06/09**, que tirou estas mesmas palavras de
 * `soExpressaApoio`: lá o desfecho é AGRADECER O APOIO E CONCLUIR — manda mensagem e fecha o
 * atendimento —, e 15 de 19 frases plausíveis desta base davam apoio sem ser apoio. **Aqui o
 * desfecho é outro**: este sinal nunca envia e nunca conclui (ver `soAgradeceOuElogia`). A mesma
 * palavra pode decidir aqui e não lá, porque o preço de errar é outro — e é por isso que a
 * assimetria está escrita antes da lista.
 */
const VOTOS_DE_BEM = [
  /(^|[^\p{L}])(muito\s+|todo\s+o\s+)?sucesso([^\p{L}]|$)/iu,
  /(^|[^\p{L}])(boa\s+sorte|felicidades|boa\s+(caminhada|jornada))([^\p{L}]|$)/iu,
  /(^|[^\p{L}])(torcendo|torcemos|tor[çc]o)([^\p{L}]|$)/iu,
  /(^|[^\p{L}])(plena\s+)?confian[çc]a\s+(de\s+que|em\s+(voc[êe]|ti|o\s+senhor|seu))/iu,
  /(^|[^\p{L}])(bem\s+)?merecid[oa]([^\p{L}]|$)/iu,
];

/**
 * **"não tive sucesso no INSS" é ÊXITO, não voto** — e é a forma mais comum de "sucesso" nesta
 * base. Sem esta guarda, quem conta que não conseguiu resolver recebia instrução de obrigado.
 * Medido: dois falsos positivos viraram zero.
 */
const SUCESSO_DE_EXITO =
  /(^|[^\p{L}])(n[ãa]o\s+(tive|teve|tivemos|tiveram|obtive|obteve|consegui)|sem|nenhum|pouco|algum)\s+(sucesso|[êe]xito)/iu;

/** Marcas de PEDIDO: havendo uma, não é só agradecimento — e o pedido vem primeiro. */
const PEDIDO_NO_AGRADECIMENTO =
  /(^|[^\p{L}])(preciso|precisava|quero|queria|gostaria|pode\s+me|podem\s+me|me\s+manda|me\s+mande|me\s+ajud\p{L}*|me\s+liga|cad[êe]|quando|como\s+fa[çc]o|onde)([^\p{L}]|$)/iu;

/**
 * **Ela contou um gesto de solidariedade: doou, ajudou, levou mantimentos** (a Suely, 23/11/2026):
 * *"Passamos nos BOMBEIROS de Santo Antônio da Patrulha e fizemos a nossa doação. É o mínimo, diante
 * de tanto prejuízo..."* — resposta à nossa mensagem sobre o temporal. A IA disse que não havia o que
 * responder e saiu a mensagem do momento por cima. Gesto contado pede obrigado, nunca o texto do dia.
 *
 * Primeira pessoa (fiz, fizemos, doei, levamos...) + o objeto do gesto (doação, mantimento, roupa,
 * água, bombeiros, abrigo, Defesa Civil). Nunca envia nem conclui: só impede a abstenção.
 */
const GESTO_SOLIDARIO = /(^|[^\p{L}])(fiz|fizemos|doei|doamos|ajudei|ajudamos|levei|levamos|mandei|mandamos|entreguei|entregamos|contribu[íi]|contribu[íi]mos|arrecadei|arrecadamos|passamos|passei)([^\p{L}]|$)[^.!?\n]{0,80}(doa[çc][ãa]o|doa[çc][õo]es|donativos?|mantimentos?|alimentos?|cestas?|roupas?|cobertores?|[áa]gua|bombeiros?|defesa\s+civil|abrigos?|desabrigad\p{L}*)/iu;

export function contouGestoSolidario(entrantes, nossaUltimaAt) {
  const dela = desdeNossaUltima(entrantes, nossaUltimaAt)
    .filter((m) => m?.de !== 'nos' && !m?.sistema && !m?.geradaPeloAnuncio && !ehRepasse(m));
  return dela.some((m) => GESTO_SOLIDARIO.test(String(m?.texto || ''))) || null;
}

export function soAgradeceOuElogia(entrantes, nossaUltimaAt) {
  /**
   * **O `de !== 'nos'` não é zelo: sem ele a nossa própria mensagem conta.** Peguei isto medindo —
   * chamada sem `nossaUltimaAt`, `desdeNossaUltima` devolve a lista inteira, e o *"Obrigado pelo
   * apoio!"* que NÓS mandamos ligava o detector. E chamada sem o corte é o caso real: o painel
   * chama `semInteresse(state.entrantes)` assim.
   */
  const dela = desdeNossaUltima(entrantes, nossaUltimaAt)
    .filter((m) => m?.de !== 'nos' && !m?.sistema && !m?.geradaPeloAnuncio);
  const comTexto = dela.filter((m) => String(m?.texto || '').trim());
  if (!comTexto.length) return null;

  /**
   * **O TETO DE 200 CARACTERES SAIU, e ele era a guarda errada** (05/11/2026). Felicitação é
   * LONGA — a do Maurício tem 462 —, e cortar por tamanho descartava exatamente a classe que o
   * anúncio da Defesa Civil trouxe. O que o teto protegia de verdade era o desabafo que abre
   * agradecendo (a Cris, 02/09, 437 caracteres), e isso tem detector próprio.
   *
   * **As três guardas que entraram no lugar dizem o que o tamanho só insinuava:** desabafo tem
   * caminho próprio (sempre há o que ouvir), denúncia e corrente se desconversam (23/09) e quem
   * veio hostilizar não recebe obrigado. Medido numa bateria de 17: 16 certas, e a que sobra —
   * elogio irônico — **já erra hoje**, antes desta mudança.
   */
  if (desabafoPessoal(entrantes, nossaUltimaAt)) return null;
  if (denunciaOuCorrente(entrantes, nossaUltimaAt)) return null;
  if (semInteresse(entrantes, nossaUltimaAt)) return null;

  let achou = false;
  for (const m of comTexto) {
    const t = String(m.texto || '');
    if (t.includes('?')) return null;
    if (PEDIDO_NO_AGRADECIMENTO.test(t)) return null;
    const votoDeBem = VOTOS_DE_BEM.some((re) => re.test(t)) && !SUCESSO_DE_EXITO.test(t);
    if (AGRADECE_OU_ELOGIA.some((re) => re.test(t)) || votoDeBem) achou = true;
  }
  if (!achou) return null;
  return {
    motivo: 'ela só mandou carinho (agradeceu, elogiou ou desejou bem) — isso pede um obrigado curto, nunca a mensagem do dia',
  };
}

export function cortesiaDeFechamento(entrantes, nossaUltimaAt, { janelaHoras = 48, agora = new Date() } = {}) {
  if (!nossaUltimaAt) return null;
  /**
   * **Fecho é do MESMO DIA** (19/11/2026, ele: *"estou tendo conversas encerradas de ontem que a
   * pessoa enviou link ou emoji por último; hoje é outro dia e era pra ser mensagem do momento"*).
   * A janela de horas media só da nossa fala à reação dela, e a rodada da manhã seguinte fechava
   * em silêncio quem reagiu ontem. Virou o dia, quem decide é o fluxo (a mensagem do momento).
   */
  if (new Date(nossaUltimaAt).toDateString() !== new Date(agora).toDateString()) return null;
  /**
   * **O fecho por cortesia NÃO fecha em cima de sofrimento** (05/11/2026) — ver
   * `reacaoDeTristeza`. Concluir em silêncio aqui é virar as costas para quem acabou de dizer,
   * do único jeito que deu, que não está bem.
   */
  if (reacaoDeTristeza(entrantes, nossaUltimaAt)) return null;
  const nossa = new Date(nossaUltimaAt).getTime();
  if (!Number.isFinite(nossa)) return null;
  const dela = desdeNossaUltima(entrantes, nossaUltimaAt).filter((m) => !m?.sistema);
  if (!dela.length) return null;
  const primeira = dela.find((m) => m?.at);
  if (!primeira) return null;
  const horas = (new Date(primeira.at).getTime() - nossa) / 3600000;
  const janela = Number(janelaHoras) > 0 ? Number(janelaHoras) : 48;
  if (!(horas >= 0) || horas > janela) return null;
  if (!dela.every(mensagemDeFecho)) return null;
  const temTexto = dela.some((m) => String(m?.texto || '').trim());
  return {
    motivo: temTexto
      ? 'ela só agradeceu ou retribuiu o cumprimento depois da nossa resposta'
      : 'ela só reagiu (emoji ou figura) depois da nossa resposta',
  };
}

export function rajadaFinal(entrantes, nossaUltimaAt) {
  const lista = Array.isArray(entrantes) ? entrantes : [];
  if (!lista.length) return [];

  const corte = nossaUltimaAt ? new Date(nossaUltimaAt).getTime() : NaN;
  const temCorte = Number.isFinite(corte);

  const quando = (m) => {
    const t = m?.at ? new Date(m.at).getTime() : NaN;
    return Number.isFinite(t) ? t : null;
  };

  const depois = [];
  let seguinte = null; // horário da mensagem à direita desta, para medir o buraco

  for (let i = lista.length - 1; i >= 0; i--) {
    const at = quando(lista[i]);

    // Já foi respondida: daqui para trás não interessa.
    if (temCorte && at !== null && at <= corte) break;

    // Buraco grande até a mensagem seguinte: a rajada começa depois dele.
    if (at !== null && seguinte !== null && seguinte - at > INTERVALO_DA_RAJADA_MS) break;

    depois.unshift(lista[i]);
    if (at !== null) seguinte = at;
  }
  return depois;
}

/**
 * A conversa pendente deste contato pede resposta escrita por você?
 *
 * **Olha a RAJADA, não só a última mensagem** — e essa é a correção de 31/08. Um apoiador
 * escreveu três mensagens em dois minutos (~450 caracteres somados) alertando que gente paga
 * podia estar se passando por apoiador. Cada mensagem sozinha ficava abaixo do limite, o
 * conjunto passava, e a rodada caiu na regra de baixo e sugeriu **mandar o modelo da campanha**
 * para quem tinha acabado de dizer aquilo.
 *
 * Quem escreve três vezes seguidas está conversando, não pedindo conteúdo. Que os parágrafos
 * venham numa mensagem ou em três é jeito de digitar, não intenção — e era só isso que
 * separava este caso do áudio de 1min13 que a regra já pegava.
 *
 * Tipo (áudio, vídeo, arquivo) continua valendo por mensagem: um áudio no meio da rajada pede
 * você mesmo que o resto seja curto.
 *
 * @param {Array<{texto?:string, tipo?:string, at?:string}>} entrantes
 * @param {string|null} nossaUltimaAt quando saiu a nossa última mensagem
 * @returns {{motivo:string}|null}
 */
export function conversaPedeRespostaPessoal(entrantes, nossaUltimaAt, padroesDeAnuncio = []) {
  const rajada = rajadaFinal(entrantes, nossaUltimaAt);
  if (!rajada.length) return null;
  if (cortesiaParaRascunho(entrantes, nossaUltimaAt)) return null;

  /**
   * Tipo vence tamanho: não dá para responder um áudio sem abrir, venha ele sozinho ou não.
   *
   * **A mensagem INTEIRA, e não só o tipo.** Este laço passava `{ tipo: msg?.tipo }`, jogando fora
   * o `texto` e o `transcrito` — e com isso anulava, aqui dentro, o conserto de 01/09/2026 que fez
   * áudio transcrito deixar de alegar que precisa ser aberto. Resultado: a caixa aparecia com a
   * transcrição inteira do lado e o motivo dizendo *"mandou um áudio — só dá para responder depois
   * de abrir"* (anotação da Eunice Peixoto, 02/09).
   *
   * A regra de 01/09 estava certa e testada; o defeito era esta chamada não deixá-la ver nada.
   */
  for (const msg of rajada) {
    const porTipo = pedeRespostaPessoal(msg);
    if (porTipo) return porTipo;
  }

  /**
   * **Desabafo pessoal pede gente (ou a IA), nunca resposta pronta nem formulário** (31/10/2026) —
   * ver `desabafoPessoal`. Vale mesmo curto: "minha irmã me bateu por causa de política" tem 50
   * caracteres e é o caso que mais pede uma resposta escrita para ela.
   */
  const desabafo = desabafoPessoal(entrantes, nossaUltimaAt);
  if (desabafo) return { motivo: `${desabafo.motivo} — responda com acolhimento` };

  const total = rajada.reduce((n, m) => n + semLinks(m?.texto).length, 0);
  const proprias = rajada.filter((m) => temSubstancia(m, padroesDeAnuncio));

  /**
   * **Várias mensagens próprias sem resposta = conversa**, mesmo que curtas — ver `RAJADA_MUITAS`.
   *
   * O corte de 400 caracteres continua valendo para UMA mensagem só: lá o tamanho é o único sinal.
   * Aqui, com duas ou mais, o tamanho que basta é menor, porque o fato de ela ter voltado a
   * escrever já diz que está esperando.
   */
  if (proprias.length >= RAJADA_MUITAS || (proprias.length >= 2 && total >= RAJADA_LONGA)) {
    const comAudio = rajada.some((m) => m?.transcrito);
    return {
      motivo:
        `escreveu ${proprias.length} mensagens próprias${comAudio ? ' (com áudio)' : ''} ` +
        `somando ${total} caracteres, sem resposta — é conversa, não é caso de modelo`,
    };
  }

  if (total >= TEXTO_LONGO) {
    // "escreveu" o que ela FALOU manda quem lê procurar uma mensagem de texto que não existe — a
    // mesma razão do `verbo` na função de uma mensagem só.
    const comAudio = rajada.some((m) => m?.transcrito);
    const verbo = comAudio ? 'mandou' : 'escreveu';
    const marca = comAudio ? ' (com áudio)' : '';
    return rajada.length > 1
      ? { motivo: `${verbo} ${rajada.length} mensagens${marca} somando ${total} caracteres — é conversa, não é caso de modelo` }
      : { motivo: `${verbo} ${total} caracteres${marca} — é conversa, não é caso de modelo` };
  }
  return null;
}

/**
 * Perguntas que NENHUMA resposta pronta responde.
 *
 * A lista é curta de propósito. Toda entrada aqui tira um contato da automação, e o objetivo dele
 * é o contrário — chegar a 90% resolvido sem IA. Então só entra o que é claramente pergunta de
 * **razão** ou de **posição**: essas dependem do que ele pensa, e não existe texto pronto para
 * elas. "Pode me mandar o material?" também é pergunta, e o modelo responde perfeitamente.
 *
 * `(^|\s)` e não `\b` porque `\b` não funciona antes de palavra acentuada — armadilha já
 * registrada no `CLAUDE.md` ("é nós" nunca casava no começo da string).
 */
/**
 * **Perguntas que não dependem de onde estão na frase.**
 *
 * A lista de baixo (`PERGUNTAS_QUE_PEDEM_VOCE`) só vale no COMEÇO da mensagem ou com "?", e a razão
 * é boa: "pq" no meio de uma frase é conjunção, não pergunta — foi assim que *"ficou muito grato pq
 * sou Bolsonaro desde sempre"* virava resposta à mão (print do Ciro, 31/08).
 *
 * Mas essa trava é cega demais para o que entra AQUI. Anotação da Eliana (02/09/2026): ela colou o
 * texto do anúncio e emendou *"olá eu gostaria de saber se tem algum projeto para criar leis mais
 * rígidas…"* — tudo numa mensagem só, sem interrogação. A pergunta ficava no meio, a trava a
 * descartava, e ela recebeu o recibo do anúncio com o pedido de cadastro.
 *
 * Ninguém usa "tem algum projeto para criar leis" como explicação. Estas frases são pergunta em
 * qualquer posição, e é isso que as separa do "pq".
 *
 * **"tem algum material/conteúdo" fica de fora de propósito** — aquilo o modelo responde
 * perfeitamente, e é a maior parte do que chega.
 */
const PERGUNTAS_INEQUIVOCAS = [
  /(^|[^\p{L}])(tem|existe|ha|teria)\s+(algum|alguma|algo)\s+.{0,20}?(projeto|lei|proposta|pl\b|emenda|medida)/iu,
  /(^|[^\p{L}])(vao|v[aã]o|vai|pretende[m]?|pensa[m]?)\s+(apoiar|votar|aprovar|derrubar|apresentar)/iu,
  /(^|[^\p{L}])(o\s+que|oq)\s+.{0,25}?(fazer|far[aã]o?)\s+(sobre|quanto|a\s+respeito|com)/iu,
  /**
   * **"QUAL" mais o substantivo é interrogativo em qualquer posição** — print da Maria Antonia
   * (06/09/2026).
   *
   * Ela escreveu *"Boa noite capitão o senhor é candidato a qual partido desculpa a minha
   * ignorância não prestei atenção"* e, no dia seguinte, mandou um link do TikTok. A pergunta foi
   * ignorada. Medido: `conversaTemPerguntaAberta` devolvia **false** — sem "?", a guarda de
   * posição só aceita o padrão ABRINDO a mensagem, e ela abriu com *"Boa noite capitão"*.
   *
   * É a lição da Ieda (04/09) uma casa adentro: lá o cumprimento estava em outra MENSAGEM e
   * escondia a pergunta; aqui está na mesma mensagem, três palavras antes dela.
   *
   * **A guarda de posição existe pelo "pq"** (*"fiquei grato pq sou Bolsonaro desde sempre"*, print
   * do Ciro), e é uma conjunção que se disfarça de pergunta. **"qual" não tem esse problema**:
   * seguido de um destes substantivos, ele nunca é explicação. Por isso a linha do "qual a
   * posição/opinião/proposta" **saiu da lista de baixo e entrou aqui**, com partido, número e
   * cargo junto — a identificação política é a mesma classe: depende de nós responder, e nenhuma
   * resposta pronta a cobre.
   *
   * O falso positivo conhecido é *"já sei qual o seu partido"*, e o custo dele é a tecla 6 — o
   * lado barato, o mesmo que a inversão de 04/09 já aceitou.
   */
  /(^|[^\p{L}])qual\s+(e\s+)?(o\s+|a\s+)?(seu\s+|sua\s+)?(posi[çc][aã]o|opini[aã]o|proposta|ideia|partido|n[uú]mero|numero|cargo|chapa)/iu,
];

const PERGUNTAS_QUE_PEDEM_VOCE = [
  // Razão: "por que não tem propaganda aqui?"
  /(^|[^\p{L}])(por\s?qu[eê]|pq|pk)(\s|\?|$)/iu,
  // Posição e opinião: dependem do que ELE pensa
  // "qual a posição/opinião/proposta" subiu para `PERGUNTAS_INEQUIVOCAS` em 06/09/2026, junto de
  // partido, número e cargo: "qual" seguido de substantivo nunca é conjunção, então a guarda de
  // posição (que existe pelo "pq") só o estava escondendo. Print da Maria Antonia.
  /(^|[^\p{L}])o\s+que\s+(ele|voc[eê]s?|o\s+candidato|o\s+deputado)\s+(acha|acham|pensa|pensam|vai|v[aã]o|pretende|pretendem|faria|fariam|far[aá]|far[aã]o)/iu,
  /(^|[^\p{L}])como\s+(ele|voc[eê]s?)\s+(vai|v[aã]o|pretende|pretendem|pensa|pensam)/iu,
  /**
   * **Pergunta sobre PROJETO, LEI ou POSIÇÃO em pauta** — anotação da Eliana (02/09/2026).
   *
   * Ela escreveu *"gostaria de saber se tem algum projeto para criar leis mais rígidas para punir
   * bandidos…"* e recebeu o recibo do anúncio com o pedido de cadastro. Relato dele: *"aqui teria
   * que responder a pergunta (por mim ou IA) + mandar modelo + pedir dados"*.
   *
   * É exatamente a classe que esta lista existe para pegar: depende do que o mandato pensa e do que
   * ele já apresentou, e **não existe texto pronto** para responder. Faltava porque as entradas
   * antigas cobrem "qual a posição/proposta" e "o que ele acha", e ninguém pergunta assim — a
   * pergunta real vem como *"tem algum projeto para…"*, *"vocês vão apoiar…"*.
   *
   * **"tem algum material/conteúdo" fica de fora de propósito**: aquilo o modelo responde
   * perfeitamente, e é a maior parte do que chega. O que entra aqui é lei, projeto e votação.
   */
  /**
   * **Pergunta se o mandato FAZ alguma coisa** — anotação da Teresinha (03/09/2026).
   *
   * Ela escreveu *"Tem alguém que vem na casa da gente pra conversar"*: sem "?", sem "por que",
   * sem "qual a posição". Nenhum padrão pegava, e a rodada sugeriu **concluir** (`ja-respondemos-antes`,
   * tecla 3) sobre uma pergunta sem resposta. Relato dele: *"ela quer saber se fazemos visitas,
   * respondi a pergunta, a regra de sempre responder uma pergunta tem que valer"*.
   *
   * Não existe resposta pronta para isto: depende da agenda do mandato. É a mesma classe de
   * "tem algum projeto" — muda só o objeto da pergunta.
   *
   * **A guarda de POSIÇÃO é o que os mantém seguros** (começo da mensagem, ou "?"): *"tem alguém
   * aqui que apoia vocês"* no meio de um relato é afirmação, não pergunta. Errar para o lado de
   * chamar gente custa um contato fora da automação; errar para o outro conclui em cima de quem
   * perguntou.
   */
  /(^|[^\p{L}])tem\s+algu[eé]m\s+(que|pra|para|no|na|em|de|do|da|a[ií]|aqui)(\s|$)/iu,
  /(^|[^\p{L}])tem\s+como\s+/iu,
  /**
   * **"Como consigo…", "onde consigo…", "como faço para…"** — anotação do Valdomiro (03/09/2026).
   *
   * Ele escreveu *"Boa tarde Como consigo as coisas de campanha adevisto bandeira camiseta?"* e
   * recebeu o cartão da campanha, com a conversa concluída em seguida. Relato dele: *"não respondeu
   * a pergunta e concluiu"*.
   *
   * **É pergunta de LOGÍSTICA, e é aí que ela se separa do "tem material?".** Adesivo, bandeira e
   * camiseta são coisa física: quem responde é quem sabe onde tem, quem entrega e quando. Nenhum
   * modelo aprovado responde isso — mandá-lo é responder "pega o material" a quem perguntou
   * "**como** eu pego".
   *
   * **O `PEDIDO_DE_MATERIAL` continua desarmando a mensagem inteira**, e é o que mantém a exclusão
   * de propósito registrada acima: *"como consigo receber o conteúdo de vocês?"* tem "receber",
   * desarma, e segue sendo caso de modelo. O que sobra aqui é o que o modelo não resolve.
   *
   * **"posso" ficou de fora**: *"como posso ajudar?"* é oferta, e oferta é o público principal
   * desta base — mandá-la para atendimento à mão é o erro caro do outro lado.
   *
   * A guarda de POSIÇÃO segura o resto: *"não sei como consigo agradecer vocês"* não tem "?" nem
   * está no começo, então não conta.
   */
  /(^|[^\p{L}])(como|onde)\s+(eu\s+)?(consigo|conseguir|fa[çc]o|faz|fazer)(\s|$)/iu,
  /(^|[^\p{L}])(voc[eê]s|vcs)\s+(fazem|atendem|v[eê]m|visitam)(\s|$|\?)/iu,
  // Pedido explícito de explicação
  /(^|[^\p{L}])(me\s+)?explica(r|\s|$)/iu,
  /(^|[^\p{L}])n[aã]o\s+entendi(\s|$|\.)/iu,
];

/**
 * **A última coisa que ela escreveu foi uma pergunta?**
 *
 * Print do Paulo Quevedo (03/09/2026): imagem de bom dia, dois links e, por último, *"Colorado ou
 * Gremista?"*. A rodada recomendou **concluir**. Ele: *"qual a regra que já tínhamos acertado? tem
 * pergunta não conclui"*.
 *
 * **Isto NÃO é `conversaTemPerguntaAberta`, e a diferença é o que o torna seguro.** Aquela decide
 * que o caso precisa de você (tecla 6) e por isso é uma lista curta de FORMAS conhecidas — alargá-la
 * para "qualquer ?" quebrou cinco exclusões que ele já tinha decidido ("Tudo bem?", "tem algum
 * grupo?", "posso ajudar?"). Medido antes de desistir do caminho.
 *
 * Esta aqui responde uma pergunta mais fraca e faz uma coisa só: **impedir que a rodada CONCLUA em
 * silêncio** por cima de uma pergunta sem resposta. Concluir é o desfecho irreversível — tira o
 * contato da tela dele. Errar para o lado de deixar aberto custa uma linha na fila.
 *
 * **O "?" vale sozinho, inclusive em "Tudo bem?"** — decisão dele em 03/09/2026: *"tudo bem exige
 * resposta igual; quando a pessoa faz questão de botar (?) ela espera uma resposta"*. Eu tinha
 * excluído a cortesia e ele desfez. O argumento é dele e é bom: a interrogação é uma ESCOLHA de
 * quem escreveu, e o custo de honrá-la é uma conversa que fica aberta.
 *
 * **E muita pergunta vem sem "?"** — *"isso é problemático"*, no mesmo recado. Por isso a abertura
 * interrogativa conta também: quem começa a mensagem com "quem", "quando", "cadê", "qual" está
 * perguntando, com ou sem o sinal no fim. Aqui isso é barato porque o sinal não decide desfecho
 * nenhum: no máximo deixa uma conversa aberta a mais.
 */
const ABRE_PERGUNTANDO =
  /^\s*(o\s+)?(que|qual|quais|quem|quando|onde|aonde|como|quanto|quanta|quantos|quantas|cade|porque|por\s?que|pq|sera)\b/i;

/**
 * "queria saber", "me diz", "me informa" — pergunta declarada, sem interrogação.
 *
 * **O advérbio e a preposição entram no meio, e a forma mais comum de todas não casava.** Print da
 * Maria Antonia (06/09/2026): ela escreveu *"Gostaria muito saber se o senhor não se importa"*, e o
 * padrão exigia o verbo COLADO em "saber". Medido na hora: **"gostaria DE saber" também não
 * casava** — a forma que mais aparece nesta base, e a mesma que a anotação da Eliana (02/09) já
 * tinha trazido escrita.
 *
 * É a lição registrada em 05/09 sobre "trabalhar NA campanha": **em lista de formas, a preposição
 * e o advérbio são peças separadas** — e o defeito parece "a regra não existe".
 */
const PERGUNTA_DECLARADA =
  /(^|[^\p{L}])((queria|gostaria|quero)(\s+(de|muito|mesmo|bastante|tanto|bem))*\s+saber|me\s+(diz|diga|informa|informe|explica|explique)|fiquei\s+na\s+duvida|tenho\s+uma\s+duvida)/iu;

/**
 * **A pergunta foi retirada depois?** *"deixa pra lá"*, *"esquece"*, *"já resolvi"*.
 *
 * Existe porque a pergunta passou a valer em qualquer mensagem da rajada (ver abaixo), e sem isto
 * um *"Colorado ou Gremista? … deixa pra lá"* continuaria segurando o atendimento aberto para
 * sempre. É a mesma ideia da retratação em `semInteresse`.
 */
const RETIROU_A_PERGUNTA =
  /(^|[^\p{L}])(deixa\s+(pra|para)\s+la|deixa\s+quieto|esquec(e|a)|ja\s+(resolvi|consegui|descobri|achei|vi)|nao\s+precisa\s+(mais|responder)|nem\s+precisa)/iu;

/**
 * Há uma **pergunta pendente** — em qualquer mensagem que ela escreveu depois da nossa última?
 *
 * **Olhava só a ÚLTIMA mensagem, e isso escondia a pergunta do meio.** Print da Ieda (04/09/2026):
 * *"Obrigada pelas relevantes informações!"*, *"Você é candidato daqui do RS?"*, *"Boa tarde!"* — e
 * a rodada ofereceu a mensagem do momento. Ele: *"a sugestão queria mandar mensagem do momento
 * ignorando a pergunta; já vimos antes que responder a pergunta é prioridade"*.
 *
 * A pergunta não deixa de estar pendente porque ela disse "boa tarde" depois. O recorte certo é a
 * RAJADA inteira — o que chegou desde que falamos —, que por definição é o que ainda não foi
 * respondido. O que cancela é uma **retratação** explícita, não uma mensagem qualquer em cima.
 *
 * **Este sinal NÃO é `conversaTemPerguntaAberta`.** Aquele decide que o caso precisa dele (tecla 6)
 * e por isso é uma lista curta de formas conhecidas — alargá-lo para "qualquer ?" quebrou cinco
 * exclusões que ele já tinha decidido, medido antes de desistir do caminho. Este faz uma coisa só:
 * **impedir o desfecho irreversível.**
 */
/**
 * **O pedido da COLINHA** — print do Rodrigo (10/09/2026): *"Eu gostaria que me mandasse a sequência
 * para votação com os números do time de direita inteiro para eu passar para minha família inteira"*.
 * O atendimento foi concluído com o modelo do anúncio, e ele: *"o pedido foi ignorado e concluído"*.
 *
 * **Medido: os sete detectores davam null.** A regra de mandar a colinha (09/09, *"só passe a lista com
 * os números e o que cada um é"*) mora no PROMPT da IA — a regra 10 —, e nada levava o pedido até a
 * IA: não tem "?", não é material, não é pedido de dinheiro.
 *
 * **A guarda é o VERBO de pedir junto do objeto**: *"já tenho os números dos candidatos"* e *"não tenho
 * nenhum dos números dos candidatos, mas vou votar"* (o lopezp4295, 03/09) não pedem nada.
 */
const PEDE_COLINHA = [
  /(^|[^\p{L}])colinha\b/iu,
  /(^|[^\p{L}])cola\s+(eleitoral|pra\s+votar|para\s+votar|dos\s+candidatos|de\s+votacao|da\s+eleicao)/iu,
  /(^|[^\p{L}])(manda|mande|mandar|mandasse|mandem|envia|envie|enviar|enviasse|passa|passe|passar|passasse|quero|queria|gostaria|preciso|precisava|tem\s+como|pode|poderia|me\s+(da|de|diz|diga|fala|fale))\s+(?:\S+\s+){0,6}?(os\s+|a\s+|as\s+|o\s+)?(numeros?|numeracao|lista|sequencia|nomes)\s+(?:\S+\s+){0,3}?(d[oa]s?\s+|para\s+|pra\s+)?(candidatos?|chapa|time|votar|votacao|direita|deputados?|senadores?|governador|presidente|eleicao)/iu,
];

/**
 * **A primeira mensagem de uma sessão de anúncio só é o texto PRONTO se tiver cara de texto pronto** —
 * mesma print do Rodrigo (10/09/2026). O painel marcava como "gerada pelo anúncio" a PRIMEIRA mensagem
 * de toda sessão com `utm` (04/09), e todo detector a pula. Só que o anúncio *CONVERSE CONOSCO* não traz
 * texto pronto: a primeira mensagem ERA dele, o pedido da colinha — e sumiu antes de qualquer regra ver.
 *
 * **O texto pronto desta campanha abre com "Olá"** (*"Olá! Eu apoio…"*, *"Olá! Posso ter mais
 * informações sobre isso?"*, que é o padrão do Facebook) e é curto. A fronteira depois de "Olá" não é
 * `\b`: ela não fecha depois de letra acentuada (armadilha do `CLAUDE.md`).
 */
export function pareceTextoProntoDeAnuncio(texto) {
  const t = String(texto || '').trim();
  return !!t && t.length <= 160 && /^ol[áa](?![\p{L}])/iu.test(t);
}

/** Pediu a colinha? Texto já sem acento. */
export function pedeColinha(texto) {
  const t = String(texto || '');
  return PEDE_COLINHA.some((re) => re.test(t));
}

export function perguntaPendente(entrantes, nossaUltimaAt, padroesDeAnuncio = []) {
  if (cortesiaParaRascunho(entrantes, nossaUltimaAt)) return null;
  /**
   * **O texto do ANÚNCIO não é pergunta dela** — print da Lídia (10/09/2026). Ela clicou no anúncio
   * *"Olá! Posso ter mais informações sobre isso?"*, cadastrado na Config com a ação "mandar o modelo
   * Campanha Martim3", e o quadro deu tecla 6 em vez do recibo. Medido: `ehMensagemDeAnuncio` dava
   * true e esta função, que não olhava nem a marca nem a lista, dava pergunta pendente. **O clique é
   * o pedido, e quem o responde é a ação do anúncio** — mesma leitura do `pedeMaterial` (05/09).
   */
  const rajada = rajadaFinal(entrantes, nossaUltimaAt)
    .filter((m) => String(m?.texto || '').trim())
    .filter((m) => !ehMensagemDeAnuncio(m, padroesDeAnuncio));
  if (!rajada.length) return false;

  // O link sai antes de tudo: a query string (`?igsh=`, `?v=`) fazia todo vídeo repassado virar
  // pergunta pendente, e pergunta pendente e o que impede concluir. Ver `semLinks`.
  const plano = (m) =>
    semInterrogacaoColada(semLinks(m?.texto))
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  for (let i = 0; i < rajada.length; i++) {
    // Legenda de repasse nao conta como pergunta pendente — ver `ehLegendaDeRepasse`.
    if (ehLegendaDeRepasse(rajada[i])) continue;
    // O "?" colado entre letras sai junto com o link, e pelo mesmo motivo: não é pergunta de
    // ninguém. Ver `semInterrogacaoColada` (o rabisco da print de 24/09/2026).
    const texto = semInterrogacaoColada(semLinks(rajada[i].texto));
    const semAcento = plano(rajada[i]);
    if (!semAcento) continue;

    // O pedido da colinha é pendência como uma pergunta: tem resposta, e ela é a lista (a regra 10).
    const ehPergunta =
      texto.includes('?') || ABRE_PERGUNTANDO.test(semAcento) || PERGUNTA_DECLARADA.test(semAcento) || pedeColinha(semAcento);
    if (!ehPergunta) continue;

    // Retirada por uma mensagem POSTERIOR dela, na mesma rajada.
    const retirou = rajada.slice(i + 1).some((m) => RETIROU_A_PERGUNTA.test(plano(m)));
    if (!retirou) return true;
  }
  return false;
}

/** Pede material/conteúdo — aí a pergunta TEM resposta pronta e não é caso de resposta à mão. */
const PEDIDO_DE_MATERIAL = /(^|[^\p{L}])(manda|mande|envia|envie|me\s+passa|quero\s+receber|receber)(\s|$)/iu;

/**
 * Jeitos de dizer "estou com você". Lista de reconhecimento, não de julgamento: o que ela
 * decide é se cabe um agradecimento, e agradecer errado custa pouco.
 */
/**
 * **"Obrigada por nada" encerra a conversa** — anotação da Eva (04/09/2026).
 *
 * Ela pediu ajuda financeira, recebeu a negativa (que é o desfecho certo, e o texto é respeitoso) e
 * respondeu *"Então deixa muito obrigada por nada"*. A rodada ofereceu a mensagem do momento; ele:
 * *"vou concluir sem mandar nada"*.
 *
 * É despedida — amarga, mas despedida: ela está dizendo que a conversa acabou. Mandar a mensagem da
 * semana em cima disso é não ter lido. O desfecho da despedida (concluir sem enviar) é exatamente o
 * que ele descreveu.
 */
const DESPEDIDA_AMARGA =
  /(^|[^\p{L}])(obrigad[oa]\s+por\s+nada|valeu\s+por\s+nada|deixa\s+(pra|para)\s+la|deixa\s+quieto|esquece\s+entao)/iu;

/**
 * **PARA QUEM é o apoio — os seis da colinha, e ninguém mais.** Regra dele (10/09/2026), com a arte
 * "Candidatos do Bolsonaro no Rio Grande do Sul": *"se o apoio não for para eles a regra de mandar
 * obrigado pelo apoio não deve contar"*. Nasceu da print do odone: *"PARA NÃO VOTAREM NO RIGOTTO"*
 * recebeu o agradecimento pelo apoio, porque os padrões de voto aceitavam qualquer nome depois da
 * preposição.
 *
 * **Lista de PERMISSÃO**: Flávio Bolsonaro (22), Zucco (22), Sanderson (222), Marcel Van Hattem (300),
 * Felipe Pedri (2228) e Capitão Martim (10122), mais as formas de falar com NÓS (o senhor, vocês, a
 * chapa, a campanha, o mandato). **Partido e "direita" ficaram de fora**: apoio a partido não é apoio
 * a eles. É a mesma chapa de `gabinete.md` — mudou a colinha, muda aqui.
 */
const NOS_OS_DA_COLINHA = String.raw`(o\s+|a\s+)?(senhor|senhora|capit[aã]o|martim|voc[eê]s?|vcs?|chapa|campanha|mandato|fl[aá]vio|bolsonaro|zucco|sanderson|van\s+hattem|hattem|marcel|felipe|pedri|10122|2228|300|222|22)([^\p{L}\d]|$)`;

/**
 * **Os NOMES da chapa, sem os pronomes e sem os números** — `NOS_OS_DA_COLINHA` junta os três
 * porque lá a pergunta é *"o voto é em NÓS?"*; aqui a pergunta é outra: **nome e número colados**
 * valem sozinhos, sem verbo nenhum, e para isso as duas metades precisam ser conferidas separadas.
 */
const NOME_DA_COLINHA = String.raw`(capit[aã]o\s+)?(martim|fl[aá]vio|bolsonaro|zucco|sanderson|(marcel\s+)?van\s+hattem|hattem|marcel|(felipe\s+)?pedri)`;
/** Os números de urna da chapa — a mesma lista de `NOS_OS_DA_COLINHA`. */
const NUMERO_DA_COLINHA = String.raw`(10122|2228|300|222|22)`;
/** O que a colinha põe entre o nome e o número: espaço, traço, dois-pontos, vírgula ou "é o". */
const LIGA_NOME_E_NUMERO = String.raw`\s*[-–—:,]?\s*(n[ºo°]\s*|[ée]\s+(o\s+)?)?`;
/**
 * **Nome de rua com numero NAO e declaracao de voto** — pego medindo: *"meu endereco e rua
 * Martim 22, bairro centro"* virava apoio. Endereco e o que mais chega nesta base depois que
 * pedimos o endereco para o material, e marcar apoio ali faria a rodada agradecer em vez de
 * etiquetar o caso.
 */
const NAO_E_LOGRADOURO = String.raw`(?<!(^|[^\p{L}])(rua|r|av|avenida|travessa|trav|estrada|rodovia|rod|beco|pra[çc]a|alameda|linha|vila|jardim|parque|bairro)\.?\s)`;

const EXPRESSOES_DE_APOIO = [
  /** "eu apoio" sozinho é apoio; "eu apoio o Lula" não — com objeto, o objeto tem de ser eles. */
  new RegExp(String.raw`(^|[^\p{L}])(eu\s+)?apoio(?!\s+(o|a|os|as|ao|aos|à|às)\s+(?!${NOS_OS_DA_COLINHA}))(\s|$|,|!|\.)`, 'iu')
,
  /**
   * **"junto" vale sozinho; "com" precisa do OBJETO** — print da Elenir (05/09/2026).
   *
   * Ela escreveu *"Não posso falar. **Estou com** infecção urinária e respiratória. muita tosse e
   * febre..."* e a regra leu **apoio**. O padrão aceitava `estou com` seguido de qualquer coisa —
   * e "estou com" é a forma mais comum de dizer o que se TEM: dúvida, problema, fome, medo, febre.
   *
   * A guarda já estava escrita três linhas abaixo, para outro padrão: *"'com vocês' sozinho ficou
   * de fora de propósito — o que qualifica é o advérbio de permanência"*. A mesma disciplina não
   * tinha sido aplicada aqui. **O que qualifica é o objeto ser NÓS.**
   *
   * `\s*` e não `\s+`: "Tamojuntos" vem colado, e foi assim que ele apareceu na print.
   */
  /**
   * **`temos` entrou em 26/09/2026** — print de quem chegou pelo anúncio e escreveu
   * *"Temos junto galo veio?"*. Ele: *"não reconheceu gírias gauchescas"*.
   *
   * **Medido: `tamo junto`, `tamos junto`, `estamos junto` e `to junto` casavam; `temos junto`,
   * não** — e é a grafia que ele usou. Em português *"temos junto"* é agramatical: ninguém
   * escreve isso a não ser como o *"tamo junto"* falado, que é o que ele quis dizer.
   *
   * **O conserto muda o DESFECHO, e foi medido:** com o apoio reconhecido `falouAlgoProprio` se
   * cala (ele consulta `soExpressaApoio`), `pedeRespostaPessoal` cai junto, e o caso sai da
   * tecla 6 — onde a IA pediu para ele explicar a gíria — e vai para a tecla `a`, o recibo do
   * anúncio com o pedido de cadastro, que é o certo para quem chega dizendo *"tamo junto"*.
   *
   * **"galo velho" NÃO entrou aqui, de propósito:** é vocativo, não declaração — *"e aí galo
   * veio, preciso de uma ajuda"* é pedido, não apoio. Quem trata a gíria é a regra do prompt.
   */
  /(^|[^\p{L}])(tamo|tamos|temos|t[oô]|estou|estamos|seguimos|segue)\s*(junto|juntos)\b/iu,
  /(^|[^\p{L}])(tamo|tamos|t[oô]|estou|estamos|seguimos|segue)\s*com\s+(voc[eê]s?|vcs?|o\s+senhor|a\s+senhora|a\s+gente|n[óo]is|n[óo]s|o\s+capit[ãa]o|o\s+martim|a\s+campanha|o\s+mandato)\b/iu,
  /(^|[^\p{L}])(tamo|tamos|t[oô]|estou|estamos)\s*contigo\b/iu,
  /(^|[^\p{L}])tmj\b/iu,
  /**
   * "sempre com vocês", "junto com o senhor" — apoio sem o verbo na frente.
   *
   * Print da Gessi (31/08): *"Itaqui Rs...sempre com vocês capitão"*, e a regra não pegou porque
   * exigia "estou"/"tamo" antes do "com". *"vou agradecer apoio e concluir"*.
   *
   * **"com vocês" sozinho ficou de fora de propósito**: "preciso falar com vocês" é pedido, não
   * apoio. O que qualifica é o advérbio de permanência ("sempre", "junto", "aqui"), e é ele que
   * separa quem está declarando lealdade de quem está pedindo contato.
   */
  /(^|[^\p{L}])(sempre|junto|juntos|aqui)\s+com\s+(voc[eê]s?|vcs?|o\s+senhor|a\s+senhora|a\s+gente|nois|n[óo]s)/iu,
  /(^|[^\p{L}])conte?\s+comigo(\s|$|!|\.)/iu,
  /**
   * **"pode contar conosco"** — anotação do Tere e Gilmar (03/09/2026): *"Tá bom, tô acompanhando
   * vocês, se Deus quiser nós vamos ter a Vitória, pode contar conosco"*, e nenhuma regra casou.
   *
   * A lista tinha só "conte comigo", no singular. Quem responde em nome da casa fala no plural — e
   * é a forma mais comprometida das duas.
   */
  /(^|[^\p{L}])(pode|podem)?\s*cont(e|ar|em|amos)\s+(comigo|conosco|com\s+n[oó]s|com\s+a\s+gente)/iu,
  /(^|[^\p{L}])(estou|to|t[oô])\s+acompanhando\s+(voc[eê]s?|vcs?|o\s+senhor|a\s+campanha)/iu,
  /**
   * **"vamos vencer" precisa do objeto POLÍTICO, ou de ser a mensagem inteira.**
   *
   * Solto, ele pega *"vamos vencer essa doença"* e *"vamos ganhar coragem"* — que é o oposto de
   * apoio: é alguém contando um problema. Mesma disciplina do "confirmado" e do "13".
   */
  /(^|[^\p{L}])(n[oó]s\s+)?vamos\s+(vencer|ganhar)(\s+(essa|esta|a)\s+(elei[çc][ãa]o|disputa|campanha|batalha))?(\s*[!.,]*\s*$)/iu,
  /(^|[^\p{L}])(n[oó]s\s+)?vamos\s+(vencer|ganhar)\s+(essa|esta|a)\s+(elei[çc][ãa]o|disputa|campanha)/iu,
  /**
   * **"vou votar" sozinho é apoio; "vou votar NA MANUELA" não** (o odone, 10/09/2026) — o mesmo
   * defeito do padrão do objeto, mais abaixo: com preposição, o voto tem de ser em nós.
   */
  new RegExp(String.raw`(^|[^\p{L}])(vou|vamos)\s+votar(?!\s+(no|na|em|pro|pra|para)\s+(?!${NOS_OS_DA_COLINHA}))(\s|$)`, 'iu'),
  /**
   * **"eleitor" e "fã" precisam do SEU — "sou eleitor de Caxias do Sul" é endereço, não apoio.**
   *
   * Achado medindo os falsos positivos em 06/09/2026. `bolsonarista` continua valendo sozinho: nesta
   * base é declaração de campo político, e não há "bolsonarista de" nenhum lugar.
   */
  /(^|[^\p{L}])sou\s+(seu|sua)\s+(eleitor|eleitora|f[aã])(\s|$|!|,|\.)/iu,
  /(^|[^\p{L}])sou\s+(eleitor|eleitora|f[aã])\s*(seu|de\s+voc[eê]s?|do\s+senhor|do\s+capit[ãa]o|do\s+martim)?\s*[!.,]*\s*$/iu,
  // "sou Bolsonaro desde sempre" (o Ciro, 31/08) é o mesmo que "sou bolsonarista": os candidatos são dele.
  /(^|[^\p{L}])sou\s+(bolsonarist[ao]|bolsonaro)\b/iu,

  /**
   * **Declaração de VOTO é declaração de apoio** — três anotações antes de eu ver o padrão.
   *
   *  - **Maria bernardete** (03/09): *"Olá capitão estou falando com todas as minhas amigas para
   *    votarem no Senhor, estou contando com elas."* → recebeu o MODELO. *"mensagem de apoio,
   *    mandar 8"*;
   *  - **Helena** (03/09): *"22 com toda certeza"* → nenhuma regra casou;
   *  - **Maria Geny** (03/09): *"Eu e minhas família também votamos para eles"*.
   *
   * A lista já tinha "vou votar", que é o jeito de UMA pessoa dizer. O que faltava é o resto do
   * português real: votar **em quem** (no senhor, nele, no 22), quem mais vota (minha família, as
   * amigas), e o número de urna sozinho.
   *
   * **O número exige posição ou companhia** — "22" solto é endereço, idade e hora. Vale começando
   * a mensagem ("22 com toda certeza") ou colado num verbo de votar.
   */
  // `vot\w*` cobre "votarem", "votassem", "votando" — a conjugação real não cabe numa lista.
  /**
   * **O voto tem de ser em NÓS** — print do odone (10/09/2026): *"PRECISAMOS AVISAR TODOS PARA NÃO
   * VOTAREM NO RIGOTTO, porque ele apoiou o Lula... AJUDEM A DIVULGAR"* recebeu o agradecimento pelo
   * APOIO. Ele: *"de onde saiu mensagem de apoio?"*. Medido: casava aqui, porque o padrão aceitava
   * `votarem no` seguido de QUALQUER nome — o do adversário inclusive. É a lição do "estou com"
   * (05/09) no voto: **o que qualifica é o objeto ser NÓS.** Os pronomes ficam (*"vou votar nele"* é
   * dito do candidato a nós), e a negação logo antes é conferida em `soExpressaApoio`.
   *
   * **Para quem conta é a colinha** (`NOS_OS_DA_COLINHA`, regra dele de 10/09).
   */
  new RegExp(String.raw`(^|[^\p{L}])vot\w*\s+((no|na|em|pro|pra|para)\s+${NOS_OS_DA_COLINHA}|(neste|nesse|nele|nela|neles|nelas|voc[eê]s?)(\s|$|!|,|\.)|(em|pra|para)\s+ti(\s|$|!|,|\.))`, 'iu'),
  /** "meu voto" sozinho é apoio; "meu voto é do Lula" não. */
  new RegExp(String.raw`(^|[^\p{L}])(meu|nosso|meus|nossos)\s+votos?(?!\s+(é\s+|e\s+|vai\s+(ser\s+)?|ser[aá]\s+|est[aá]\s+)?(do|da|dos|pro|pra|no|na|para|em)\s+(?!${NOS_OS_DA_COLINHA}))(\s|$|!|,|\.)`, 'iu'),
  /(^|[^\p{L}])(vot(o|a|ar|am|em|amos)|somos|sou|[eé])\s*(no\s+)?22(\s|$|!|,|\.)/iu,
  /^\s*22(\s|$|!|,|\.)/u,

  /**
   * **O NOME COLADO NO NÚMERO** — print do Vanderlei (16/10/2026): ele escreveu *"Flávio bolsonaro
   * 22"*, só isso, e recebeu o **formulário seco** de pedido de cadastro; ele apagou a mensagem.
   *
   * **Medido: `"22"` sozinho conta como apoio e `"Flávio bolsonaro 22"` não contava** — pôr o nome
   * ao lado do número APAGAVA o apoio. Os dois padrões acima pedem o número abrindo a mensagem ou
   * colado num verbo, e os padrões com nome pedem um VERBO (*"vou votar no"*, *"eu apoio o"*).
   * Nome e número juntos, sem verbo, não eram nada — e **essa é a forma que a própria colinha
   * imprime** (`Capitão Martim - 10122`) e a mais curta de declarar o voto.
   *
   * É a lição do *"queria uma reunião"* (09/09) outra vez: **a lista era toda de verbos, e ele
   * escreveu a coisa.**
   *
   * **A guarda que torna isto seguro é o próprio par.** O número sozinho é endereço, hora e idade,
   * e por isso os padrões acima exigem posição ou companhia; ao lado do nome de um dos nossos ele
   * não é mais nada disso. O que fica de fora é o número com UNIDADE (*"tem 22 anos"*, *"às 22
   * horas"*) e o ordinal (*"ficou em 222º"*), que `\p{L}` pega porque `º` é letra.
   */
  new RegExp(
    String.raw`(^|[^\p{L}\d])${NAO_E_LOGRADOURO}(${NOME_DA_COLINHA}${LIGA_NOME_E_NUMERO}${NUMERO_DA_COLINHA}` +
      String.raw`|${NUMERO_DA_COLINHA}\s+${NOME_DA_COLINHA})(?![\p{L}\d])` +
      String.raw`(?!\s*(anos?|horas?|hrs?|minutos?|reais?|mil|graus|km|kg|%))`,
    'iu'
  ),
];

/** "não", "nunca", "jamais", "nem" no fim do trecho — com no máximo uma palavra depois. */
const NEGACAO_LOGO_ANTES = /(^|[^\p{L}])(n[ãa]o|nunca|jamais|nem)([^\p{L}]+\p{L}+)?[^\p{L}]*$/iu;

/**
 * Ela disse que VAI ou que NÃO VAI ao evento?
 *
 * Anúncio novo (01/09): o convite pergunta se a pessoa vai, e ele responde de dois jeitos — consolo
 * para quem não pode, comemoração para quem vai. Os dois textos terminam pedindo nome e cidade, então
 * são o "pedir dados" com prefixos diferentes: a tecla 4 escolhe qual sai.
 *
 * **`tags.respostaAfirmativa` NÃO serve aqui, e testar mostrou por quê.** Ele foi escrito para
 * *"quer receber conteúdo?"*, onde "gostaria" é um sim. Contra as respostas de presença ele erra os
 * dois lados:
 *
 * | resposta | `respostaAfirmativa` | verdade |
 * |---|---|---|
 * | *"Gostaria de estar mas sem condições"* | sim | **não vai** |
 * | *"vou sim"* | não | **vai** |
 * | *"estarei lá"* | não | **vai** |
 *
 * Pergunta diferente pede vocabulário diferente — é a armadilha do `CLAUDE.md` sobre mexer no texto
 * de uma pergunta sem mexer no parser dela, vista do outro lado.
 *
 * **A negativa vence, e olha a mensagem INTEIRA.** *"Gostaria de estar mas sem condições 22
 * certamente"* tem "gostaria" e "certamente" — duas marcas positivas — e é uma recusa. Quem não pode
 * ir quase sempre começa dizendo que queria: a intenção está na ressalva, não na abertura. Por isso
 * aqui não há "primeiras quatro palavras" como no `respostaAfirmativa`.
 *
 * @param {Array<{texto?:string}>} entrantes
 * @param {string|null} nossaUltimaAt
 * @returns {'sim'|'nao'|null}
 */
export function confirmaPresenca(entrantes, nossaUltimaAt) {
  /**
   * **Aqui é TUDO o que ela escreveu desde a nossa última fala, e não a última RAJADA.**
   *
   * Print do Dair (09/09/2026): *"Quero confirmar minha presença no evento: AMIGOS CAPITÃO MARTIM E
   * GUSTAVO VICTORINO"* às **09:02**, e um link do Facebook às **09:45**. A rodada mandou a mensagem
   * do momento e concluiu — *"era pra pular e concluiu por causa do link"*.
   *
   * **Medido:** `confirmaPresenca` devolvia `"sim"` com a confirmação sozinha e **`null`** com o
   * link junto. A causa não é o link: é que `rajadaFinal` corta em **30 minutos**
   * (`INTERVALO_DA_RAJADA_MS`), e 43 minutos separam as duas — então a confirmação virou "rajada
   * anterior" e sumiu, **sem nunca ter sido respondida**.
   *
   * **O corte de tempo está certo para quem ele foi escrito** (a pessoa digitando de uma vez, três
   * mensagens em dois minutos) **e errado para este sinal**, porque confirmar presença não é uma
   * fala do momento: é um ESTADO que fica pendente até alguém tratar. Mesma família do
   * `pedeMaterial`, que lê a conversa inteira porque *"o pedido não vence com o dia"* (05/09).
   *
   * **O limite continua sendo a NOSSA última mensagem**, e não a conversa inteira: respondida, a
   * confirmação deixa de estar pendente — senão quem confirmou em julho seria pulado para sempre.
   *
   * **E o desfecho é o que torna esta troca barata:** presença confirmada é a tecla 2, *pular*, que
   * não manda nada e não conclui. Falso positivo aqui custa um contato na fila dele; falso negativo
   * custou o que a print mostra — a pessoa recebeu uma bênção genérica e o atendimento foi fechado,
   * tirando-a da lista que ele atende no fim.
   */
  const rajada = desdeNossaUltima(entrantes, nossaUltimaAt);
  if (!rajada.length) return null;

  const texto = rajada
    .map((m) => String(m?.texto || ''))
    .join(' ')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
  if (!texto) return null;

  /**
   * NÃO vai. Vem primeiro de propósito: a recusa quase sempre chega embalada em intenção boa
   * ("gostaria", "queria", "adoraria") e é a ressalva que decide.
   */
  const NAO_VAI = [
    /(^|[^\p{L}])(nao|nem)\s+(vou|irei|posso|consigo|da|vai\s+dar|tenho\s+como|conseguirei|poderei)/u,
    /(^|[^\p{L}])sem\s+(condicoes|condicao|como|tempo|possibilidade)/u,
    /(^|[^\p{L}])(gostaria|queria|adoraria|amaria)\s+.{0,40}?\bmas\b/u,
    /(^|[^\p{L}])infelizmente/u,
    /(^|[^\p{L}])(estarei|vou\s+estar|to)\s+(fora|viajando|trabalhando)/u,
    /(^|[^\p{L}])(outro|ja\s+tenho)\s+compromisso/u,
    /(^|[^\p{L}])fica\s+(para|pra)\s+(a\s+)?(proxima|outra)/u,

    /**
     * **A ida CONDICIONAL é uma recusa, na prática.**
     *
     * Anotação da Elsa Tonini (02/09/2026): *"Eu irei só se ele vier para Bento Gonçalves…"*. Ela
     * não vai ao evento que existe — vai a um que talvez nem aconteça. Relato dele: *"resposta ao
     * evento que não irá"*.
     *
     * Ficar em silêncio aqui é pior que responder: quem escreveu uma condição está esperando a
     * resposta dela, e o texto do "não tem problema" reconhece a intenção sem prometer nada.
     *
     * Vem junto das outras negativas, ANTES da lista do "vai", porque a condição é a ressalva —
     * e a ressalva é sempre o que decide, como o "gostaria… mas" logo acima.
     */
    /(^|[^\p{L}])(vou|irei|vamos|iria)\s+(so\s+)?(se|caso|quando)(\s|$)/u,
    /(^|[^\p{L}])so\s+(vou|irei|se\s+for|se\s+fosse)(\s|$)/u,
    /(^|[^\p{L}])(vou|irei)\s+(se|caso)\s+der(\s|$|\.)/u,
    /(^|[^\p{L}])se\s+(ele|voces?|vcs?)\s+vier/u,
    /(^|[^\p{L}])(esse|este|dessa|nessa)\s+(dia|data)\s+.{0,20}?nao/u,
  ];
  for (const padrao of NAO_VAI) if (padrao.test(texto)) return 'nao';

  /**
   * VAI. Só formas que afirmam presença — "sim" solto não basta, pode ser resposta a outra coisa.
   *
   * **"vamos" e "vou" soltos SAÍRAM daqui** (02/09/2026), e é a correção mais importante desta
   * função. O padrão anterior aceitava o verbo sozinho, e nesta base isso é grito de campanha:
   *
   *  - *"Juntos vamos"* (Eliane) → virava confirmação de presença, e ela recebeu o agradecimento
   *    de um evento que já tinha passado;
   *  - *"Vamos vencer Flávio"* (Mary) → a mesma coisa, e como ela não tinha cidade ainda recebeu o
   *    pedido de cadastro com preâmbulo de evento;
   *  - *"vou votar em vocês"* casava igual — é intenção de voto, não presença.
   *
   * Hoje o verbo precisa vir com o que o torna presença: **"sim"**, um lugar (**lá**, **aí**), ou um
   * verbo de comparecer. Ou ser a mensagem inteira, que é a resposta seca a "você vai?".
   *
   * Não dá para resolver isso pelo contexto ("só olhe se o convite saiu") porque o convite é um
   * modelo aprovado da plataforma e o painel não tem como reconhecê-lo pelo id — a mesma razão que
   * fez o pedido de dados ser reconhecido por invariante.
   */
  const VAI = [
    /**
     * **A mensagem INTEIRA é o verbo: a resposta seca a "você vai?"** — e "lá"/"sim" entram AQUI,
     * dentro dela, desde 12/09/2026.
     *
     * **"vou lá" solto SAIU da lista, e é a QUINTA vez que esta função aprende a mesma coisa.**
     * Print da Laura (12/09/2026), áudio de 1min16 de militância e oração: *"estão botando os
     * folhetos do 3 na minha tela, **eu vou lá**, rasgo tudo, boto no lixo"* — e a rodada PULOU o
     * contato. Relato dele: *"pulando sem motivo, não sei dizer o porquê"*, e não havia como saber:
     * pular não manda nada e não conclui, então a única pista era a tecla 2 na caixa.
     *
     * **"vou lá" é fala comum**, e não resposta a convite: *"vou lá no CRAS amanhã"*, *"vou lá ver
     * se resolvo"*, *"vou lá e falo com o prefeito"*. Medido: dos nove casos de fala comum do teste,
     * **cinco** casavam. Como MENSAGEM INTEIRA ela continua valendo — aí é a resposta seca — e
     * *"vou lá sim"* continua valendo em qualquer posição, porque o "sim" é que afirma.
     *
     * Antes dela saíram "vamos"/"vou" soltos (02/09), "confirmado" solto (04/09), "pode contar
     * comigo" (04/09) e "estaremos" solto (06/09). **A regra que fica: vocabulário de campanha —
     * e agora também fala do dia a dia — não é resposta ao convite.**
     */
    /^\s*(eu\s+)?(vou|irei|vamos)(\s+(la|ai|sim))?\s*[!.]*\s*$/u,
    /(^|[^\p{L}])(vou|irei|vamos)\s+sim(\s|$|!|,|\.)/u,
    /(^|[^\p{L}])(vou|irei|vamos)\s+(estar|comparecer|participar|ao\s+evento|na\s+agenda)/u,
    // "vou la SIM": o que afirma e o "sim", entao ele vale em qualquer posicao.
    /(^|[^\p{L}])(vou|irei|vamos)\s+(la|ai)\s+sim(\s|$|!|,|\.)/u,
    /**
     * **"Estaremos" SOZINHO saiu daqui, e é a QUARTA vez que esta lista aprende a mesma coisa.**
     *
     * Anotação da Geci (06/09/2026): *"Tamo junto estaremos de mãos dadas e venceremos amém"* — e
     * a rodada a PULOU como quem confirma presença em evento. Ele: *"não é evento, olhar os termos,
     * provavelmente estão muito vagos e sendo aplicados em contextos demais"*.
     *
     * O padrão tinha o qualificador em grupo OPCIONAL (`(\s+(la|ai|presente|junto|com voces))?`),
     * então o verbo sozinho bastava — e nesta base *"estaremos juntos"*, *"estaremos firmes"* e
     * *"estaremos de mãos dadas"* são grito de campanha, não resposta ao convite.
     *
     * Antes dela saíram **"vamos"/"vou"** (02/09, a Eliane e a Mary), **"confirmado"** (04/09, a
     * Nice) e **"pode contar comigo"** (04/09, o Guilherme). A regra que fica, e que já está escrita
     * três vezes acima: **vocabulário de campanha não é resposta ao convite.**
     *
     * **`junto` saiu junto dos qualificadores**, de propósito: *"estarei junto"* é a mesma frase que
     * `EXPRESSOES_DE_APOIO` reconhece como apoio, e foi por isso que o "pode contar comigo" foi
     * removido daqui. O que fica é o que só cabe num evento — um lugar, ou a presença dita.
     */
    /^\s*(estarei|estaremos)\s*[!.]*\s*$/u,
    /(^|[^\p{L}])(estarei|estaremos)\s+(la|ai|presente|presentes|com\s+voces|no\s+evento|na\s+agenda)(\s|$|!|,|\.)/u,
    /**
     * **"Confirmado" sozinho NÃO é confirmação de presença** — anotação da Nice (04/09/2026).
     *
     * Ela escreveu *"Nossos votos, estão confirmados: Capitão Martim para Deputado Estadual,
     * Capitão Zucco para Governador…"* — uma declaração de VOTO — e a rodada a pulou como quem
     * confirma presença em evento. Ele: *"pegou confirmação de evento sem contexto"*.
     *
     * O padrão anterior aceitava a palavra solta em qualquer posição, e nesta base "confirmado" é
     * dito de voto, de chapa e de agenda. Agora ela precisa vir **com o que a torna presença**
     * (presença, ida, participação, estar lá) ou **ser a mensagem inteira**, que é a resposta seca
     * a "você vai?".
     *
     * É o mesmo conserto que "vamos"/"vou" soltos levaram em 02/09, e pela mesma razão: o verbo
     * sozinho é vocabulário de campanha, não resposta ao convite.
     */
    /^\s*confirmad[oa]s?\s*[!.]*\s*$/u,
    /(^|[^\p{L}])(confirmo|confirmada|confirmado|confirmar)\s+(a\s+)?(minha\s+)?(presenca|ida|participacao)/u,
    /(^|[^\p{L}])presenca\s+(esta\s+)?confirmada/u,
    /(^|[^\p{L}])(estou|to)\s+confirmad[oa](\s|$|!|,|\.)/u,
    /**
     * **"Quero confirmar minha presença no evento: …"** — o texto do BOTÃO do anúncio de evento.
     *
     * Anotações da Elci e do Martin (03/09/2026), e é o caso mais embaraçoso possível: a regra que
     * manda pular quem confirma presença foi escrita hoje de manhã por causa da Elci, e **não
     * funcionava para ela** — `confirmaPresenca` não reconhecia a frase. Nenhum padrão daqui pega
     * "confirmar": eles esperam "confirmo", "confirmado", "presença confirmada".
     *
     * É a frase que o próprio anúncio gera, então é a forma mais comum que existe nesta base — e
     * era justamente a que faltava.
     */
    /(^|[^\p{L}])(quero|vou|gostaria\s+de|venho|pretendo)\s+confirmar\s+(a\s+)?(minha\s+)?presenca/u,
    /(^|[^\p{L}])confirmar\s+(a\s+)?(minha\s+)?presenca\s+(no|na|ao)\s+evento/u,
    /**
     * **"Pode contar comigo" SAIU daqui** — anotacao do Guilherme (04/09/2026).
     *
     * Ele escreveu *"Pode contar comigo e toda minha família somos muitos e somos Bolsonarista até
     * a morte"* e a rodada o PULOU como quem confirma presença em evento. Ele: *"não é evento,
     * somente apoiando"*.
     *
     * A frase está — corretamente — em `EXPRESSOES_DE_APOIO`, e é dali que ela deve decidir. Como
     * resposta ao convite ela é ambígua; como declaração de apoio, não é. É o terceiro apagamento
     * desta lista pelo mesmo motivo, depois de "vamos"/"vou" (02/09) e "confirmado" (04/09):
     * **vocabulário de campanha não é resposta ao convite.**
     */
    /(^|[^\p{L}])(com\s+certeza|certamente)\s+(vou|irei|estarei|estarei\s+la)/u,
    /(^|[^\p{L}])(vou|pretendo)\s+participar/u,
    /(^|[^\p{L}])(la|ai)\s+estarei/u,
  ];
  for (const padrao of VAI) if (padrao.test(texto)) return 'sim';

  return null;
}

/**
 * Alguém pedindo algo, sem dizer o quê.
 *
 * Print da Mari (31/08): *"Preciso da forca do senhor"* — e a caixa sugeria **mandar o modelo da
 * campanha**. Ele leu como *"provável pedido financeiro ou trabalho, vou perguntar em que posso
 * ajudar? para ter certeza"*.
 *
 * **É o caso de maior risco do projeto inteiro.** Pedido de dinheiro ou de emprego não pode
 * receber resposta automática (Lei 9.504/97, art. 41-A e 73), e material de campanha em cima de
 * quem está pedindo ajuda é pior do que não responder. Só que a frase não diz o que ela quer —
 * pode ser dinheiro, emprego, ou força política na luta dela.
 *
 * Como não se sabe, **não se responde: pergunta-se.** Perguntar não promete nada, não nega nada,
 * e é o que transforma uma frase ambígua em decisão informada dele.
 */
/**
 * **O que torna o pedido INDEFINIDO é o objeto dele.**
 *
 * Print da Odete (03/09/2026): *"Preciso do nome de um deputado federal que seja de direita"* — e a
 * rodada perguntou *"em que você precisa de ajuda?"*. Ele: *"interpretou 'preciso' fora de
 * contexto, já estava explicado"*. Ela disse exatamente o que queria, e na mensagem seguinte disse
 * que já tinha resolvido sozinha.
 *
 * O padrão era `preciso de|da|do` e mais nada — a regra se chama *"pediu algo sem dizer o quê"* e
 * não olhava o quê. É a mesma família do *"só mandou bom dia"* que pegava um desabafo de 437
 * caracteres: **nome de caixa que promete uma condição que a condição não verifica.**
 *
 * A lista de objetos é curta e é de PERMISSÃO — palavras que, sozinhas, não dizem o que a pessoa
 * quer: ajuda, força, apoio, socorro, uma mão. Entra também o objeto que é a própria pessoa
 * ("preciso do senhor", "preciso de vocês"), que é a forma da print da Mari.
 *
 * **Tentar reconhecer o objeto CONCRETO seria o caminho errado**: são infinitos, e errar para esse
 * lado devolve o problema — a frase volta a casar e a pergunta sai por cima de um pedido claro.
 */
const OBJETO_VAGO =
  '((uma?|a|o|sua|seu|tua|teu|nossa|vossa)\\s+)?(ajuda|ajudinha|for[çc]a|apoio|socorro|aux[íi]lio|m[ãa]o|senhor|senhora|voc[eê]s?|vcs?|ti)';

const PRECISA_DE_ALGO = [
  // "preciso da sua força", "preciso da forca do senhor", "preciso de uma ajuda"
  new RegExp(
    '(^|[^\\p{L}])(preciso|precisava|precisando|necessito)\\s+(de|da|do|duma|dum|das|dos)\\s+' +
      OBJETO_VAGO +
      '(\\P{L}|$)',
    'iu'
  ),
  // "conto com o senhor", "conto com sua ajuda"
  /(^|[^\p{L}])cont(o|ando)\s+com\s+(o\s+senhor|a\s+senhora|voc[eê]|sua|seu)/iu,
  // "o senhor pode me ajudar?", "vocês podem me ajudar"
  /(^|[^\p{L}])(pode|podem|poderia|poderiam|consegue|conseguem)\s+(me\s+)?ajudar/iu,
  // "me ajuda", "me ajude", "queria uma ajuda"
  /(^|[^\p{L}])me\s+ajud(a|e|ar)/iu,
  /(^|[^\p{L}])(queria|quero|gostaria\s+de)\s+(uma\s+|um\s+)?ajuda/iu,
  // "estou passando por", "estou numa situação", "estou desempregado"
  /(^|[^\p{L}])(t[oô]|estou|estamos)\s+(passando|numa|em\s+uma|desempregad)/iu,
];

/**
 * **A oferta desarma a mensagem inteira, e vem ANTES de qualquer teste de pedido.**
 *
 * Armadilha já registrada no `CLAUDE.md`: *"ajuda" é a mesma palavra dos dois lados da campanha*.
 * *"Quero ajudar"* é apoiador se oferecendo — o público principal. Um padrão que confunda os dois
 * põe metade da base na fila de revisão dele e o trabalho para.
 */
const OFERECE_AJUDA =
  /(^|[^\p{L}])(quero|queria|posso|gostaria\s+de|vou|estou\s+aqui\s+para|to\s+aqui\s+para)\s+(te\s+|lhe\s+|)?(ajudar|colaborar|contribuir|apoiar)/iu;

/**
 * A conversa pendente traz pedido de algo que ela não nomeou?
 *
 * @returns {{motivo:string, trecho:string}|null}
 */
export function pedeAlgoIndefinido(entrantes, nossaUltimaAt) {
  const rajada = rajadaFinal(entrantes, nossaUltimaAt);
  if (!rajada.length) return null;

  for (const msg of rajada) {
    const texto = String(msg?.texto || '').trim();
    if (!texto) continue;

    // A oferta desarma a mensagem inteira, antes de qualquer teste de pedido.
    if (OFERECE_AJUDA.test(texto)) continue;

    for (const padrao of PRECISA_DE_ALGO) {
      if (padrao.test(texto)) {
        return {
          motivo: 'pediu algo sem dizer o quê — pergunte antes de responder',
          trecho: texto.slice(0, 120),
        };
      }
    }
  }
  return null;
}

/**
 * Marcadores de DINHEIRO. Não é "ajuda": é dinheiro, e é isso que separa o pedido do agradecimento.
 *
 * A palavra "ajuda" sozinha é a mais comum desta base nos dois sentidos — *"em que posso ajudar"*,
 * *"vocês me ajudaram muito"*, *"obrigada pela ajuda"*. Uma regra que olhasse só ela mandaria a
 * negativa para quem estava agradecendo. Aqui o gatilho é o dinheiro estar na mensagem.
 */
const MARCADORES_DE_DINHEIRO = [
  // A chave PIX é a mais decisiva: ninguém manda a própria chave para o canal de um mandato a não
  // ser para receber. Print da Marli (02/09/2026): "Meu Pix 01757539005" e "50 me ajuda muito".
  /\bpix\b/i,
  // O valor inteiro, e não só o primeiro dígito: o motivo vai para a tela e "R$ 2" leria errado.
  /\br\$\s*\d[\d.,]*/i,
  /\b\d{1,4}\s*(?:reais|real|conto|pila)\b/i,
  /**
   * **O valor por EXTENSO** — anotação da Maira (04/09/2026): *"Qualquer mil reais já me ajuda"*,
   * duas vezes na mesma rajada, e a rodada mandou o caso para a tecla 6. Ele: *"está claro que é
   * pedido financeiro e não foi identificado"*.
   *
   * O padrão de cima exige DÍGITO antes de "reais", e quem escreve mil, cem ou quinhentos escreve
   * por extenso. A palavra do valor precisa vir colada em "reais" — "mil" sozinho é a quantidade
   * de tudo nesta base ("mil vezes", "mil abraços").
   */
  /\b(?:mil|cem|cento|duzentos|trezentos|quatrocentos|quinhentos|seiscentos|setecentos|oitocentos|novecentos)\s+(?:reais|real|conto|pila)\b/i,
];

/**
 * **Palavras de dinheiro que NÃO decidem sozinhas** — print da Elenir Minozzo (06/09/2026).
 *
 * Ela escreveu 858 caracteres de crítica política: *"MENOS DEPENDENTE DAS CESTAS BÁSICAS E SEM
 * SUBSÍDIOS DO GOVERNO FEDERAL"*, *"Tem que acabar com essas benesses e auxílios pecuniários"*,
 * *"TEMOS QUE DESMAMAR ESSES BEZERROS CRIADOS PELO PT"*, *"BASTA! Dinheiro ACABA."* — e recebeu **a
 * negativa de ajuda financeira**, o texto que explica que o mandato não pode doar dinheiro. Ele
 * apagou a mensagem.
 *
 * Medido: casou por **`\bdinheiro\b`**, na última frase. Ela estava dizendo o contrário de pedir.
 *
 * **`dinheiro`, `grana`, `empréstimo` e `doação` são o vocabulário de qualquer conversa sobre gasto
 * público nesta base** — que é metade do que chega. Ficam na mesma condição das NECESSIDADES: só
 * valem junto de um verbo de pedir.
 *
 * **O que continua decidindo sozinho é só o que ninguém escreve sem estar pedindo:** a chave PIX e
 * um valor concreto ("R$ 200", "200 reais", "mil reais"). É a mesma disciplina que separou o voto de
 * boa vontade da declaração de apoio, algumas horas antes.
 */
/**
 * **Alguém pedindo que NÓS gastemos dinheiro** — ver o bloco em `pedeAjudaFinanceira`.
 *
 * Os verbos são os de gastar por outro (comprar, pagar, custear, bancar, doar); o que os qualifica
 * é o SUJEITO ser nós, em três formas: o subjuntivo do pedido (*"preciso que compre"*), a segunda
 * pessoa direta (*"você pode comprar"*) e o pronome oblíquo (*"me compra"*, *"compra pra mim"*).
 */
const PEDIDO_PARA_A_GENTE_GASTAR = [
  /(^|[^\p{L}])(?:precis\w+|queria|quero|gostaria|seria|pe[çc]o|pedia)\s+(?:muito\s+)?que\s+(?:voc[êe]s?\s+|vcs?\s+|o\s+senhor\s+|a\s+senhora\s+|tu\s+|a\s+campanha\s+|o\s+mandato\s+)?(?:compre|comprem|comprasse|comprassem|pague|paguem|pagasse|pagassem|custeie|custeiem|banque|banquem|doe|doem|doasse|doassem)/iu,
  /(^|[^\p{L}])(?:voc[êe]s?|vcs?|o\s+senhor|a\s+senhora|tu)\s+(?:n[ãa]o\s+)?(?:pode|podem|poderia|poderiam|consegue|conseguem|conseguiria|conseguiriam)\s+(?:me\s+)?(?:comprar|pagar|custear|bancar|doar)/iu,
  /(^|[^\p{L}])tem\s+como\s+(?:voc[êe]s?\s+)?(?:me\s+)?(?:comprar|pagar|custear|bancar|doar)/iu,
  /**
   * **"Me AJUDAR a comprar"** (22/09/2026, print dele: *"Vc não consegue me ajudar comprar as fitas
   * HGT"*). O verbo de ajudar no meio fazia as formas de cima não casarem, e o "a" sumido também. O
   * sujeito continua sendo NÓS: *"ajudar a pagar"* dito por ela sobre o filho não é pedido.
   */
  /(^|[^\p{L}])(?:(?:voc[êe]s?|vcs?|o\s+senhor|a\s+senhora|tu)\s+(?:n[ãa]o\s+)?(?:pode|podem|poderia|poderiam|consegue|conseguem|conseguiria|conseguiriam)\s+)?me\s+(?:ajuda|ajudar|ajudaria|ajude)\s+(?:a\s+)?(?:comprar|pagar|custear|bancar)/iu,
  /(^|[^\p{L}])(?:me\s+(?:compra|comprar|compre|paga|pagar|pague)|(?:compra|comprar|compre|paga|pagar|pague|doa|doar|doe)\s+(?:pra|para)\s+mim)/iu,
];

/**
 * **Pedir que a gente CONSIGA uma coisa** — ver o bloco em `pedeAjudaFinanceira`.
 *
 * `NAO_E_COISA` são as palavras que se pede à equipe sem pedir um bem: informação e contato. Ela é
 * curta e fechada de propósito — o que ela protege é a diferença entre *"consegue uma bota"* e
 * *"consegue o número dele"*.
 */
const NAO_E_COISA =
  /^(?:link|numero|contato|telefone|whats|whatsapp|endereco|informacao|informacoes|data|horario|agenda|nome|resposta|retorno|resultado|comprovante|documento)\b/;

/**
 * **O sujeito é OBRIGATÓRIO, e foi a medição que obrigou.** Sem ele, *"vamos conseguir a vitória"* —
 * grito de campanha, o vocabulário mais comum desta base — virava pedido de doação. É a quinta vez
 * que este arquivo aprende a mesma coisa (o "vamos", o "confirmado", o "pode contar comigo", o
 * "estarei"): **verbo sozinho é fala de campanha; o que faz dele um pedido é ele ser dirigido a
 * NÓS.**
 */
const PEDIR_QUE_A_GENTE_CONSIGA =
  /(^|[^\p{L}])(?:(?:voc[êe]s?|vcs?|o\s+senhor|a\s+senhora|tu)\s+|se\s+(?:voc[êe]s?|vcs?)\s+|me\s+)(?:consegue|conseguem|conseguir|conseguiria|conseguiriam|arruma|arrumar|arranja|arranjar|doa|doar)\s+(?:me\s+)?(?:um|uma|uns|umas|o|a|os|as)\s+(\p{L}{3,})/iu;

const DINHEIRO_QUE_PRECISA_DO_VERBO = [
  /\bdinheiro\b/i,
  /\bgrana\b/i,
  /\bempr[ée]stimo\b/i,
  /\bdoa[çc][ãa]o\b/i,
];

/**
 * Coisas que se pede quando falta o básico. Sozinhas não bastam — "tomei meu remédio" não é pedido.
 * Só valem junto de um verbo de pedir, que é o que separa relatar de pedir.
 */
const NECESSIDADES = [
  /\bcesta\s*b[áa]sica\b/i,
  /\brem[ée]dio?s?\b/i,
  /\bmedicamento?s?\b/i,
  /\bg[áa]s\b/i,
  /\balimento?s?\b/i,
  /**
   * **O aluguel e a farmácia** — anotação da Maira (04/09/2026): *"só o aluguel e 500"*, *"eu tenho
   * que comer paga farmácia"*, junto de *"me consegue eu pago"*. São a mesma família da cesta
   * básica: o que se paga quando o dinheiro acabou. Continuam exigindo o verbo de pedir, senão
   * *"pago meu aluguel em dia"* viraria pedido.
   */
  /\baluguel\b/i,
  /\bfarm[áa]cia\b/i,
  /\bconta\s+de\s+(?:luz|[áa]gua|energia)\b/i,
];

/**
 * **`me ajuda` nunca casou aqui, e o `\b` final era a causa** — achado em 06/09/2026, medindo o
 * conserto da Elenir.
 *
 * O padrao era `\b(...|me\s+ajud|...)\b`: o `\b` de fechamento exige uma fronteira depois de
 * "ajud", e em "me ajuda" vem um "a". *"Me ajuda com um dinheiro"* passava batido, e o caso da
 * Marli (02/09) so era pego porque ela mandou o PIX junto.
 *
 * E a mesma armadilha da fronteira de palavra que este arquivo ja registrou duas vezes -- aqui pela
 * terceira, agora num RADICAL truncado de proposito. **Radical nao leva `\b` no fim.**
 */
const VERBO_DE_PEDIR =
  /(^|[^\p{L}])(precis(?:o|ava|ando|amos)|necessito|me\s+ajud|ajuda\s*r?\s*me|pode(?:ria|m)?\s+(?:me\s+)?ajudar|consegue|tem\s+como|manda|envia|faz\s+um)/iu;

/**
 * A conversa pendente traz pedido de DINHEIRO ou do que se compra com ele?
 *
 * Relato dele (02/09/2026), com a print da Marli: *"aqui está claro ela deu o pix dela e pediu 50,
 * caso de mandar a mensagem negando apoio financeiro"*. A rodada sugeria a tecla 9 — *"pediu algo
 * sem dizer o quê"* —, que é a pergunta de quem ainda não sabe o que a pessoa quer. Ali já se
 * sabia.
 *
 * **Por que não bastou acrescentar palavras na caixa do quadro:** ela casava por trecho contido
 * ("me ajuda com"), e a Marli escreveu "me ajuda muito". Palavra a palavra, a lista nunca fecha —
 * e o que decide aqui manda uma NEGATIVA para eleitor, então precisa de teste, não de sorte.
 *
 * A regra tem duas portas: marcador de dinheiro sozinho basta; necessidade material precisa de
 * verbo de pedir junto.
 *
 * @returns {{motivo:string, trecho:string}|null}
 */
export function pedeAjudaFinanceira(entrantes, nossaUltimaAt) {
  const rajada = rajadaFinal(entrantes, nossaUltimaAt);
  if (!rajada.length) return null;

  // A fala de dentro de um VÍDEO ou de um áudio encaminhado é de outra pessoa (o João G., 27/11/2026:
  // a transcrição de um vídeo sobre manipulação do clima virou pedido de dinheiro e tirou da frente a
  // mensagem do momento). O pedido é o que ELA escreve ou fala.
  const textos = rajada
    .filter((m) => String(m?.tipo || 'TEXT').toUpperCase() !== 'VIDEO' && !m?.encaminhado)
    .map((m) => String(m?.texto || '').trim()).filter(Boolean);
  if (!textos.length) return null;

  // A rajada inteira, porque o pedido vem partido: a chave numa mensagem e o valor na seguinte.
  const conversa = textos.join(' \n ');

  // Quem oferece ajuda não está pedindo — mesma guarda do `pedeAlgoIndefinido`.
  if (OFERECE_AJUDA.test(conversa)) return null;

  for (const padrao of MARCADORES_DE_DINHEIRO) {
    const m = padrao.exec(conversa);
    if (m) {
      return {
        motivo: `pediu ajuda financeira (escreveu "${m[0].trim()}") — vale a resposta que nega com respeito`,
        trecho: conversa.slice(0, 160),
      };
    }
  }

  /**
   * **Pedir que a gente COMPRE alguma coisa — sem lista de objetos, de propósito.**
   *
   * Print da Cleo (08/09/2026): *"Eu preciso que compre um encosto Rumer ali na ortoponto aí em
   * Porto Alegre"* e *"Uma Loja de venda de cadeira de Roda aí em Porto Alegre"*. Medido antes de
   * mexer: **os oito detectores devolveram null** — o verbo dispara (`preciso`), mas o OBJETO tem
   * que estar em `NECESSIDADES`, e encosto ortopédico e cadeira de rodas não estão. O pedido dela é
   * mais explícito que os que estão na lista: ela diz *"preciso que compre"* e nomeia a loja.
   *
   * **Acrescentar os dois objetos seria a quarta vez que esta base aprende que a lista não fecha**
   * (as formas de perguntar, o vocabulário de campanha, o que é "material"). O invariante aqui não é
   * o item: é a CONSTRUÇÃO — alguém pedindo que NÓS gastemos dinheiro. Ela vale para geladeira,
   * colchão, consulta e cadeira de rodas sem que ninguém precise prever o item.
   *
   * **As duas guardas que sustentam isto, e é nelas que mora o risco:**
   *
   *  - **o sujeito é NÓS.** *"preciso comprar um encosto"* (ela compra), *"onde posso comprar"*,
   *    *"vou comprar"* e *"comprei"* não casam — o que casa é `que compre`, `você pode comprar`,
   *    `me compra`. Note que `posso` não bate em `pode` por causa da fronteira de palavra.
   *  - **é PEDIDO, não notícia.** *"eles compram votos"* é fala política desta base e fica de fora,
   *    porque a terceira pessoa não é nenhuma das formas acima.
   */
  /**
   * **"Viu se vc conseguir uma bota de gaúcho, número 42"** — print do Oseias (09/09/2026).
   *
   * Pedir que a gente CONSIGA uma coisa é pedir doação, e a regra é dele: *"nossa lista é pequena do
   * que podemos dar, que é (folhetos, adesivos etc); todo o resto entra como pedido de emprego,
   * ajuda, doação"*. Medido antes: os três detectores devolviam null, e o rascunho ofereceu o
   * endereço e o repasse à equipe de materiais — o caso da Cleo se repetindo com outro objeto.
   *
   * **A guarda é a LISTA DE PERMISSÃO do material**, e é ela que faz esta regra ser segura sem
   * enumerar objetos: havendo palavra de material na rajada, isto não decide nada e `pedeMaterial`
   * resolve. É o mesmo par de listas do prompt, e são a MESMA lista.
   *
   * **Duas guardas de forma, e é nelas que mora o risco:** o verbo tem que ser de OBTER (conseguir,
   * arrumar, arranjar, doar) — *"você consegue verificar"* é fazer, não obter —, e o que vem depois
   * tem que ser **artigo + coisa**, nunca informação (*"consegue o link"*, *"consegue o número"*).
   */
  // Roupa tem detector proprio (`pedeRoupa`) e resposta propria: nao e pedido de doacao comum.
  const consiga = OBJETO_DE_MATERIAL.test(conversa) || new RegExp(OBJETO_DE_ROUPA.source, 'i').test(semAcentos(conversa))
    ? null
    : PEDIR_QUE_A_GENTE_CONSIGA.exec(conversa);
  if (consiga && !NAO_E_COISA.test(consiga[2] || '')) {
    const m = consiga;
    return {
      motivo: `pediu que a gente conseguisse um bem ("${m[0].trim()}") — vale a resposta que nega com respeito`,
      trecho: conversa.slice(0, 160),
    };
  }

  for (const padrao of PEDIDO_PARA_A_GENTE_GASTAR) {
    const m = padrao.exec(conversa);
    if (m) {
      return {
        motivo: `pediu que a gente pagasse por algo ("${m[0].trim()}") — vale a resposta que nega com respeito`,
        trecho: conversa.slice(0, 160),
      };
    }
  }

  /**
   * **O verbo tem de estar PERTO do que se pede** (o Armindo, 26/11/2026): um texto político repassado
   * tinha "quando não CONSEGUE rebater o fato" e, três frases depois, "o Lula gastou DINHEIRO do
   * BNDES" — e virou pedido de dinheiro. A janela é a do pedido partido em duas mensagens curtas
   * ("preciso de ajuda" / "pra comprar remédio"), não a de um texto inteiro.
   */
  const verbo = new RegExp(VERBO_DE_PEDIR.source, 'giu');
  let v;
  while ((v = verbo.exec(conversa))) {
    const perto = conversa.slice(Math.max(0, v.index - 60), v.index + v[0].length + 120);
    // As duas listas que precisam do verbo: o que se compra, e as palavras genéricas de dinheiro.
    for (const padrao of [...NECESSIDADES, ...DINHEIRO_QUE_PRECISA_DO_VERBO]) {
      const m = new RegExp(padrao.source, padrao.flags.replace('g', '')).exec(perto);
      if (m) {
        return {
          motivo: `pediu ${m[0].trim()} — vale a resposta que nega com respeito`,
          trecho: conversa.slice(0, 160),
        };
      }
    }
  }

  return null;
}

/**
 * **Ela quer TRABALHAR para o mandato** — e o texto que nega isso já existia sem ninguém acioná-lo.
 *
 * Anotação do Kelvem Marinho (02/09/2026): *"Queria saber como faz para trabalhar para vc aqui em
 * são gabriel"* e, na mensagem seguinte, *"No caso vcs não pagam"*. A rodada agradeceu e concluiu.
 * Relato dele: *"a pessoa está perguntando como trabalhar pra nós e nós estamos trabalhando somente
 * com voluntários sem dinheiro envolvido"*.
 *
 * `pedido-emprego` existe desde sempre, está entre os `RESTRITOS` que a IA não pode escolher e tem
 * etiqueta própria — **mas nada no quadro o alcançava.** Era resposta escrita, revisada e parada.
 *
 * Por que isto pesa mais que uma sugestão errada comum: prometer emprego a eleitor é proibido pela
 * Lei 9.504/97, e um agradecimento genérico em cima de *"vocês pagam?"* soa como sim.
 *
 * **Lê a rajada inteira**, pelo mesmo motivo de `pedeAjudaFinanceira`: o pedido vem partido — a
 * pergunta numa mensagem e o "vocês pagam" na seguinte, que foi exatamente o caso dele.
 */
/**
 * **Quem se oferece para trabalhar PARA NÓS** — ver o `tipo` em `pedeEmprego`.
 *
 * Print do Luciano (09/09/2026): *"Posso trabalhar aqui para o Capitão Martim"*. Duas coisas
 * faltavam, e as duas são lições já registradas neste arquivo:
 *
 *  - **o NOME do candidato não estava na lista de objetos** (só `deputado` e `candidato`) — é a
 *    mesma correção que `INSULTO_AO_ALIADO` levou em 08/09, onde só os apelidos contavam;
 *  - **`trabalhar` tinha de vir COLADO na preposição**, e ele escreveu *"trabalhar AQUI para"*.
 */
/**
 * **Só o VERBO, nunca o substantivo.** `trabalh\w*` pegava *"o trabalho de vocês é ótimo"* — que é
 * elogio, e é uma das frases mais comuns desta base. O teste da guarda acusou na hora.
 */
/**
 * **O POSSESSIVO também é peça separada** — anotação da Solange (08/09/2026, lida em 10/09):
 * *"posso trabalhar na SUA campanha"* devolvia null. É a lição do "trabalhar NA campanha" (05/09)
 * uma peça adiante: preposição, artigo e possessivo não vêm colados.
 */
const TRABALHAR_PARA_NOS =
  /(^|[^\p{L}])(trabalhar|trabalhando)\s+(\S+\s+)?(para|pra|com|no|na|em|de)\s+(o\s+|a\s+|um\s+|uma\s+)?(sua\s+|seu\s+|tua\s+|teu\s+)?(voce|voces|vc|vcs|ti|mandato|gabinete|campanha|deputado|candidato|capitao|martim)/u;

/**
 * **"E combinarmos quanto vou ganhar"** — a metade que torna a oferta remunerada, e a que a regra
 * dele responde.
 *
 * **O comentário que estava aqui dizia *"sozinha ela não decide nada: só é lida depois de
 * `QUER_TRABALHAR` já ter casado"* — e era FALSO**: a constante era um dos itens de
 * `QUER_TRABALHAR`, então decidia sozinha. É o "comentário que descreve a ordem não é a ordem"
 * (01/09/2026) numa lista. Hoje são duas: `REMUNERACAO_DO_TRABALHO` decide, `PRECO_SOLTO` não, e
 * a promessa do comentário virou código.
 */
/**
 * **Falar do ARRANJO de trabalho.** Estas formas dizem sozinhas que o assunto é trabalhar: ninguém
 * pergunta o próprio salário, se é remunerado ou quanto VAI GANHAR sobre outra coisa. São as que
 * continuam valendo como gatilho em `QUER_TRABALHAR`, e é por elas que *"é remunerado ou
 * voluntário?"* continua sendo pedido — guarda literal, registrada em 05/09/2026.
 */
const REMUNERACAO_DO_TRABALHO =
  /(^|[^\p{L}])(quanto\s+(vou|vamos|eu)\s+(ganh|receb)|qual\s+(o\s+)?(salario|pagamento)|combinar\w*\s+(o\s+)?(valor|quanto|pagamento)|remunera|ser\s+pago|sou\s+pago)/u;

/**
 * **PERGUNTA DE PREÇO, que é outra coisa** — print dele (15/10/2026). O contato mandou uma foto e
 * escreveu só *"Quanto paga?"*; o detector leu *"quer trabalhar para a campanha"* e a IA respondeu
 * negando contratação. Ele: *"a conversa era um provável engano de remetente"*.
 *
 * *"Quanto paga?"*, *"quanto vocês pagam?"* e *"qual o valor?"* são o que se pergunta a QUALQUER
 * anúncio de venda — não dizem nada sobre trabalhar para nós. **Por isso elas saíram de
 * `QUER_TRABALHAR` e só contam depois que outra forma já casou**, que é exatamente o que o
 * comentário abaixo sempre prometeu e não era verdade: `MENCIONA_REMUNERACAO` era um dos itens da
 * lista e decidia sozinha.
 *
 * Medido: sem esta separação, *"Quanto paga?"* solto devolvia `{tipo: 'campanha'}` — e a linha do
 * Andamento dizia *"quer trabalhar para a campanha"* sobre quem nunca escreveu isso.
 */
const PRECO_SOLTO = /(^|[^\p{L}])(quanto\s+(voces\s+)?(paga|pagam)|qual\s+(o\s+)?valor)/u;

/**
 * As duas juntas, e só para decidir o TIPO depois que `QUER_TRABALHAR` já casou: aí *"e combinamos
 * quanto vou ganhar"* e *"quanto vocês pagam"* significam a mesma coisa — ela espera ser paga.
 */
const MENCIONA_REMUNERACAO = new RegExp(`${REMUNERACAO_DO_TRABALHO.source}|${PRECO_SOLTO.source}`, 'u');

const QUER_TRABALHAR = [
  /(^|[^\p{L}])(como|onde)\s+(faz|faco|fazer|posso|consigo)\s+.{0,20}?trabalhar/u,
  /**
   * **"Posso trabalhar aqui para o Capitão Martim"** — a oferta direta, que não casava com nada.
   * O padrão de baixo exige `trabalhar` colado na preposição e não conhece o NOME dele.
   */
  TRABALHAR_PARA_NOS,
  /** Falar de quanto vai ganhar, depois de falar em trabalhar, é a mesma conversa. */
  REMUNERACAO_DO_TRABALHO,
  /**
   * **O ARTIGO estava colado no substantivo, e isso apagava as tres formas mais naturais.**
   *
   * A lista dizia `(no|na) + (o mandato|a campanha)` -- e "no o mandato" nao existe. Ou seja:
   * *"trabalhar NA campanha"*, *"trabalhar NO mandato"* e *"trabalhar NO gabinete"* nunca casaram,
   * embora *"trabalhar para a campanha"* casasse. Print dele (05/09/2026): *"Vc esta chamando
   * gente pra trabalhar na campanha tou precisando"* -- *"nao pegou o contexto"*.
   *
   * Hoje a preposicao e o artigo sao pecas separadas, que e o que a gramatica pede.
   */
  /(^|[^\p{L}])trabalhar\s+(para|pra|com|no|na|em|de)\s+(o\s+|a\s+|um\s+|uma\s+)?(voce|voces|vc|vcs|ti|mandato|gabinete|campanha|deputado|candidato)/u,
  /**
   * **"Voces estao contratando?"** -- a pergunta pela vaga sem a palavra vaga. E a forma da print
   * de 05/09/2026, e o que a torna pedido e ela perguntar se a campanha esta CHAMANDO gente.
   */
  /(^|[^\p{L}])(esta|estao|estas|ta|tao|voces|vcs|vc)\s+.{0,12}?(chamando|contratando|selecionando|recrutando|precisando\s+de)\s+(gente|pessoa|pessoas|pessoal|alguem|funcionari|volunta)/u,
  /(^|[^\p{L}])(preciso|procuro|procurando|quero|queria|busco)\s+.{0,15}?(emprego|trabalho|vaga)/u,
  /(^|[^\p{L}])(arrumar|conseguir|indicar|arruma|consegue|indica)\s+.{0,15}?(emprego|vaga|trabalho)/u,
  /(^|[^\p{L}])(alguma|tem|teria|tem\s+alguma)\s+vaga/u,
  /**
   * *"Tem trabalho ai?"* (Vivi Gutierrez, 02/09/2026) -- e a forma mais curta e mais comum de
   * perguntar, e nao casava com nada: ela foi CONCLUIDA EM SILENCIO. Relato dele: *"ela fez uma
   * pergunta, nunca concluir sem responder"*.
   *
   * Exige o "tem/teria/tera" na frente para nao pegar "o trabalho de voces e otimo", que a lista de
   * guarda ja cobre por outro lado.
   */
  /(^|[^\p{L}])(tem|teria|tera)\s+(algum\s+|alguma\s+)?(trabalho|emprego|servico)(\s|$|\?|\.)/u,
  /(^|[^\p{L}])(meu|o)\s+curriculo/u,
  /(^|[^\p{L}])(voces|vcs)\s+(pagam|remuneram)/u,
  /(^|[^\p{L}])(e|eh)\s+(remunerado|voluntario\s+ou)/u,
  /(^|[^\p{L}])tem\s+(salario|remuneracao)/u,
];

/**
 * O que NÃO é pedido de trabalho, por mais que a palavra apareça.
 *
 * "vamos trabalhar juntos" e "obrigado pelo seu trabalho" são a fala mais comum desta base — a
 * mesma razão da lista de negativas benignas em `semInteresse`. Sem esta guarda, o texto que NEGA
 * emprego sairia para quem estava elogiando.
 */
const NAO_E_PEDIDO_DE_TRABALHO = [
  /(^|[^\p{L}])(vamos|bora|precisamos)\s+trabalhar\s+(juntos|unidos)/u,
  /(^|[^\p{L}])(obrigad|parabens|admiro|gosto|agradeco).{0,30}?trabalho/u,
  /(^|[^\p{L}])(pelo|do|seu|teu)\s+(belo\s+)?trabalho/u,
  /(^|[^\p{L}])(bom|otimo|excelente)\s+trabalho/u,
  /**
   * **Quem se OFERECE nao esta pedindo emprego** -- e o texto que nega comeca com *"procurar
   * trabalho cansa"*, que seria a resposta errada para quem escreveu que quer ajudar de graca.
   *
   * A guarda e literal de proposito: *"e remunerado ou voluntario?"* continua sendo pedido, e esta
   * na lista de cima. O que sai daqui e a AFIRMACAO de que ela nao quer nada em troca.
   */
  /(^|[^\p{L}])(sou|como|quero\s+ser|posso\s+ser)\s+voluntari/u,
  /(^|[^\p{L}])(de\s+graca|sem\s+ganhar\s+nada|sem\s+receber\s+nada|nao\s+quero\s+nada\s+em\s+troca)/u,
];

export function pedeEmprego(entrantes, nossaUltimaAt) {
  const rajada = rajadaFinal(entrantes, nossaUltimaAt);
  if (!rajada.length) return null;

  const conversa = rajada
    .map((m) => String(m?.texto || '').trim())
    .filter(Boolean)
    .join(' \n ')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
  if (!conversa) return null;

  for (const guarda of NAO_E_PEDIDO_DE_TRABALHO) if (guarda.test(conversa)) return null;

  for (const padrao of QUER_TRABALHAR) {
    const m = padrao.exec(conversa);
    if (m) {
      /**
       * **São DOIS casos com respostas opostas, e eles viviam num sinal só.**
       *
       * Print do Luciano (09/09/2026): *"Posso trabalhar aqui para o Capitão Martim"*, *"Já
       * trabalhei para outros candidatos e consegui muitos votos"*, *"Mais preciso de material"*,
       * *"E combinarmos quanto vou ganhar"*. Ele é MILITANTE se oferecendo — e a resposta pronta
       * que existia manda para o SINE, o CRAS e o Emprega Brasil, que não tem nada a ver.
       *
       *  - **`campanha`**: quer trabalhar PARA NÓS. A resposta é a dele, de 09/09: *"trabalhamos
       *    somente com voluntários, sem remuneração; e caso tenha interesse, dar o endereço"*.
       *  - **`emprego`**: procura trabalho, e aí o caminho é o SINE.
       *
       * O sinal continua sendo um só (duas caixas para a mesma situação divergem na primeira
       * semana); quem escolhe o TEXTO é o painel, como a tecla 4 faz com o evento.
       */
      const tipo = MENCIONA_REMUNERACAO.test(conversa) || TRABALHAR_PARA_NOS.test(conversa) ? 'campanha' : 'emprego';
      return {
        tipo,
        motivo:
          tipo === 'campanha'
            ? `quer trabalhar para a campanha ("${m[0].trim()}") — vale a resposta do trabalho voluntário`
            : `perguntou sobre trabalhar no mandato ("${m[0].trim()}") — vale a resposta que explica e nega`,
        trecho: conversa.slice(0, 160),
      };
    }
  }
  return null;
}

/**
 * **Texto escrito pela PLATAFORMA e entregue como se fosse a pessoa.**
 *
 * Duas anotações de 02/09/2026, e a primeira é a mais grave que apareceu até agora:
 *
 *  - **Carlos** — a mensagem dele era um áudio, e o que chegou no lugar foi *"Não foi possível
 *    transcrever este áudio"*. `semInteresse` leu o "Não foi possível" como recusa: ele foi
 *    **etiquetado como sem interesse e concluído em silêncio**, sendo apoiador do anúncio. Etiqueta
 *    permanente errada, no CRM, num eleitor real;
 *  - **Vera** — duas mensagens *"*Atenção:* o tipo da mensagem enviada pelo contato não é
 *    suportado."* viraram "escreveu apoio em mensagem própria", e ela recebeu o modelo em cima de
 *    um aviso de erro.
 *
 * A plataforma injeta esses textos no fluxo do contato, então para nós eles chegam idênticos a uma
 * mensagem dela. **Nenhum parser tem como saber**: é ruído com forma de fala.
 *
 * Quem chama esvazia o `texto` e marca `sistema: true` em vez de descartar a mensagem — descartar
 * apagaria o fato de que ela mandou ALGUMA coisa (um áudio, uma figura), e "não escreveu nada" é
 * informação diferente de "não mandou nada".
 */
const MENSAGENS_DA_PLATAFORMA = [
  /nao\s+foi\s+possivel\s+transcrever/,
  /o\s+tipo\s+da\s+mensagem\s+enviada\s+pelo\s+contato\s+nao\s+e\s+suportado/,
  /mensagem\s+(nao\s+suportada|apagada|removida)/,
  /esta\s+mensagem\s+foi\s+apagada/,
  /**
   * **"O contato respondeu a uma mensagem que não foi encontrada na base de dados, solicite mais
   * informações ao contato."** — print dele (15/10/2026). Quarta da mesma família (o Carlos e a
   * Vera em 02/09, o FAQ do WhatsApp em 05/09): a plataforma escreve no fluxo do CONTATO e nós
   * lemos como fala dela.
   *
   * **Esta é a pior de ler como fala dela, porque ela dá uma ORDEM** — *"solicite mais informações
   * ao contato"* — sentada no meio da conversa. Texto que manda fazer alguma coisa, chegando pelo
   * lado de quem escreve, é exatamente o que não pode virar insumo de resposta.
   *
   * O recorte é a frase do meio (*"não foi encontrada na base de dados"*), que é da plataforma e
   * ninguém escreve conversando; a abertura e o fecho mudam de redação.
   */
  /nao\s+foi\s+encontrada\s+na\s+base\s+de\s+dados/,
  /**
   * O asterisco e OBRIGATORIO: a plataforma escreve em negrito (`*Atencao:*`), e gente escreve
   * "Atencao para o que eu vou dizer" sem ele. Sem exigir a marca, a frase mais comum de quem vai
   * desabafar virava ruido de sistema e o texto dela era apagado.
   */
  /^\*atencao/,
  /**
   * **"Aguardando mensagem. Essa ação pode levar alguns instantes."** — print dele (05/09/2026), e
   * o estrago desta foi o pior tipo: o aviso traz o link do `faq.whatsapp.com`, o parser leu a URL
   * como resposta ao formulário e **"faq.whatsapp.com" foi gravado no campo Cidade** de uma
   * eleitora real. A tela ainda oferecia *"Este é o grupo de faq.whatsapp.com"*.
   *
   * É a mesma família do Carlos e da Vera (02/09): a plataforma escreve no fluxo do contato e nós
   * lemos como fala dela. A diferença aqui é que o ruído carrega um LINK, e link vira dado.
   *
   * O `saiba mais` fica junto na alternativa porque a primeira parte muda de redação com o idioma
   * do aparelho; as duas juntas não aparecem em fala de gente.
   */
  /^\s*(⏳\s*)?aguardando\s+mensagem/,
  /essa\s+acao\s+pode\s+levar\s+alguns\s+instantes/,
];

export function ehMensagemDaPlataforma(texto) {
  const plano = String(texto || '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
  if (!plano) return false;
  return MENSAGENS_DA_PLATAFORMA.some((p) => p.test(plano));
}

/**
 * **Um teto para a densidade do áudio, e ele é de propósito alto.**
 *
 * Medido na conversa da Irene: um áudio de 23 segundos ocupava 189.932 bytes — cerca de 8.200
 * bytes por segundo, que é o mp3 de voz que a plataforma guarda. Aqui vai o **dobro**, e o dobro
 * é o que torna a conta segura: com 16.000, a duração estimada sai pela METADE da real, então a
 * regra sempre erra para o lado de NÃO acusar encaminhamento.
 */
const BYTES_POR_SEGUNDO_DE_AUDIO = 16000;

/** Dois áudios seguidos pertencem ao mesmo lote enquanto a distância entre eles for pequena. */
const LOTE_MS = 60_000;

/**
 * Folga da conta, em milissegundos. Cobre a imprecisão da estimativa por tamanho e o tempo que a
 * pessoa leva entre gravar e apertar enviar. Quinze segundos é muito para um erro de arredondamento
 * e pouco para os quase três minutos de fala que chegaram em dois segundos no caso real.
 */
const FOLGA_DE_GRAVACAO_MS = 15_000;

/**
 * **Marca os áudios que NÃO PODEM ter sido gravados ali: eles foram encaminhados.**
 *
 * Print da Irene (07/09/2026). Ela mandou cinco áudios que somam quase três minutos de fala, e os
 * cinco chegaram **em dois segundos**; o conteúdo era conversa de outras pessoas, e a IA respondeu
 * uma pergunta que estava dentro de um deles. Foi ele quem nomeou o critério, e ele é aritmética:
 * *"realmente não é possível áudios com aquele tempo naquele espaço de tempo"*.
 *
 * **A conta:** o PRIMEIRO áudio do lote pode ter sido gravado antes da janela começar — os
 * outros, não. Então o tempo mínimo que o lote levaria para nascer ali é a soma das durações
 * **menos a do primeiro**. Se a janela de chegada for menor que isso, alguém encaminhou.
 *
 * **O relógio é o do WhatsApp (`ts`), não o da plataforma.** É a diferença que separa o
 * encaminhamento do único falso positivo real: aparelho sem rede entrega tudo junto ao reconectar,
 * e aí o `createdAt` é o mesmo para todos, mas os `ts` continuam espalhados como as gravações
 * foram. Sem `ts`, cai no `at`.
 *
 * **Só ÁUDIO.** Vídeo já é repasse por `ehRepasse`, e a densidade de bytes por segundo dele é
 * outra ordem de grandeza — a mesma conta ali acusaria dois vídeos quaisquer.
 *
 * Áudio sem tamanho não é julgado: sem os bytes não há duração, e o padrão é não acusar.
 *
 * Devolve uma lista nova; não mexe na que recebeu.
 */
export function marcarLoteEncaminhado(entrantes) {
  const lista = (entrantes || []).map((m) => ({ ...m }));
  const quando = (m) => new Date(m?.ts || m?.at || 0).getTime() || 0;

  let i = 0;
  while (i < lista.length) {
    const ehAudio = (m) => String(m?.tipo || '').toUpperCase() === 'AUDIO' && Number(m?.bytes) > 0 && quando(m) > 0;
    if (!ehAudio(lista[i])) {
      i++;
      continue;
    }

    // O lote: áudios seguidos, cada um perto do anterior.
    let fim = i;
    while (fim + 1 < lista.length && ehAudio(lista[fim + 1]) && quando(lista[fim + 1]) - quando(lista[fim]) <= LOTE_MS) {
      fim++;
    }

    const lote = lista.slice(i, fim + 1);
    if (lote.length >= 2) {
      const duracaoMs = (m) => (Number(m.bytes) / BYTES_POR_SEGUNDO_DE_AUDIO) * 1000;
      const soma = lote.reduce((t, m) => t + duracaoMs(m), 0);
      const necessario = soma - duracaoMs(lote[0]);
      const janela = quando(lote[lote.length - 1]) - quando(lote[0]);
      if (janela + FOLGA_DE_GRAVACAO_MS < necessario) {
        for (let k = i; k <= fim; k++) lista[k].encaminhado = true;
      }
    }

    i = fim + 1;
  }

  return lista;
}

/**
 * **Quer falar com o DEPUTADO em pessoa, ou quer o contato dele.**
 *
 * Pedido dele (08/09/2026), com o print do pastor que escreveu *"Gostaria de falar com deputado sou
 * pastor Cesar de santa Maria"* e a resposta que ele digitou à mão: em período eleitoral o encontro
 * é nos eventos da agenda, e o WhatsApp pessoal não é repassado por segurança.
 *
 * **O que qualifica é o OBJETO ser ELE**, e não a vontade de falar. *"Quero falar com você"* é a
 * conversa que já está acontecendo; *"vou falar com o prefeito"* é ela falando com outra pessoa;
 * *"falei com o deputado ontem"* é passado. O que casa é pedir para falar **com ele**, ou pedir o
 * número/contato **dele**.
 *
 * A ordem interna importa: o pedido de CONTATO é testado junto do de encontro, porque *"me passa o
 * whats dele"* não tem verbo de falar nenhum e é o mesmo pedido.
 */
const ELE_MESMO = '(ele|dele|deputado|capitao|martim|vereador|senador|candidato)';

const QUER_FALAR_COM_ELE = [
  // "gostaria de falar com o deputado", "queria conversar com ele", "quero encontrar o capitão"
  new RegExp(
    // `(muito\s+)?(de\s+)?` nesta ordem: "gostaria MUITO DE encontrar" tem as duas no meio, e foi
    // o único caso que a primeira versão deixou passar.
    `(^|[^\\p{L}])(quero|queria|gostaria|preciso|precisava|pretendo|posso)\\s+` +
      `(muito\\s+)?(de\\s+)?(falar|conversar|encontrar|encontrar-me|me\\s+encontrar|ver)\\s+` +
      `(com\\s+)?(o\\s+|a\\s+)?${ELE_MESMO}`,
    'iu'
  ),
  // "como faço para falar com ele", "tem como conversar com o deputado", "da pra falar com ele"
  new RegExp(
    `(^|[^\\p{L}])(como\\s+(faco|fazer|posso|consigo)|tem\\s+como|da\\s+pra|ha\\s+como|qual\\s+a\\s+forma\\s+de)\\s+` +
      `[^.!?]{0,20}?(falar|conversar|encontrar|ver)\\s+(com\\s+)?(o\\s+|a\\s+)?${ELE_MESMO}`,
    'iu'
  ),
  /**
   * **O ENCONTRO pedido como SUBSTANTIVO** — print do Maicon (09/09/2026): *"Queria uma reunião com
   * deputado"*, e nenhum dos oito detectores viu nada. A rodada mandou a saudação de fé — *"pedido
   * de contato foi ignorado e mandou bom dia"*.
   *
   * A lista inteira era de VERBOS (falar, conversar, encontrar, ver), e é assim que a maior parte
   * das pessoas escreve. Quem quer marcar pede a COISA: uma reunião, um encontro, uma audiência, uma
   * visita, um horário. **É o mesmo defeito do "trabalhar NA campanha" e do "gostaria DE saber": a
   * forma existe, a lista não a tinha.**
   *
   * `[^.!?]{0,25}?` cobre *"uma reunião rápida com o deputado"* sem atravessar a frase seguinte, e o
   * objeto continua tendo de ser ELE — reunião com a prefeitura não é assunto desta regra.
   */
  new RegExp(
    // O verbo de QUERER é obrigatório: sem ele, *"na reunião com o deputado ontem, ele disse..."*
    // viraria pedido, e a resposta nega um encontro que ninguém pediu — o erro do "representante".
    `(^|[^\\p{L}])(quero|queria|gostaria|preciso|precisava|pretendo|posso|tem\\s+como|da\\s+pra|` +
      `e\\s+possivel|seria\\s+possivel|como\\s+(faco|fazer|consigo))\\s+` +
      `[^.!?]{0,20}?(reuniao|encontro|audiencia|visita|agendamento|horario)\\s+` +
      `[^.!?]{0,25}?(com|do|da|de)\\s+(o\\s+|a\\s+|meu\\s+)?${ELE_MESMO}`,
    'iu'
  ),
  /** *"queria marcar com o deputado"*, *"dá para agendar uma visita dele"*, *"ele pode me receber?"* */
  new RegExp(
    `(^|[^\\p{L}])(marcar|agendar|remarcar)\\s+[^.!?]{0,25}?(com\\s+)?(o\\s+|a\\s+)?${ELE_MESMO}`,
    'iu'
  ),
  new RegExp(`(^|[^\\p{L}})]?)${ELE_MESMO}\\s+(pode|poderia|consegue)\\s+me\\s+receber`, 'iu'),
  // O pedido de CONTATO: "me passa o whats dele", "tem o número do capitão?"
  new RegExp(
    `(^|[^\\p{L}])(me\\s+passa|me\\s+manda|passa|manda|voces?\\s+tem|tem|qual\\s+e?|qual\\s+o)\\s+` +
      `[^.!?]{0,15}?(whats|whatsapp|numero|telefone|contato|zap)\\s+` +
      `(pessoal\\s+)?(do|dele|da|de)\\s*(o\\s+)?${ELE_MESMO}?`,
    'iu'
  ),
];

/**
 * **A guarda: falar com NÓS não é falar com ELE.** *"Gostaria de falar com vocês"*, *"quero falar
 * com a equipe"* e *"posso falar com alguém aí?"* são a conversa que já está em curso — responder
 * com a negativa do WhatsApp pessoal seria negar o que ninguém pediu.
 */
const FALAR_CONOSCO = /(^|[^\p{L}])(falar|conversar)\s+(com\s+)?(voces?|vcs?|contigo|com\s+a\s+(equipe|assessoria)|com\s+alguem)/iu;

/**
 * **O contato pedido é de OUTRA autoridade** (31/10/2026) — medido antes de mexer:
 * `pedeFalarComDeputado` casava *"me passa o whats do governador"*, porque o objeto do pedido de
 * contato acima é OPCIONAL. A resposta pronta então diria que o WhatsApp pessoal DO CAPITÃO não é
 * repassado — a quem perguntou do governador.
 *
 * Com outra autoridade nomeada e sem ele nomeado, a mensagem segue para a IA, que tem a regra 20.
 */
const DE_OUTRA_AUTORIDADE = /(^|[^\p{L}])(governador\p{L}*|vice-?\s*governador\p{L}*|prefeit[oa]s?|president[ea]|ministr[oa]|secret[áa]ri[oa]|delegad[oa]|ju[íi]z\p{L}*|desembargador\p{L}*|governo\s+do\s+estado|pal[áa]cio)(?![\p{L}])/iu;
const ELE_NOMEADO = /(^|[^\p{L}])(deputad[oa]|capit[ãa]o|martim)(?![\p{L}])/iu;

/** Ela contando que falou, ou que vai falar com um terceiro — não é pedido para nós. */
const NAO_E_PEDIDO = [
  /(^|[^\p{L}])(falei|conversei|encontrei|vi)\s+(com\s+)?(o\s+)?(ele|deputado|capitao|martim)/iu,
  /(^|[^\p{L}])(vou|irei|vamos)\s+falar\s+com\s+(o\s+)?(prefeito|vereador\s+da|secretario|delegado)/iu,
];

export function pedeFalarComDeputado(entrantes, nossaUltimaAt) {
  const rajada = rajadaFinal(entrantes, nossaUltimaAt);
  if (!rajada.length) return null;

  for (const msg of rajada) {
    if (msg?.sistema || ehMensagemDeAnuncio(msg)) continue;
    const texto = semLinks(msg?.texto);
    if (!texto.trim()) continue;
    if (NAO_E_PEDIDO.some((re) => re.test(texto))) continue;
    if (DE_OUTRA_AUTORIDADE.test(texto) && !ELE_NOMEADO.test(texto)) continue;
    if (FALAR_CONOSCO.test(texto)) continue;
    if (QUER_FALAR_COM_ELE.some((re) => re.test(texto))) {
      return { motivo: 'quer falar com o deputado em pessoa — o encontro é na agenda, e o número pessoal não é repassado' };
    }
  }
  return null;
}

/**
 * Esta mensagem é **repasse** — conteúdo de terceiro que a pessoa encaminhou?
 *
 * Link sozinho e vídeo. É o que ele chamou de ruído em 31/08: *"está confuso quando é rajada de
 * links, links em geral devem ser ignorados, não lembro de exceções"*.
 *
 * **Repasse não é o mesmo que reação, e a diferença é para quem o gesto aponta.** Um 🙏 é
 * dirigido a ele — a Marta respondeu o anúncio assim, e ali pedir os dados é o certo. Um link do
 * Facebook é conteúdo de outra pessoa passando adiante; não diz nada sobre este contato, e
 * responder a ele com um formulário é responder a coisa errada.
 */
export function ehRepasse(msg) {
  if (ehBoletimDeComentarista(msg?.texto)) return true;
  const tipo = String(msg?.tipo || 'TEXT').toUpperCase();
  if (tipo === 'VIDEO') return true;

  /**
   * **Áudio de lote encaminhado é repasse pela mesma razão do vídeo** — ver
   * `marcarLoteEncaminhado`. A marca vem do painel, num lugar só, antes de qualquer regra ver;
   * aqui só se lê.
   */
  if (msg?.encaminhado) return true;

  const texto = String(msg?.texto || '');
  if (!texto.trim()) return false;

  // Link e nada mais: tirando os links, não sobra nada escrito por ela.
  if (!LINK.test(texto)) return false;
  if (!texto.replace(LINK, ' ').replace(/\s+/g, ' ').trim()) return true;
  /**
   * **O texto que o APLICATIVO escreve junto do link também não é dela** (a Teresinha, 23/11/2026):
   * *"Confira o vídeo de fulano! #TikTok Abra o TikTok para ver a publicação de @fulano #bomdia...
   * Esta publicação é compartilhada via TikTok Lite. Baixe o TikTok Lite..."*. Com isso o
   * compartilhamento virou "fala própria" e o caso foi para a IA, que agradeceu uma bênção que ela
   * não deu. Tirando a moldura do app, as hashtags e as menções, não pode sobrar nenhuma letra.
   */
  if (!MOLDURA_DE_COMPARTILHAMENTO.test(texto)) return false;
  const resto = texto
    .replace(LINKS, ' ')
    .replace(MOLDURAS_DE_COMPARTILHAMENTO, ' ')
    .replace(/(^|\s)[#@][^\s]*/g, ' ');
  return !/\p{L}/u.test(resto);
}

/** Frases que o app de vídeo escreve ao compartilhar (TikTok, Kwai, Instagram). */
const MOLDURA_DE_COMPARTILHAMENTO = /\b(?:compartilhad[ao]\s+via|abra\s+o\s+(?:tiktok|kwai)|baixe\s+o\s+(?:tiktok|kwai)|confira\s+o\s+v[ií]deo\s+de)\b/i;
const MOLDURAS_DE_COMPARTILHAMENTO = new RegExp([
  String.raw`confira\s+o\s+v[ií]deo\s+de\s+\S+`,
  String.raw`abra\s+o\s+(?:tiktok|kwai)(?:\s+lite)?\s+para\s+ver\s+a\s+publica[çc][ãa]o\s+de`,
  String.raw`(?:esta|essa)\s+publica[çc][ãa]o\s+[ée]\s+compartilhad[ao]\s+via\s+(?:tiktok|kwai|instagram)(?:\s+lite)?`,
  String.raw`baixe\s+o\s+(?:tiktok|kwai)(?:\s+lite)?\s+para\s+curtir\s+mais\s+publica[çc][õo]es`,
].join('|'), 'giu');

/**
 * A rajada inteira é repasse — links e vídeos, e nada que a pessoa tenha escrito?
 *
 * Serve para as regras **não reagirem ao ruído**. O Odone é o retrato: 76 mensagens em semanas,
 * todas link de vídeo, e a rodada oferecendo o formulário porque ele "veio do anúncio e nunca
 * recebeu os dados". Nunca vai receber — ele não está conversando, está repassando.
 *
 * Rajada vazia devolve `false`: sem mensagem não há ruído a ignorar, e é a regra de baixo que
 * decide.
 */
export function rajadaEhSoRepasse(entrantes, nossaUltimaAt) {
  const rajada = rajadaFinal(entrantes, nossaUltimaAt);
  if (!rajada.length) return false;
  return rajada.every((m) => ehRepasse(m));
}


/**
 * Esta mensagem foi **gerada pelo anúncio**, e não escrita pela pessoa?
 *
 * O Instagram manda um texto pronto quando alguém clica no botão: *"Olá! Eu apoio as Escolas
 * Cívico-Militares"*. Ela não escolheu as palavras — clicou.
 *
 * Os padrões vêm de `store.padroesDeAnuncio`, e quem chama passa: este módulo é puro e sem
 * dependência, que é o que permite testar tudo offline.
 *
 * Padrão inválido é ignorado em silêncio, um por um: expressão mal digitada na Config não pode
 * derrubar a leitura da conversa inteira.
 */
export function ehMensagemDeAnuncio(msg, padroes = []) {
  const texto = String(msg?.texto || '').trim();
  if (!texto) return false;

  /**
   * **A MARCA vem antes da lista, e é ela que fecha a classe** — pedido dele (04/09/2026), depois
   * da print da contato que chegou pelo anúncio do Facebook e recebeu o agradecimento pelo apoio.
   *
   * O padrão cadastrado era `^olá!? eu apoio` e a mensagem gerada pelo anúncio novo dizia
   * *"Olá! Eu **estou do lado da segurança e** apoio o Capitão Martim"*. Não casou — então o texto
   * DO ANÚNCIO passou a contar como fala dela, `soExpressaApoio` deu verdadeiro, e ela foi
   * agradecida por um apoio que ela não escreveu. **O anúncio mudou de redação e a lista não.**
   *
   * Lista de texto não fecha — é a mesma lição das formas de perguntar. O que fecha é o DADO: a
   * plataforma diz que a sessão veio de anúncio (`utm`), e a primeira mensagem de uma sessão
   * dessas é o texto pré-preenchido, não a voz dela. Quem marca é o painel, num lugar só
   * (`prepararEntrantes`), antes de qualquer regra ver — igual ao ruído da plataforma.
   *
   * A lista continua valendo **como reforço**: ela é o que alcança o segundo clique, num anúncio
   * que não abriu sessão nova.
   */
  if (msg?.geradaPeloAnuncio) return true;

  // `null` chega de quem lê o armazenamento, e o padrão `= []` só cobre `undefined` (armadilha da
  // ponte de mensagens): sem isto o `for...of` estoura no meio do cálculo dos sinais da rodada.
  for (const bruto of padroes || []) {
    try {
      if (new RegExp(String(bruto), 'i').test(texto)) return true;
    } catch (_) {
      // expressão inválida: ignora só ela
    }
  }
  return false;
}

/**
 * A conversa pendente é SÓ expressão de apoio, sem nada a resolver?
 *
 * Pedido dele (31/08, print do Ciro): *"esse é um caso comum até onde a pessoa só expressa o
 * apoio, ja tem as etiquetas, então é só uma questão de agradecer o apoio e carinho"*.
 *
 * **Quem decide é o que NÃO está na mensagem.** Expressão de apoio junto com pergunta é
 * pergunta; junto com pedido de material é pedido. O agradecimento só cabe quando o apoio é a
 * mensagem inteira — senão ele responde a metade fácil e ignora a que importa, que é o defeito
 * mais caro que uma resposta automática pode ter.
 *
 * `conversaTemPerguntaAberta` e `PEDIDO_DE_MATERIAL` são reusados aqui de propósito: duas
 * listas para a mesma pergunta divergiriam na primeira vez que uma fosse ajustada sozinha.
 *
 * @returns {{motivo:string}|null}
 */
/**
 * **Votos de BOA VONTADE — só contam quando são a mensagem inteira.**
 *
 * Relato dele (06/09/2026), depois de eu listar as condições do apoio: *"muito vago esses termos e
 * podem pegar em mais contextos, o que mais pode ser feito?"*. Estava certo, e o número era feio —
 * **15 de 19** frases plausíveis desta base davam apoio sem ser apoio:
 *
 *  - *"estou sem força nenhuma, muito cansada"*;
 *  - *"faça força com o prefeito por nós"* — que é um PEDIDO;
 *  - *"tentei falar com a prefeitura sem sucesso"*;
 *  - *"Deus te abençoe, preciso muito de uma cesta básica"*;
 *  - *"estou torcendo para conseguir a cirurgia"*;
 *  - *"parabéns pelo aniversário do seu pai"*.
 *
 * **A diferença entre estes e o resto da lista é a natureza.** *"Eu apoio"*, *"conte comigo"*,
 * *"vou votar"*, *"sou seu eleitor"* declaram lealdade e são dirigidos a NÓS — valem onde
 * estiverem. *"Força"*, *"parabéns"*, *"sucesso"*, *"Deus te abençoe"*, *"torcendo"* são votos de
 * boa vontade: sozinhos são carinho, e no meio de uma frase **quem decide é o resto da frase**.
 *
 * Por isso eles só contam quando a mensagem é **só isso** — que é o que o nome da regra sempre
 * prometeu ("SÓ expressa apoio"). É a terceira vez que este projeto aprende a mesma coisa: a caixa
 * do "só mandou bom dia" pegando o desabafo da Cris, e o "boa tarde queria saber mais" da Teresinha.
 */
const BOA_VONTADE = [
  /(^|[^\p{L}])(parab[eé]ns|sucesso|for[çc]a|felicidades)(\s|$|!|,|\.)/iu,
  /(^|[^\p{L}])(deus|jesus)\s+(te|o|a|lhe)\s+(aben[çc]oe|guarde|proteja)/iu,
  /(^|[^\p{L}])torcendo(\s|$)/iu,
];

/**
 * O que sobra da mensagem quando se tira o voto de boa vontade, a cortesia e a pontuação.
 *
 * Vazio (ou quase) = a mensagem É o voto. Qualquer coisa a mais e quem manda é essa coisa a mais.
 */
const RECHEIO_DE_BOA_VONTADE =
  /\b(muita|muito|toda|todo|mais|bastante|meu|minha|meus|minhas|nosso|nossa|pra|para|pro|a[ií]|voc[eê]s?|vcs?|senhor|senhora|capit[ãa]o|martim|zucco|amigo|amiga|querido|querida|obrigad[ao]|abra[çc]o|abra[çc]os|bom|boa|dia|tarde|noite|e|de|do|da|no|na|com|que|deus|jesus|sempre|hoje)\b/giu;

function soVotoDeBoaVontade(texto) {
  const bruto = String(texto || '');
  if (!BOA_VONTADE.some((re) => re.test(bruto))) return false;

  let sobra = bruto;
  for (const re of BOA_VONTADE) sobra = sobra.replace(new RegExp(re.source, 'giu'), ' ');
  sobra = sobra
    .replace(RECHEIO_DE_BOA_VONTADE, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

  // Uma palavra solta que sobrou ainda é carinho ("beijos", "amém"); duas já é outra frase.
  return sobra.split(/\s+/).filter(Boolean).length <= 1;
}

/**
 * **O VOCATIVO GAUCHO NO FIM NAO FAZ PERGUNTA** — 26/09/2026, print de quem chegou pelo anúncio e
 * escreveu *"Temos junto galo veio?"*. Ele: *"não reconheceu gírias gauchescas"*.
 *
 * **Medido, e a causa era o `?`:** `temos junto` passou a casar como apoio, e `soExpressaApoio`
 * descartava mesmo assim, porque ele se cala quando há pergunta aberta — e *"galo veio?"* tem
 * interrogação. Isso é *"tamo junto, meu velho?"*: **confirmação, não pedido**, a mesma família do
 * *"Tudo bem?"* que `soCortesia` e `terminouComPergunta` já excluem.
 *
 * **QUARTA vez que um "?" que ninguém digitou como pergunta custa uma print** — a query string do
 * link (05/09), o rabisco `Cla?nique` (24/09) e agora o vocativo.
 *
 * **Escopo pequeno de propósito: isto vale SÓ dentro de `soExpressaApoio`.**
 * `conversaTemPerguntaAberta` continua intacta, porque *"galo veio, vocês tem material?"* é
 * pergunta de verdade — o que sai daqui é o vocativo, nunca o resto da frase.
 *
 * Lista curta e literal, como toda lista de permissão deste arquivo. `veio` e `velho` sozinhos
 * ficam de fora: *"o veio me disse"* e *"meu celular é velho"* são fala comum.
 */
const VOCATIVO_NO_FIM =
  /[,\s]*(\b(galo\s+(veio|velho)|meu\s+(veio|velho)|tch[eê]|guri|guria|china|prenda|cumpadre|compadre|parceiro|patr[aã]o|chefia|negueira)\b[\s,!.]*)+\??\s*$/iu;

/** O texto sem o vocativo do fim — e sem o `?` que era só dele. */
function semVocativoDeTratamento(texto) {
  const t = String(texto == null ? '' : texto);
  const limpo = t.replace(VOCATIVO_NO_FIM, '');
  // Piso: sobrando farelo, o texto original vale mais que um pedaço solto.
  return limpo.trim().length >= 3 ? limpo : t;
}

export function soExpressaApoio(entrantes, nossaUltimaAt, padroesDeAnuncio = []) {
  const rajada = rajadaFinal(entrantes, nossaUltimaAt);
  if (!rajada.length) return null;

  /**
   * Ela precisa ter escrito algo que **não** seja o texto do anúncio.
   *
   * É o critério que ele descreveu: *"se não tivesse o texto de baixo eu mandaria o modelo,
   * agradeceria a atenção e encerraria"*. Só o clique no anúncio não é exceção — é o caso normal,
   * e o caso normal já tem resposta (modelo + agradecimento pela atenção).
   */
  const todas = Array.isArray(entrantes) ? entrantes : [];
  const escreveuAlgoDela = todas.some(
    (m) => String(m?.texto || '').trim() && !ehMensagemDeAnuncio(m, padroesDeAnuncio)
  );
  if (!escreveuAlgoDela) return null;

  // Tipo que pede ele em pessoa (áudio, vídeo, arquivo) nunca é "só apoio".
  for (const msg of rajada) {
    if (pedeRespostaPessoal({ tipo: msg?.tipo })) return null;
  }

  /**
   * O vocativo sai ANTES da conferência de pergunta — ver `semVocativoDeTratamento`. Sem isto,
   * *"Temos junto galo veio?"* era descartado pelo `?` de um *"meu velho"*.
   */
  const semVocativo = (Array.isArray(entrantes) ? entrantes : []).map((m) =>
    m && typeof m === 'object' ? { ...m, texto: semVocativoDeTratamento(m.texto) } : m
  );
  if (conversaTemPerguntaAberta(semVocativo, nossaUltimaAt, padroesDeAnuncio)) return null;

  const texto = rajada.map((m) => String(m?.texto || '')).join(' ').trim();
  if (!texto) return null;
  if (PEDIDO_DE_MATERIAL.test(texto)) return null;

  /**
   * O apoio tem de estar no que ELA escreveu — **as mensagens do ANÚNCIO saem da conta.**
   *
   * A primeira versão excluía a primeira mensagem da conversa, presumindo que ela era a do
   * anúncio. Print da Erenita (01/09) derrubou: ela mandou uma **figura antes**, o texto do anúncio
   * virou a segunda mensagem, e a regra passou a ler *"Eu apoio as Escolas Cívico-Militares"* como
   * apoio escrito por ela. *"preciso que identifique o modelo pelo texto"*.
   *
   * Posição é frágil (basta ela mandar um "bom dia" antes); texto não é.
   */
  const dela = rajada
    .filter((m) => !ehMensagemDeAnuncio(m, padroesDeAnuncio))
    .map((m) => String(m?.texto || ''))
    .join(' ')
    .trim();
  if (!dela) return null;
  if (PEDIDO_DE_MATERIAL.test(dela)) return null;

  for (const padrao of EXPRESSOES_DE_APOIO) {
    const achou = padrao.exec(dela);
    /**
     * **A negação logo antes desfaz a expressão** — *"para NÃO votarem no..."*, *"não apoio"* (o
     * odone, 10/09/2026). Só conta o "não" colado, com no máximo uma palavra no meio: *"não tenho
     * dúvida, vou votar no senhor"* continua sendo apoio.
     */
    if (achou && !NEGACAO_LOGO_ANTES.test(dela.slice(0, achou.index + 1))) {
      return { motivo: 'escreveu apoio em mensagem própria — responda a ela antes do material' };
    }
  }

  // Os votos de boa vontade só contam quando são a mensagem inteira — ver `soVotoDeBoaVontade`.
  if (soVotoDeBoaVontade(dela)) {
    return { motivo: 'mandou um voto de boa vontade e nada mais — agradeça' };
  }
  return null;
}

/**
 * A conversa pendente traz uma pergunta que só ELE pode responder?
 *
 * Nasceu da print da Clair (31/08): ela respondeu o formulário, e depois escreveu *"tem muita
 * propaganda aqui em santa Maria, mas não do capitão Martins."* seguido de *"Porque?"*. A rodada
 * sugeria **mandar o modelo da campanha** — material de campanha como resposta a uma pergunta
 * sobre a falta de material de campanha. *"pergunta especifica, caso para IA"*.
 *
 * Nenhuma regra pegava: a rajada tinha 126 caracteres (longe dos 400), não era reação, não era
 * despedida, e havia conteúdo mapeado. Então `conteudo-pedido` venceu.
 *
 * **Por que a lista é curta.** O objetivo dele é resolver 90% sem IA; cada entrada aqui tira um
 * contato da automação. O que ganha lugar é só pergunta de razão ou de posição — as que dependem
 * do que ele pensa. Pergunta que pede material continua indo para o modelo, que a responde bem.
 *
 * **Onde isto acaba e a IA começa:** aqui a rodada só acerta a TECLA (6, à mão). Reconhecer que a
 * pergunta é sobre distribuição de material em Santa Maria, e propor o que responder, é da IA.
 *
 * @param {Array<{texto?:string, tipo?:string, at?:string}>} entrantes
 * @param {string|null} nossaUltimaAt
 * @returns {{motivo:string}|null}
 */
/**
 * **Perguntas que uma resposta PRONTA já responde** — as exclusões dele, agora explícitas.
 *
 * Em 03/09/2026 eu tentei alargar `conversaTemPerguntaAberta` para "qualquer ?" e quebrei cinco
 * casos que ele já tinha decidido: *"pode me mandar o material?"*, *"Tudo bem?"*, *"Como posso
 * ajudar na campanha?"*, *"tem algum material para eu compartilhar?"* e *"tem algum grupo?"*. Na
 * ocasião desisti do caminho — as exclusões só existiam por acidente, por não estarem na lista
 * curta de formas.
 *
 * Escritas, elas deixam de ser acidente, e o alargamento passa a ser seguro. **A exclusão diz QUEM
 * responde (o modelo, a mensagem do momento), nunca SE responde** — nenhuma delas conclui em
 * silêncio, porque `perguntaPendente` continua valendo por cima.
 */
const RESPONDIDA_POR_PRONTA = [
  // "quero receber o conteúdo", "me manda o material"
  PEDIDO_DE_MATERIAL,
  /**
   * O INFINITIVO, que o `PEDIDO_DE_MATERIAL` não pega: *"pode me mandar o material?"* é a forma
   * mais comum de pedir, e a exclusão dele nunca precisou funcionar até a pergunta passar a valer
   * por "?" — antes ela morria por não casar com nenhuma forma da lista curta.
   */
  /(^|[^\p{L}])(mandar|enviar|passar|repassar|disponibilizar)\s+(o\s+|a\s+|um\s+|uma\s+|uns\s+|algum\s+)?(material|conteudo|conte[uú]do|adesivo|santinho|panfleto|folder|arte|card|v[ií]deo|foto|link|informa)/iu,
  /(^|[^\p{L}])(tem|teria|tenho\s+como|onde\s+tem)\s+(algum|alguma)\s+(material|conteudo|adesivo|santinho|panfleto|folder|arte|card|video|foto)/iu,
  /(^|[^\p{L}])(tem|teria)\s+(algum|alguma)\s+(grupo|lista|whats|whatsapp)/iu,
  // cortesia com interrogação: "tudo bem?", "como vai?", "tudo certo?"
  /(^|[^\p{L}])(tudo\s+(bem|certo|joia|bom)|como\s+(vai|esta|voce\s+esta)|como\s+vao\s+voces)(\s|\?|!|$)/iu,
  // oferta: "como posso ajudar na campanha?" — é ela querendo ajudar, e há resposta pronta
  /(^|[^\p{L}])(como|em\s+que|no\s+que)\s+(eu\s+)?posso\s+(ajudar|contribuir|colaborar)/iu,
];

export function conversaTemPerguntaAberta(entrantes, nossaUltimaAt, padroesDeAnuncio = []) {
  if (cortesiaParaRascunho(entrantes, nossaUltimaAt)) return false;
  // O texto do anúncio não é pergunta dela (a Lídia, 10/09) — ver `perguntaPendente`.
  const rajada = rajadaFinal(entrantes, nossaUltimaAt).filter((m) => !ehMensagemDeAnuncio(m, padroesDeAnuncio));
  if (!rajada.length) return null;

  /**
   * Uma mensagem por vez, e **não** o texto colado da rajada.
   *
   * Colado, o começo de uma mensagem virava o meio de uma frase gigante, e aí o teste de
   * posição abaixo não valia nada.
   */
  for (const msg of rajada) {
    /**
     * **O LINK sai antes de qualquer coisa, e ele era a causa de *"passa pra mim"* nos links.**
     *
     * Relato dele (05/09/2026): *"vários casos da pessoa mandando link e reconhece como conversa e
     * passa pra mim"*. Medido: um link do Instagram é lido como PERGUNTA — e a causa é boba e
     * grande, porque a URL carrega a **query string**: `?igsh=`, `?utm_source=`, `?v=`. O teste da
     * interrogação via aquele "?" e a intersão do link virava *"fez uma pergunta que nenhuma
     * resposta pronta responde"* — tecla 6, em toda pessoa que repassa vídeo.
     *
     * Tirar o link antes também arruma a guarda de POSIÇÃO: com a URL na frente, o padrão de
     * pergunta nunca estava "no começo da mensagem".
     */
    /**
     * **E a LEGENDA de um repasse não conta como pergunta** — regra dele (06/09/2026), print do
     * Eraldo. Ver `ehLegendaDeRepasse`: a interrogação está no texto de verdade, não na URL, mas
     * ela veio escrita no material que circula em grupo — responder é responder ao autor do vídeo.
     */
    if (ehLegendaDeRepasse(msg)) continue;

    // Mesmo corte do link, e pela mesma razão — ver `semInterrogacaoColada`.
    const texto = semInterrogacaoColada(semLinks(msg?.texto));
    if (!texto) continue;
    if (PEDIDO_DE_MATERIAL.test(texto)) continue;

    /**
     * A trava que faltava: **"pq"/"porque" no MEIO de uma frase é conjunção, não pergunta.**
     *
     * Print do Ciro (31/08): *"ficou muito grato pq sou Bolsonaro desde sempre"* virava
     * "fez uma pergunta" e ia para resposta à mão. "pq" explicativo é dos usos mais comuns do
     * português de WhatsApp — a regra estava tirando da automação justamente quem só agradecia.
     *
     * Vale como pergunta quando a mensagem **tem interrogação** ("Porque?") ou quando o padrão
     * está no **começo** dela ("pq nao tem material aqui"). Quem pergunta abre a mensagem com a
     * pergunta ou a marca com "?"; quem explica põe o "pq" no meio do que está contando.
     */
    /**
     * **O pedido da colinha vai para a IA** — ver `PEDE_COLINHA` (o Rodrigo, 10/09/2026). Vem antes das
     * exclusões de "resposta pronta": nenhuma resposta pronta manda a lista, quem manda é a IA com a
     * tabela do dossiê.
     */
    if (pedeColinha(semAcentos(texto))) {
      return { motivo: 'pediu a colinha — a lista de candidatos e números sai pela IA, com a tabela do dossiê' };
    }

    const temInterrogacao = texto.includes('?');

    // As inequívocas valem em qualquer posição — ver `PERGUNTAS_INEQUIVOCAS`.
    for (const padrao of PERGUNTAS_INEQUIVOCAS) {
      if (padrao.test(texto)) {
        return { motivo: 'perguntou sobre projeto, lei ou posição em pauta — nenhuma resposta pronta responde' };
      }
    }

    for (const padrao of PERGUNTAS_QUE_PEDEM_VOCE) {
      const achou = texto.match(padrao);
      if (!achou) continue;

      // `index` do casamento: 0 (ou 1, quando o padrão consome o espaço à esquerda) = começo.
      const noComeco = achou.index <= 1;
      if (temInterrogacao || noComeco) {
        return { motivo: 'fez uma pergunta que nenhuma resposta pronta responde' };
      }
    }

    /**
     * **Qualquer pergunta que uma resposta pronta não cubra** — print da Ieda (04/09/2026).
     *
     * Ela perguntou *"Você é candidato daqui do RS?"* e recebeu a mensagem do momento. Antes disso,
     * a Teresinha (*"Tem alguém que vem na casa da gente pra conversar"*) e o Paulo Quevedo
     * (*"Colorado ou Gremista?"*): **três vezes a mesma classe**, e as três resolvidas
     * acrescentando uma forma à lista. Lista de formas não fecha — ninguém cadastra todas as
     * maneiras de perguntar.
     *
     * O que fecha é a inversão: **é pergunta a menos que uma resposta pronta a responda**, e essas
     * estão escritas em `RESPONDIDA_POR_PRONTA`. Ele repetiu a regra três vezes com as mesmas
     * palavras — *"a regra de sempre responder uma pergunta tem que valer"*, *"tem pergunta não
     * conclui"*, *"responder a pergunta é prioridade"*.
     *
     * **A guarda de POSIÇÃO continua**: sem "?", só conta abrindo a mensagem. É ela que impede
     * *"ficou muito grato pq sou Bolsonaro desde sempre"* (print do Ciro) de virar pergunta.
     *
     * O custo é conhecido e é o lado barato: mais contato indo para a tecla 6, que é ele
     * respondendo. O outro lado é material de campanha em cima de uma pergunta.
     */
    if (RESPONDIDA_POR_PRONTA.some((re) => re.test(texto))) continue;
    if (temInterrogacao || ABRE_PERGUNTANDO.test(semAcentos(texto)) || PERGUNTA_DECLARADA.test(semAcentos(texto))) {
      return { motivo: 'fez uma pergunta que nenhuma resposta pronta responde' };
    }
  }
  return null;
}

/** Sem acento e com o espaço normalizado — os padrões de pergunta são escritos assim. */
function semAcentos(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** A última mensagem do contato é só uma reação? */
export function ultimaEhSoReacao(entrantes) {
  const lista = Array.isArray(entrantes) ? entrantes : [];
  if (!lista.length) return false;
  return ehSoReacao(lista[lista.length - 1]);
}

/**
 * O contato só cumprimentou, mandou um link ou uma figura nas últimas mensagens?
 *
 * A janela é de 3 por pedido dele. Mensagem com substância DENTRO dela derruba; fora dela, não —
 * quem escreveu algo há semanas e hoje só manda "bom dia" está cumprimentando.
 *
 * @param {Array<{texto?:string, tipo?:string}>} entrantes mensagens do contato, da mais antiga
 *   para a mais nova
 * @param {number} [quantas] quantas mensagens do fim olhar
 * @returns {{motivo:string}|null}
 */
export function soCortesia(entrantes, quantas = 3) {
  const lista = (Array.isArray(entrantes) ? entrantes : []).slice(-quantas);
  if (!lista.length) return null;
  if (!lista.every(mensagemDeCortesia)) return null;

  const temImagem = lista.some((m) => TIPOS_COMPARTILHADOS.has(String(m?.tipo || '').toUpperCase()));
  const temLink = lista.some((m) => LINK.test(String(m?.texto || '')));
  const temSaudacao = lista.some((m) => SAUDACAO.test(String(m?.texto || '')));

  const partes = [];
  if (temSaudacao) partes.push('cumprimentou');
  if (temLink) partes.push('mandou um link');
  if (temImagem) partes.push('mandou uma figura');

  return { motivo: partes.join(' e ') || 'só cortesia' };
}

// ---------------------------------------------------------------------------
// Sem interesse: quem recusou ou quem veio hostilizar
// ---------------------------------------------------------------------------

/**
 * Recusas EXPLÍCITAS, em qualquer lugar da mensagem.
 *
 * Estas não dependem de contexto nenhum: quem escreve isso está pedindo para não ser mais
 * chamado, e continuar mandando mensagem depois é o que gera denúncia — o sinal que derruba
 * número.
 */
/**
 * **"não tenho" saiu daqui** — anotação do lopezp4295 (03/09/2026), e ele perguntou o essencial:
 * *"de onde saiu a frase para sugerir sem interesse?"*.
 *
 * Saiu de *"Eu não tenho, eu não tenho, né, nenhum, uma, como é que se diz, um, os números, né,
 * dos candidatos pra eu votar"* — alguém dizendo que **não tem os números dos candidatos**, e que
 * na mesma mensagem diz *"mas eu vou ir votar, sim"*. O padrão aceitava `nao tenho` seco.
 *
 * `nao tenho` sozinho não é recusa de nada: não tenho o número, não tenho WhatsApp, não tenho
 * carro. O que é recusa é `não tenho interesse` — e essa forma continua aqui, escrita por extenso.
 * As outras (`não quero`, `não desejo`, `não preciso`) já trazem o sentido no próprio verbo.
 */
const RECUSA_EXPLICITA =
  /\bnao (quero|desejo|preciso|me interess)/i.source +
  '|' +
  /\bnao tenho (interesse|mais interesse)\b/i.source +
  '|' +
  /\b(sem|nenhum) interesse\b|\bme (tira|tire|retira|retire|remove|remova)\b|\b(tirar|sair|me tirem?) da lista\b|\bdescadastr|\bpara de (mandar|enviar|me chamar)\b|\bnao me (mande|manda|envie|chame|perturbe|encha)\b|\bnao insista\b/i
    .source;

const RECUSA = new RegExp(RECUSA_EXPLICITA, 'i');

/**
 * Negativas que **não** são recusa — são resposta a OUTRA pergunta.
 *
 * Esta lista é a trava mais importante da regra inteira. O pedido de dados termina perguntando
 * sobre grupos, e *"Não faço parte de nenhum grupo político"* é resposta de **apoiador** — está
 * até no teste do parser, na resposta real da Rosane. Um detector ingênuo de "começa com não"
 * etiquetaria essa pessoa como sem interesse e a tiraria da fila.
 *
 * Mesma coisa com *"não sei"* na posição da cidade e *"não moro mais lá"*.
 */
/**
 * **"Não recebi" e "não chegou" são QUEIXA de quem quer, nunca recusa** (22/09/2026). Medido ao escrever
 * `falouAlgoProprio`: *"Não recebi o material ainda"*, *"Não chegou nada ainda"* e *"Não tenho
 * whatsapp"* davam `semInteresse` — etiqueta permanente e conclusão em silêncio para quem estava
 * COBRANDO o que pediu. `tenho whats` exigia a palavra acabar ali, e "whatsapp" não acaba.
 */
const NEGATIVA_BENIGNA =
  /\bnao (sei|lembro|faco parte|participo|estou em|tenho grupo|tenho whats\w*|tenho zap|tenho (celular|internet|e-?mail)|moro|sou de|consigo|entendi|recebi|recebemos|chegou|chegaram|veio|vieram|apareceu|abriu|abre|funciona|carregou)\b|\bnenhum grupo\b|\bnao tenho nenhum\b|\b(nunca|nao) (ouvi|conheco|conhecia|vi) \b|\bnao (me |nos )?(mandaram|enviaram|responderam)\b/i;

/**
 * Negativa sobre IR ao evento — resposta ao convite, nunca recusa de contato.
 *
 * Quem responde ao anúncio do evento para dizer que não pode ir é apoiador: veio pelo anúncio e
 * ainda gastou tempo respondendo. `confirmaPresenca` já trata isso, e a tecla 4 já manda "não tem
 * problema" + pede os dados. O que faltava era esta regra sair da frente.
 */
/**
 * **O verbo tem que ser de COMPARECER** — e `vou`, `posso` e `consigo` soltos saíram em 08/09/2026.
 *
 * Print do Sergio Nunes: o áudio abria com *"Só que não, eu nunca vou apoiar essa gente"* e seguia
 * chamando o mandato e os aliados de *"assassino, bandido, traidor, ladrão"*. Esta guarda casava
 * (`não` … `vou`) e **devolvia null antes de qualquer xingamento ser olhado** — a recusa de evento
 * engolindo a recusa de contato, que é o oposto do que ela existe para fazer.
 *
 * É a mesma lição que `confirmaPresenca` aprendeu quatro vezes: **verbo sozinho é vocabulário de
 * campanha, não resposta ao convite.** Aqui o verbo genérico precisa vir com o que o torna
 * presença; sozinhos, só ficam os que já significam comparecer.
 */
const RECUSA_DE_PRESENCA = new RegExp(
  '\\bnao\\b[^.!?]{0,40}\\b(ir|comparecer|participar|estar (la|presente)|conseguirei|poderei|da pra mim|vai dar)\\b' +
    '|\\bnao\\b[^.!?]{0,40}\\b(vou|voy|posso|consigo)\\s+(ir|comparecer|participar|estar)\\b' +
    // **"Não vou" SOZINHO continua sendo recusa de evento**, e é a resposta seca ao convite — a
    // mesma guarda que `confirmaPresenca` usa do outro lado. Só vale como a mensagem INTEIRA:
    // dentro de uma frase longa, "nunca vou apoiar essa gente" não fala de comparecer.
    '|^\\s*(nao|nunca)\\s+(vou|irei|posso|consigo|da)\\s*[!.]*\\s*$',
  'i'
);

/** Começa negando? É onde mora a resposta a uma pergunta fechada. */
const COMECA_NEGANDO = /^\s*(nao|nunca|jamais|nada|negativo|dispenso)\b/i;

/**
 * **A negativa de abertura só vale se a mensagem FOR a negativa** — anotação do Alfredo (04/09/2026).
 *
 * Ele mandou uma foto e escreveu *"Não precisa muito pra ser feliz 😂😂😂😂"* — uma piada sobre a
 * própria foto — e foi **etiquetado como sem interesse e concluído em silêncio**. Ele: *"contexto
 * errado, vou mandar mensagem do momento"*. É a regra mais destrutiva do arquivo (etiqueta
 * permanente no CRM, em eleitor real), e o gatilho era só a mensagem começar com "não".
 *
 * `COMECA_NEGANDO` existe porque **a pergunta que fizemos era fechada** ("posso te mandar os
 * conteúdos?"), e resposta a pergunta fechada é curta. Uma frase de trinta e nove caracteres que
 * segue falando de outra coisa não é resposta a pergunta nenhuma.
 *
 * Duas formas de valer, e nenhuma delas pega a piada: a mensagem é **curta** (a resposta seca), ou
 * o "não" vem colado no que se está recusando.
 */
const NEGATIVA_CURTA = 28;
const NEGACAO_COM_OBJETO =
  /^\s*(nao|nunca|jamais)\s+(quero|queria|desejo|aceito|autorizo|permito|gosto|preciso\s+disso|tenho\s+interesse|me\s+interessa|vou\s+receber|recebo|estou\s+interessad)/i;

/**
 * Palavras que ninguém usa para falar COM quem apoia.
 *
 * Não entram sozinhas: insulto solto é ambíguo de direção. Apoiador chama o adversário de ladrão
 * e de golpista o dia inteiro, e isso não é hostilidade **contra nós**.
 */
// O `s?` no fim é obrigatório: sem ele "vocês são uns idiotas mentirosos" passava batido, porque
// `\b` depois de "idiota" não casa com "idiotas". Xingamento vem no plural com frequência.
const AGRESSAO =
  /\b(mentiros[oa]|idiota|imbecil|burr[oa]|lesma|otari[oa]|vagabund[oa]|corrupt[oa]|ladr(ao|a|oes)|safad[oa]|nojent[oa]|palhac[oa]|lixo|verme|fascista|golpista|presidiari[oa]|genocida|cretin[oa]|babaca|desgracad[oa]|canalha|escrot[oa]|arrombad[oa]|cuzao|pilantra|picareta|energumen[oa]|assassin[oa]|bandid[oa]|traidor(a|es)?|sem[- ]vergonha|filho\s+d[ae]\s+puta|fdp)s?\b/i;

/**
 * Fala dirigida a NÓS. É o que separa "vocês são mentirosos" de "o adversário é mentiroso".
 *
 * A direção é tudo aqui. Sem ela, a mensagem de um apoiador xingando o adversário — que é o tipo
 * mais comum de mensagem nesta base — seria etiquetada como sem interesse e sairia da fila.
 */
const DIRIGIDA_A_NOS = /\b(voces|voce|vocês|tu|es igual|teu|tua|seu candidato|sua campanha|de voces)\b/i;

/**
 * **O XINGAMENTO COLADO NUM DEMONSTRATIVO DE AFASTAMENTO APONTA PARA UM TERCEIRO** (03/11/2026).
 *
 * Medido na conversa do Eraldo — apoiador que manda vídeo de direita todo dia. Ele escreveu
 * *"parabéns pra ti Nicolas **vocês da direita** tem que se unir mais pra derrubar **esses
 * vagabundos bandidos**"*, e `semInteresse` devolveu *"veio hostilizar"*. Isolei o gatilho:
 * ```
 * com "voces da direita"   -> veio hostilizar
 * a MESMA frase sem "voces" -> null
 * ```
 * Ou seja: o que disparou foi o **"vocês"** de *"vocês da direita"* — ele falando com os aliados
 * dele, lido como segunda pessoa dirigida a nós. O preço seria a etiqueta PERMANENTE de sem
 * interesse mais a conclusão em silêncio, em cima de quem mais apoia: exatamente o falso positivo
 * que esta regra tem escrito, desde 01/09, que precisa evitar.
 *
 * **A guarda não é a palavra "vocês": é o OBJETO do xingamento.** *"esses vagabundos"* aponta para
 * longe; *"vocês são uns vagabundos"* prediga o xingamento em nós. Por isso a neutralização exige
 * o demonstrativo **colado** no insulto, e a lista é só de plural e coletivo — *"esse cara"* pode
 * ser o candidato, e ali errar custa o mesmo que não ter guarda nenhuma.
 */
const XINGAMENTO_EM_TERCEIRO = new RegExp(
  `\\b(esses|essas|aqueles|aquelas|essa\\s+gente|esse\\s+pessoal|essa\\s+turma|esse\\s+bando)\\b` +
    `(?:\\s+\\w+){0,2}\\s+${AGRESSAO.source.replace(/\\b/g, '')}`,
  'i'
);

/**
 * **E a exceção da exceção: o xingamento predicado em NÓS vence o demonstrativo.**
 *
 * *"vocês são uns vagabundos, igual esses ladrões aí"* tem as duas coisas, e o que decide é a
 * primeira. Sem isto a guarda de cima viraria porta de saída: bastava acrescentar *"esses"* numa
 * frase para a hostilidade deixar de ser reconhecida.
 */
const PREDICADO_EM_NOS = new RegExp(
  `(\\b(voces|vcs|voce|vc|tu|senhor|senhora)\\b[^.!?]{0,25}\\b(sao|e|eh|esta|estao|ficou|ficaram|viraram|parece|parecem)\\b)` +
    `|(\\bseus?\\s+${AGRESSAO.source.replace(/\\b/g, '')})` +
    `|(\\bsuas?\\s+${AGRESSAO.source.replace(/\\b/g, '')})`,
  'i'
);

/**
 * **O "VOCÊ" PODE SER O PRÓPRIO TITULAR, E AÍ O XINGAMENTO NÃO É CONTRA NÓS** (05/11/2026, print
 * do Adriano: a esposa dele falando no celular do marido, chamando o MARIDO de *"babaca"* e
 * *"mentiroso"*). A rodada ofereceu a tecla `s` — etiqueta permanente de sem interesse mais
 * conclusão em silêncio, em cima de um apoiador, por uma briga de casal.
 *
 * **Medido: o conserto de 3.263 não alcançava isto.** Aquela versão ensinou o PROMPT a distinguir
 * titular, interlocutor e alvo do insulto — e `semInteresse` decide ANTES de a IA ser consultada,
 * em primeiro lugar na tabela. É a quinta vez neste projeto em que uma decisão escrita num lugar
 * não chega ao lugar onde ela decide.
 *
 * **A guarda é um DADO e não uma lista:** o nome do próprio contato. Vocativo com o nome do
 * titular colado no pronome (*"Adriano você é um babaca"*) diz que o "você" é ele, e quem fala é
 * outra pessoa no aparelho dele. Tentar isto por lista de palavras que abrem frase (*"Olha você
 * é um mentiroso"*) seria a lista que não fecha, e errar aqui custa o mesmo que não ter guarda.
 *
 * **Limite escrito:** ela lê UMA mensagem, como todo o resto desta regra. Vindo o nome numa
 * mensagem e o insulto na seguinte, a guarda não alcança — e o desfecho volta a ser o de hoje.
 */
function xingouOTitular(norm, nomeDoTitular) {
  const primeiro = String(nomeDoTitular || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .split(/\s+/)[0] || '';
  if (primeiro.length < 3 || !/^[a-z]+$/i.test(primeiro)) return false;
  const nome = primeiro.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pronome = `(voce|vc|tu|senhor|senhora)`;
  return (
    new RegExp(`\\b${nome}\\b[\\s,!:;-]{0,3}\\b${pronome}\\b`, 'i').test(norm) ||
    new RegExp(`\\b${pronome}\\b[^.!?]{0,40}[\\s,]\\b${nome}\\b`, 'i').test(norm)
  );
}

/**
 * **COM O ADVERSÁRIO NA MENSAGEM, O INSULTO TEM DE ESTAR DITO SOBRE NÓS** (10/11/2026, print da
 * Lucia — dois áudios de apoiadora indignada com o governo, e o rascunho saindo seco).
 *
 * Medido: `semInteresse` devolvia *"veio hostilizar"* para o segundo áudio, e a menor janela que
 * disparava era *"eu tenho certeza que **tu não é um deles**. Mas vamos botar o pessoal, não tem
 * que ter medo do **ladrão**"*. A regra de `agride` só pede um pronome e um xingamento na MESMA
 * mensagem, em qualquer lugar — e numa fala longa contra o PT os dois sempre aparecem, apontando
 * para lados opostos. O "tu" ali é ELA dizendo que o capitão NÃO é como eles.
 *
 * **A guarda só vale com o adversário na mensagem**, a mesma condição que `mandouNosEmbora` já usa
 * (26/09): sem ele, pronome e xingamento juntos continuam bastando, como sempre. Com ele, o
 * xingamento tem de vir PREDICADO no pronome (*"vocês são uns ladrões"*, *"tu é sem vergonha"*, o
 * Sergio Nunes de 08/09) ou colado nele (*"seus ladrões"*, *"vocês, vagabundos"*) — e um "não" entre
 * o pronome e o verbo desfaz (*"tu não é um deles"*, *"vocês não são ladrões"*).
 *
 * **Errar para este lado é o barato:** o caso vai para a tecla 6, onde alguém lê. O outro lado é
 * etiqueta permanente de sem interesse mais conclusão em silêncio, em cima de quem votou em nós.
 */
const AGRESSAO_SOLTA = AGRESSAO.source.replace(/\\b/g, '');
const PREDICACAO_DO_INSULTO = new RegExp(
  `\\b(voces|vcs|voce|vc|tu|senhor|senhora)\\b([^.!?]{0,25}?)\\b(sao|e|eh|esta|estao|ficou|ficaram|viraram|parece|parecem)\\b[^.!?]{0,30}?\\b${AGRESSAO_SOLTA}`,
  'gi'
);
const INSULTO_COLADO_EM_NOS = new RegExp(`\\b(voces|vcs|seus|suas)\\b[\\s,]+(uns\\s+|umas\\s+)?${AGRESSAO_SOLTA}`, 'i');

function insultoDitoSobreNos(norm) {
  if (INSULTO_COLADO_EM_NOS.test(norm)) return true;
  for (const m of norm.matchAll(PREDICACAO_DO_INSULTO)) {
    if (!/\bnao\b/i.test(m[2] || '')) return true;
  }
  return false;
}

/**
 * **O xingamento no IMPERATIVO já é segunda pessoa** — print dele (05/09/2026): a contato chegou
 * pelo anúncio, mandou o texto de apoio às 23:38 e, um minuto depois, *"Então vá para o inferno..
 * desgraçado"*. *"chegou hostilizando e extensão não reconheceu"*.
 *
 * Medido: **nada** casava. `desgracado` não estava na lista de xingamentos, e *"vá para o inferno"*
 * não estava na de segunda pessoa — que só conhecia pronomes. Mandar alguém ir a algum lugar é
 * falar COM a pessoa: o verbo carrega o "você" que a lista procurava.
 *
 * **Sozinho ele só conta quando é a mensagem inteira**, e essa guarda é a mesma do "confirmado" e
 * do "13": *"kkkk vai tomar no cu esse Lula"* é apoiador falando do adversário, e etiquetar isso
 * como sem interesse deixa rótulo permanente no CRM de quem mais apoia. Com outro xingamento junto
 * — o caso da print — ele vale como direção, e aí a regra de sempre decide.
 */
/**
 * **O DESTINO do xingamento, sem o verbo** — e `String.raw` porque template literal come as barras
 * (a armadilha de 22/09: `\s` vira `s` sem erro nenhum).
 */
const DESTINO_DE_XINGAMENTO = String.raw`(pa?ra\s+(o\s+)?(inferno|pqp)|pr[oa]\s+(inferno|pqp)|toma[r]?\s+n[oa]\s+(cu|c\*+)|fud[ae][rnm]|fod[ae][rnm]|ferrar|catar|lascar|plantar\s+batata)`;

const XINGAMENTO_IMPERATIVO = new RegExp(
  String.raw`(^|[^\p{L}])(v[aá]|vai|vaite|vao|vão)\s+(se\s+)?` + DESTINO_DE_XINGAMENTO,
  'iu'
);

/**
 * **"VOCÊS PODEM IR PARA O INFERNO" — a mesma ofensa sem o imperativo** (26/09/2026, áudio de 8s:
 * *"por mim vocês podem ir tudo para o inferno, Flávio, Mizuco e tudo junto"*, e a rodada respondeu
 * *"respeito sua opinião"* + o pedido de cadastro, que ele apagou — *"claramente sem interesse, não
 * tem necessidade de resposta, não foi etiquetado também"*).
 *
 * **Medido, e não era a transcrição:** o mesmo texto DIGITADO também devolvia null. A lista de
 * 05/09 só conhecia o IMPERATIVO (*"vá para o inferno"*), e ele usou a forma perifrástica com o
 * pronome escrito — que é mais dirigida, não menos.
 *
 * **É a lição do "queria uma reunião" (09/09) pela terceira vez:** a lista era toda de UMA forma
 * verbal, e a pessoa usou outra. Aqui o conserto não é acrescentar formas — elas não fecham —, é
 * separar o DESTINO do verbo e deixar a direção ser provada por `DIRIGIDA_A_NOS`, como
 * `AGRESSAO` sempre fez.
 *
 * **A guarda é o ADVERSÁRIO na mesma mensagem**, e ela é obrigatória: esta base manda o Lula e o
 * PT para o inferno o dia inteiro, e *"vocês viram? o Lula foi pro inferno"* tem os dois sinais.
 * Mesma mecânica do `SEM_ADVERSARIO_NO_MEIO` da regra do PL.
 */
const MANDOU_EMBORA_SEM_IMPERATIVO = new RegExp(String.raw`(^|[^\p{L}])` + DESTINO_DE_XINGAMENTO, 'iu');

/**
 * **Apelido pejorativo para quem está do NOSSO lado** — conta sozinho, sem precisar de segunda
 * pessoa.
 *
 * Anotação da susana (03/09/2026): *"IOla! Só prometeram e não cumpriram"* e *"Se for bolso
 * bosta.Negativo"*, e a rodada mandou o modelo do anúncio **mais** o pedido de nome e cidade. Ele:
 * *"bolso bosta está hostilizando; ela está se referindo ao Bolsonaro, nosso aliado, usando um
 * termo pejorativo"*.
 *
 * É exatamente o pedido dele de 01/09 (*"falando mal do Bolsonaro, e Martim é aliado do
 * Bolsonaro"*) — o que faltava era a lista.
 *
 * **Por que dispensa a fala em segunda pessoa**, ao contrário de `AGRESSAO`: aquela lista é de
 * xingamentos genéricos, que o apoiador usa contra o adversário o dia inteiro. Estes apelidos não
 * são ambíguos de direção — ninguém que apoia o mandato chama o aliado assim. É a própria palavra
 * que carrega o lado.
 *
 * Lista curta e literal de propósito: apelido ambíguo (um "mito" irônico) fica de fora, porque o
 * custo de errar aqui é etiquetar um apoiador como sem interesse, para sempre, no CRM.
 */
/**
 * **Ela só clicou em anúncios — vários, em rajada.**
 *
 * Print da Irene (05/09/2026): três cliques seguidos em anúncios diferentes do Instagram (*"Eu
 * escolho o Lado de Quem Produz"*, *"Eu apoio o Flávio, Zucco, Hiago e Capitão Martim"*, *"Eu estou
 * do lado da segurança"*), nada mais escrito, e a caixa ofereceu o modelo de um deles. Ele:
 * *"rajada de entrada em anúncio, mensagem do momento e concluir"*.
 *
 * **Por que não o modelo.** Quem clica em três anúncios está navegando, não pedindo uma coisa. O
 * modelo de um deles responde a um terço do que ela fez, escolhido pela ordem; mandar os três seria
 * rajada para o mesmo número. A mensagem do momento serve para qualquer um dos três.
 *
 * **A rajada tem de ser SÓ cliques, e é isso que separa este caso da Eroni** (03/09): ela recusou o
 * convite do evento **e** clicou em dois anúncios, e a decisão dele ali foi mandar o modelo novo.
 * Quem escreveu alguma coisa está falando; quem só clicou, não.
 *
 * @param {Array<{texto?:string, tipo?:string, at?:string, geradaPeloAnuncio?:boolean}>} entrantes
 * @param {string|null} nossaUltimaAt
 * @param {string[]} padroesDeAnuncio
 * @returns {{motivo:string, quantos:number}|null}
 */
export function rajadaDeAnuncios(entrantes, nossaUltimaAt, padroesDeAnuncio = []) {
  const rajada = rajadaFinal(entrantes, nossaUltimaAt).filter((m) => String(m?.texto || '').trim());
  if (rajada.length < 2) return null;
  if (!rajada.every((m) => ehMensagemDeAnuncio(m, padroesDeAnuncio))) return null;

  /**
   * **Clicar DUAS VEZES no MESMO anúncio não é navegar: é insistir no mesmo pedido.**
   *
   * Print da Aldina (08/09/2026): dois cliques em *"Olá! Eu quero receber o Material da Direita"*,
   * nada escrito, e a rodada mandou a mensagem do momento. Ele: *"ignorou o modelo que é
   * prioritário de pedido de material, a pessoa mandou duas vezes"*.
   *
   * **O argumento que sustenta esta regra some quando o anúncio é o mesmo.** Ele é *"o modelo de um
   * deles responde a um terço do que ela fez"* — verdade com a Irene, que clicou em três anúncios
   * DIFERENTES; falso aqui, onde há um pedido só e o modelo daquele anúncio responde a ele inteiro.
   * A segunda vez é a pessoa repetindo por não ter sido atendida.
   *
   * Anúncios diferentes são textos diferentes: o texto pré-preenchido é a identidade do anúncio na
   * conversa. Exigir **dois textos distintos** é a mesma conferência, mecânica, e devolve o caso
   * dela para `pedeMaterial`, que é a exceção que ele já tinha nomeado em 05/09 (*"o modelo de
   * material é uma exceção, ele sempre tem que ser mandado quando requisitado"*).
   */
  const distintos = new Set(
    rajada.map((m) =>
      semLinks(m?.texto)
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase()
    )
  );
  if (distintos.size < 2) return null;

  return {
    quantos: rajada.length,
    motivo: `clicou em ${rajada.length} anúncios seguidos e não escreveu nada — a mensagem do momento serve para todos`,
  };
}

/**
 * **Ela avisou que está doente, ou que não pode falar agora.**
 *
 * Print da Elenir (05/09/2026): chegou pelo anúncio das Escolas Cívico-Militares e, quatro minutos
 * depois, escreveu *"Não posso falar. Estou com infecção urinária e respiratória. muita tosse e
 * febre. Falarei assim que for possível. Faço oração pela minha recuperação salutar por gentileza.
 * Grata"*. A rodada **ignorou e concluiu**.
 *
 * São duas situações com o mesmo desfecho, e por isso um detector só: **quem está passando mal** e
 * **quem avisa que fala depois**. Nas duas, material de campanha é a resposta errada, e concluir em
 * silêncio é pior — a pessoa disse que voltaria, e fechar diz que não precisa.
 *
 * **Primeira pessoa é obrigatória**, e é a guarda que sustenta a regra. Nesta base a doença aparece
 * o tempo todo na fala política (*"o Brasil está doente"*), no pedido de remédio (que tem regra
 * própria, acima desta) e na notícia de terceiro (*"minha vizinha está internada"*). O que importa
 * aqui é ela falando de si.
 *
 * O desfecho é a **tecla 6**: quem responde é ele ou a IA. Não há resposta pronta para isto — e
 * escrever uma seria pior, porque o que a pessoa espera é alguém, não um texto.
 */
const MAL_ESTAR = [
  // "estou com febre", "to com covid" — o objeto tem que ser sintoma ou doença, senão "estou com"
  // pega tudo (foi assim que ela virou apoio).
  /(^|[^\p{L}])(estou|est[oô]|t[oô]|fiquei|acordei)\s+(com\s+)?(muita\s+|muito\s+|forte\s+)?(febre|tosse|gripe|covid|dengue|infec[çc][ãa]o|dor(es)?\b|enxaqueca|press[ãa]o\s+alta|virose|pneumonia|c[âa]ncer|depress[ãa]o)/iu,
  /(^|[^\p{L}])(estou|est[oô]|t[oô]|fiquei|ando)\s+(muito\s+|meio\s+)?(doente|adoentad[ao]|mal\s+de\s+sa[úu]de|hospitalizad[ao]|internad[ao]|acamad[ao]|de\s+cama|debilitad[ao])/iu,
  /(^|[^\p{L}])(estou|est[oô]|t[oô])\s+(no|em)\s+(hospital|uti|pronto\s*socorro)/iu,
  /(^|[^\p{L}])(fiz|farei|vou\s+fazer)\s+(uma\s+)?cirurgia/iu,
  /(^|[^\p{L}])minha\s+(sa[úu]de|recupera[çc][ãa]o|cirurgia|interna[çc][ãa]o)/iu,
  /(^|[^\p{L}])(me\s+)?recuperando\s+(de|da|do)\b/iu,
];

const NAO_POSSO_FALAR = [
  /(^|[^\p{L}])n[ãa]o\s+(posso|consigo|d[áa]\s+pra|da\s+pra|tenho\s+como)\s+(falar|conversar|responder|atender)/iu,
  /(^|[^\p{L}])falarei\s+(assim\s+que|quando|depois|mais\s+tarde)/iu,
  /(^|[^\p{L}])(falo|respondo|converso|retorno|volto)\s+(com\s+voc[eê]s?\s+)?(depois|mais\s+tarde|amanh[ãa]|assim\s+que|quando\s+(eu\s+)?puder|logo\s+mais)/iu,
  /(^|[^\p{L}])(assim\s+que\s+(eu\s+)?(puder|melhorar)|quando\s+(eu\s+)?melhorar)/iu,
];

/**
 * A pessoa está passando mal, ou avisou que fala depois — na RAJADA, porque o aviso vem depois do
 * cumprimento ou do clique no anúncio.
 *
 * @param {Array<{texto?:string, tipo?:string, at?:string}>} entrantes
 * @param {string|null} nossaUltimaAt
 * @returns {{motivo:string}|null}
 */
/**
 * **Ela reclama de não ter sido atendida** — pedido dele (09/09/2026), sobre o print do Maicon:
 * *"Ninguém quis entrar em contato comigo"*, escrito quatro minutos depois de ele chegar pelo
 * anúncio. Perguntado se isso deveria virar tecla 6, ele respondeu: *"virar tecla 6"*.
 *
 * **Por que não tem resposta pronta:** o que a pessoa está dizendo é que nós falhamos com ela. Texto
 * automático em cima disso confirma a queixa — e concluir em silêncio, mais ainda. É a mesma família
 * de `naoPodeFalarAgora` e de `ultima-pede-resposta-pessoal`: aqui precisa de gente, e por isso as
 * três dividem a mesma caixa.
 *
 * **A guarda é o ALVO ser NÓS, e é ela que sustenta a regra.** Nesta base a frase *"ninguém me
 * respondeu"* é dita o tempo todo sobre a prefeitura, o posto de saúde, o INSS e o banco — e aí ela
 * é o oposto: é o caso que o mandato existe para encaminhar, e que já tem caminho próprio. Por isso
 * a reclamação com um terceiro nomeado por perto **não casa**.
 *
 * @param {Array<{texto?:string, at?:string}>} entrantes
 * @param {string|null} nossaUltimaAt
 * @returns {{motivo:string, trecho:string}|null}
 */
const RECLAMA_SEM_RESPOSTA = [
  /(^|[^\p{L}])(ninguem|nenhuma\s+pessoa)\s+[^.!?]{0,22}?(respondeu|responde|me\s+atendeu|me\s+atende|entrar\s+em\s+contato|entrou\s+em\s+contato|me\s+chamou|me\s+retornou|falou\s+comigo)/iu,
  /(^|[^\p{L}])(voces|vcs|ninguem)\s+(nunca|nao|jamais)\s+[^.!?]{0,15}?(respond|retorn|atend|dao\s+retorno|deram\s+retorno)/iu,
  /(^|[^\p{L}])(nao|nunca)\s+(fui|sou|me)\s+[^.!?]{0,12}?(respondid|atendid|retornad)/iu,
  /(^|[^\p{L}])(mandei|escrevi|chamei|falei)\s+[^.!?]{0,30}?(e\s+)?(ninguem|nao)\s+[^.!?]{0,12}?(respond|retorn|atend)/iu,
  /**
   * *"já faz uma semana sem retorno nenhum"* — a primeira versão exigia uma palavra de TEMPO depois
   * de *"sem retorno"*, e ela vem antes. Hoje a espera sozinha basta (`sem resposta`, `sem retorno`);
   * `esperando`/`aguardando` continuam precisando do objeto, senão *"estou esperando o evento"* casa.
   */
  /(^|[^\p{L}])(sem\s+(resposta|retorno))(\s|$)/iu,
  /(^|[^\p{L}])(estou|to|faz|ja\s+faz)\s+[^.!?]{0,20}?(esperando|aguardando)\s+[^.!?]{0,15}?(resposta|retorno|contato|ser\s+atendid)/iu,
  /(^|[^\p{L}])(fui|estou|me\s+sinto)\s+(ignorad|abandonad|esquecid)/iu,
];

/**
 * O terceiro nomeado que muda o sentido da queixa: *"ninguém me respondeu na prefeitura"* é o caso
 * que o mandato encaminha, e não uma reclamação contra nós.
 */
const A_QUEIXA_E_DE_OUTRO =
  /(prefeitura|cras|sine|inss|hospital|posto\s+de\s+saude|upa|secretaria|banco|delegacia|escola|creche|medico|clinica|operadora|empresa|patrao|sindicato|cartorio|detran|ipe|correios)/i;

export function reclamaSemResposta(entrantes, nossaUltimaAt) {
  for (const msg of rajadaFinal(entrantes, nossaUltimaAt)) {
    const texto = semAcentos(msg?.texto);
    if (!texto) continue;
    if (A_QUEIXA_E_DE_OUTRO.test(texto)) continue;
    const achou = RECLAMA_SEM_RESPOSTA.find((re) => re.test(texto));
    if (achou) {
      return {
        motivo: 'ela reclama de não ter sido atendida — mensagem automática em cima disso confirma a queixa',
        trecho: String(msg?.texto || '').slice(0, 160),
      };
    }
  }
  return null;
}

/**
 * **Ela trouxe um problema de SAÚDE — dela ou de alguém da família** — regra dele (17/09/2026), com o
 * caso de uma pessoa que chegou pedindo ajuda por estar doente e recebeu as três opções iguais,
 * despachando para o posto de saúde:
 *
 * > *"ficou algo muito seco e direto para uma pessoa doente; ao menos teria que perguntar qual o
 * > problema ou algo do tipo. Quando é pessoa pedindo diretamente dinheiro não tem problema de descartar
 * > rápido a hipótese de apoio financeiro, mas em saúde a situação sempre é mais complicada."*
 *
 * **É a EXCEÇÃO que ele abriu na própria regra dele de 10/09** (*"não somos um canal de resolução de
 * problemas… sem perguntas sobre o caso"*, a Irema): em saúde, perguntar o que está acontecendo passou a
 * ser o certo. As duas convivem porque esta é estreita — saúde, e só.
 *
 * **Mais larga que `MAL_ESTAR` de propósito:** aquele exige a pessoa falando de si, porque decide se o
 * caso vai para a tecla 6. Aqui o que se decide é o TOM de uma mensagem que já vai ser escrita, então a
 * doença de um filho, de uma mãe ou o tratamento que ela faz contam igual. As guardas são a fala política
 * (*"a saúde pública é um caos"*, *"o Brasil está doente"*) e o terceiro genérico.
 *
 * @param {string} texto
 * @returns {{motivo:string}|null}
 */
const SAUDE_DELA = [
  /(^|[^\p{L}])(estou|est[oô]|t[oô]|fa[çc]o|fiz|vou\s+fazer|preciso\s+de|estou\s+fazendo|comecei)\s+[^.!?]{0,20}?(tratamento|quimioterapia|radioterapia|hemodi[áa]lise|fisioterapia|cirurgia|transplante|exame|consulta|rem[ée]dio|medica[çc][ãa]o)/iu,
  /(^|[^\p{L}])(estou|est[oô]|t[oô])\s+(precisando|necessitando)\s+[^.!?]{0,20}?(rem[ée]dio|medica[çc][ãa]o|tratamento|cirurgia|consulta|exame|m[ée]dico)/iu,
  /(^|[^\p{L}])(meu|minha)\s+(problema\s+de\s+sa[úu]de|doen[çc]a|c[âa]ncer|diabet|press[ãa]o|cora[çc][ãa]o|coluna|rim|perna|vis[ãa]o)/iu,
  /(^|[^\p{L}])(sou|estou)\s+(cadeirante|acamad[ao]|paciente)/iu,
  // Queda e machucado (a Iolanda, 30/11/2026: "tive uma queda aqui dentro do quarto"). Em primeira pessoa.
  /(^|[^\p{L}])(tive|levei|sofri)\s+(uma\s+|um\s+)?(queda|tombo)([^\p{L}]|$)/iu,
  /(^|[^\p{L}])(me\s+machuquei|quebrei\s+(o|a|meu|minha)\s+(braco|perna|pe|costela|bacia|femur|joelho|punho|mao|ombro|quadril))([^\p{L}]|$)/iu,
  /**
   * **Termo clínico que não aparece em fala política** (22/09/2026): *"a diabete dele está muito alta,
   * às vezes vai 500"* não tinha possessivo em primeira pessoa e passava batido. Diabete, glicose,
   * insulina, HGT e hemodiálise só se escrevem por causa de uma doença.
   */
  /(^|[^\p{L}])(diabete|diabetes|diabetic[oa]|glicose|glicemia|insulina|hgt|hemodi[áa]lise)([^\p{L}]|$)/iu,
  /**
   * **Doença crônica pelo nome** (a Simone, 25/11/2026: *"o meu lupus ativo"*). Lúpus, Alzheimer,
   * Parkinson, esclerose múltipla, fibromialgia e epilepsia não aparecem em fala política. "Demência"
   * fica de fora daqui (*"isso é uma demência"* é xingamento) e entra só ligada à família, abaixo.
   */
  /(^|[^\p{L}])(l[úu]pus|alzheimer|parkinson|esclerose\s+m[úu]ltipla|fibromialgia|epilepsia)([^\p{L}]|$)/iu,
];

const SAUDE_DA_FAMILIA =
  /(^|[^\p{L}])(meu|minha|nosso|nossa)\s+(m[ãa]e|pai|filh[oa]|filhinh[oa]|esposa|marido|mulher|companheir[ao]|irm[ãa]o?|av[óo]|v[óo]|neto|neta|sogr[ao]|tio|tia|sobrinh[oa])\s+[^.!?]{0,40}?(doente|adoentad|internad|no\s+hospital|na\s+uti|c[âa]ncer|cirurgia|avc|infarto|quimioterapia|tratamento|acamad|paralisia|autist|s[íi]ndrome|deficien|rem[ée]dio|diabet|derrame|transplante|faleceu|luta\s+contra)/iu;

/** A doença antes do parente (a Simone, 25/11/2026): *"a demência severa da minha mãezona"*. */
const DOENCA_DO_PARENTE =
  /(^|[^\p{L}])(dem[êe]ncia|alzheimer|parkinson|l[úu]pus|c[âa]ncer|avc|derrame)[^.!?]{0,30}?(d[aoe])\s+(meu|minha|nosso|nossa)\s+(m[ãa]e|pai|filh[oa]|esposa|marido|irm[ãa]o?|av[óo]|v[óo]|sogr[ao])/iu;

/**
 * **A guarda contra a fala política é a PRÓPRIA especificidade dos padrões**, e não uma lista de
 * exclusão: *"a saúde pública é um caos"*, *"o Brasil está doente"* e *"a fila do SUS é uma vergonha"*
 * não têm o possessivo nem o verbo em primeira pessoa que estes padrões exigem. Lista de exclusão aqui
 * erraria para o lado caro — *"a saúde pública é um caos, minha mãe está na fila da cirurgia"* É o caso
 * dela.
 */
export function falouDeSaude(texto) {
  const t = semAcentos(texto);
  if (!t) return null;
  const dela = SAUDE_DELA.some((re) => re.test(t)) || MAL_ESTAR.some((re) => re.test(t));
  if (dela) return { motivo: 'contou um problema de saúde dela' };
  if (SAUDE_DA_FAMILIA.test(t) || DOENCA_DO_PARENTE.test(t)) return { motivo: 'contou um problema de saúde na família' };
  return null;
}

/**
 * **DENÚNCIA E ACUSAÇÃO POLÍTICA: NÃO SE ENTRA NO MÉRITO** — regra dele (23/09/2026), com a print
 * de duas respostas seguidas discutindo o assunto: *"em caso de denúncias políticas e acusações
 * etc nós não entramos em detalhes pois essas informações não podem ser verificadas, só
 * agradecemos as informações e desconversamos sem entrar em detalhes"*.
 *
 * **O que saiu** foi o oposto — *"as denúncias que você menciona são sérias e precisam ser tratadas
 * com fatos, responsabilidade e respeito aos direitos de todos"* —, e onze minutos depois a mesma
 * lição de moral com outras palavras. O risco não é o tom: **é o mandato opinando sobre acusação
 * que ninguém conferiu**, em texto que fica no WhatsApp de um eleitor.
 *
 * **Lê a conversa INTEIRA**, como `falouDeSaude`: quem trouxe a denúncia ontem continua falando
 * dela hoje ("é assim mesmo que está ocorrendo"), e é justamente o seguimento que sai do assunto.
 *
 * **A guarda é o CRIME CONTRA ELA.** *"Roubaram minha moto"*, *"fui assaltado"*, *"fraudaram meu
 * benefício"* são problema pessoal e têm outro caminho (a regra 11) — desconversar ali seria frio
 * com quem está contando o que sofreu. Metade das asserções do teste é sobre isso.
 */
const ACUSACAO_POLITICA = [
  /(^|[^\p{L}])(denuncia(s|r|ram|ndo)?|denunciei)([^\p{L}]|$)/iu,
  /(^|[^\p{L}])(corrup[cç][aã]o|corrupto?s?|propina|caixa\s*dois|superfatura\w*|lavagem\s+de\s+dinheiro)([^\p{L}]|$)/iu,
  /(^|[^\p{L}])(desvi(o|os|aram|ando)|fraud(e|es|aram|ou|ando)|esquema|m[aá]fia|quadrilha|conluio)([^\p{L}]|$)/iu,
  /**
   * **O PRETÉRITO ENTROU EM 04/11/2026, a pedido dele** — a lista era toda de presente, gerúndio e
   * particípio, então *"o prefeito desviou a verba"* e *"o prefeito roubou a verba"* devolviam
   * `null`. É a terceira vez que uma lista deste arquivo não tem a forma verbal mais natural (o
   * *"queria uma reunião"*, 09/09; o *"podem ir para o inferno"*, 26/09).
   *
   * **`desviou` leva guarda própria, porque ele tem outro sentido inteiro: DESVIAR DE.** Sem ela,
   * *"desviou do buraco da rua e quase bati, a prefeitura não arruma"* — reclamação de rua, o que
   * mais chega aqui — viraria acusação de corrupção, com a prefeitura servindo de alvo público. A
   * guarda é morfológica e não uma lista de objetos: na acusação o verbo leva objeto DIRETO
   * (*"desviou a verba"*, *"desviou dinheiro da saúde"*); com preposição ele é desvio de rota.
   * `roubou` não precisa de guarda assim — quem rouba, rouba uma coisa —, e o que o protege é
   * `CRIME_CONTRA_ELA`, alargada no mesmo commit.
   */
  /(^|[^\p{L}])desviou\s+(?!(de|do|da|dos|das|pra|para)([^\p{L}]|$))/iu,
  /(^|[^\p{L}])(rouba(m|ram|ndo|r)?|roubou|ladr(ao|oes|ão|ões)|bandidagem|safade\w+|pilantr\w+)([^\p{L}]|$)/iu,
  /(^|[^\p{L}])(crimes?|criminos\w+|ilegalidades?|ilegal|irregularidades?)([^\p{L}]|$)/iu,
];

/**
 * O que está sendo acusado tem que ser PÚBLICO — é o que separa denúncia de crime contra ela.
 *
 * **`comunista` e `esquerda` entraram em 04/11/2026, a pedido dele**, e quase tudo o que elas
 * trazem vai para o ramo do DESABAFO e não para o da desconversa: as duas estão em `ADVERSARIO`,
 * então sem alvo local e sem pedido de providência `contraOAdversario` já responde por elas.
 * São mais estreitas aqui que em `ADVERSARIO` de propósito (`esquerd(a|ista)s?`, nunca `esquerd`
 * puro): *"o pneu esquerdo"* e *"vira na esquerda"* são direção, e neste arquivo basta uma palavra
 * de acusação na mesma mensagem para a lista decidir.
 */
const ALVO_PUBLICO =
  /(^|[^\p{L}])(governo|governador|prefeit\w+|vereador\w*|deputad\w+|senador\w*|ministr\w+|president\w+|politic\w+|partidos?|pt|pl|stf|tse|tre|justica|juiz|delegad\w+|secretari\w+|camara|assembleia|prefeitura|orgaos?|public[oa]s?|verbas?|licitac(ao|oes)|imprensa|midia|urnas?|elei(cao|coes)|lula|bolsonaro|dilma|xandao|moraes|comunist[ao]s?|esquerd(a|ista)s?)([^\p{L}]|$)/iu;

/**
 * O crime foi contra ELA: é problema pessoal, e a regra 11 é quem atende.
 *
 * **Ela foi alargada JUNTO com o pretérito de `ACUSACAO_POLITICA` (04/11/2026), e tinha de ser:**
 * a lista de acusação passou a conhecer `roubou`, e sem o mesmo pretérito aqui *"roubou a minha
 * moto na frente da prefeitura"* viraria denúncia política. O ARTIGO entrou pelo mesmo motivo —
 * só `a ` era aceito, então *"roubou o meu celular"* escaparia da guarda por causa do artigo.
 *
 * **E `roubou` NÃO é `rouba` + `ou`: é `roub` + `ou`.** Escrevi `rouba(ram|m|ou)?` e as duas
 * asserções do pretérito caíram na hora — é o mesmo escorregão que a lista de acusação já tinha
 * (`rouba(m|ram|ndo|r)?`, que nunca cobriu o pretérito). Ao somar forma verbal a uma alternância
 * destas, confira onde o RADICAL termina.
 */
const CRIME_CONTRA_ELA =
  /(^|[^\p{L}])(roub(aram|am|ou|a)|furt(aram|ou)|lev(aram|ou)|fraud(aram|ou)|invadiram|assalt(aram|ou))\s+((o|a|os|as)\s+)?(minha|meu|meus|minhas|nossa\s+casa)([^\p{L}]|$)|(^|[^\p{L}])(fui|fomos)\s+(roubad\w+|assaltad\w+|furtad\w+|lesad\w+|fraudad\w+)([^\p{L}]|$)|(^|[^\p{L}])(meu|minha)\s+(beneficio|aposentadoria|salario|conta|cartao|inss|pix)\s+\w*\s*(foi|esta)?\s*(fraudad\w+|roubad\w+|clonad\w+)/iu;

/**
 * **ALVO LOCAL: o que o mandato poderia de fato ir olhar.** É o que separa a denúncia que se
 * desconversa (23/09) do desabafo contra o adversário — ver `contraOAdversario` abaixo.
 *
 * A arena nacional fica de FORA de propósito (`politicos`, `governo`, `presidente`, `congresso`,
 * `stf`): quem fala dela está comentando o país, não trazendo um caso. Prefeitura, vereador,
 * secretaria, obra e verba são o oposto — ali existe um lugar para onde o caso iria.
 */
const ALVO_LOCAL =
  /(^|[^\p{L}])(prefeit\w+|vereador\w*|camara\s+municipal|secretari[ao]s?|delegad\w+|delegacia|posto\s+de\s+saude|ubs|hospital|escola|creche|conselho\s+tutelar)([^\p{L}]|$)/iu;

/**
 * **OBRA, VERBA E LICITAÇÃO SÃO COISAS, NÃO LUGARES** (10/11/2026, a Lucia: *"vão trazer o Waters
 * ... para gastar o nosso dinheiro ... sem licitação nenhuma"*, sobre um show do governo federal).
 * Estavam em `ALVO_LOCAL` e bastavam sozinhas para o desabafo contra o PT virar denúncia a
 * desconversar — e o rascunho saiu *"Seguimos por aqui"*. Elas só dizem que o caso é LOCAL quando
 * vêm com uma marca de lugar daqui (a rua, o bairro, a cidade, o município, "aqui").
 */
const OBJETO_DE_CASO_LOCAL =
  /(^|[^\p{L}])(obras?|licitac(ao|oes)|verbas?|convenio)([^\p{L}]|$)/iu;
const MARCA_DE_LUGAR_DAQUI =
  /(^|[^\p{L}])(aqui|daqui|nossa\s+cidade|minha\s+cidade|da\s+cidade|municipi\w+|bairro|rua|vila|praca|comunidade)([^\p{L}]|$)/iu;

function alvoLocal(t) {
  return ALVO_LOCAL.test(t) || (OBJETO_DE_CASO_LOCAL.test(t) && MARCA_DE_LUGAR_DAQUI.test(t));
}

/**
 * **ELA QUER QUE A GENTE FAÇA ALGUMA COISA COM A ACUSAÇÃO.** Dizendo isso, é denúncia venha o alvo
 * que vier — inclusive contra o adversário: *"quero denunciar um esquema no PT"* é um pedido, e
 * desconversar continua sendo o certo (nós não temos como verificar nada).
 */
const PEDE_PROVIDENCIA =
  /(^|[^\p{L}])(denunci(o|ar|ando|ei|amos)|quero\s+denunciar|fa(co|zer)\s+a\s+denuncia|apur(ar|em|e|acao)|investig(ar|uem|ue|acao)|fiscaliz(ar|em|e)|providencias?|tomem?\s+alguma\s+medida|olh(a|e|em)\s+isso|vej(a|am)\s+isso|lev(a|e|em)\s+isso\s+adiante|encaminh(a|e|em)\s+isso|protocol\w+)([^\p{L}]|$)/iu;

/**
 * **ACUSAR O ADVERSÁRIO NÃO É TRAZER UMA DENÚNCIA — e desconversar com quem faz isso é responder
 * a quem está do nosso lado como se ela fosse um problema** (04/11/2026).
 *
 * Print dele, com o rascunho parado no campo: a contato escreveu 300 caracteres de indignação —
 * *"não vejo os políticos com autoridade pra fazer esse lula ser destituído... até falar que vai
 * eliminar a polícia e deixar o território livre para os criminosos, os políticos de direita não
 * têm liderança?"* — e o rascunho saiu *"Agradeço por compartilhar sua preocupação e as
 * informações. Estamos atentos e acompanhando esse assunto com responsabilidade."*
 *
 * **Medido, e a IA tinha OBEDECIDO:** o texto é, frase por frase, o que a regra 15 manda
 * (*"Agradeça as informações, diga que estamos atentos e acompanhando, e PARE"*). O erro estava um
 * passo antes:
 * ```
 * desabafoPessoal    -> null
 * denunciaOuCorrente -> "trouxe denúncia ou acusação política"   <- foi por aqui
 * perguntaPendente   -> true                                      <- e a regra 15 manda PARAR
 * semInteresse       -> null
 * revisarRascunho    -> zero avisos
 * ```
 * E a palavra que disparou foi **"criminosos"** — ela falando de bandido solto na rua, lido como
 * acusação de crime.
 *
 * **A REGRA 17 JÁ DIZIA ISSO E NÃO ALCANÇAVA ESTE DETECTOR** (25/09): *"xingar o ADVERSÁRIO é
 * apoio — quem faz isso está do nosso lado"*, e apoio não se corrige nem se desconversa. O que
 * faltava era a mesma distinção aqui.
 *
 * **O que NÃO muda, e é a razão de a marca ser um campo e não um `return null`:** o caso continua
 * sendo acusação que ninguém conferiu, então o mérito continua proibido (nada de dizer se é grave,
 * o que apurar, nem prometer levar adiante) e o formulário continua calado
 * (`sugestao.rascunhoSemCadastro`). O que sai é o *"agradeço as informações / estamos atentos"* e
 * o **PARE** — que era o que matava a pergunta dela.
 *
 * **Três guardas, e cada uma é um caso que precisa continuar desconversado:** pedir providência
 * vence (aí é denúncia mesmo contra o adversário), alvo LOCAL vence (há para onde o caso ir), e
 * acusação contra o NOSSO lado nunca entra aqui — essa é hostilidade, e quem a trata é
 * `semInteresse`.
 */
/**
 * **"Roubou a eleição" aponta o adversário sem dizer o nome** (o jairoc, 25/11/2026: *"O cara roubou a
 * eleição, e ninguém faz nada, que Brasil"* recebeu "Agradeço pelas informações. Estamos atentos"). É a
 * fala nacional contra o lado de lá, a mesma classe da regra 17.
 */
const ELEICAO_ROUBADA =
  /(^|[^\p{L}])((roub|fraud)\w*\s+(a\s+|as\s+|essa\s+|nossa\s+)?eleic|eleic\w*\s+(foi\s+|foram\s+)?(roubad|fraudad))/iu;

function contraOAdversario(t) {
  if (!ADVERSARIO.test(t) && !ELEICAO_ROUBADA.test(t)) return false;
  if (new RegExp(`(^|[^\\p{L}])${NOSSO_PARTIDO}([^\\p{L}]|$)`, 'iu').test(t)) return false;
  if (alvoLocal(t)) return false;
  if (PEDE_PROVIDENCIA.test(t)) return false;
  return true;
}

export function trouxeDenuncia(texto) {
  const t = semAcentos(texto);
  if (!t) return null;
  if (CRIME_CONTRA_ELA.test(t)) return null;
  if (!ACUSACAO_POLITICA.some((re) => re.test(t))) return null;
  if (!ALVO_PUBLICO.test(t)) return null;
  if (contraOAdversario(t)) {
    return { motivo: 'desabafou contra o adversário (não é denúncia a apurar)', contraOAdversario: true };
  }
  return { motivo: 'trouxe denúncia ou acusação política', contraOAdversario: false };
}

/**
 * **CORRENTE ENCAMINHADA** — print de 31/10/2026: *"veja na print porque fica
 * mandando essa mesma mensagem"*. Ela mandou o textão político que circula nos grupos (*"3ª FASE
 * ... Em andamento"*, *"E você, vai ajudar a Organização Criminosa..."*), e o rascunho saiu
 * *"Agradeço as informações. Estamos atentos e acompanhando o assunto."* com o formulário de
 * Nome e Cidade colado no fim.
 *
 * **A plataforma não diz que um TEXTO foi encaminhado** (o `api.js` só lê `type`, `text` e a
 * transcrição), então o reconhecimento é pela FORMA, e exige texto longo E duas marcas de corrente:
 * negrito de WhatsApp repetido, muitas linhas em lista, ou o chamado para passar adiante / a
 * pergunta retórica final. Uma marca só não basta: quem escreve um desabafo longo para nós usa
 * negrito ou muitas linhas às vezes, e a corrente usa quase sempre as três.
 *
 * Serve a UMA coisa: o rascunho não fecha uma corrente pedindo cadastro — ver
 * `sugestao.rascunhoSemCadastro`. Não muda a regra do quadro que decide o caso.
 */
const CORRENTE_MINIMO = 400;
const CHAMADO_DE_CORRENTE =
  /(^|[^\p{L}])(repasse[mn]?|repassar|compartilhe[mn]?|compartilhar|encaminhe[mn]?|divulgue[mn]?|espalhe[mn]?|mande\s+para\s+todos|passe\s+adiante|e\s+voce,?\s+vai|acorda,?\s+brasil|nao\s+deixe\s+de\s+(ler|repassar|compartilhar))([^\p{L}]|$)/iu;

export function pareceCorrente(texto) {
  const bruto = String(texto || '');
  if (bruto.trim().length < CORRENTE_MINIMO) return null;
  const negritos = (bruto.match(/\*[^*\n]{2,}\*/g) || []).length;
  const linhas = bruto.split('\n').map((l) => l.trim()).filter(Boolean);
  const emLista = linhas.filter((l) => /^([-•*▪►✅❌➡️]|\d+[).ºª°-])|\s-\s+\*?[\p{L}]/u.test(l)).length;
  const marcas = [
    negritos >= 3,
    linhas.length >= 8 || emLista >= 4,
    CHAMADO_DE_CORRENTE.test(semAcentos(bruto)),
  ].filter(Boolean).length;
  return marcas >= 2 ? { motivo: 'mandou um texto com cara de corrente encaminhada' } : null;
}

/**
 * **DESABAFO PESSOAL: briga na família, sofrimento, raiva, agressão** (31/10/2026). Uma apoiadora
 * contou briga com parentes por política, vontade de fazer mal, bloqueio e uma agressão, e
 * perguntou o cargo. O rascunho saiu clínico (190, 192, pergunta de segurança), recontou a
 * história e explicou janeiro de 2027. Ele quer, para desabafo, uma resposta emotiva e calorosa.
 *
 * Lê o que ela escreveu desde a nossa última fala, junto (a história vem em várias mensagens).
 * Exige forma de vida pessoal, não opinião: a raiva simples ("que raiva desse governo") só conta
 * com a família no meio; a ameaça ("vontade de matar", "vou matar") e a agressão contam sozinhas.
 *
 * @returns {{motivo:string, familia:boolean, conflito:boolean, raiva:boolean, agressao:boolean, sofrimento:boolean, politico:boolean}|null}
 */
const DESABAFO_FAMILIA =
  /(^|[^a-z])((minha|meu|minhas|meus)\s+(familia|parentes?|irma|irmao|irmas|irmaos|mae|pai|marido|esposa|mulher|filh[oa]s?|cunhad[oa]s?|sogr[oa]s?|tias?|tios?|prim[oa]s?|sobrinh[oa]s?|genro|nora|vizinh[oa]s?)|parentes|familiares|casal|empresa familiar|(na|da|com a|com minha)\s+familia)([^a-z]|$)/;
const DESABAFO_CONFLITO =
  /(^|[^a-z])(brig(a|as|amos|aram|ou|uei|ando)|discut(i|imos|iram|indo)|bloquei(ei|ou|amos|aram)|babaca|mentiroso|mentirosa|debocha\w*|humilha\w*|xinga\w*|zomba\w*|zoaram|me\s+expulsa\w*|cortei\s+relac\w*|nao\s+falo\s+mais\s+com)([^a-z]|$)/;
const DESABAFO_AMEACA =
  /vontade\s+de\s+(matar|bater|esganar|socar|enforcar)|(vou|quero|queria|ia)\s+(matar|esganar|enforcar)|matar\s+(1|um|uma)\s+por\s+(1|um|uma)/;
const DESABAFO_RAIVA = /(^|[^a-z])(raiva|odio|revoltad[oa]|furios[oa]|sangue\s+nos\s+olhos)([^a-z]|$)/;
const DESABAFO_AGRESSAO =
  /(jog(ou|aram)|tac(ou|aram)|atir(ou|aram))\b[^.!?\n]{0,40}\b(na|em|contra)\s+(minha\s+|mim|meu\s+)?(cabeca|cara|rosto)|(^|[^a-z])(me|nos)\s+(bateu|bateram|agrediu|agrediram|empurrou|empurraram|socou|socaram|espancou|espancaram|machucou|machucaram|chutou|chutaram)([^a-z]|$)|(^|[^a-z])(agredid[oa]s?|apanhei|apanhando|espancad[oa])([^a-z]|$)/;
const DESABAFO_SOFRIMENTO =
  /(^|[^a-z])(estou|to|tou|ando|fiquei|me\s+sinto|sinto)\s+(muito\s+|tao\s+|bem\s+)?(triste|mal|arrasad[oa]|magoad[oa]|deprimid[oa]|sozinh[oa]|humilhad[oa]|destruid[oa]|abalad[oa])|(^|[^a-z])chor(ei|ando)([^a-z]|$)|nao\s+aguento\s+mais|(^|[^a-z])sofrendo([^a-z]|$)|doi\s+muito/;

/**
 * **Desilusão com a POLÍTICA também é desabafo** (31/10/2026): *"Eu não acredito mais no Brasil.
 * Não adianta trabalhar e votar nas pessoas certas se elas mesmo, entregam o poder para a
 * oposição."* Nenhum dos ramos acima casava (não há família nem briga), o caso subia à tecla 6
 * como "falou algo próprio", `denunciaOuCorrente` lia "máfia do PT" como acusação, e a IA
 * respondia frio (*"estamos atentos e acompanhando o assunto"*) ou se abstinha — e a abstenção
 * mandava a mensagem do momento.
 *
 * Casa com DOIS sinais juntos: um de DESÂNIMO (não acredito mais, não adianta votar, perdi a
 * esperança, desisti, cansei, decepcionada…) e um de POLÍTICA (Brasil, eleição, voto, políticos,
 * oposição, direita, PT…). Só a raiva com o adversário, sem o desânimo, segue sendo o que era —
 * quem xinga o PT está do nosso lado e não está desistindo.
 */
const DESABAFO_DESILUSAO =
  /nao\s+(acredito|confio)\s+mais|perdi\s+(a|toda\s+a|minha)\s+(esperanca|fe|confianca|vontade)|sem\s+esperanca|nao\s+(adianta|vale\s+a\s+pena|tem\s+(mais\s+)?jeito)|(^|[^a-z])(desist(i|o|imos|ir|indo)|vou\s+desistir|cansei|cansad[oa]s?\s+de|desanimad[oa]s?|desanimo|desiludid[oa]s?|decepcionad[oa]s?|decepcao|desgosto|desesperanc)([^a-z]|$)|(acabou|perdemos)\s+o\s+(brasil|pais)|o\s+(brasil|pais)\s+(acabou|nao\s+tem\s+(mais\s+)?jeito|esta\s+perdido)|(^|[^a-z])(tristeza|vergonha)\s+(de|do|da|desse|deste)\s+(pais|brasil|politica)/;
const DESABAFO_POLITICA =
  /(^|[^a-z])(brasil|(o|nosso|este|esse|neste|nesse|do|no)\s+pais|politic[ao]s?|eleic(ao|oes)|eleitor|vot(ar|o|ei|amos|aram)|urna|oposicao|direita|esquerda|pt|lula|governo|congresso|stf|senado|deputad[oa]s?|presidente|o\s+poder|democracia|ladr(ao|oes)|mafia|corrupc\w*|covardes?|frouxos?)([^a-z]|$)/;

/** Relato de dano climático, sem solicitação nem indicação de perigo atual. */
export function relatoDePerdaSemPedido(entrantes, nossaUltimaAt) {
  const t = desdeNossaUltima(entrantes, nossaUltimaAt)
    .filter((m) => !m?.sistema && !m?.anuncio)
    .map((m) => semAcentos(m?.texto || '').toLowerCase()).join('\n');
  const evento = /\b(granizo|temporal|enchente|vendaval|chuva|alagamento)\b/.test(t);
  const perda = /\b(destruiu|destruiram|perdemos|perdi|prejuizo|estragou|danificou|devastou)\b/.test(t);
  const pedido = /\?|\b(ajud\w*|precis\w*|socorro|solicito|telefone|contato|orient\w*|indeniza\w*|registr\w*|como faco|o que fazer|onde procuro|quem procurar)\b/.test(t);
  const perigo = /\b(risco|perigo|pres[oa]s?|ilhados?|ferid[oa]s?|desaparecid[oa]s?|soterra\w*|resgate|agua subindo|nao consigo sair|nao conseguimos sair)\b/.test(t);
  return evento && perda && !pedido && !perigo;
}

export function desabafoPessoal(entrantes, nossaUltimaAt) {
  if (relatoDePerdaSemPedido(entrantes, nossaUltimaAt)) {
    return { motivo: 'desabafo pessoal (relato de perda material)', perdaMaterial: true, politico: false };
  }
  const t = desdeNossaUltima(entrantes, nossaUltimaAt)
    .filter((m) => !m?.sistema && !m?.anuncio)
    .map((m) => semAcentos(m?.texto || '').toLowerCase())
    .join('\n');
  if (!t.trim()) return null;
  const familia = DESABAFO_FAMILIA.test(t);
  const conflito = DESABAFO_CONFLITO.test(t);
  const ameaca = DESABAFO_AMEACA.test(t);
  const raiva = ameaca || (familia && DESABAFO_RAIVA.test(t));
  const agressao = DESABAFO_AGRESSAO.test(t);
  const sofrimento = DESABAFO_SOFRIMENTO.test(t);
  const politico = DESABAFO_DESILUSAO.test(t) && DESABAFO_POLITICA.test(t);
  const pessoal = agressao || ameaca || (familia && (conflito || raiva || sofrimento)) || (sofrimento && conflito);
  if (!pessoal && !politico) return null;
  // Só a desilusão política, sem o drama de casa: o ramo próprio de `ia.linhaDoDesabafo`.
  if (!pessoal) {
    return { motivo: 'desabafo pessoal (desilusão com a política)', familia, conflito, raiva, agressao, sofrimento, politico: true };
  }
  const partes = [
    familia && conflito ? 'briga na família' : familia ? 'assunto de família' : conflito ? 'briga' : '',
    sofrimento ? 'sofrimento' : '',
    raiva ? 'raiva/vontade de fazer mal' : '',
    agressao ? 'agressão' : '',
    politico ? 'desilusão com a política' : '',
  ].filter(Boolean);
  return { motivo: `desabafo pessoal (${partes.join(', ')})`, familia, conflito, raiva, agressao, sofrimento, politico: false };
}

/**
 * **A rajada traz denúncia política ou corrente?** — o sinal que cala o formulário no rascunho.
 * Lê só o que ela escreveu desde a nossa última fala: o que já foi respondido não pede nada.
 */
export function denunciaOuCorrente(entrantes, nossaUltimaAt) {
  for (const msg of desdeNossaUltima(entrantes, nossaUltimaAt)) {
    if (msg?.sistema) continue;
    const t = msg?.texto || '';
    const achado = pareceCorrente(t) || trouxeDenuncia(t);
    if (achado) return achado;
  }
  return null;
}

/**
 * **Ela se oferece para fazer algo PELA campanha e quer que a gente entre com alguma coisa** — caso dele
 * (17/09/2026): *"a pessoa quer apoiar a campanha fazendo uma janta e quer que participemos com comida"*,
 * e a IA mandou o CRAS três vezes.
 *
 * **É o oposto de pedir ajuda:** quem organiza uma janta, um café, um bingo ou uma carreata pela campanha
 * está DANDO trabalho e dinheiro do próprio bolso. Tratar isso como pedido de assistência social é o erro
 * mais caro que a proximidade lexical produz — a mensagem diz à apoiadora que ela parece necessitada.
 *
 * **Precisa das DUAS metades:** o evento pela campanha E o pedido de que a gente entre com algo. Só o
 * evento é convite (e convite tem outro caminho); só o pedido é pedido.
 */
const EVENTO_PELA_CAMPANHA =
  // O gerúndio é a forma mais comum ("estou organizando"), e faltava: sem ele o caso real dele não casava.
  /(^|[^\p{L}])(vou|quero|pretendo|estou|estamos|vamos|penso\s+em|gostaria\s+de)\s+[^.!?]{0,30}?(fazer|fazendo|organizar|organizando|promover|promovendo|realizar|realizando|montar|montando)\s+[^.!?]{0,25}?(jantar|janta|almo[çc]o|caf[ée]|churrasco|bingo|rifa|festa|baile|carreata|passeata|reuni[ãa]o|encontro|evento|confraterniza[çc][ãa]o|pedal|torneio)/iu;

const NOS_ENTRAMOS_COM =
  /(^|[^\p{L}])(voc[êe]s|vcs|o\s+mandato|a\s+campanha|o\s+capit[ãa]o|voce)\s+[^.!?]{0,30}?(participa|participam|participar|entra|entram|entrar|ajuda|ajudam|ajudar|contribui|contribuem|manda|mandam|d[ãa]o|colabora|colaboram|bancam|patrocinam)\s*[^.!?]{0,25}?(com|de|na|no|a)?\s*(comida|alimento|bebida|carne|lanche|som|espa[çc]o|gr[áa]fica|material|dinheiro|custo|despesa|parte)/iu;

const PEDE_CONTRIBUICAO =
  /(^|[^\p{L}])(precisamos|preciso|precisaria|queria|gostaria|seria\s+bom|d[áa]\s+pra|da\s+pra|tem\s+como|poderiam|podem)\s+[^.!?]{0,30}?(comida|alimento|bebida|carne|lanche|som|gr[áa]fica|ajuda\s+com\s+a\s+comida|contribui[çc][ãa]o|apoio\s+com)/iu;

export function ofereceEventoPelaCampanha(entrantes, nossaUltimaAt) {
  const rajada = desdeNossaUltima(entrantes, nossaUltimaAt);
  const conversa = rajada
    .map((m) => semAcentos(m?.texto))
    .filter(Boolean)
    .join(' \n ');
  if (!conversa) return null;
  if (!EVENTO_PELA_CAMPANHA.test(conversa)) return null;
  if (!NOS_ENTRAMOS_COM.test(conversa) && !PEDE_CONTRIBUICAO.test(conversa)) return null;
  return { motivo: 'ela quer fazer um evento PELA campanha e pediu que a gente entre com alguma coisa' };
}

export function naoPodeFalarAgora(entrantes, nossaUltimaAt) {
  for (const msg of rajadaFinal(entrantes, nossaUltimaAt)) {
    const texto = semAcentos(msg?.texto);
    if (!texto) continue;
    if (MAL_ESTAR.some((re) => re.test(texto))) {
      return { motivo: 'contou que está passando mal — isso não se responde com material de campanha' };
    }
    if (NAO_POSSO_FALAR.some((re) => re.test(texto))) {
      return { motivo: 'avisou que não pode falar agora e que volta depois — não conclua por ela' };
    }
  }
  return null;
}

/**
 * **Pediu para a gente LIGAR** — pedido dele (04/09/2026, anotação da Jucileia).
 *
 * Ela escreveu *"Oi"*, três mensagens que a plataforma não leu, e *"Me liga"*. A rodada ofereceu
 * concluir. Ele: *"caso raro que a pessoa pede ligação: criar mensagem falando que não podemos e
 * dando uma desculpa; não fazemos ligações, a plataforma não aceita e é contraproducente"*.
 *
 * A lista é curta e literal: **o pedido de ligação é dito de poucas maneiras**, e alargar aqui
 * mandaria a recusa para quem só falou de telefone ("meu telefone mudou", "liguei para o CRAS").
 * Por isso o verbo precisa ser dirigido a NÓS — "me liga", "pode me ligar", "quero falar por
 * telefone" — e não a terceiro.
 */
const PEDIDO_DE_LIGACAO = [
  /(^|[^\p{L}])(me|nos)\s+lig(a|ue|uem|em)(\s|$|!|,|\.|\?)/iu,
  /(^|[^\p{L}])(pode|podem|poderia|poderiam|da\s+pra|consegue)\s+(me\s+|nos\s+)?lig(ar|arem)/iu,
  /(^|[^\p{L}])(liga|ligue|liguem)\s+(pra|para)\s+(mim|nos|eu)/iu,
  /(^|[^\p{L}])(quero|queria|gostaria\s+de|preciso)\s+.{0,20}?(falar|conversar)\s+(por|no)\s+(telefone|fone|ligacao)/iu,
  /(^|[^\p{L}])(aguardo|espero)\s+(a\s+)?(sua\s+)?ligacao/iu,
];

/**
 * A pessoa pediu que ligássemos para ela — na rajada, porque o pedido costuma vir depois de um
 * "oi" e de uma mídia que a plataforma não leu.
 */
export function pedeLigacao(entrantes, nossaUltimaAt) {
  const rajada = rajadaFinal(entrantes, nossaUltimaAt);
  for (const msg of rajada) {
    const texto = String(msg?.texto || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!texto) continue;
    if (PEDIDO_DE_LIGACAO.some((re) => re.test(texto))) {
      return { motivo: 'pediu que a gente ligasse — aqui o atendimento é só por mensagem' };
    }
  }
  return null;
}

/**
 * **Ela informou um ENDEREÇO** — pedido dele (04/09/2026), com o anúncio novo de material.
 *
 * *"anúncio novo é sobre material de campanha e eu peço endereço... a pessoa deve ser pulada e não
 * concluída, pois vou transferir pro responsável a conversa no final"*.
 *
 * **O endereço sozinho basta, e é decisão dele:** *"deixe somente para quando eu pedir endereço, no
 * momento só peço endereço para enviar material"*. Era para ser o cruzamento de duas metades (pediu
 * material E deu endereço), e ele cortou pela metade que é verdadeira na base dele — só se pede
 * endereço para mandar material, então quem escreve um é quem pediu o outro. Cruzar com a palavra
 * "material" seria pior, e não melhor: nesta base *"quero receber o material"* é conteúdo DIGITAL,
 * a frase mais comum que chega, e ela viria do texto do próprio anúncio — que fica na conversa para
 * sempre.
 *
 * **Reconhecer NOSSO pedido não serve como gatilho aqui**, e é a lição já registrada duas vezes: ele
 * pede o endereço à mão, com a redação do dia, então não há invariante para casar — a regra nunca
 * dispararia. O que ELA escreve é o sinal.
 *
 * **Roda na RAJADA, e isso é o que a torna uma resposta.** Regra dele, no mesmo dia: *"para pular o
 * contato sempre será depois que eu pedir o endereço e etiqueta for colocada"*. O endereço que
 * conta é o que ela escreveu **depois da nossa última mensagem** — ou seja, respondendo a alguma
 * coisa que nós dissemos. Ler a conversa inteira (como esta função fazia por uma versão) puxaria
 * também a rua citada num desabafo de julho, e o contato ficaria pulado para sempre.
 *
 * **Quem carrega o estado adiante é a ETIQUETA, não este detector.** Assim que respondemos, a
 * rajada esvazia e ele volta a ser falso — e é a etiqueta no CRM que continua dizendo "este é caso
 * de material". Detector é palpite; a marca é decisão, e decisão não se redescobre. Mesma lição da
 * etiqueta de sem interesse.
 */
const CEP = /(^|[^\p{L}\p{N}])\d{5}-?\d{3}([^\p{L}\p{N}]|$)/u;

/** O tipo da via: é o que diz "isto é um lugar", e sem ele nada aqui vira endereço. */
const TIPO_DE_VIA = /(^|[^\p{L}])(rua|r\.|avenida|av\.?|travessa|trav\.?|estrada|rodovia|rod\.?|beco|alameda|al\.|linha|servidao|passagem|praca|loteamento|vila|condominio|residencial)(\s|\.|,|$)/iu;

const BAIRRO = /(^|[^\p{L}])bairro(\s|:|$)/iu;

const DIZ_ENDERECO = /(^|[^\p{L}])(endereco|end\.)(\s|:|$)/iu;

/**
 * **"Casa" SOZINHA saiu da lista** — print da Geci carvalho (08/09/2026), com a etiqueta de material
 * num contato que nunca mandou endereço nenhum. Ele: *"não sei porque tem etiqueta de material"*.
 *
 * Ela escreveu *"ontem eu fui **na casa** nos **bairro** pedir voto para vocês"* — militância de rua,
 * não cadastro. Medido: `BAIRRO` contava uma marca e `COMPLEMENTO` contava a outra por causa de
 * "casa", davam as duas exigidas, e o contato foi **marcado e pulado**.
 *
 * **"Casa" é a palavra mais ambígua desta lista inteira**: *"na minha casa"*, *"de casa em casa"*,
 * *"fui na casa dela"* são fala comum aqui, e quem manda o endereço escreve rua, avenida ou CEP.
 * Como complemento ela existe — mas então vem com o que a torna complemento: um **número** ou
 * **"dos fundos"**.
 *
 * É a mesma disciplina do `NUMERO_DA_CASA` logo abaixo, e a lição repetida deste arquivo: a marca
 * que sozinha é ambígua precisa do que a desambigua ao lado.
 */
const COMPLEMENTO =
  /(^|[^\p{L}])(apto|apartamento|ap\.|bloco|lote|quadra|qd\.?|km|fundos|complemento|s\/n)(\s|\.|,|:|$)|(^|[^\p{L}])casa\s*(n[º°]?\s*)?(\d|dos\s+fundos|de\s+fundos)/iu;

/**
 * O NÚMERO da casa — e ele é a marca mais delicada da lista, porque dígito solto é qualquer coisa.
 *
 * Só conta em duas formas: **depois de vírgula** (*"Rua das Flores, 123"*) ou **fechando a
 * mensagem** (*"Rua João Silva 456"*, que é como se escreve endereço sem pontuação), além do
 * `nº` explícito. Aceitar dígito em qualquer posição faria *"a rua aqui está esburacada há 20
 * anos"* — reclamação, não endereço, e comum nesta base — virar endereço com a marca da via junto.
 */
/**
 * O número colado no nome da rua — ver o comentário dentro de `NUMERO_DA_CASA`. Separado para ser
 * conferido também no texto ORIGINAL: a normalização junta a quebra de linha num espaço, e *"Travessa
 * dos Pinheiros 45⏎Igrejinha"* perdia o separador. Por isso as palavras da guarda vêm também com
 * acento ("está", "há", "não").
 */
const NUMERO_COLADO_NA_RUA =
  /(^|[^\p{L}])(rua|r\.|avenida|av\.?|travessa|trav\.?|estrada|rodovia|rod\.?|beco|alameda|al\.|servid[aã]o|passagem|pra[cç]a)\s+(?:(?!(?:aqui|ali|l[aá]|est[aá]|t[aá]|h[aá]|faz|fez|tem|foi|era|fica|ficou|n[aã]o|sem|mais|muito|toda|todo|desde|depois|antes|onde|que|e)\s)[\p{L}.'-]+\s+){1,4}\d{1,5}[ \t]*(,|-|;|\n)/iu;

const NUMERO_DA_CASA = [
  /,\s*\d{1,5}(\D|$)/,
  /(^|[^\p{L}])n[º°o]?\.?\s*\d{1,5}(\D|$)/iu,
  /\d{1,5}\s*$/,
  /**
   * **O número COLADO no nome da rua, antes da vírgula** — print da Natalia (10/09/2026): ela
   * respondeu ao pedido de endereço com *"Rua <nome> 1254, <bairro> <cidade>"*, e a rodada agradeceu
   * e CONCLUIU em vez de pular e marcar. Ele: *"concluiu em vez de pular, não marcou com a etiqueta de
   * material"*. Medido: `informouEndereco` dava null — e dava null também para *"Rua das Flores 120,
   * Centro, Canoas"*, que é a forma mais comum de escrever endereço no Brasil. As três formas acima só
   * aceitam o número DEPOIS da vírgula, no FIM da mensagem ou com "nº".
   *
   * **A guarda é a mesma disciplina de sempre — a marca ambígua precisa do que a desambigua:** tipo
   * de via, de uma a quatro palavras de NOME, o número, e logo depois vírgula, traço, ponto e vírgula
   * ou quebra de linha. E as palavras do meio não podem ser as da reclamação (*"a rua aqui está
   * esburacada há 20, ninguém arruma"*) nem as do tempo (*"moro nessa rua desde 2010, …"*).
   */
  NUMERO_COLADO_NA_RUA,
];

/**
 * Ela escreveu um endereço? Devolve o motivo, ou `null`.
 *
 * **A regra das duas marcas**: o CEP basta sozinho (nada mais tem aquele formato); fora ele, são
 * necessárias DUAS marcas, e uma delas tem que dizer que ali há um lugar (via, bairro, ou a palavra
 * "endereço"). Endereço é uma LISTA de campos, e reclamação de rua é uma frase — a contagem é o que
 * separa as duas sem precisar entender português.
 *
 * Mensagem da plataforma não conta (é ruído, não fala dela). Transcrição de áudio entra: o número
 * quase sempre volta por extenso e não casa, então incluí-la custa quase nada e pega o raro caso em
 * que a pessoa ditou o endereço já formatado.
 */
/**
 * **O RÓTULO DO CAMPO, que só vale respondendo ao NOSSO pedido.** Em fala solta "cidade" está em
 * tudo (*"minha cidade está abandonada"*, *"sou da cidade vizinha"*); logo depois de pedirmos
 * *"rua, número, bairro e cidade"*, uma linha escrita `CIDADE: <nome>` é o formulário preenchido.
 */
const ROTULO_DE_CIDADE = /(^|[^\p{L}])cidade(\s|:|$)/iu;

/**
 * Os CAMPOS de endereço que uma mensagem traz — um conjunto, e não uma contagem.
 *
 * **Somar ocorrências deixa a mesma palavra valer duas vezes**, e o teste pegou isso: *"minha
 * cidade é linda"* + *"a cidade está abandonada"* chegava a duas marcas com um campo só. Endereço é
 * uma LISTA DE CAMPOS DIFERENTES — rua, número, bairro, cidade —, então o que conta é quantos tipos
 * distintos apareceram.
 */
function camposDeEndereco(msg, comRotuloDeCidade) {
  const texto = semAcentos(msg?.texto);
  const campos = new Set();
  if (!texto) return { campos, cep: false };
  if (TIPO_DE_VIA.test(texto)) campos.add('via');
  if (BAIRRO.test(texto)) campos.add('bairro');
  if (DIZ_ENDERECO.test(texto)) campos.add('endereco');
  if (comRotuloDeCidade && ROTULO_DE_CIDADE.test(texto)) campos.add('cidade');
  if (COMPLEMENTO.test(texto)) campos.add('complemento');
  if (NUMERO_DA_CASA.some((re) => re.test(texto)) || NUMERO_COLADO_NA_RUA.test(String(msg?.texto || ''))) {
    campos.add('numero');
  }
  return { campos, cep: CEP.test(texto) };
}

/** Um dos campos tem que dizer que ali há um LUGAR — a guarda que a print da Geci (08/09) pagou. */
const CAMPOS_DE_LUGAR = ['via', 'bairro', 'endereco', 'cidade'];
const temLugar = (campos) => CAMPOS_DE_LUGAR.some((c) => campos.has(c));

export function informouEndereco(entrantes, nossaUltimaAt, opcoes) {
  /**
   * **O ENDEREÇO VEM PARTIDO PORQUE NÓS PEDIMOS PARTIDO** — print do contato de fronteira
   * (23/09/2026): o modelo pediu *"seu endereço completo (rua, número, bairro e cidade)"* e ele
   * respondeu em TRÊS mensagens — a cidade, o nome da rua com o número, o bairro. A rodada
   * respondeu, **não etiquetou e concluiu**; ele: *"a instrução é deixar aberto para eu transferir
   * depois"*.
   *
   * **Medido: o detector devolvia `null`, e devolvia para as três juntas também.** A conta das duas
   * marcas era feita DENTRO de uma mensagem, e nenhuma delas tinha duas: a da rua nem a palavra
   * "rua" trazia (ninguém a escreve quando o rótulo já foi pedido), e "CIDADE:" não era marca
   * nenhuma. A regra estava certa para quem escreve tudo numa linha só e cega para quem responde
   * ao formulário na forma que o próprio formulário sugere.
   *
   * **A janela se abre só quando a resposta é ao NOSSO pedido** (`respondendoNossoPedido`, que o
   * painel calcula da nossa ÚLTIMA mensagem). Aí as marcas são somadas na rajada inteira e o rótulo
   * "cidade" conta. **As duas marcas e o "tem que haver um lugar" continuam de pé** — é o que separa
   * endereço de reclamação de rua, e é a guarda que a print da Geci (08/09) pagou.
   */
  const { respondendoNossoPedido = false } = opcoes || {};
  const rajada = rajadaFinal(entrantes, nossaUltimaAt).filter((m) => m && !m.sistema);

  for (const msg of rajada) {
    const { campos, cep } = camposDeEndereco(msg, false);
    if (cep) return { motivo: 'ela mandou um CEP — é endereço para enviar material' };
    if (temLugar(campos) && campos.size >= 2) {
      return { motivo: 'ela mandou o endereço — é o material para enviar' };
    }
  }

  if (respondendoNossoPedido) {
    const campos = new Set();
    for (const msg of rajada) for (const c of camposDeEndereco(msg, true).campos) campos.add(c);
    if (temLugar(campos) && campos.size >= 2) {
      return { motivo: 'ela respondeu o nosso pedido de endereço — é o material para enviar' };
    }
  }

  return null;
}

/**
 * **Ela pediu o MATERIAL** — regra dele (05/09/2026): *"o modelo de material é uma exceção, ele
 * sempre tem que ser mandado quando requisitado"*.
 *
 * O caso: anúncio do Facebook, ela escreveu *"Olá! Eu quero receber o Material da Direita"* às
 * 13:23, a rodada só a alcançou no dia seguinte — e mandou a **mensagem do momento**, concluindo.
 * Medido no quadro padrão: `contexto-de-outro-dia` fica acima da entrega do modelo nos três ramos,
 * então **o pedido de material vencia o dia e virava "o contexto passou"**. Não passou: material
 * pedido e não entregue continua pendente na semana que vem.
 *
 * **Roda na conversa INTEIRA, e não na rajada** — ao contrário de `informouEndereco`. O que a torna
 * segura não é a janela de tempo, é a ENTREGA: quem chama soma `!modeloJaNaConversa &&
 * !enviadoHoje`, e o sinal se apaga sozinho no instante em que o modelo sai. Fosse pela rajada, o
 * pedido sumiria assim que respondêssemos qualquer coisa — que é justamente quando ele ainda está
 * de pé.
 *
 * **A mensagem gerada pelo ANÚNCIO conta**, e aqui isso é o oposto de `soExpressaApoio`: lá o texto
 * do anúncio não pode virar fala dela; aqui **o clique É o pedido** — ela escolheu o anúncio que
 * dizia "Material da Direita", e escolha explícita dela não se substitui por dedução nossa.
 *
 * **Verbo E objeto, com o objeto numa lista curta de PERMISSÃO.** *"Quero receber"* sozinho pega
 * *"quero receber a visita de vocês"*; o objeto sozinho pega *"obrigada pelo material"*. Os dois
 * juntos, com até duas palavras no meio, são o que esta base escreve. A lista só cresce com caso
 * trazido por ele — mesma disciplina das siglas de cidade.
 */
const NEGA_O_PEDIDO = /(^|[^\p{L}])nao\s+(quero|queria|preciso|desejo|me\s+(manda|mande|envie))/iu;

const VERBO_DE_PEDIR_MATERIAL = [
  /(?:quero|queria|gostaria\s+de|desejo|preciso\s+d[eo]s?|como\s+fa[cç]o\s+p(?:ara|ra)|onde\s+consigo)\s+(?:receber|ter|pegar|adquirir|conseguir)/,
  /**
   * **"Mais preciso de material" — a forma mais natural de todas, e ela nunca casou.**
   *
   * Print do Luciano (09/09/2026). O padrão de cima aceita `preciso de` **só quando vem seguido de
   * receber/ter/pegar/adquirir/conseguir** — ou seja, *"preciso de receber material"*, que ninguém
   * escreve. Medido: *"preciso de material"*, *"preciso dos adesivos"*, *"estou precisando de
   * material"* e *"necessito de material"* passavam batido, e o objeto vem logo em seguida.
   *
   * **O falso negativo tinha custo dobrado**, e foi a trava de ontem que o revelou: sem
   * `pedeMaterial`, a trava `enderecoSemMaterial` acusou o rascunho que pedia o endereço — a
   * acusação estava certa sobre a forma e errada sobre o caso, porque ele TINHA pedido material.
   */
  /(?:preciso|precisava|precisando|necessito|necessitava)\s+d[eo]s?/,
  /(?:pode|poderia|podem|poderiam|tem\s+como|teria\s+como)\s+(?:me\s+)?(?:mandar|enviar|passar|repassar|disponibilizar)/,
  /(?:me\s+)?(?:manda|mande|mandem|envia|envie|enviem|passa|passe|repassa|repasse|arruma|arrume|arranja|arranje|consegue|consiga)/,
  /(?:quero|queria|gostaria\s+de)/,
];

/** O que se pede. Literal de propósito: é o vocabulário desta campanha, e não uma categoria. */
const OBJETO_DE_MATERIAL =
  /(?:materia(?:l|is)|conteudos?|adesivos?|santinhos?|panfletos?|folhetos?|folders?|artes?|cards?|informativos?|cartilhas?|bandeiras?|bandeirinhas?|placas?|plaquinhas?|banners?|faixas?|cartaz(?:es)?|chaveiros?|botons?|bottons?)/;

/**
 * Verbo, até duas palavras no meio, e o objeto. As peças ficam separadas acima porque é assim que
 * elas crescem: uma forma nova de pedir não é uma coisa nova a pedir.
 */
const PEDIDO_DE_MATERIAL_COMPLETO = VERBO_DE_PEDIR_MATERIAL.map(
  (verbo) =>
    new RegExp(
      String.raw`(^|[^\p{L}])(?:${verbo.source})(?:\s+\S+){0,2}\s+(?:${OBJETO_DE_MATERIAL.source})(?![\p{L}])`,
      'iu'
    )
);

/**
 * Ela pediu material em alguma mensagem? Devolve o motivo, ou `null`.
 *
 * @param {Array<{texto?:string, sistema?:boolean}>} entrantes
 */
export function pedeMaterial(entrantes) {
  for (const msg of entrantes || []) {
    if (msg?.sistema) continue;
    const texto = semAcentos(msg?.texto);
    if (!texto) continue;
    if (NEGA_O_PEDIDO.test(texto)) continue;
    if (PEDIDO_DE_MATERIAL_COMPLETO.some((re) => re.test(texto))) {
      return { motivo: 'ela pediu o material — o modelo tem que sair, e o pedido não vence com o dia' };
    }
  }
  return null;
}

/**
 * **O que marca material FORA do anúncio** — só o que é físico, mais a palavra que ele usou.
 *
 * `OBJETO_DE_MATERIAL` tem também o vocabulário do conteúdo DIGITAL (conteúdo, arte, card,
 * informativo), e nesta base *"quero receber o conteúdo"* é pedido do modelo, não de coisa para
 * entregar. Marcar isso como material faria a rodada PULAR a pessoa para sempre — a etiqueta de
 * material é o que manda pular. Então aqui ficam de fora.
 */
const OBJETO_DE_MATERIAL_FISICO =
  /(?:adesivos?|santinhos?|panfletos?|folhetos?|folders?|cartilhas?|bandeiras?|bandeirinhas?|placas?|plaquinhas?|banners?|faixas?|cartaz(?:es)?|chaveiros?|botons?|bottons?)/;

/**
 * **"MATERIAL" SOZINHO NAO E COISA PARA ENTREGAR — e era a palavra mais comum desta base.**
 *
 * Relato dele (15/09/2026): *"me mostre como a etiqueta de material esta sendo colocada porque tem
 * dado bastante erro"*. **Medido antes de mexer: 6 falsos positivos em 16 frases, e todos a mesma
 * palavra.** `materia(l|is)` estava nesta lista, entao *"quero receber o material"*, *"me manda o
 * material"* e *"preciso do material para divulgar nas redes"* marcavam a etiqueta — **e a etiqueta
 * de material manda PULAR o contato em toda passada, para sempre**, alem de leva-lo para a lista que
 * ele transfere para quem entrega. Ninguem estava esperando entrega nenhuma.
 *
 * **O projeto ja sabia disso em dois lugares e esta lista discordava dos dois:** o comentario logo
 * acima diz que o vocabulario DIGITAL fica de fora, e `ia.AVISOS_QUE_IMPEDEM_ENVIO.afirmouTer` diz
 * com todas as letras que *"'material' ficou de fora de proposito: nesta base 'quero receber o
 * material' e conteudo DIGITAL — a frase mais comum que chega"*. **Duas listas com doutrinas opostas
 * divergem no primeiro caso real.**
 *
 * **O que fica e o qualificador**: "material" volta a contar quando vem com o que o torna fisico —
 * impresso, de rua, para distribuir/entregar/colar/panfletar. Lista de PERMISSAO, como sempre: o
 * falso negativo custa uma etiqueta que o MODELO de material aplica no envio (a prioridade dele, de
 * 10/09); o falso positivo custa um eleitor pulado para sempre.
 */
const MATERIAL_QUALIFICADO =
  /(?:materia(?:l|is)(?:\s+\S+){0,3}\s+(?:impress\w+|de\s+rua|p(?:ara|ra)\s+(?:distribuir|entregar|colar|panfletar|espalhar))|(?:impress\w+|de\s+rua)\s+materia(?:l|is))/;

/**
 * O que diz que aquele "material" e DIGITAL — e ai ele nunca e caso de entrega. Vale so para a
 * palavra "material": adesivo e bandeira sao fisicos esteja o que estiver em volta.
 */
const MATERIAL_DIGITAL =
  /(?:compartilh|divulgar?(?:\s+\S+){0,2}\s+(?:nas?\s+redes|no\s+(?:grupo|whats|face|insta))|redes\s+sociais|whatsapp|no\s+grupo|pdf|videos?|link)/;

const PEDIDO_DE_MATERIAL_FISICO = VERBO_DE_PEDIR_MATERIAL.map(
  (verbo) =>
    new RegExp(
      String.raw`(^|[^\p{L}])(?:${verbo.source})(?:\s+\S+){0,2}\s+(?:${OBJETO_DE_MATERIAL_FISICO.source})(?![\p{L}])`,
      'iu'
    )
);

/**
 * **Ela pediu material FORA do anúncio?** — regra dele (10/09/2026): *"a etiqueta de material será
 * colocada agora quando o modelo de material sair, como prioridade, e em caso de exceção quando a
 * pessoa pedir material fora do anúncio"*.
 *
 * **O clique no anúncio NÃO conta aqui**, e é o oposto de `pedeMaterial`: lá o clique é o pedido e o
 * modelo o responde — e é o modelo que marca (a prioridade). Aqui é o que ELA escreveu, sem modelo que
 * a atenda. `ehMensagemDeAnuncio` tira a mensagem do anúncio pela marca e pela lista.
 *
 * Roda na conversa inteira pelo mesmo motivo do `pedeMaterial`: o pedido não vence com o dia. Quem
 * impede a repetição é a etiqueta — marcada uma vez, quem chama não marca de novo.
 *
 * @returns {{motivo:string}|null}
 */
export function pedeMaterialForaDoAnuncio(entrantes, padroesDeAnuncio = []) {
  for (const msg of entrantes || []) {
    if (msg?.sistema || ehMensagemDeAnuncio(msg, padroesDeAnuncio)) continue;
    const texto = semAcentos(msg?.texto);
    if (!texto) continue;
    if (NEGA_O_PEDIDO.test(texto)) continue;
    if (PEDIDO_DE_MATERIAL_FISICO.some((re) => re.test(texto))) {
      return { motivo: 'pediu material fora do anúncio — é material a enviar' };
    }
    // "Material" com o qualificador que o torna físico — ver `MATERIAL_QUALIFICADO`.
    if (
      !MATERIAL_DIGITAL.test(texto) &&
      MATERIAL_QUALIFICADO.test(texto) &&
      PEDIDO_DE_MATERIAL_COMPLETO.some((re) => re.test(texto))
    ) {
      return { motivo: 'pediu material impresso fora do anúncio — é material a enviar' };
    }
  }
  return null;
}

/**
 * **ROUPA NÃO É MATERIAL, e não fornecemos nenhuma** — regra dele (12/09/2026): *"veja se roupas se
 * encaixa na lei eleitoral, se não já corte de qualquer maneira quando alguém pedir, pois não
 * fornecemos nenhuma roupa"*.
 *
 * **A lei confirma:** Lei 9.504/97, art. 39, § 6º (incluído pela Lei 11.300/2006) veda na campanha
 * *"a confecção, utilização, distribuição por comitê, candidato, ou com a sua autorização, de
 * camisetas, chaveiros, bonés, canetas, brindes, cestas básicas…"*. Camiseta e boné estão NOMEADOS.
 *
 * **Medido antes:** camiseta, camisa, colete e boné estavam em `OBJETO_DE_MATERIAL`, então todo pedido
 * de roupa ligava `pedeMaterial` e `pedeMaterialForaDoAnuncio` — **a etiqueta de material (que manda
 * PULAR o contato)** e, no rascunho, **o pedido de endereço com repasse à equipe**: uma entrega que a
 * lei proíbe e que não existe. Saíram das duas listas e ganharam esta.
 *
 * **O que qualifica é o mesmo par do material: verbo de pedir + a peça.** A guarda que a medição
 * pede é a metáfora: *"vestir a camisa"*, *"suar a camisa"* é militância, não pedido — some antes
 * de casar.
 */
const OBJETO_DE_ROUPA =
  /(?:roupas?|camisetas?|camisas?|coletes?|bones?|blusas?|blusoes?|moletons?|moletom|jaquetas?|agasalhos?|uniformes?|bermudas?|calcas?|chapeus?|toucas?|viseiras?|abadas?)/;

const VERBO_DE_PEDIR_ROUPA = [
  ...VERBO_DE_PEDIR_MATERIAL,
  /**
   * **"Tem camiseta?" só com o sujeito sendo NÓS, ou abrindo a mensagem.** Sem essa guarda, *"meu
   * filho tem uma camisa do Grêmio"* virava pedido — medido.
   */
  /(?:voces|vcs|vc|voce)\s+(?:tem|teria|terao|vai\s+ter|vao\s+ter|distribuem|distribui|vendem|vende)/,
  /^\s*(?:tem|teria|vai\s+ter)/,
  /(?:como|onde)\s+(?:eu\s+)?(?:consigo|conseguir|compro|comprar|pego|pegar|adquiro)/,
].map((re) => re.source);

const PEDIDO_DE_ROUPA = VERBO_DE_PEDIR_ROUPA.map(
  (verbo) =>
    new RegExp(
      String.raw`(^|[^\p{L}])(?:${verbo})(?:\s+\S+){0,2}\s+(?:${OBJETO_DE_ROUPA.source})(?![\p{L}])`,
      'iu'
    )
);

const CAMISA_DE_METAFORA = /(vestir|visto|veste|vestimos|vestindo|vista|suar|suando|suo|suamos)\s+(a\s+)?camisa/giu;

/** O texto pede roupa? Puro, para o prompt da IA usar a MESMA leitura da rodada. */
export function ehPedidoDeRoupa(texto) {
  const t = semAcentos(texto).replace(CAMISA_DE_METAFORA, ' ');
  if (!t.trim() || NEGA_O_PEDIDO.test(t)) return false;
  if (PEDIDO_DE_ROUPA.some((re) => re.test(t))) return true;
  /**
   * **A roupa na LISTA de um pedido de material** — *"quero adesivos e uma camiseta"*: o verbo fica
   * a três palavras da camiseta e o par acima não alcança. Vale só quando há pedido de material de
   * verdade na mesma mensagem, e a peça vem emendada por vírgula ou "e".
   */
  return PEDIDO_DE_MATERIAL_COMPLETO.some((re) => re.test(t)) && ROUPA_NA_LISTA.test(t);
}

const ROUPA_NA_LISTA = new RegExp(
  String.raw`(?:,|\se\s)\s*(?:\S+\s+){0,2}(?:${OBJETO_DE_ROUPA.source})(?![\p{L}])`,
  'iu'
);

/**
 * Ela pediu roupa desde a nossa última fala? Devolve o motivo, ou `null`.
 *
 * **`desdeNossaUltima` e não `rajadaFinal`**: é pedido que fica esperando resposta (a regra de
 * escolha de 09/09), e o corte na nossa fala é o que impede de repetir o "não temos" — a repetição
 * é o maior sinal de máquina (12/09). O painel soma isto a `pedeRespostaPessoal`, que é tecla 6 alta
 * nos dois ramos e vale sem ele importar o quadro.
 */
/**
 * **Ela ESCREVEU pedindo material, e isso ainda não foi respondido** — print do Jair (19/09/2026): chegou
 * pelo anúncio e escreveu *"consegue mandar um material pra nós aqui em <cidade>"*; a rodada mandou o
 * modelo PADRÃO (o recibo) + o formulário e concluiu. Ele: *"fluxo ignorou pedido de material
 * novamente"* — o dia seguinte ao da Rita.
 *
 * **Não é `pedeMaterial`**, e a diferença é a razão desta função: aquele lê a conversa INTEIRA e conta o
 * CLIQUE no anúncio (*"Olá! Eu quero receber o Material da Direita"*), porque lá o clique é o pedido e o
 * modelo daquele anúncio o responde. Aqui é o que ELA digitou, desde a nossa última fala (estado que
 * espera, como a presença — `desdeNossaUltima`), sem a mensagem do anúncio.
 *
 * @returns {{motivo:string}|null}
 */
export function pedeMaterialEscrito(entrantes, nossaUltimaAt, padroesDeAnuncio = []) {
  for (const msg of desdeNossaUltima(entrantes, nossaUltimaAt)) {
    if (msg?.sistema || msg?.geradaPeloAnuncio || ehMensagemDeAnuncio(msg, padroesDeAnuncio)) continue;
    const texto = semAcentos(msg?.texto);
    if (!texto || NEGA_O_PEDIDO.test(texto)) continue;
    if (PEDIDO_DE_MATERIAL_COMPLETO.some((re) => re.test(texto))) {
      return { motivo: 'ela escreveu pedindo material — o recibo do anúncio não responde isso; a IA responde (pergunta qual ou pede o endereço)' };
    }
  }
  return null;
}

export function pedeRoupa(entrantes, nossaUltimaAt, padroesDeAnuncio = []) {
  for (const msg of desdeNossaUltima(entrantes, nossaUltimaAt)) {
    if (msg?.sistema || ehMensagemDeAnuncio(msg, padroesDeAnuncio)) continue;
    if (ehPedidoDeRoupa(msg?.texto)) {
      return { motivo: 'pediu roupa (camiseta, boné…) — não fornecemos, a lei eleitoral proíbe; a IA responde que não temos' };
    }
  }
  return null;
}

/**
 * **Declarar voto no ADVERSÁRIO** — anotação da Rosa Maria (04/09/2026).
 *
 * Ela escreveu *"SOU APOSENTADA RURAL. MINHA CONCIENCIA DIZ QUE TENHO QUE SER 13"* e, na mensagem
 * seguinte, só *"13"*. A rodada ofereceu a mensagem do momento. Ele: *"13 é número do Lula,
 * adversário; é comum repetirem 13 para mostrar hostilidade"*.
 *
 * É o espelho exato do "22" que já conta como apoio, e a guarda é a mesma: **o número sozinho não
 * basta** — 13 é endereço, hora e idade. Vale como a mensagem inteira (a resposta seca de quem quer
 * marcar posição) ou colado num verbo de votar/ser.
 *
 * Vale por si, sem precisar de segunda pessoa: quem declara voto no adversário não é público de
 * material de campanha nossa, e é disso que esta regra trata.
 */
const VOTO_NO_ADVERSARIO = [
  /^\s*13\s*[!.\s]*$/u,
  /(^|[^\d\p{L}])(vou\s+de|voto|votar|vota|votamos|sou|ser|somos|serei)\s+(no\s+|na\s+)?13(\s|$|!|,|\.)/iu,
  /(^|[^\d\p{L}])13\s+(neles|sempre|ate\s+a\s+morte|com\s+orgulho|na\s+veia)/iu,
];

const INSULTO_AO_ALIADO =
  /\b(bolso\s*bosta|bolsobosta|bostanaro|bolsonazi|bolsolixo|bolsomerda|bozo|capitao\s+cloroquina|milician[oa])\b/i;

/**
 * **Falar mal do PL ou do Republicanos é hostilidade CONTRA NÓS** — regra dele (08/09/2026):
 * *"falar mal do pl ou republicanos é hostilidade contra nós, falar mal de pt está do nosso lado"*.
 *
 * É a mesma natureza do `INSULTO_AO_ALIADO` e vale pelo mesmo motivo: **não é ambíguo de direção.**
 * A lista `AGRESSAO` sozinha é, e por isso ela exige segunda pessoa — apoiador xinga o adversário o
 * dia inteiro, e é a mensagem mais comum desta base. Aqui o alvo está escrito.
 *
 * **A segunda metade da regra dele é a guarda desta:** xingar o PT continua sendo apoio, e o
 * caminho normal já cuidava disso (insulto em terceira pessoa, sem segunda pessoa, devolve null).
 * O que este bloco não pode fazer é quebrar isso — e quebra fácil, porque as duas siglas aparecem na
 * MESMA frase o tempo todo (*"o PL é bem melhor que o PT, que é um bando de ladrões"*). Daí o
 * `SEM_ADVERSARIO_NO_MEIO`: entre a nossa sigla e o xingamento não pode haver o nome do outro lado.
 *
 * A janela é curta (30 caracteres) porque o que qualifica é o insulto estar **colado** na sigla, e
 * não apenas conviver com ela na mesma mensagem.
 *
 * `\bpl\b` é a peça arriscada — *"sou PL desde que foi criado"* é fala comum aqui —, e o que a
 * segura é a exigência do xingamento ao lado. Custo de errar: etiqueta permanente no CRM de um
 * apoiador, que é o preço mais alto deste arquivo.
 */
/**
 * **O nosso lado é o partido E a gente.** Os NOMES entraram em 08/09/2026, com a print do Sergio
 * Nunes — *"Essa gente do Bolsonaro, assassino, bandido, traidor, ladrão"* —, e são a regra dele de
 * 01/09 chegando onde ela ainda não valia: *"falando mal do Bolsonaro, e Martim é aliado do
 * Bolsonaro, esse tipo nós botamos etiqueta sem interesse"*. Até aqui só os APELIDOS pejorativos
 * contavam (`INSULTO_AO_ALIADO`); xingar pelo nome próprio passava batido.
 *
 * A mecânica é a mesma do partido, e é ela que segura o risco: o xingamento tem que estar COLADO no
 * nome, e o adversário não pode aparecer no meio nem antes.
 */
const NOSSO_PARTIDO = '(pl|partido\\s+liberal|republicanos|republicano|bolsonaro|capitao\\s+martim|martim|zucco)';
const ADVERSARIO = /\b(pt|petista|lula|janja|psol|pc\s*do\s*b|pdt|pcb|comunist[ao]s?|esquerd)/i;

const INSULTO_AO_NOSSO_PARTIDO = [
  /**
   * O `antes` existe nas DUAS ordens desde 08/09/2026: *"o PT chamou o Bolsonaro de ladrão mas é
   * mentira"* casava aqui — o adversário está antes do nosso nome, e tanto o meio (" de ") quanto o
   * resto estavam limpos. Quem cita o que o outro lado disse não está xingando ninguém.
   */
  new RegExp(
    `(?<antes>[^.!?]{0,35})\\b${NOSSO_PARTIDO}\\b(?<meio>[^.!?]{0,30}?)${AGRESSAO.source.replace(/\\b/g, '')}`,
    'i'
  ),
  /**
   * A ordem inversa (*"esse bando de safados do PL"*) precisa olhar **antes** do xingamento, e não
   * só entre ele e a sigla: *"comunista é ladrão, PL nunca"* casava — o adversário está na frente do
   * insulto, e o meio (", ") estava limpo. Foi o único falso positivo da medição.
   */
  new RegExp(
    `(?<antes>[^.!?]{0,35})${AGRESSAO.source.replace(/\\b/g, '')}(?<meio>[^.!?]{0,30}?)\\b${NOSSO_PARTIDO}\\b`,
    'i'
  ),
];

/**
 * **O INSULTO É O SUJEITO DE QUEM FEZ ALGO AO PARTIDO, E NÃO O PARTIDO** (03/11/2026).
 *
 * Medido na conversa do Eraldo, cuja última mensagem é *"Os vagabundos, que usaram o PL, para se
 * eleger, já começaram a trair."* — ele está **defendendo** o PL, e `semInteresse` devolveu
 * *"falou mal do nosso partido"*:
 * ```
 * "os vagabundos usaram o PL"                              -> falou mal do nosso partido
 * "os vagabundos que ja usaram todo mundo ... o PL" (>30)  -> null
 * ```
 * A janela de 30 caracteres mede **distância** até a sigla e mais nada: ela não sabe que o objeto
 * do xingamento é *quem usou* o partido. Com a oração relativa no meio (`que` + verbo de agir
 * SOBRE alguém), o insulto é o sujeito — e o partido é a vítima da frase, não o alvo.
 *
 * A lista de verbos é curta e literal de propósito, como a do adversário: `que é`, `que são`,
 * `que virou` continuam fora dela, porque aí o insulto É predicado do partido (*"o PL, que é um
 * bando de ladrões"*).
 */
const USOU_O_PARTIDO = /\bque\s+(ja\s+|so\s+)?(usa\w*|roub\w*|tra[ií]\w*|vend\w*|destr\w*|acab\w*|mam\w*|entra\w*|sauda\w*|elege\w*|se\s+elege\w*)/i;

function insultouNossoPartido(norm) {
  for (const re of INSULTO_AO_NOSSO_PARTIDO) {
    const m = re.exec(norm);
    if (!m) continue;
    const meio = m.groups?.meio || '';
    const antes = m.groups?.antes || '';
    // Sem esta limpeza, "o PL é melhor que o PT, um bando de ladrões" viraria hostilidade — e é
    // exatamente o oposto do que ele disse.
    if (ADVERSARIO.test(meio) || ADVERSARIO.test(antes)) continue;
    // E sem esta, quem DEFENDE o partido de quem o usou é etiquetado como quem o xingou.
    if (USOU_O_PARTIDO.test(meio)) continue;
    return true;
  }
  return false;
}

/**
 * O contato não tem interesse — ou recusou, ou veio hostilizar.
 *
 * Pedido dele (01/09/2026): *"falando mal do bolsonaro e martim é aliado do bolsonaro, esse tipo
 * nós botamos etiqueta sem interesse e concluímos sem responder"*, depois de a rodada pedir dados
 * a dois contatos sem interesse.
 *
 * **Dois caminhos, e os dois exigem sinal forte:**
 *
 * 1. **Recusa** — pedido explícito de não ser mais chamado, ou negativa na abertura da mensagem
 *    que não seja uma das benignas. A negativa de abertura só vale sozinha porque a pergunta que
 *    fizemos era fechada ("posso te mandar os conteúdos?").
 * 2. **Hostilidade dirigida a nós** — insulto **junto** de fala em segunda pessoa. As duas
 *    condições são obrigatórias: apoiador insulta o adversário em terceira pessoa toda hora, e
 *    tratar isso como recusa tiraria da fila justamente quem mais apoia.
 *
 * Olha só a ÚLTIMA mensagem: quem recusou depois de conversar recusou agora, e quem xingou ontem
 * e voltou hoje pedindo conteúdo mudou de ideia.
 *
 * @param {Array<{texto?:string, tipo?:string}>} entrantes
 * @returns {{motivo:string}|null}
 */
/**
 * **Venda de voto** — ver o bloco em `semInteresse` (a Simone, 10/09/2026). Texto já sem acento e em
 * minúscula. **O objeto é o voto DELA** (meu, nosso): *"o PT compra voto com bolsa família"* é crítica
 * a terceiro, e fala de campanha nesta base.
 */
const VENDA_DE_VOTO = [
  /(^|[^\p{L}])(vendo|vendendo|vender|vende|troco|trocar|troca)\s+(o\s+)?(meu|meus|nosso|nossos)\s+votos?/u,
  /(^|[^\p{L}])(compra|compram|comprar|compre|compraria)\s+(o\s+)?(meu|meus|nosso|nossos)\s+votos?/u,
  /(^|[^\p{L}])(quanto|qto|quantos)\s+(voces\s+|vcs\s+|o\s+senhor\s+)?(paga|pagam|pagaria|da|dao|daria|oferece|oferecem)\s+(pel[oa]s?|por|no|pelo\s+meu)\s+(meu\s+|o\s+)?votos?/u,
  /(^|[^\p{L}])(meu|nosso)\s+votos?\s+(por|em\s+troca\s+de|a\s+troco\s+de|so\s+com|so\s+por)\s+(um\s+|uns\s+)?(pix|dinheiro|grana|r\$|\d)/u,
];
/** "Quer meu voto?" — a oferta, que só é venda com dinheiro na mesma rajada. */
const OFERECE_O_VOTO = /(^|[^\p{L}])(quer|querem|queres|precisa|precisam|quiser|quiserem)\s+(d?o\s+)?(meu|meus|nosso|nossos)\s+votos?/u;
/** O dinheiro que acompanha a oferta. "Pix" é o marcador desta base (a Marli, 02/09). */
const DINHEIRO_PELO_VOTO = /(^|[^\p{L}])(pix|dinheiro|grana|r\$\s*\d|\d+\s*(reais|conto|pila)|me\s+paga|pagar|pague|paguem)([^\p{L}]|$)/u;
/**
 * **O DINHEIRO COMO CONDIÇÃO DO VOTO — e aqui o voto é VERBO, não substantivo.** Print do
 * "Silva pinturas" (12/09/2026): *"Tem que enxerga nos num pix antes tenho 29 piao pra votar"* e, no
 * dia seguinte, *"Nao eu que quero um pix para votar em vcs"*.
 *
 * **Medido: `semInteresse` devolvia null nas duas rajadas.** Os padrões da Simone (10/09) exigem o
 * OBJETO *"meu/nosso voto"* — e a forma mais natural de propor a venda não usa o substantivo: usa
 * o verbo com um elo de finalidade (*"pix pra votar"*, *"me paga pra votar"*, *"eu voto se mandarem
 * um pix"*). É a lição do *"queria uma reunião"* (09/09) invertida: lá a lista só tinha verbos e ela
 * pediu a coisa; aqui a lista só tinha a coisa e ela usou o verbo.
 *
 * **O que qualifica é o elo vir COLADO no verbo de votar** (`pra votar`, `antes de votar`): sem
 * isso, *"preciso de um pix pra pagar a luz, e vou votar em vocês"* — que é pedido de ajuda mais
 * apoio — viraria venda de voto, com etiqueta permanente e conclusão em silêncio. Nove das vinte e
 * três asserções são falso positivo, e duas guardas sustentam o resto: **terceiro** (*"o PT dá pix
 * pra pobre votar neles"* é crítica) e **negação** (*"não vendo meu voto por pix nenhum"*).
 */
const DINHEIRO_ANTES_DO_VOTO =
  /(^|[^\p{L}])(pix|dinheiro|grana|rB$|\d+\s*(reais|conto|pila)|me\s+paga|pagam|paga|pagar)[^.!?]{0,45}?(para|pra|pro|antes\s+de|antes)\s+(eu\s+|nos\s+|a\s+gente\s+)?(votar|voto)([^\p{L}]|$)/u;

/**
 * A ordem inversa — *"eu voto se mandarem um pix"*. **Janela curta e sem "vou":** *"vou votar em
 * vocês e depois, se puder, me ajuda com um pix"* é apoio + pedido, e o voto ali não é condicionado.
 */
const VOTO_SE_PAGAR =
  /(^|[^\p{L}])(?<!vou\s)(?<!irei\s)(?<!ja\s)(votar|voto)[^.!?]{0,12}(se|caso|quando)\s[^.!?]{0,25}(pix|dinheiro|grana|rB$|\d+\s\*reais|pagar|paga|pagarem|mandarem)/u;

/** Quem fala do ADVERSÁRIO comprando voto está criticando — e isso é metade da fala desta base. */
const VENDA_POR_TERCEIRO =
  /(^|[^\p{L}])(o\s+pt|do\s+pt|o\s+lula|eles|elas|esses\s+politicos|os\s+politicos|o\s+prefeito|a\s+prefeitura|petista|partido)/u;

/** A negação desfaz, como o `NEGACAO_LOGO_ANTES` do apoio (3.32). */
const VENDA_NEGADA =
  /(^|[^\p{L}])(nao|nunca|jamais|nem)\s+((se\s+)?(vendo|vende|compra|troco|troca)|quero|aceito|precisa|preciso)/u;

/** A negativa que desfaz: quem diz que o voto não se vende está do lado contrário. */
const NAO_VENDE_O_VOTO = /(^|[^\p{L}])(meu|nosso)\s+votos?\s+(nao\s+(se\s+)?(compra|vende|tem\s+preco|esta\s+a\s+venda)|e\s+de\s+graca)/u;

export function semInteresse(entrantes, nossaUltimaAt, opcoes = {}) {
  /**
   * **A RAJADA, e não só a última mensagem** — anotação da susana (03/09/2026), a segunda vez que
   * ela apareceu: *"segunda vez que ela vem e eu já tinha especificado que era hostil, por que não
   * gravou?"*.
   *
   * Ela escreveu *"E o bolso bosta o que cumpriu"*, *"Nunca ouvi falar do sr"* e, por último,
   * *"9"*. Lendo só a última mensagem com texto, o insulto duas mensagens acima era invisível — e
   * a caixa recomendou responder à mão.
   *
   * **Foi um teste meu que passou enquanto a produção falhava:** eu havia travado "bolso bosta"
   * com uma mensagem só, que é exatamente a forma que a função enxergava. O caso real vem em
   * rajada, e é assim que todos os outros detectores deste arquivo já leem.
   *
   * Cada mensagem é testada INTEIRA e sozinha, com todas as guardas: a recusa de presença, a
   * negativa benigna e a exigência de segunda pessoa continuam valendo mensagem a mensagem. O que
   * mudou é quantas ela olha.
   */
  const rajada = rajadaFinal(entrantes, nossaUltimaAt);
  const lista = rajada.length ? rajada : (Array.isArray(entrantes) ? entrantes : []);
  /**
   * **Transcrição de áudio NÃO decide "sem interesse"** — anotação do lopezp4295 (03/09/2026):
   * *"transcrição para ser respondida por mim ou IA"*.
   *
   * Esta é a regra mais destrutiva do arquivo: aplica etiqueta **permanente** no CRM e conclui **em
   * silêncio**. Fala passada por reconhecimento automático é o pior insumo possível para isso — vem
   * cheia de repetição e de "não" solto (*"eu não tenho, eu não tenho, né, nenhum…"*), e a pessoa
   * da anotação dizia, na MESMA mensagem, *"mas eu vou ir votar, sim"*.
   *
   * É a disciplina que o parser já segue desde 31/08: transcrição entra rebaixada e nunca grava
   * sozinha.
   *
   * **O rebaixamento era TOTAL e passou a ser PARCIAL em 08/09/2026** — print do Sergio Nunes, com
   * dois áudios chamando o mandato de *"assassino, bandido, traidor, ladrão"* e, em segunda pessoa,
   * *"ou tu é sem vergonha, ou tu é ordinário, tu é cafajeste"*. A rodada ofereceu responder à mão,
   * e ele: *"claramente sem interesse"*.
   *
   * A regra dele de 03/09 continua valendo onde nasceu: **a transcrição não decide pela NEGATIVA**,
   * que é o que o reconhecimento automático erra. Ela decide pelos caminhos em que o alvo está
   * escrito — ver `falada` em `umaMensagemRecusa`. Reconhecimento de fala produz "não" solto o
   * tempo todo; não produz *"tu é cafajeste"*.
   */
  const comTexto = lista.filter((m) => String(m?.texto || '').trim());
  if (!comTexto.length) return null;

  /**
   * **Oferecer o VOTO em troca de dinheiro é "sem interesse"** — print da Simone (10/09/2026). Ela
   * clicou no anúncio e escreveu *"Quer meu voto?"* e *"Faz um pix pra mim"*; a rodada mandou a IA, que
   * respondeu com a negativa de ajuda financeira. Ele: *"estava praticamente propondo venda de votos,
   * ela sabe que é ilegal, é pessoa sem interesse"*.
   *
   * **Medido: `semInteresse` dava null** — nada ali é insulto nem recusa — e `pedeAjudaFinanceira`
   * casava pelo "pix". **Lê a rajada JUNTA**, e é a única coisa desta função que faz isso: a oferta vem
   * partida em duas mensagens (a pergunta do voto numa, o dinheiro na outra), e mensagem a mensagem
   * nenhuma das duas é venda.
   */
  const rajadaJunta = semAcentos(comTexto.map((m) => String(m?.texto || '')).join(' \n ')).toLowerCase();
  if (!NAO_VENDE_O_VOTO.test(rajadaJunta)) {
    const direta = VENDA_DE_VOTO.some((re) => re.test(rajadaJunta));
    const oferta = OFERECE_O_VOTO.test(rajadaJunta) && DINHEIRO_PELO_VOTO.test(rajadaJunta);
    /**
     * **A forma com VERBO** — ver `DINHEIRO_ANTES_DO_VOTO`. As duas guardas ficam aqui e não dentro
     * dos padrões porque valem para a rajada inteira: basta a crítica ao adversário ou a negação
     * aparecerem em qualquer mensagem para o caso deixar de ser venda.
     */
    const condicionada =
      (DINHEIRO_ANTES_DO_VOTO.test(rajadaJunta) || VOTO_SE_PAGAR.test(rajadaJunta)) &&
      !VENDA_POR_TERCEIRO.test(rajadaJunta);
    /**
     * **A NEGAÇÃO desfaz os três caminhos, e não só o novo.** Medido em 12/09/2026, escrevendo o
     * teste: *"não vendo meu voto por pix nenhum"* — um APOIADOR dizendo que não se vende — casava
     * em `VENDA_DE_VOTO` por *"vendo … meu voto"*, e `NAO_VENDE_O_VOTO` não cobre essa redação
     * (ela exige *"meu voto não se vende"*, com o voto antes). Etiqueta permanente e conclusão em
     * silêncio em quem mais apoia: o defeito mais caro deste arquivo.
     */
    if ((direta || oferta || condicionada) && !VENDA_NEGADA.test(rajadaJunta)) {
      return { motivo: 'ofereceu o voto em troca de dinheiro — compra de voto é crime, e ela sabe' };
    }
  }

  /**
   * **Da mais recente para a mais antiga, e uma retratação MAIS NOVA cancela.**
   *
   * A assercão que existia — *"quem xingou ontem e hoje voltou pedindo conteúdo mudou de ideia"* —
   * continua valendo, e é ela que impede a leitura da rajada de virar rancor. O que a substitui não
   * é a POSIÇÃO da mensagem, é o que ela diz: pedir material ou dizer que está junto é retratação;
   * um *"9"* solto não é.
   *
   * Por isso o laço para na primeira coisa que encontra, seja ela retratação ou recusa: a fala mais
   * recente é que vale, e as duas são falas.
   */
  for (let i = comTexto.length - 1; i >= 0; i -= 1) {
    const texto = String(comTexto[i]?.texto || '');
    // A recusa é testada ANTES da retratação: "não quero receber nada" tem "receber" dentro, e
    // pela ordem inversa a própria recusa se cancelava. Medido — três asserções caíram de uma vez.
    const achado = umaMensagemRecusa(comTexto[i], opcoes);
    if (achado) return achado;
    if (PEDIDO_DE_MATERIAL.test(texto) || EXPRESSOES_DE_APOIO.some((padrao) => padrao.test(texto))) return null;
  }
  return null;
}

/** Uma mensagem só, com todas as guardas — é aqui que mora a regra. */
function umaMensagemRecusa(msg, opcoes = {}) {
  /**
   * **A transcrição só decide pelo caminho FORTE** — pedido dele (08/09/2026), print do Sergio
   * Nunes: dois áudios chamando o mandato e os aliados de *"assassino, bandido, traidor, ladrão"*
   * e, em segunda pessoa, *"ou tu é sem vergonha, ou tu é ordinário, tu é cafajeste"*. A rodada
   * ofereceu responder à mão. Ele: *"claramente sem interesse"*.
   *
   * **Isto AJUSTA a regra dele de 03/09** (o lopezp4295), que tirou a transcrição inteira daqui —
   * e ela continua valendo onde nasceu. Naquele caso o que disparava era a NEGATIVA: a fala vinha
   * cheia de "não" solto (*"eu não tenho, eu não tenho, né, nenhum…"*) e, na mesma mensagem,
   * *"mas eu vou ir votar, sim"*. Reconhecimento automático produz negativa falsa o tempo todo;
   * não produz *"tu é cafajeste"*.
   *
   * Então a fala passa pelos caminhos em que o alvo está ESCRITO — insulto em segunda pessoa,
   * apelido do aliado, xingamento do nosso partido — e **nunca** pelo `COMECA_NEGANDO`, que é o
   * que a transcrição erra. `RECUSA` explícita (*"me tira da lista"*) fica de fora pelo mesmo
   * motivo: é uma frase curta que a transcrição embaralha.
   */
  const falada = !!msg?.transcrito;

  const texto = String(msg?.texto || '');
  const norm = texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!norm) return null;

  if (!falada && RECUSA.test(norm) && !NEGATIVA_BENIGNA.test(norm)) {
    return { motivo: 'pediu para não receber mais' };
  }

  /**
   * **Recusar o EVENTO não é recusar o contato** — e confundir os dois foi regressão minha,
   * no mesmo dia (01/09/2026).
   *
   * Print do Ze: veio do anúncio do evento e respondeu *"Não conseguirei ir!"*. Como esta regra é
   * a primeira da tabela, ela venceu `confirmaPresenca` (que acertava, devolvendo `nao`), etiquetou
   * como sem interesse e concluiu **em silêncio**. Era a pessoa mais engajada possível — veio do
   * anúncio E se deu o trabalho de responder — e o certo era dizer que não tem problema e pedir os
   * dados (tecla 4, que já existe para isso).
   *
   * Vem DEPOIS da recusa explícita de propósito: *"não vou mais receber isso, me tira da lista"*
   * tem verbo de ir dentro e continua sendo recusa de contato.
   */
  if (RECUSA_DE_PRESENCA.test(norm)) return null;

  /**
   * O apelido pejorativo do ALIADO vale sozinho — ver `INSULTO_AO_ALIADO`. Fica DEPOIS da recusa
   * de presença: quem diz que não pode ir ao evento e xinga na mesma mensagem é caso raro, e o
   * lado seguro é o que ele já decidiu para o evento.
   */
  if (INSULTO_AO_ALIADO.test(norm)) return { motivo: 'chamou nosso aliado por apelido pejorativo — não é público do mandato' };

  /**
   * Xingou o PL ou o Republicanos — ver `INSULTO_AO_NOSSO_PARTIDO`. Vale sozinho, como o apelido do
   * aliado: o alvo está escrito, então não há ambiguidade de direção para resolver.
   */
  if (insultouNossoPartido(norm)) {
    return { motivo: 'falou mal do nosso partido — não é público do mandato' };
  }

  // O número do adversário, declarado — ver `VOTO_NO_ADVERSARIO`. Fora da fala: "13" dito em voz
  // alta é hora, idade e troco, e a transcrição escreve número o tempo todo.
  if (!falada && VOTO_NO_ADVERSARIO.some((re) => re.test(norm))) {
    return { motivo: 'declarou voto no adversário — não é público do mandato' };
  }

  /**
   * O imperativo conta como segunda pessoa — ver `XINGAMENTO_IMPERATIVO`. Sozinho, só quando é a
   * mensagem inteira: o que sobra depois dele tem que caber numa pontuação.
   */
  const mandouEmbora = XINGAMENTO_IMPERATIVO.test(norm);
  const soOImperativo =
    mandouEmbora && norm.replace(XINGAMENTO_IMPERATIVO, ' ').replace(/[^\p{L}\p{N}]+/gu, '').length === 0;

  /**
   * **Mandar NOS embora sem o imperativo** — ver `MANDOU_EMBORA_SEM_IMPERATIVO` (26/09/2026).
   *
   * Exige as duas coisas ao mesmo tempo: o pronome escrito (`DIRIGIDA_A_NOS`) e **nenhum
   * adversário na mensagem**. Sem a segunda, *"vocês viram? o Lula foi pro inferno"* etiquetaria
   * como sem interesse justamente quem mais apoia — e a etiqueta é permanente no CRM.
   */
  const mandouNosEmbora =
    MANDOU_EMBORA_SEM_IMPERATIVO.test(norm) && DIRIGIDA_A_NOS.test(norm) && !ADVERSARIO.test(norm);

  /**
   * **O xingamento que aponta para um terceiro não é agressão a nós** — ver
   * `XINGAMENTO_EM_TERCEIRO` (o Eraldo, 03/11/2026). Fica DEPOIS do imperativo e do "mandou
   * embora": aqueles dois dizem o alvo por conta própria e não dependem de para onde o insulto
   * aponta.
   */
  const soXingaTerceiro = XINGAMENTO_EM_TERCEIRO.test(norm) && !PREDICADO_EM_NOS.test(norm);

  /**
   * **O vocativo com o nome do titular desfaz a segunda pessoa** — ver `xingouOTitular`. Fica ao
   * lado de `soXingaTerceiro` porque as duas respondem a MESMA pergunta: para onde o insulto
   * aponta. Sem `nomeDoTitular` ela é falsa e nada muda, que é o caminho de todo chamador antigo.
   */
  const xingaOTitular = xingouOTitular(norm, opcoes?.nomeDoTitular);

  /**
   * **Com o adversário na mensagem, o insulto tem de estar dito sobre nós** — ver
   * `insultoDitoSobreNos` (a Lucia, 10/11/2026). O imperativo continua valendo sozinho: ele diz o
   * alvo por conta própria.
   */
  const contraOutroLado = ADVERSARIO.test(norm) && !mandouEmbora && !insultoDitoSobreNos(norm);

  const agride =
    AGRESSAO.test(norm) && (DIRIGIDA_A_NOS.test(norm) || mandouEmbora) && !soXingaTerceiro && !xingaOTitular && !contraOutroLado;
  if (agride || soOImperativo || mandouNosEmbora) return { motivo: 'veio hostilizar, não é público do mandato' };

  const negativaVale = !falada && (norm.trim().length <= NEGATIVA_CURTA || NEGACAO_COM_OBJETO.test(norm));
  if (COMECA_NEGANDO.test(norm) && negativaVale && !NEGATIVA_BENIGNA.test(norm)) {
    // A negativa de abertura vale porque a pergunta era fechada. Se ela vier junto de agressão, o
    // motivo é o mais forte dos dois — é o que aparece na tela e no log.
    return { motivo: AGRESSAO.test(norm) ? 'respondeu que não e veio hostilizar' : 'respondeu que não tem interesse' };
  }

  return null;
}

/**
 * **As mensagens dela que vieram DEPOIS de uma mensagem nossa específica.**
 *
 * Devolve o array (nunca vazio) ou `null`. `reconhecer` é quem diz qual mensagem nossa interessa —
 * uma função, para este módulo continuar sem depender de `templates.js`.
 *
 * **Casa por INVARIANTE, não pelo texto atual**, porque quem chama passa `templates.ehPedidoDeDados`
 * ou `ehPerguntaComoAjudar`: comparar com o texto de hoje só enxergaria as conversas que saíram com
 * a redação de hoje, e este projeto reescreve resposta com frequência — cada reescrita deixaria uma
 * safra de conversas invisíveis. Foi assim que a Loreta recebeu a mensagem errada em 31/08.
 *
 * Sem hora na nossa mensagem, considera todas as dela: é o caso do histórico antigo, e supor que
 * nada veio depois seria pior — ela teria respondido e ninguém veria.
 */
/**
 * **Ela escreveu depois do nosso pedido de dados?** (o Cleber, 02/12/2026: respondeu o formulário em
 * 9/11 e recebeu o pedido de novo junto da mensagem do momento). O painel carrega só as últimas 50
 * mensagens, e com 133 na conversa o pedido e a resposta dele ficaram fora; a memória sabia que
 * pedimos, mas `respostasApos` não achava o pedido e dizia "não respondeu". **Pedido mais antigo que
 * a janela significa que TUDO o que está na janela veio depois dele.** Texto de verdade conta;
 * figura, emoji, link e aviso da plataforma não (o caso de 04/09).
 */
export function escreveuDepoisDoPedido(entrantes, nossas, reconhecer, { pedidoAntesDaJanela = false } = {}) {
  const lista = pedidoAntesDaJanela ? (entrantes || []) : (respostasApos(entrantes, nossas, reconhecer) || []);
  return lista.some((m) => String(m?.texto || '').trim() && !m?.sistema && !ehSoReacao(m));
}

export function respostasApos(entrantes, nossas, reconhecer) {
  const nossa = [...(nossas || [])].reverse().find((m) => reconhecer(String(m?.texto || '')));
  if (!nossa) return null;

  const comTexto = (entrantes || []).filter((m) => String(m?.texto || '').trim());
  if (!comTexto.length) return null;

  if (!nossa.at) return comTexto;

  const depois = comTexto.filter((m) => m.at && new Date(m.at) > new Date(nossa.at));
  return depois.length ? depois : null;
}

/**
 * **Palavras que não dizem nada por conta própria** — o que sobra depois delas é o que ela QUIS dizer.
 *
 * Três famílias: a gramática (artigo, preposição, pronome, conectivo), a cortesia (saudação,
 * agradecimento, "tudo bem") e o vocabulário de quem responde o FORMULÁRIO ("meu nome é", "sou de",
 * "moro em", a sigla do estado). **"não" fica FORA de propósito**: *"não recebi o material"* pede
 * resposta, e é a negação que diz isso.
 */
const PALAVRAS_SEM_CONTEUDO = new Set(
  (
    'a o as os um uma uns umas de do da dos das no na nos nas em ao aos pra pro pras pros para por pelo ' +
    'pela pelos pelas com sem e ou mas que se ja so tambem aqui ai la isso isto esse essa este esta ' +
    'eu tu voce voces vc vcs ele ela eles elas me te lhe nos meu minha meus minhas seu sua seus suas ' +
    'dele dela deles delas e eh sou somos estou esta tou to tamo foi era ser estar tem ter vai vou ' +
    'bom boa bons boas dia dias tarde tardes noite noites oi ola ole opa obrigado obrigada obrigadao ' +
    'obg brigado brigada valeu grato grata tudo bem beleza blz ok okay certo sim claro ta amem ' +
    'nome cidade moro mora sobrenome rs rgs rgds sul grande estado ' +
    // a benção, que nesta base fecha metade das mensagens e é carinho, não assunto
    'deus abencoe abencoa abencoar abencoado abencoada proteja ilumine guarde senhor senhora ' +
    // o vocativo — quem ela chama, e não o que ela diz
    'amigo amiga amigos amigas irmao irma querido querida capitao martim martins deputado'
  ).split(/\s+/)
);

/**
 * **A RETRIBUIÇÃO fecha a conversa** (22/09/2026, print dele: *"Obrigado amigo igualmente para o senhor
 * e sua família"* + 🙏, e a IA escreveu *"Amém! Um abraço."* — *"a pessoa finalizou a conversa, não tem
 * necessidade de mandar abraço novamente"*). Quem responde "igualmente" / "pra você também" está
 * devolvendo o voto que nós fizemos: é despedida, e responder puxa a conversa que ela encerrou.
 *
 * Só vale sem pergunta e em mensagem curta — *"obrigado, igualmente, mas e o remédio?"* continua sendo
 * fala dela.
 */
const RETRIBUICAO =
  /(^|[^\p{L}])(igualmente|(pra|para) (voce|vc|voces|vcs|o senhor|a senhora|sua familia)( e sua familia)? tambem|(voce|vc|voces|o senhor|a senhora) tambem)([^\p{L}]|$)/iu;
function ehRetribuicao(msg) {
  const texto = semAcentos(msg?.texto).toLowerCase();
  return !!texto && texto.length <= 120 && !texto.includes('?') && RETRIBUICAO.test(texto);
}

/**
 * **Ela escreveu algo DELA que ninguém respondeu** — pedido dele (22/09/2026): *"no início temos a
 * mensagem do anúncio e na sequência, quando a pessoa fala algo ou faz uma pergunta, tem sido ignorado
 * e mandado o modelo e concluído"*, e *"após mandar o modelo e pedir dados, as pessoas respondem os
 * dados ou nem respondem e fazem uma pergunta e não são respondidas; o fluxo não identifica o que a
 * pessoa quer e conclui"*.
 *
 * **Medido antes de mexer, no quadro padrão:** as perguntas COM "?" já iam para a tecla 6. Escapavam
 * as duas formas que nenhuma lista cobre — a pergunta sem interrogação que não ABRE a mensagem
 * (*"E quais os projetos dele pra saúde"*, que CONCLUÍA) e a fala que não é pergunta nenhuma
 * (*"Sou professora e queria entender a proposta para educação"*, que recebia o modelo). É a lição
 * das formas de perguntar outra vez: **lista do que pede resposta não fecha; a inversão fecha.** Aqui
 * se lista o que NÃO pede — cortesia, reação, link, despedida, só apoio, o texto do anúncio e o
 * próprio cadastro — e o que sobra com conteúdo é fala dela.
 *
 * `jaSabemos` são o nome e a cidade que o parser já tirou da resposta: sem isso *"Maria Souza,
 * Canoas"* contaria três palavras e a resposta ao formulário viraria caso da IA. **O corte é de três
 * palavras de conteúdo**, e o custo foi dito a ele: *"Não recebi"* sozinho (duas) passa batido.
 *
 * @param {Array<{texto?:string,tipo?:string,at?:string,sistema?:boolean,geradaPeloAnuncio?:boolean}>} entrantes
 * @param {string|null} nossaUltimaAt
 * @param {Array} [padroesDeAnuncio]
 * @param {{jaSabemos?: string[]}} [opcoes]
 * @returns {{motivo:string}|null}
 */
/**
 * **Os 26 estados MENOS o Rio Grande do Sul**, por extenso e sem acento.
 *
 * **O Pará ficou de fora de propósito**, e a razão está registrada desde 08/09: `Pará` normaliza
 * para `para`, que é a preposição mais comum do português — foi ela que derrubou a primeira lista
 * de palavras que não podem ser lugar, com 12 municípios de falso positivo. Perder *"sou do Pará"*
 * custa um caso raro; confundir uma preposição custa o cadastro de quem é daqui.
 *
 * Sem siglas: `sp`, `mg`, `ba` e `pa` soltas aparecem em número de processo, placa e nome de
 * empresa, e este detector decide **não pedir o cadastro** — errar aqui é ficar sem a pessoa.
 */
const OUTROS_ESTADOS =
  '(rio grande do norte|mato grosso do sul|mato grosso|minas gerais|santa catarina|espirito santo|' +
  'rio de janeiro|distrito federal|sao paulo|pernambuco|maranhao|paraiba|parana|rondonia|roraima|' +
  'tocantins|amazonas|alagoas|sergipe|amapa|bahia|ceara|piaui|goias|acre)';

/**
 * **Ela disse que NÃO é do Rio Grande do Sul.**
 *
 * Print dele (24/09/2026): a contato chegou pelo anúncio, escreveu *"eu não sou do sul .só de Minas
 * gerais… boa sorte a vcs do sul… o meu respeito é carinho a vocês"*, e o rascunho agradeceu e
 * emendou o formulário `Nome , Cidade`. Ele apagou: *"continua saindo o pedido de dados sem
 * contexto"*. **Medido: nenhum dos detectores viu nada** — `ehDespedida`, `soExpressaApoio`,
 * `soCortesia` e `perguntaPendente` todos falsos, e o parser não tira cidade dela (Minas Gerais não
 * está entre os 497 do RS).
 *
 * **O cadastro serve ao filtro ESTADUAL dele** — a etiqueta de cidade e o COREDE só existem para o
 * RS. Pedir nome e cidade a quem acabou de dizer que mora em outro estado não classifica ninguém e
 * soa como se ninguém tivesse lido a mensagem.
 *
 * **Duas portas, e as duas exigem PRIMEIRA PESSOA** — é ela que separa *"eu não sou do sul"* de
 * *"aqui tem muita gente que é do rio grande do sul"*, que está na MESMA mensagem da print:
 *
 *  - **negar ser daqui**: *"não sou do sul"*, *"não sou gaúcha"*, *"não moro no RS"*;
 *  - **afirmar o outro estado** com um verbo de morar/ser/votar, ou com o "aqui" dêitico.
 *
 * **"daqui" sozinho ficou de fora**: *"não sou daqui, sou de Caxias"* é gente do RS falando da
 * CIDADE, e barrar o cadastro dela é o erro caro.
 *
 * Lê a conversa INTEIRA, como o de saúde: dizer de onde se é não deixa de ser verdade com o tempo.
 *
 * @returns {{motivo:string}|null}
 */
const NAO_SOU_DAQUI =
  /(^|[^\p{L}])nao (sou|somos|moro|moramos) (de |do |da |no |na |em )?(sul|gaucho|gaucha|gauchos|gauchas|rio grande do sul|rio grande|rs)([^\p{L}]|$)/iu;
const SOU_DE_OUTRO_ESTADO = new RegExp(
  String.raw`(^|[^p{L}])(sou|somos|moro|moramos|vivo|vivemos|voto|votamos|nasci|aqui) (de |do |da |em |no |na |aqui em |aqui no |aqui na )` +
    OUTROS_ESTADOS +
    String.raw`([^p{L}]|$)`,
  'iu'
);

export function disseQueEDeOutroEstado(entrantes) {
  for (const msg of Array.isArray(entrantes) ? entrantes : []) {
    if (msg?.sistema || msg?.geradaPeloAnuncio) continue;
    const texto = semAcentos(String(msg?.texto || ''));
    if (!texto) continue;
    if (NAO_SOU_DAQUI.test(texto)) return { motivo: 'ela disse que não é do Rio Grande do Sul' };
    const achou = texto.match(SOU_DE_OUTRO_ESTADO);
    if (achou) return { motivo: `ela disse que é de outro estado ("${achou[0].trim()}")` };
  }
  return null;
}

export function falouAlgoProprio(entrantes, nossaUltimaAt, padroesDeAnuncio = [], opcoes = {}) {
  if (cortesiaParaRascunho(entrantes, nossaUltimaAt)) return null;
  const pendentes = desdeNossaUltima(entrantes, nossaUltimaAt).filter(
    (m) => !m?.sistema && !m?.geradaPeloAnuncio && !ehMensagemDeAnuncio(m, padroesDeAnuncio)
  );
  if (!pendentes.length) return null;
  /**
   * **Quem RECUSOU não está "falando algo" — e sem esta linha a recusa perdia a proteção** (22/09/2026,
   * a Cleusa: *"Não me interesso"*, *"Pago multa e não dou voto"*). `sem-interesse` só decide com
   * `!pedeRespostaPessoal` (a guarda da conversa LONGA, 05/09), e este sinal entra em
   * `pedeRespostaPessoal`: a frase da recusa tinha cinco palavras de conteúdo, virou "fala dela", a
   * proteção do topo se calou e a IA escreveu fechando com o pedido de nome e cidade.
   */
  if (semInteresse(entrantes, nossaUltimaAt)) return null;
  // Só apoio tem desfecho próprio (agradecer), decidido por ele em 31/08.
  if (soExpressaApoio(entrantes, nossaUltimaAt, padroesDeAnuncio)) return null;

  const retirar = ((opcoes || {}).jaSabemos || [])
    .map((v) => semAcentos(v).toLowerCase())
    .filter((v) => v.length > 1);

  for (const msg of pendentes) {
    if (ehSoReacao(msg) || mensagemDeCortesia(msg) || ehDespedida(msg) || ehRetribuicao(msg)) continue;
    // A legenda de um REPASSE (vídeo, link, áudio encaminhado) não é fala dela para nós — a regra do
    // Eraldo (06/09), que já manda repasse para a mensagem do momento ou o agradecimento.
    if (ehLegendaDeRepasse(msg)) continue;
    let texto = ` ${semAcentos(semLinks(msg?.texto)).toLowerCase()} `;
    if (!texto.trim()) continue;
    for (const conhecido of retirar) texto = texto.split(conhecido).join(' ');
    const conteudo = texto
      .split(/[^\p{L}\p{N}]+/u)
      .filter((p) => p.length > 1 && !/^\d+$/.test(p) && !PALAVRAS_SEM_CONTEUDO.has(p));
    if (conteudo.length >= 3) {
      const trecho = String(msg?.texto || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      return { motivo: `escreveu algo que ninguém respondeu ("${trecho}") — a IA responde antes de qualquer modelo` };
    }
  }
  return null;
}
