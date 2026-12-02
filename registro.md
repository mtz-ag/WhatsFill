## 2026-12-02 - v3.395.0 - ESTADO DE AGORA - o "Nome desta conversa" conta como nome

Continuacao do Cleber. A plataforma tem dois nomes: o **"Nome desta conversa"** (o nome completo dele,
que ele corrige a mao) e o **"Nome"** do cadastro ("Cleber / Amor" com emoji). Ele:
*"temos duas abas de nome; a que arrumei e a que deve ser contada"*. O painel so olhava o do cadastro.

Hoje o nome da conversa (`session.contactDisplayName`) conta em dois lugares, sempre passando por
`nomeDoCadastroServe` (apelido com emoji continua nao servindo): no `nomeConhecido` que decide o
pedido junto da mensagem do momento, e no `Nome` que vai para o rascunho da IA quando o do cadastro
nao serve. Prova: 3 assercoes. **Nao conferido ao vivo.** Pendente: o push da 3.393 a 3.395, e a
decisao sobre subir a janela de 50 mensagens.

## 2026-12-02 - v3.394.0 - HISTORICO - o pedido de dados fora das 50 mensagens carregadas

Print dele: **o Cleber** respondeu o formulario em 9/11 ("<nome> ,cidade Sapucaia do Sul") e, em
02/12, recebeu a mensagem do momento COM o pedido de nome e cidade de novo — *"ja estava
preenchido"*. Medido no banco: 133 mensagens na conversa, o pedido e a resposta sao a 78a e a 79a, e o
painel carrega so as **ultimas 50** (`api.getConversation`, `pageSize = 50`). A memoria do painel
(`memoriaLib.pedimosDados`) sabia que ja pedimos, entao `jaPediramDados` era verdade; mas
`respostasApos` nao achava o pedido na janela e `escreveuDepoisDoPedido` dava falso, e o nome do
cadastro ("Cleber / Amor" com emoji) nao serve — `faltaCadastro` verdadeiro.

Hoje `cortesia.escreveuDepoisDoPedido` recebe `pedidoAntesDaJanela` (pedido na memoria e nenhum na
janela): ai tudo o que esta na janela veio depois do pedido, e texto de verdade conta como resposta
(link e figura continuam nao contando — o caso de 04/09 e a Isabel). Prova: 4 assercoes.

**Nao mexi na janela de 50.** Subir para 200 nao custa requisicao (a mesma chamada, resposta maior) e
deixaria o parser ver respostas antigas, mas muda o que todas as regras leem — decisao dele.
**Nao conferido ao vivo.** Pendente: o push da 3.393 e 3.394.

## 2026-11-30 - v3.393.0 - HISTORICO - quem se diz de esquerda nao "apoiou", mesmo em audio

Rodada das Minhas (3.392 no ar depois do push). **A Missao Crista MCVE** mandou um audio de 4 min:
lembra de ter encontrado o Capitao, "sou mais a esquerda", critica a direita no meio ambiente, mas "vou
orar pra que tu faca bem"; a esposa com problema na coluna. O rascunho agradeceu "a lealdade e o
apoio". Ele mandou: "Agradeco de coracao pelas palavras e pelas oracoes. Cuidar do meio ambiente e
prevenir desastres andam juntos, sim. Desejo melhoras e alivio para sua esposa. Que Deus abencoe
voces!".

**O defeito era meu, da 3.387:** a trava do "obrigado pelo apoio" ficava calada em todo audio longo.
Hoje `apoioParaATrava` devolve `false` (trava armada) quando a fala dela diz "sou (mais) de/a
esquerda" ou "nao vou te/lhe apoiar"; "nao apoio o Lula" continua sem armar. Prova: 2 assercoes.
Na rodada: a Conceicao respondeu "Abraco capitao. Otima semana." **Nao conferido ao vivo.**
Pendente: o push da 3.393.

## 2026-11-30 - v3.392.0 - HISTORICO - Defesa Civil no dossie, e teoria do clima nao tem posicionamento

Rodada das Minhas. **A Conceicao** mandou dois videos (o radar de Alegrete / HAARP) e pediu "o
posicionamento claro do Capitao sobre esta questao", parabenizando pelo convite para o governo Zucco.
O rascunho pediu para ela escrever o tema. Ele: primeiro *"pesquise e atualize o dossie"* sobre a
Defesa Civil, e depois *"nao temos como falar sobre um posicionamento e tambem nao podemos diminuir a
pessoa; estamos atentos sem confirmar nada"*. Saiu: "Bom dia! Muito obrigado pelos parabens e pela
confianca. Recebi os videos e estamos atentos a tudo o que envolve a seguranca das pessoas. Um grande
abraco!".

- **Dossie:** "O que ele ja disse sobre a pasta" (entrevistas de 12/11/2026: preservar vidas,
  prevencao, radares, diques, desassoreamento, apoio aos municipios, nucleos comunitarios, escola de
  formacao, bombeiros militares e voluntarios juntos a partir de 7/1 `[CONFERIR]`), como PLANOS, com
  fontes. Quem pergunta o que ele vai fazer recebe isso; quem so parabeniza continua so com o obrigado.
- **Prompt:** quando ela pede o posicionamento dele sobre teoria do clima (HAARP, radar, chemtrail),
  nao ha posicionamento, nao se corrige, agradece e "estamos atentos"; e nao se citam os radares do
  plano nessa conversa.

Prova: 3 assercoes. **Nao conferido ao vivo.** A rodada ficou PARADA quando ele abriu o video.
Pendente: o push da 3.390 a 3.392.

## 2026-11-30 - v3.391.0 - HISTORICO - "votei em ti" e apoio, e o voto se agradece pelo nome

Rodada das Minhas. **A Gladis** escreveu "Eu votei em ti Capitao Martim. Quem me falou muito em ti...
foi a Leticia". O rascunho saiu "Fico muito feliz com suas palavras" — sem agradecer o voto. Ele
trocou por "Muito obrigado pelo voto e pela confianca no meu trabalho, e um abraco tambem para a
Leticia por ter falado de mim" + o pedido da cidade. Duas pecas: o padrao de voto nao conhecia "em ti"
/ "pra ti" (gaucho) e agora conhece (voto no adversario continua fora); e a regra 17 ganhou o VOTO
DECLARADO: agradeca o voto com essa palavra e mande um abraco a quem a apresentou. Prova: 3 assercoes.
O piso de proporcao do padrao no prompt caiu de novo sozinho (29,9%) e foi a 25%; quem pega o corte
continua sendo a assercao do texto inteiro.
Na rodada: o Gessi (so "Posso ter mais informacoes?", com Porto Alegre no cadastro) recebeu o texto
dele sem o pedido da cidade. **Nao conferido ao vivo.** Pendente: o push da 3.390 e 3.391.

## 2026-11-30 - v3.390.0 - HISTORICO - briga dela com terceiros: o rascunho nao toma lado

Rodada das Minhas, retomada na 3.389 depois do push. **A Missao Crista MCVE** (engajado) contou a
briga do ministerio dele com "opositores" (politicagem, vaidade, soberba) e o rascunho ecoou "sem
vaidade nem disputa por reconhecimento" — o mandato tomando lado numa briga de terceiros. Ele trocou
por "Agradeco a confianca em dividir tudo isso comigo. Que este novo ciclo, com Cristo no centro,
traga sabedoria, forca e portas abertas para o trabalho de voces. Um grande abraco!". A regra 17
ganhou o paragrafo da BRIGA COM TERCEIROS: agradece, deseja forca, nao repete as criticas. Prova: 1
assercao (texto do prompt). **Nao conferido ao vivo.**

Na rodada: a mensagem da Kika (Rota do Surf) saiu e foi resolvida; ela agradeceu e a rodada encerrou.
Pendente: o push da 3.390, e a rodada dos Novos que ficou aberta no Adriano Fleck na aba antiga.

## 2026-11-30 - v3.389.0 - HISTORICO - Rota do Surf no dossie

Rodada das Minhas. **A Kika** pediu para conhecer o projeto Rota do Surf; o dossie so tinha o titulo
(PL 358/2024), e o rascunho inventou o conteudo e fechou com "nao tenho aqui o texto detalhado". Ele
pediu: *"pesquise e atualize o dossie sobre a rota do surf"*. Entrou no dossie: autor, objetivos do
texto, praias (com a emenda), aprovacao por unanimidade na Comissao de Economia em 04/11/2026 em
carater conclusivo, e que segue para sancao — com a ordem de nunca dizer "e lei" ate a sancao. Fontes
no fim do arquivo. E `surf` entrou nos gatilhos (*"me fala da rota do surf"* nao puxava o dossie).
Prova: 3 assercoes.

**A mensagem da Kika NAO saiu:** ele aprovou o texto, e a aba foi recarregada antes do envio; a rodada
parou. Na rodada antes disso: Adeli, Lauro, Berflex, Marileide e Iolanda tratados, e ~30 mensagens do
momento automaticas. **Nao conferido ao vivo.** Pendente: o push da 3.382 a 3.389, a Kika, e a rodada
dos Novos que ficou aberta no Adriano Fleck na aba antiga.

## 2026-11-30 - v3.388.0 - HISTORICO - quem contou um problema de saude nao recebe o pedido de cidade

Rodada das Minhas. **A Iolanda** contou em audio que "tive uma queda aqui dentro do quarto, mas fui
muito bem atendida", e o rascunho (bom) fechou pedindo a cidade. Ele mandou so o primeiro paragrafo.
Duas pecas: `falouDeSaude` nao conhecia queda ("tive/levei/sofri uma queda/tombo", "me machuquei",
"quebrei o braco...") e `sugestao.rascunhoSemCadastro` agora cala o formulario com `saudeNaRajada`.
"A queda do governo" continua fora. Prova: 5 assercoes. **Nao conferido ao vivo.** Pendente: o push
da 3.382 a 3.388.

## 2026-11-30 - v3.387.0 - HISTORICO - audio longo nao prova que ela nao apoiou

Rodada das Minhas. **A Marileide** mandou um texto biblico e um audio debochando do discurso do
Lula ("vou mandar os videos, tu viu so, capitao?"). O rascunho "Agradeco o apoio e a disposicao de
compartilhar os videos" foi BARRADO como apoio que ela nao declarou, e a caixa pediu decisao. A trava
usava `soExpressaApoio`, que so reconhece a mensagem curta que e so apoio; num audio longo transcrito o
"nao" dele nao e evidencia. Hoje `sugestao.apoioParaATrava` devolve `null` (trava calada) quando a
rajada tem audio transcrito com mais de 200 caracteres; texto escrito decide como antes (o Paulo
Cesar). Ele mandou: "Bom dia! Pois e :) Obrigado pela forca e por espalhar os videos. Que Deus siga
protegendo voces dos temporais!" (tirei o "vi sim" da sugestao que ele escolheu: afirmava o que o
candidato viu). Prova: 4 assercoes. **Nao conferido ao vivo.** Pendente: o push da 3.382 a 3.387.

## 2026-11-30 - v3.386.0 - HISTORICO - rodada das Minhas: tres consertos

Tres rascunhos trocados na rodada das Minhas, tres consertos:

- **"Nao consigo confirmar por aqui"** (a Adeli perguntou se ele estava em missao e se havia horario
  amanha). `TOM_JURIDICO` conhecia "nao posso / nao tenho como" e nao "nao consigo"; agora pede
  reescrita. "nao consigo confirmar nada" casual continua livre. Ele mandou: "Que bom que voces vem a
  Porto Alegre! Os horarios da agenda sao marcados pelo formulario...".
- **"!??" num bom-dia virava pergunta pendente** (o Lauro, engajado: "Bom dia e otima semana...!??").
  A IA disse que nao havia o que responder, o painel manteve o rascunho pela pergunta e saiu so
  "Bom dia!". `semInterrogacaoColada` agora tira o "!?" quando a mensagem abre com bom dia/boa tarde e
  nao tem palavra de pergunta antes. Ele escolheu a tecla 1.
- **Fornecedor ja identificado recebia "obrigado pelo carinho"** (a Berflex: oferta em 26/11, hoje
  so bom-dia). `postEncaminhado` agora devolve comercial (conclui sem enviar) quando a oferta esta na
  conversa anterior e a rajada nao tem pergunta. Ele resolveu sem enviar.

Na rodada: a rodada dos Novos ficou parada no Adriano Fleck (convite de evento) na aba antiga; a
sessao perdeu aquela aba e abriu outra. Provas: 2 + 2 + 3 assercoes. **Nao conferido ao vivo.**
Pendente: o push da 3.382 a 3.386, e parar a rodada que ficou aberta na aba antiga.

## 2026-11-29 - v3.385.0 - HISTORICO - varejo de disparo em massa tambem e oferta comercial

Rodada dos Novos. **O Joabe** (novo) mandou propaganda de loja agricola ("O MELHOR PRECO DO BRASIL!
Ofertas imperdiveis... ESTOQUE LIMITADO E OFERTAS POR TEMPO LIMITADO"); a IA respondeu "Este canal
atende assuntos do mandato... Em que posso ajudar?". Ele resolveu sem enviar, como na Berflex. Hoje
`ofertaDeFornecedor` conta tambem melhor preco, estoque limitado, tempo limitado e ofertas imperdiveis;
duas marcas continuam obrigatorias. Na rodada: a Claudete recebeu o modelo do "mais informacoes" (ele
liberou mandar o mesmo aos proximos com so essa frase). Prova: 2 assercoes. **Nao conferido ao vivo.**
Pendente: o push da 3.382 a 3.385.

## 2026-11-29 - v3.384.0 - HISTORICO - "Posso ter mais informacoes sobre isso?" tem o modelo dele

Rodada dos Novos. **A IVANIZ e a Zoraida** mandaram so o texto generico do anuncio ("Ola! Posso ter mais
informacoes sobre isso?"). Na IVANIZ o rascunho saiu certo; na Zoraida abriu com "Posso ajudar, sim", e
ele mandou o texto da IVANIZ. Hoje, quando tudo o que ela escreveu e esse texto (`ia.soPerguntouMaisInformacoes`,
com ou sem a marca do anuncio), o pedido a IA leva o modelo dele: "Que bom ter voce aqui. Voce gostaria
de saber mais sobre qual assunto?", com o cadastro no fim. Resposta pronta fixa ficou de fora (ele nao
escolheu). Prova: 4 assercoes. **Nao conferido ao vivo.** Pendente: o push da 3.382 a 3.384.

## 2026-11-29 - v3.383.0 - HISTORICO - pedido de doacao com "lhe agradeco" nao e cortesia

Rodada dos Novos. **A Carmelita** pediu contribuicao por Pix para uma festa de Natal, fechando com "o
que puder ajudar lhe agradeco"; a IA nao entregou rascunho porque a conferencia de cortesia leu o
"agradeco" como carinho e exigiu agradecimento. Saiu a minha, aprovada por ele: nega com o motivo ("a
lei nao permite que um mandato faca doacoes") e deseja sucesso a festa. Hoje `contextoCortesia` conta
pix, arrecadacao, doacao, contribuicao e "puder ajudar" como pedido. Na rodada: a IVANIZ recebeu o
rascunho do "posso ter mais informacoes?". Prova: 2 assercoes. **Nao conferido ao vivo.** Pendente: o
push da 3.382 e 3.383.

## 2026-11-29 - v3.382.0 - HISTORICO - oferta de fornecedor conclui sem enviar

Rodada dos Novos na 3.381. **Um fornecedor ("Licitacao Berflex")** mandou oferta de colchoes para
prefeituras e Defesa Civil com Tupancireta de gancho ("consulte nossa equipe comercial", "pronto
atendimento em 12 horas apos o pagamento"); a IA agradeceu "a iniciativa e o esforco em buscar apoio".
Ele resolveu sem enviar. O caso comercial ja existia (post comercial -> tecla 3), mas so reconhecia post
encaminhado com vocabulario de varejo. Hoje `post-encaminhado.ofertaDeFornecedor` (duas marcas fortes
na rajada, transcricao inclusa; pedido dela nao conta) devolve o mesmo sinal comercial, e o fluxo
conclui sem enviar. Prova: 5 assercoes. **Nao conferido ao vivo.** Pendente: o push da 3.382.

## 2026-11-27 - v3.381.0 - HISTORICO - so o tamanho estourado: corta em tres frases

Rodada nas Minhas. **A Ledy** (aposentada) perguntou se vai sair bonificacao de Natal; a IA nao
entregou rascunho porque a reescrita continuou passando de tres frases (conferencia do tom publico/
cortesia), e o rascunho saiu vazio. Saiu a minha, aprovada por ele: o beneficio do INSS e decidido pelo
Governo Federal e pelo Congresso, sem prometer bonificacao. Hoje, quando a unica falha que sobra depois
da reescrita e "maximo de 3 frases", o texto e cortado nas tres primeiras frases de conteudo
(`tom-cortesia.primeirasFrases`) em vez de descartado. Prova: 3 assercoes. **Nao conferido ao vivo.**
Pendente: o push da 3.379 a 3.381.

## 2026-11-27 - v3.380.0 - HISTORICO - repasse de ontem, depois da nossa de ontem, tambem e dia novo

Rodada nas Minhas (mais de 55 mensagens do momento enviadas pelas regras). **A Dirce** repassou ontem as
23:55, depois da nossa de ontem a tarde, um video religioso com legenda; hoje nada. Foi para a IA, que
escreveu uma reflexao; ele escolheu a mensagem do momento. `repasseComentadoDeOutroDia` exigia algo
de HOJE; o que vale e a nossa ultima ser de outro dia. Hoje basta haver pendentes. Prova: 2
assercoes. **Nao conferido ao vivo.** Pendente: o push da 3.379 e 3.380.

## 2026-11-27 - v3.379.0 - HISTORICO - a fala de dentro do video nao e pedido de dinheiro dela

Rodada nas Minhas na 3.378 (Amarildo, Marileide, Carmem, Rudi, Darci, Andre, Sophia, Paulo Cesar,
Iracema, Vilmar e Rogerio Castilho com a mensagem do momento; Darci e Andre conferidos: repasse
comentado num dia novo, como ele escolheu ontem). **O Joao G.** repassou hoje um video sobre
"manipulacao do clima"; a transcricao do video (fala de terceiros) fez `pedeAjudaFinanceira` disparar,
o que tirou da frente a regra do repasse comentado e levou o caso a IA. Ele escolheu a mensagem do
momento. Hoje a conta do pedido de dinheiro ignora video e audio encaminhado; o que ela escreve ou fala
continua contando. Prova: 4 assercoes. **Nao conferido ao vivo.** Pendente: o push da 3.379.

## 2026-11-27 - v3.378.0 - HISTORICO - o pedido junto do momento olha o cadastro

Print dele: **a Isabel** (nome e cidade Pelotas gravados no cadastro, sem etiqueta de cidade, so manda
links) recebeu a mensagem do momento com o pedido colado no fim ("notei que ainda nao tenho o seu nome
... nem sei de onde voce e") — pela terceira vez; ele apagou. A conta `faltaCadastro` olhava so o que o
parser achou na conversa e a etiqueta de cidade. Hoje a cidade reconhecida no campo do cadastro e um
nome que serve (`iaLib.nomeDoCadastroServe`, a mesma regua do rascunho) tambem contam: com os dois
conhecidos, o pedido nao vai. Prova: 4 assercoes. **Nao conferido ao vivo.** Pendente: o push da
3.376 a 3.378.

## 2026-11-26 - v3.377.0 - HISTORICO - o mandato nao endossa suspeita sobre a eleicao

Rodada nas Minhas. **A Lucia** ja tinha recebido a mensagem do momento hoje; agradeceu e repassou um
video com audio dizendo que "a conta nao fecha" na eleicao. O rascunho respondeu "Essa conta realmente
precisa ser muito bem explicada, porque nao fecha com a forca demonstrada nas urnas" — o mandato
endossando suspeita sobre o resultado. Saiu o texto curto que ele escolheu ("Amem! Obrigado por
compartilhar."). Hoje `falhasDeEleicaoSuspeita` pede uma reescrita quando uma frase do rascunho junta
marca de suspeita (nao fecha, precisa ser explicada, fraude, roubada, manipulada) e palavra de eleicao
(urna, voto, turno, apuracao). Na rodada: Bernardete Flores recebeu o rascunho aprovado; Evani foi
pulada a pedido dele; o resto concluiu pelas regras. Prova: 5 assercoes. **Nao conferido ao vivo.**
Pendente: o push da 3.376 e 3.377.

## 2026-11-26 - v3.376.0 - HISTORICO - fora da campanha nao se cita a lei eleitoral

Rodada nas Minhas na 3.375. **O Cleomar** (mora em Panambi; a casa da mae foi destruida no temporal de
Tupancireta) pediu ajuda para reconstruir. O rascunho negou dizendo "a lei eleitoral nao permite" e
mandou procurar a prefeitura de Panambi. Saiu a minha, aprovada por ele: negativa sem lei eleitoral e o
caminho do cadastro da familia atingida na Defesa Civil de Tupancireta. O prompt do modo normal ja
mandava dizer "a lei nao permite que um mandato faca doacoes", mas a secao 9 do padrao dele fala em lei
eleitoral; hoje `falhasDeLeiEleitoral` pede uma reescrita fora da campanha. **A cidade errada nao tem
trava:** o prompt ja diz "o municipio onde fica a casa", e o modelo usou a do cadastro. Prova: 4
assercoes. **Nao conferido ao vivo.** Pendente: o push da 3.376.

## 2026-11-26 - v3.375.0 - HISTORICO - "Mei nome e" conta como nome dado

Rodada nas Minhas. **O Joao G.** (cadastro com o telefone no lugar do nome) recebeu a mensagem do momento,
escolha dele. O rascunho pedia o nome pela segunda vez: em 23/11 ele escreveu "Mei nome e <nome
completo>", e `ia.nomeApresentado` so reconhecia "meu nome e". Hoje aceita "mei/meo" e espacos
sobrando. Prova: 3 assercoes (sem o conserto, caem 2). **Dado real fora do repositorio:** o teste e uma
entrada antiga deste registro tinham o telefone dele; trocados por dado ficticio (o historico do git
ainda guarda o da 3.358). **Nao conferido ao vivo.** Pendente: o push da 3.371 a 3.375.

## 2026-11-26 - v3.374.0 - HISTORICO - "precisa ser registrada com cuidado" e discurso

Rodada nas Minhas. **A Oldete** pediu que o deputado investigue "o que esses avioes estao pulverizando
sobre nos" (ligou para a BM e a Base Aerea de Canoas, sem resposta). O rascunho abriu com "Essa
preocupacao precisa ser registrada com cuidado" antes do formulario de demanda. Saiu a minha, aprovada
por ele: "Boa tarde! Entendo, e ruim ficar sem resposta depois de ligar para a BM e para a Base Aerea.
Para o mandato pedir essa informacao, registre aqui: [formulario de demanda]". A conferencia de
discurso so conhecia "tratado/debatido... com seriedade"; hoje inclui registrado, acompanhado,
avaliado, investigado e "com atencao". Prova: 2 assercoes. A versao enviada abria com "Entendo", contra a regra dele de nao abrir assim — erro meu na sugestao. **Nao conferido ao vivo.** Pendente: o
push da 3.371 a 3.374.

## 2026-11-26 - v3.373.0 - HISTORICO - repasse comentado num dia novo vai a mensagem do momento

Rodada nas Minhas. Tres casos com a mesma escolha dele, a mensagem do momento: **o Armindo** (texto
copiado sobre "nao discutir com esquerdistas" + link), **o Joao Guilherme** (links com comentarios em
maiusculas; o rascunho ainda pedia o nome que ele deu em 23/11) e **a Lucia Moreira** (link + audio
"Precisa dizer mais alguma coisa?"; o rascunho saiu "Acho que voce ja disse o que precisava"). Em
todos a nossa ultima era de outro dia. A regra de 21/11 (`hojeSoGestoSobreFalaAntiga`) nao pegava:
ela exige que hoje seja so gesto. Hoje `fala-antiga.repasseComentadoDeOutroDia` aceita o comentario
sobre o repasse, desde que nao cobre, nao peca ("vc pode fazer algo") e nao pergunte em segunda
pessoa (o trecho entre aspas e fala citada e nao conta); entra em `momentoSobreFalaAntiga`, menos com
saude, desabafo ou link que pede a nossa opiniao. **Nota:** o Joao Guilherme ficou sem resposta (a aba
recarregou antes); o Jose Clodis, ver a v3.372. Prova: 8 assercoes. **Nao conferido ao vivo.**
Pendente: o push da 3.371 a 3.373.

## 2026-11-26 - v3.372.0 - HISTORICO - verbo de pedir longe do dinheiro nao e pedido

Rodada nas Minhas. **O Armindo** (nossa ultima em 18/11) repassou hoje um texto politico ("porque nao
se deve discutir com esquerdistas... xadrez com pombo") e um link; o fluxo o pos em "pediu dinheiro" e a
IA escreveu um rascunho que agradecia um apoio nao declarado. Ele escolheu a mensagem do momento.
`pedeAjudaFinanceira` exigia o verbo de pedir e a palavra de dinheiro em QUALQUER lugar da rajada: o
texto tinha "quando nao CONSEGUE rebater o fato" e, tres frases depois, "o Lula gastou DINHEIRO do
BNDES". Hoje o objeto tem de estar perto do verbo (60 antes, 120 depois); o pedido partido em duas
mensagens curtas continua sendo pedido. Na rodada, por erro meu de clique, **o Jose Clodis recebeu o
pedido de nome e cidade** em vez da mensagem do momento; ele trata a mao. Prova: 3 assercoes em
`diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.** Pendente: o push da 3.371 e 3.372.

## 2026-11-26 - v3.371.0 - HISTORICO - o dia da cortesia e o da nossa ultima fala

Rodada nas Minhas na 3.370 (o 403 da `base_dados` resolvido: Lilian, Deoclecio e Maria Julieta
receberam a mensagem do momento). **A Simone** respondeu ontem a nossa com "Amem grata" e hoje as 11:16
escreveu "Um bom dia baita abencoado e vamos na fe reconstruir o nosso RS". Foi para o rascunho de
cortesia, a IA nao conseguiu escrever (a conferencia pedia "retribua a bencao") e a caixa ficou sem
desfecho; ele escolheu a mensagem do momento. A v3.360 so via "outro dia" quando nada dela era de hoje.
Hoje `cortesiaDeOutroDia` olha a NOSSA ultima fala: nao sendo de hoje, virou o dia e vai a mensagem do
momento (regra dele de 19/11), com a guarda da saude da v3.362. Prova: 1 assercao em
`diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.** Pendente: o push da 3.371; a Lucia Moreira.

## 2026-11-26 - v3.370.0 - HISTORICO - base_dados com colunas escritas: a plataforma fechou CPF e outras

A rodada das Minhas parou no primeiro contato com "nao consegui carregar o contato". O rodape dizia
"403 em GET /rest/v1/base_dados: permission denied for table base_dados". Medido coluna a coluna na
pagina: a plataforma fechou cinco colunas sensiveis (cpf, data_nascimento, titulo_eleitor, renda,
religiao), e todo `select=*` nessa tabela passou a voltar 403 — inclusive a juncao `base_dados(*)` da
conversa e a linha devolvida pelo PATCH. Nenhuma delas e usada aqui. Hoje `mob.COLUNAS_DO_CONTATO`
lista as 36 colunas liberadas, `mob.url` troca `*` por ela em `base_dados`, a juncao e o PATCH pedem a
lista. Conferido ao vivo: as duas consultas voltam 200. Prova: 5 assercoes em `diagnostico-minhas.test.mjs`.
Fica: o `checar-referencias` acusa `valorDeTexto() chama ouvir()` em `page-mob.js` tambem no HEAD
anterior — falso positivo (`ouvir` e declarada dentro de `perguntarAoGancho`), nao investigado.
Pendente: o push da 3.364 a 3.370; recarregar a extensao e dar F5; a Lucia Moreira (ver a v3.359).

## 2026-11-25 - v3.369.0 - HISTORICO - fila vazia no fim da rodada e "acabou", nao "confira o filtro"

A rodada das Minhas terminou com "6 enviado(s), 0 pulado(s), 12 concluido(s) sem enviar. A fila de
"Meus" veio VAZIA — confira o filtro da fila na plataforma". A fila esvaziou porque a rodada atendeu
todo mundo; o aviso do filtro (05/11) e para quando ninguem foi aberto. Hoje `percorrerFila` conta os
contatos processados e, havendo algum, o veredito diz "A fila acabou: atendi N contato(s) e nao sobrou
ninguem". Na rodada: jairoc, Bernadette e Rogerio Senna receberam as respostas aprovadas por ele (ver a
3.366 a 3.368); o resto foi concluido pelas regras. Prova: 2 assercoes em `diagnostico-minhas.test.mjs`.
**Nao conferido ao vivo.** Pendente: o push da 3.364 a 3.369; a Lucia Moreira (ver a v3.359).

## 2026-11-25 - v3.368.0 - HISTORICO - "olhai isso" com link e link compartilhado

Rodada nas Minhas. **O Rogerio Senna** mandou de madrugada um link com "Olhai isso capitao" e "Talvez vc
pode fazer algo"; o rascunho ignorou o link e perguntou "Para eu entender direito e te responder com
sinceridade: em que voce precisa de ajuda?". Ele mandou "Boa tarde! Vou dar uma olhada no que voce
mandou." Hoje "olhai/oia isso" entra nas formas de puxar opiniao, e o caso cai na resposta pronta do
link compartilhado ("Obrigado por compartilhar, darei uma olhada"); "responder com sinceridade" e "para
eu entender direito e te responder" pedem reescrita como tom de reparticao. Prova: 2 assercoes em
`diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.** Pendente: o push da 3.364 a 3.368; a Lucia
Moreira (ver a v3.359).

## 2026-11-25 - v3.367.0 - HISTORICO - "essa preocupacao e compreensivel" avalia de fora

Rodada nas Minhas. **A Bernadette** respondeu a mensagem do momento com "A minha grande preocupacao e
sempre com o nosso AMADO Capitao, PRESIDENTE BOLSONARO"; o rascunho abriu com "Essa preocupacao e
compreensivel" — avaliacao de fora, de reparticao. A conferencia ja barrava "sua preocupacao e
compreensivel"; hoje barra tambem com "essa"/"esta" e "natural". Saiu a minha, aprovada por ele: "A
nossa tambem, Bernadette! Que Deus de forca ao Bolsonaro e a familia dele neste momento." Prova: 2
assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.** Pendente: o push da 3.364 a
3.367; a Lucia Moreira (ver a v3.359).

## 2026-11-25 - v3.366.0 - HISTORICO - "roubou a eleicao" e desabafo contra o adversario

Rodada nas Minhas. **O jairoc** recebeu a mensagem do momento as 15:17 e respondeu "O cara roubou a
eleicao, e ninguem faz nada, que Brasil"; o rascunho saiu "Agradeco pelas informacoes. Estamos atentos e
acompanhando esse assunto" — a formula da denuncia local, porque sem o nome do adversario
`contraOAdversario` dava falso. Hoje "roubou/fraudou a eleicao" e "eleicao roubada" contam como o
adversario; com alvo local ou pedido de providencia continua denuncia. Saiu a minha, aprovada por ele:
"Muita gente sente essa mesma indignacao. Nao vamos desistir do Brasil, e o trabalho aqui no Rio Grande
continua!" Prova: 4 assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.** Pendente: o
push da 3.364 a 3.366; a Lucia Moreira (ver a v3.359).

## 2026-11-25 - v3.365.0 - HISTORICO - figura solta no meio dos repasses tambem encerra

Rodada nas Minhas na 3.364: Simone, Milton, Deoclecio, Evani, Beatriz Maria, Nelso e Teresinha foram
concluidos sem enviar e o jairoc recebeu a mensagem do momento, todos pelas regras. **O Odone** recebeu
a mensagem do momento as 11:07 e depois mandou uma imagem sem texto, tres videos e dois links; foi para
a IA ("Obrigado por compartilhar!"). A regra de 16/10 (so repasse conclui) nao pegou porque `ehRepasse`
nao conta figura solta (pode ser foto de exame). Hoje `encerrouAConversa` aceita figura solta junto dos
repasses, exigindo ao menos um repasse de verdade e deixando o emoji de tristeza de fora. Ele
acrescentou a etiqueta Engajado ao Odone (engajado recebe uma mensagem por dia e depois e concluido);
eu resolvi o atendimento dele. Prova: a assercao de `diagnostico-minhas.test.mjs` foi trocada.
**Nao conferido ao vivo.** Pendente: o push da 3.364 e da 3.365; a Lucia Moreira (ver a v3.359).

## 2026-11-25 - v3.364.0 - HISTORICO - o page.js nao reexportava ehRecusaPorConversaSumida

Ao comecar a rodada das Minhas na 3.363, a aba estava orfa (a extensao foi recarregada depois do F5) e
o console mostrou um defeito de verdade: `page.ehRecusaPorConversaSumida is not a function`. O painel
chama isso desde a v3.276 (09/11) no `catch` de `processarRespondido`, e o `page.js` nunca reexportou a
funcao do `page-mob.js` — toda excecao que caia ali virava TypeError. Hoje o reexporte existe, e um
teste compara todo `page.X` que o painel chama com o que o `page.js` exporta (tirando o reexporte, cai
1 assercao). **Nao conferido ao vivo.** Pendente: o push da 3.364; recarregar a extensao E SO ENTAO dar
F5 na aba; a Lucia Moreira (ver a v3.359).

## 2026-11-25 - v3.363.0 - HISTORICO - cortada a abertura repetida, o "tambem" sai junto

Rodada nas Minhas. **O Cleomar** (a mae tirada dos escombros em Tupancireta, ele operado) mandou um
audio agradecendo e abencoando; o rascunho saiu "Agradeco tambem por lembrar que a ajuda precisa ser
distribuida de forma justa...", comecando pela metade. `semRepetirONosso` tinha tirado a frase de
abertura (igual a nossa "Que Deus abencoe voce e sua familia") e o "tambem" da seguinte ficou sem
antecedente. Hoje, tirada a primeira frase, o "tambem" no comeco do que sobra sai junto. Saiu a minha,
aprovada por ele: "Muito obrigado pelas palavras e pela bencao! Que Deus abencoe voce e sua familia
tambem, e forca na sua recuperacao." Prova: 3 assercoes em `diagnostico-minhas.test.mjs`. **Nao
conferido ao vivo.** Pendente: o push das versoes 3.349 a 3.363; a Lucia Moreira (ver a v3.359).

## 2026-11-25 - v3.362.0 - HISTORICO - cortesia com doenca contada nao recebe o texto do dia

Rodada nas Minhas. **A Simone** respondeu ontem a nossa com "So gratidao... forca e fe", "Jesus ilumine
vcs", "Se nao fosse a demencia severa da minha maezona e o meu lupus ativo ja estaria ai", "Oremos". A IA
se absteve e a caixa ficou sem desfecho; pela v3.360 sairia a mensagem do momento. Ele mandou: "Bom dia,
Simone! Obrigado pela forca e pelas oracoes. Desejo muita saude para voce e cuidado para sua mae." Hoje
`falouDeSaude` reconhece doenca cronica pelo nome (lupus, Alzheimer, Parkinson...) e a doenca dita antes
do parente ("a demencia da minha mae"); o sinal `saudeNaRajada` barra a abstencao
(`abstencaoNaoCabe`) e a mensagem do momento da cortesia de outro dia, e o pedido a IA manda desejar
saude em uma ou duas linhas. Na mesma rodada a Vanda recebeu a resposta da v3.361. Prova: 8 assercoes
em `diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.** Pendente: o push das versoes 3.349 a
3.362; a Lucia Moreira (ver a v3.359).

## 2026-11-25 - v3.361.0 - HISTORICO - "e voce mora onde?" nao e pedido de contato

Rodada nas Minhas. **A Vanda** deu a cidade (Bento Goncalves) e devolveu, por gentileza, "E vc mora
aonde?"; o rascunho respondeu "Por seguranca, nao informamos a localizacao pessoal do Capitao Martim" —
a regra 8 (telefone pessoal) puxada pela proximidade. Saiu a minha, aprovada por ele: "Bom dia!
Obrigado, anotei Bento Goncalves. O Capitao Martim e de Porto Alegre, mas vive rodando o estado
inteiro." Hoje a regra 8 diz que e SO para quem pede telefone, WhatsApp ou encontro, e
`falhasDeSegurancaSemPedido` pede uma reescrita quando o rascunho recusa "por seguranca" sem nada dela
pedindo contato. A origem do candidato nao foi escrita no prompt (ele serve aos dois candidatos).
Prova: 5 assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.** Pendente: o push das
versoes 3.349 a 3.361; a Lucia Moreira (ver a v3.359).

## 2026-11-25 - v3.360.0 - HISTORICO - cortesia de ontem vai a mensagem do momento

Rodada nas Minhas na v3.358. **O Jose Clodis** so tinha mandado um "Boa noite... uma excelente noite"
ontem a noite, depois da nossa; hoje o rascunho de cortesia respondia o cumprimento de ontem. Ele
escolheu a mensagem do momento (regra dele de 19/11: virou o dia, e o texto do dia). Hoje
`sugestao.rascunhoDeCortesia` devolve tecla 5 (ou 3, ja enviada a do momento) quando nada do que ela
escreveu desde a nossa ultima e de hoje — o sinal `cortesiaDeOutroDia` vem do painel. Vale nos dois
motores, sem importar o quadro. Prova: 4 assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido
ao vivo.** Pendente: o push das versoes 3.349 a 3.360; a Lucia Moreira (formula de denuncia nao
isolada, ver a v3.359).

## 2026-11-25 - v3.359.0 - HISTORICO - a nossa mensagem devolvida por ela e eco, nao fala dela

Rodada nas Minhas na v3.358. **O Giovani** recebeu a mensagem do momento e mandou o MESMO texto de
volta (com o nosso link do Instagram), depois so "P"; o rascunho agradeceu "o carinho" e retribuiu a
bencao, que eram nossos. Ele resolveu sem enviar. Hoje `prepararEntrantes` recebe as nossas mensagens e
marca como repasse (`encaminhado`) a fala dela que, reduzida as letras e sem link, e igual a uma nossa.
Fica pendente da rodada de 23/11: a Lucia Moreira recebeu um rascunho com "agradeco... estamos atentos"
que a conferencia da v3.336 deveria ter barrado; fora da pagina, com o texto dos audios, ela barra — a
causa esta no contexto real e nao foi isolada. Prova: 4 assercoes em `diagnostico-minhas.test.mjs`.
**Nao conferido ao vivo.** Pendente: o push das versoes 3.349 a 3.359.

## 2026-11-23 - v3.358.0 - HISTORICO - rascunho em tom de editorial pede reescrita

Mesma rodada nas Minhas. **A Suely** (ja respondida hoje) mandou um reels sobre prevencao ("nao e
sobre cultuar tragedias, mas aprender a se prevenir"); o rascunho saiu editorial — "A prevencao precisa
estar no centro das decisoes... Esse aprendizado e fundamental para o nosso Estado e para o Brasil". Ele
aprovou a minha: "Verdade! Prevencao e o que salva vidas, e aprender com o que aconteceu em outros
lugares faz toda a diferenca." `falhasDeAcolhimento` passou a pedir reescrita para "no centro das
decisoes" e "e fundamental para o nosso Estado", junto do "merece atencao no debate" da v3.357.
Prova: 2 assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.** Pendente: o push das
versoes 3.335 a 3.358; recarregar a extensao (a aba roda a 3.351).

## 2026-11-23 - v3.357.0 - HISTORICO - so repasse depois da nossa de hoje encerra

Mesma rodada nas Minhas. **O Odone** recebeu hoje a mensagem do momento e depois so repassou um video;
a transcricao do video levou o caso para a IA ("Obrigado por enviar. 🙏") e ele resolveu sem enviar —
a regra dele de 16/10 (so repasse conclui). Hoje `encerrouAConversa` encerra quando tudo o que chegou
depois da nossa de hoje e repasse. **O Rogerio** (ele responde a mao) tinha um rascunho de discurso
("Esse ponto merece atencao no debate sobre seguranca publica"), que agora pede reescrita. Na rodada:
o contato sem nome no cadastro recebeu o rascunho que agradece a musica e pede o nome; Nadia, Silda,
peixotojussara e Sergio concluidos sem envio. Prova: 3 assercoes em `diagnostico-minhas.test.mjs`.
**Nao conferido ao vivo.** Pendente: o push das versoes 3.335 a 3.357; recarregar a extensao.

## 2026-11-23 - v3.356.0 - HISTORICO - agradeceu e repassou um link: ainda e encerrar

Mesma rodada nas Minhas. **O Peco** recebeu hoje a mensagem do momento, respondeu "Obrigado igualmente"
e depois mandou um link do Facebook; a conferencia de encerramento leu o link como conversa continuando,
e o caso foi para a IA ("Eu que agradeco a gentileza"). Ele resolveu sem enviar. Hoje
`encerrouAConversa` tira os repasses (link e video de outra pessoa) e, se o que sobra e despedida ou
fecho por cortesia, encerra — de graca, antes da chamada paga. Na rodada: Nelso e Carlos Odena (reacao
depois da nossa) concluidos sem envio; o Lucas Sena respondeu "Ok" e foi concluido como despedida — a
oferta da equipe de Alegrete continua esperando a resposta dele. Prova: 3 assercoes em
`diagnostico-minhas.test.mjs`; a distancia de `rascunho-vazio.test.mjs` foi alargada (o que importa e a
ordem). **Nao conferido ao vivo.** Pendente: o push das versoes 3.335 a 3.356; recarregar a extensao.

## 2026-11-23 - v3.355.0 - HISTORICO - pedir a cidade sempre com o porque

Rodada nas Minhas na v3.351. **O Marcelo** respondeu a apresentacao com o nome, "O capitao Martim deve
ser do PL, certo?" e "Republicanos?". O dossie confirma Republicanos. Eu sugeri terminar com "E de qual
cidade voce e?" e ele cortou: "perguntar de qual cidade sem explicar o porque fica sem contexto". Saiu
"Isso, o Capitao Martim e do Republicanos, que esta junto com o PL na mesma frente, apoiando o Zucco.
E, para eu salvar seu contato, de qual cidade voce e?". Hoje `falhasDeAcolhimento` pede reescrita
quando o rascunho pede a cidade sem dizer para que. Na rodada: a Elaine ("Boa tarde, tudo bem?") recebeu
o rascunho da IA; Solange (cidade confirmada pela IA) recebeu o agradecimento; Nara e Claudio Stefanello
a do momento; Beatriz Silveira, Pedro Hegler (assessor) e Adeli concluidos sem envio. Prova: 4
assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.** Pendente: o push das versoes
3.335 a 3.355; recarregar a extensao (a aba roda a 3.351).

## 2026-11-23 - v3.354.0 - HISTORICO - "Deus" solto nao e bencao a retribuir

Rodada nas Minhas na v3.351. **A Beatriz Maria** (ja respondida duas vezes hoje) escreveu sobre a
mobilizacao da igreja, "com nosso Deus a frente, juntos sempre seremos mais fortes"; a IA falhou duas
vezes em "retribua a bencao", porque `contextoCortesia` marcava bencao por qualquer "Deus" no texto. Ele
aprovou "Que bonito o trabalho da igreja! Juntos somos mais fortes mesmo." — sem bencao nenhuma. Hoje
bencao e abencoar ou desejar Deus a alguem ("Deus te abencoe", "Deus proteja"). A Ilva se despediu e
foi concluida sem envio. Prova: 3 assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido ao
vivo.** Pendente: o push das versoes 3.335 a 3.354; recarregar a extensao (a aba roda a 3.351); para
ele responder: Lucas, Patricia, Gilberto, a opiniao sobre prevencao, o pedido de informacoes, a Andreia
e o Jose Carlos (convite para o evento de Canoas).

## 2026-11-23 - v3.353.0 - HISTORICO - "presidente do PL Restinga Seca" diz a cidade

Rodada pelos Novos na v3.351. **A Carmen** escreveu "presidente do PL Restinga Seca", e o rascunho
perguntou de qual cidade ela era: a pista do partido (12/11) exigia preposicao antes da cidade. Hoje
"presidente do <partido> <cidade>" e pista so EXATA (o cargo e o que a torna pista; "o PL do aborto"
continua fora). Ele aprovou "Boa tarde! Que bom ter voce aqui, e um abraco a todo o PL de Restinga
Seca. Sobre qual assunto voce quer saber mais?". O Ivo de Oliveira Flores (ja atendido antes) recebeu
a do momento pelo limite. Prova: 2 assercoes em `diagnostico-minhas.test.mjs`; sem a pista nova cai 1.
**Nao conferido ao vivo.** Pendente: o push das versoes 3.335 a 3.353; para ele responder: Lucas,
Patricia, Gilberto, a opiniao sobre prevencao, o pedido de informacoes e a Andreia.

## 2026-11-23 - v3.352.0 - HISTORICO - quem chega pedindo informacoes nao recebe "Claro."

Rodada pelos Novos na v3.351. **A Beatriz** (nova) so mandou "Ola! Posso ter mais informacoes sobre
isso?" (o texto do botao do anuncio), como o Claudio na v3.349; os dois rascunhos abriram com "Claro.
Sobre qual assunto..." e ele trocou as duas vezes por "Que bom ter voce aqui." Hoje "Claro." logo depois
da saudacao pede reescrita em `falhasDeAcolhimento`. Prova: 3 assercoes em
`diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.** Pendente: o push das versoes 3.335 a 3.352;
para ele responder: Lucas, Patricia, Gilberto, a opiniao sobre prevencao, o pedido de informacoes e a
Andreia.

## 2026-11-23 - v3.351.0 - HISTORICO - para quem nunca recebeu resposta, a IA le a fala inteira

Mesma rodada pelos Novos. **O Gilberto**, da Defesa Civil de Frederico Westphalen, ofereceu os seus seis
anos de experiencia para ajudar Tupancireta ("em especial com documentacao, relatorios para incluir no
S2id") e mandou uma imagem — e recebeu so a mensagem do momento. A v3.349 tirou do limite de horas a
REGRA do fluxo, mas o corte de horas da IA (`limitarContextoIA`, 09/11) continuou: a IA nao leu nada, a
rodada registrou "nada dela dentro do limite para a IA ler" e a abstencao virou a mensagem do momento.
Hoje `horasDoCorteDaIA()` zera o corte quando nunca respondemos a pessoa, nos tres pontos que a IA le.
**A Andreia** ("Como nos podemos ajudar Tupancireta, voce sabe informar?") ficou aberta para ele, que
tem o canal certo de doacao. Ledir e Jose Faleiro receberam a do momento (so cumprimento ou link de
outro dia); quatro com a nossa mensagem como ultima foram concluidos sem envio. Prova: 3 assercoes em
`diagnostico-minhas.test.mjs` e duas ajustadas em `contexto-ia.test.mjs`. **Nao conferido ao vivo.**
Pendente: o push das versoes 3.335 a 3.351; para ele responder: Lucas, Patricia, Gilberto, a opiniao
sobre prevencao, o pedido de informacoes e a Andreia.

## 2026-11-23 - v3.350.0 - HISTORICO - abster-se com pergunta pendente pede reescrita

Rodada pelos Novos na v3.349. **O Marcelo** (novo) escreveu "Posso ter mais informacoes sobre isso?" e
"Quem e o Sr? Por favor."; a IA marcou "nao ha o que responder" e deixou o texto em branco, e o caso foi
para ele sem rascunho. Ele aprovou a minha: o Capitao Martim e deputado estadual, quem fala e a equipe,
sobre o que quer saber, e o pedido de nome e cidade. Hoje `ia.falhasDeAbstencaoComPergunta` entra na
conferencia do rascunho: abstencao com texto vazio e pergunta dela (com letra, fora de repasse) desde a
nossa ultima fala pede UMA reescrita. A Elaine recebeu a mensagem do momento pelo limite (so gesto).
**O "Comecar pelos Novos" abre uma confirmacao do navegador**, e com ela aberta a aba nao responde a
extensao do Claude: quem aperta OK e ele. Prova: 5 assercoes em `diagnostico-minhas.test.mjs`. **Nao
conferido ao vivo.** Pendente: o push das versoes 3.335 a 3.350; os quatro Novos da v3.349 (Lucas,
Patricia, a opiniao sobre prevencao, o pedido de informacoes) para ele responder.

## 2026-11-23 - v3.349.0 - HISTORICO - novo que escreveu algo proprio sai do limite de horas

Primeira rodada pelos NOVOS, na v3.348. A regra do limite (`contexto-de-outro-dia`: passou de 16h desde
a fala dela -> so a mensagem do momento) mandou a mensagem do momento a 11 contatos novos — a maioria so
tinha mandado emoji, e ali esta certo. Quatro tinham escrito algo de verdade e NUNCA tinham recebido
resposta nossa: o Lucas (de Alegrete, quer montar uma equipe da prefeitura para Tupancireta e falar com o
Martim), a Patricia (apelo a Caixa pela Mega para Tupancireta), uma opiniao sobre prevencao e "Gostaria
de mais informacoes sobre o Capitao Martim". Parei a rodada e ele decidiu: **nos Novos, quem nunca
recebeu resposta e escreveu algo proprio sai do limite** — segue o fluxo, que manda para a IA (tecla 6),
e o rascunho espera a revisao dele. Quem so mandou gesto continua recebendo a mensagem do momento. O
sinal e `chegadaComFalaPropria` (`!jaRespondemosAntes` + `falouAlgoProprio`), na `quando` da regra:
vale nos dois motores e no quadro salvo. Na rodada: o Claudio Rossoni ("Posso ter mais informacoes
sobre isso?") recebeu a minha sugestao com boas-vindas e pedido de nome e cidade. **Os quatro precisam
de resposta a mao** (a mensagem do momento ja saiu e os atendimentos foram concluidos). Achado sem
conserto: a plataforma publicou versao nova no meio da sessao e o pacote antigo da pagina aberta passou
a 404; a extensao segue com a chave que ja tinha, e um F5 resolve. Prova: 4 assercoes em
`diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.** Pendente: o push das versoes 3.335 a 3.349.

## 2026-11-23 - v3.348.0 - HISTORICO - cortesia nao exige "carinho" nem retribui bencao que nao veio

Mesma rodada. **A Simone** agradeceu o trabalho pelo povo gaucho; o rascunho saiu "Que Deus abencoe voce
tambem. Agradeco de coracao pelo carinho" — retribuindo uma bencao que ela nao deu. Ele aprovou "Muito
obrigado pelas palavras, elas dao forca para continuar o trabalho...", que `falhasTomCortesia` reprovaria
por nao ter a palavra "carinho" — o mesmo "obrigado pelo carinho" forcado em toda resposta, como o abraco.
Hoje agradecer basta (o objeto varia), e "abencoe... voce tambem" sem bencao dela pede reescrita.
Prova: 2 assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.** Pendente: o push das
versoes 3.335 a 3.348; o Rogerio Senna, o Nilson e a Suely para ele; a rodada parou na Simone.

## 2026-11-23 - v3.347.0 - HISTORICO - nao comentar o sentimento dela de fora

Mesma rodada. **A Lucia** (apoiadora) mandou audios lamentando a injustica com o Bolsonaro; o rascunho
saiu "Sua admiracao por ele e muito clara, e eu respeito esse sentimento" — de fora, como quem nao esta
do mesmo lado. Ele aprovou a minha: "E muito triste mesmo ver tanta injustica com ele. Que Deus proteja
o nosso presidente e a familia dele." `falhasDeAcolhimento` pede reescrita para esse comentario de fora.
**O Nilson** voltou com o rascunho em outra redacao ("sem saber a que voce se refere... qual medida ou
situacao voce quer comentar?"), que escapou da conferencia da v3.341; ela foi alargada. Ele pulou o
Nilson de novo. Prova: 3 assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.**
Pendente: o push das versoes 3.335 a 3.347; o Rogerio Senna, o Nilson e a Suely para ele.

## 2026-11-23 - v3.346.0 - HISTORICO - "boa segunda-feira" e cumprimento inteiro

Rodada em Minhas na v3.345. **A Iracema** respondeu em 21/11 a nossa sobre Tupancireta e hoje so
mandou a figura "Bom dia, boa segunda-feira!". Foi para o rascunho de cortesia; ele escolheu a mensagem
do momento. O cumprimento da v3.339 aceitava "boa segunda" mas deixava sobrar "-feira", que contava como
fala. Hoje os dias da semana aceitam "-feira" e "abencoada terca feira" tambem e cumprimento. **O
Valdoir** mandou um reels "para o senhor ver"; recebeu "Obrigado por mandar! Vou dar uma olhada no
video." (o rascunho repetia o abraco da nossa ultima — coberto pela v3.345). Prova: 2 assercoes em
`diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.** Pendente: o push das versoes 3.335 a 3.346;
o Rogerio Senna, o Nilson e a Suely para ele.

## 2026-11-23 - v3.345.0 - HISTORICO - o abraco no fim nao vai em toda mensagem

Mesma rodada. Pedido dele: "botar em todas mensagens um grande abraco no final esta se tornando em
repeticao de mensagens". O abraco era EXIGIDO: quatro conferencias de tom (cortesia, autoria/repasse,
anexo, post encaminhado) reprovavam o rascunho sem ele, e o prompt mandava "na despedida, use um grande
abraco" e "feche com um abraco" em cinco regras. Agora ele e opcional em todos esses lugares, e
`ia.falhasDeAbracoRepetido` pede UMA reescrita quando a nossa ultima mensagem ja fechou com abraco e o
rascunho fecha de novo. As minhas sugestoes tambem param de colar o abraco por habito. **O Pedro**
respondeu ao parabens ("sai da MB, mas a MB nao saiu de mim") e recebeu "E isso mesmo! A gente sai da
Marinha, mas a Marinha nao sai da gente." Na rodada: Armando e Celso pela mensagem do momento; Cleomar
e Vilmar, que agradeceram a de hoje, concluidos sem envio. Prova: 6 assercoes novas e uma ajustada.
**Nao conferido ao vivo.** Pendente: o push das versoes 3.335 a 3.345; o Rogerio Senna, o Nilson e a
Suely para ele.

## 2026-11-23 - v3.344.0 - HISTORICO - gesto solidario contado pede obrigado, nao o texto do dia

Mesma rodada. **A Suely** respondeu a nossa mensagem sobre Tupancireta: "Passamos nos BOMBEIROS de
Santo Antonio da Patrulha e fizemos a nossa doacao. E o minimo...". A IA disse que nao havia o que
responder, e a regra de 24/09 mandou a mensagem do momento e concluiu — ja saiu, e agradecer o gesto
dela fica com ele. Hoje `cortesia.contouGestoSolidario` (primeira pessoa + doacao, mantimento, agua,
bombeiros, abrigo, Defesa Civil) barra a abstencao em `sugestao.abstencaoNaoCabe` e pede a IA o
obrigado, como no elogio. **O Ivo** pediu para "reverter" os impostos da escritura de 24 hectares; a IA
falhou na reescrita e ele aprovou a minha resposta, sem prometer nada. A extensao foi recarregada no meio
da rodada e a aba ficou orfa (dei F5). Prova: 5 assercoes em `diagnostico-minhas.test.mjs`. **Nao
conferido ao vivo.** Pendente: o push das versoes 3.335 a 3.344; o Rogerio Senna, o Nilson e a Suely
para ele.

## 2026-11-23 - v3.343.0 - HISTORICO - "igualmente" nao vira palpite de cidade

Mesma rodada. A Maria Ivone respondeu "igualmente", o modo generoso do parser o ofereceu como
cidade, e a IA gastou uma conferencia paga para recusar. `cities.naoPodeSerNomeDeLugar` ganhou
"igualmente", "parabens", "gratidao" e "valeu" — conferido: nenhuma aparece em nome de municipio do
Brasil. Na rodada, Evani, Rosa, Maria Ivone, logos.veit, Nelso e outros sairam pela mensagem do
momento, pelas regras. Prova: 5 assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.**
Pendente: o push das versoes 3.335 a 3.343; o Rogerio Senna e o Nilson para ele responder.

## 2026-11-23 - v3.342.0 - HISTORICO - parabens tem de dizer pelo que e

Mesma rodada. **O Pedro** contou que entrou no livro dos Fuzileiros Navais do Sul (lancado na Feira do
Livro de POA), e o rascunho saiu "Parabens por essa conquista tao especial" — serve para qualquer um,
soa como quem nao leu. Ele mandou o texto que cita os Fuzileiros. `ia.falhasDeParabensGenerico` pede
UMA reescrita quando o rascunho da parabens sem repetir nenhuma palavra de conteudo do que ela contou
desde a nossa ultima (legenda de figura e repasse nao contam; palavras de bencao e cortesia nao
contam). Na rodada: Jose Rene (despedida) e Isabel (reacao no dia em que ja respondemos) concluidos sem
envio; Rejane e Osmar receberam a do momento por reacao. Prova: 4 assercoes em
`diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.** Pendente: o push das versoes 3.335 a 3.342;
o Rogerio Senna e o Nilson para ele responder.

## 2026-11-23 - v3.341.0 - HISTORICO - retribuir a bencao sem "Deus abencoe" passa, e resposta de reparticao reescreve

Rodada em Minhas na v3.340, com ele recarregando. **Conferido ao vivo:** a Fatima recebeu a mensagem
do momento pela regra da v3.340, e o Cleomar pela fala antiga; Julião, Erenito, Dinarte, Claudete,
Geminiano e um contato so com emojis sairam por reacao; o Amarildo pela etiqueta que dispensa. A IA
recusou gravar "Feliz" como cidade (veio de audio) — certo. **O Kayan** manda uma bencao por dia
("Abencoada segunda feira, irmao"); a IA falhou DUAS vezes na conferencia de cortesia, porque
`falhasTomCortesia` so aceitava "Deus abencoe" como retribuicao — e o texto que ele aprovou ("Abencoada
segunda-feira para voce tambem, irmao! Obrigado pelo carinho de sempre. Um grande abraco!") tambem
seria reprovado. Hoje "abencoad[ao]... para voce" tambem retribui. **O Nilson** perguntou "O Sr esta
vendo oque querem fazer" sobre um video que nao da para abrir; o rascunho ("Nao sei exatamente a que
situacao voce se refere... responder com responsabilidade") pede reescrita agora. Ele pulou o Nilson.
**O Valdoir** (audios exaltados em 22/11, hoje "Bom dia e a paz do senhor Jesus") recebeu a minha
sugestao, curta e sem entrar nos audios. Prova: 5 assercoes em `diagnostico-minhas.test.mjs`; sem o
conserto do Kayan cai 1. **Nao conferido ao vivo.** Pendente: o push das versoes 3.335 a 3.341; o
Rogerio Senna e o Nilson para ele responder.

## 2026-11-23 - v3.340.0 - HISTORICO - pergunta retorica sobre terceiros nao segura a fala antiga

Mesma rodada. **A Fatima** (nossa ultima em 13/11) escreveu em 22/11 "Se ele ja morreu porque
permitem sosias governarem?" e hoje so mandou links. A IA respondeu ao boato; ele escolheu a mensagem
do momento. Duas guardas seguravam o caso: `antigaPedeResposta` contava qualquer "?" das falas antigas,
e `sugestao.momentoSobreFalaAntiga` recusava com `perguntaPendente`. Hoje so segura a pergunta PARA
NOS (segunda pessoa, o candidato), o "????" sem letra e a cobranca ou pedido de sempre — o caso do
Rogerio continua protegido e testado; e a funcao da sugestao deixou de repetir a guarda, porque quem
julga a pergunta antiga e o sinal. **Achado na tela:** a extensao foi recarregada no meio da rodada, e
a tecla 1 do popup falhava com o aviso so no console ("a extensao foi recarregada e esta aba ficou
para tras") — na tela nada mudava. Nao consertado. Prova: 5 assercoes novas, uma reescrita; sem o
conserto cai 1. **Nao conferido ao vivo.** Pendente: o push das versoes 3.335 a 3.340; o Rogerio Senna
precisa ser reaberto por ele.

## 2026-11-23 - v3.339.0 - HISTORICO - hoje so cumprimento ou bencao sobre fala antiga e gesto

Mesma rodada. **O Joao Sergio** respondeu a nossa de 21/11 (Tupancireta) com oracao e disposicao de
ajudar, mandou links e um versiculo, e hoje so um link com "BOA SEMANA NA PAZ DE JESUS". A IA escreveu
um "Amem, uma semana tranquila"; ele escolheu a mensagem do momento. A regra da fala antiga so aceitava
como gesto de hoje reacao e repasse, e o cumprimento da semana contava como fala. Hoje, nas mensagens
DE HOJE, texto que tirando links, cumprimentos, bencaos e palavras de ligacao nao deixa letra e gesto
("Bom dia, isso nao pode terminar em pizza" continua sendo fala). Nas falas antigas nada muda. Na
rodada: Silvia Mariza e um contato sem nome receberam a do momento por reacao. Prova: 5 assercoes em
`diagnostico-minhas.test.mjs`; sem o conserto caem 2. **Nao conferido ao vivo.** Pendente: o push das
versoes 3.335 a 3.339; o Rogerio Senna precisa ser reaberto por ele.

## 2026-11-23 - v3.338.0 - HISTORICO - a moldura do compartilhamento do TikTok e repasse

Mesma rodada. **A Teresinha** (nossa ultima em 16/11) so mandou hoje um compartilhamento do TikTok:
link + o texto que o APLICATIVO escreve ("Confira o video de fulano! #TikTok Abra o TikTok para ver
a publicacao de @fulano #bomdia ... Esta publicacao e compartilhada via TikTok Lite. Baixe o TikTok
Lite..."). `cortesia.ehRepasse` so aceitava link SEM texto (e tirava so o primeiro link), entao a
moldura virou fala dela e o caso foi para a IA, que agradeceu "o carinho e a bencao" — que ela nao
deu. Hoje, havendo a moldura do app, tira-se a moldura, os links, as hashtags e as mencoes; sem letra
sobrando, e repasse. Comentario dela junto do link continua sendo fala. Ele escolheu a mensagem do
momento e ela saiu. Na rodada: a Bernadette Breton (tristeza com o Bolsonaro, sem pergunta) recebeu a
do momento pela regra da fala antiga; Edson foi concluido sem envio. Prova: 5 assercoes em
`diagnostico-minhas.test.mjs`; sem a moldura caem 2. **Nao conferido ao vivo.** Pendente: o push das
versoes 3.335 a 3.338; o Rogerio Senna precisa ser reaberto por ele.

## 2026-11-23 - v3.337.0 - HISTORICO - pergunta dentro de video repassado nao segura a fala antiga

Rodada em Minhas na v3.336 (a aba esteve minimizada e o primeiro comeco deu "Failed to fetch";
recarreguei e recomecei). Tania e Joseh receberam a mensagem do momento sozinhos, pelas regras dele.
**O Vilmar** agradeceu e parabenizou pela secretaria em 21/11 (sem pergunta) e depois so mandou
videos religiosos repassados, inclusive hoje — pela regra da fala antiga, mensagem do momento. Foi
para a IA porque `antigaPedeResposta` juntava tambem a TRANSCRICAO dos videos, e um deles tinha "?".
Hoje so conta o que ela escreveu (o "????" dela continua segurando, como no caso de 21/11). A IA ainda
falhou duas vezes ("falta posicao em primeira pessoa"): `contextoDeAutoria` lia "meu amigo deputado
Capitao Martins" como texto politico; o vocativo ao candidato agora sai antes da conta. Ele escolheu
a mensagem do momento para o Vilmar e ela saiu. Prova: 4 assercoes novas em
`diagnostico-minhas.test.mjs`; desfazendo cada conserto cai a sua. **Nao conferido ao vivo.**
Pendente: o push das versoes 3.335, 3.336 e 3.337; o Rogerio Senna precisa ser reaberto por ele.

## 2026-11-23 - v3.336.0 - HISTORICO - boletim de comentarista e repasse, e "estamos atentos" so em denuncia local

Rodada em Minhas na v3.335. **A idolesia** (apoiadora, so links e grito de apoio desde a nossa
ultima) mandou hoje um audio que e o boletim diario de um comentarista, repassado ("no nosso
encontro de hoje...", fecho "De Brasilia, Alexandre Garcia"). Medido: `trouxeDenuncia` nulo, mas
`perguntaPendente` VERDADEIRO pelas perguntas retoricas DE DENTRO do boletim — o caso foi para a IA
e a regra da fala antiga (mensagem do momento) nao valeu. A IA escreveu "Agradeco as informacoes e
estamos atentos e acompanhando", a formula de denuncia num repasse de apoiadora; ele aprovou a
minha sugestao ("Obrigado por compartilhar. Sem o agro o Brasil nao come mesmo! Um abraco!").
Hoje `repasse-ia.ehBoletimDeComentarista` e exportada e `cortesia.ehRepasse` e
`ehLegendaDeRepasse` a usam: o boletim assinado e repasse, e a pergunta dele nao conta. E
`ia.falhasDeFormulaDeDenuncia` pede UMA reescrita quando o rascunho diz "agradeco as informacoes"
ou "estamos atentos" e nao ha denuncia de alvo LOCAL dita por ela. Prova: grupo novo em
`diagnostico-minhas.test.mjs`; tirando a guarda do boletim caem 5 assercoes. Hamilton (so links,
engajado) recebeu a do momento sozinho, certo. **Nao conferido ao vivo.** Pendente: o push da
v3.335 e desta; o Rogerio Senna precisa ser reaberto e respondido por ele.

## 2026-11-23 - v3.335.0 - HISTORICO - corrigir apoiador e discurso pedem reescrita

Fecho da rodada de 21/11 em Minhas. **O Peco** recebeu a mensagem do momento (escolha dele), mas o
rascunho que a IA tinha escrito corrigia um apoiador ("sem transformar uma religiao inteira em
ameaca") — a regra 17 ja proibe, e o texto saiu assim mesmo. `falhasDeAcolhimento` agora pede a
reescrita quando o rascunho diz "sem transformar / generalizar / demonizar / rotular", e a frase de
discurso ("precisa ser debatido / discutido / conduzido com cuidado / equilibrio") passou a valer
alem de "tratado com seriedade". A rodada parou com a Bernadette Breton e o rascunho no campo
(o tempo de 10 min venceu, nada saiu). Prova: assercoes novas em `diagnostico-minhas.test.mjs`.
**Nao conferido ao vivo.** Pendente, nas maos dele: o Rogerio Senna precisa ser reaberto e
respondido; o contato de Sao Vendelino ficou em_atendimento.

## 2026-11-21 - v3.334.0 - HISTORICO - a rodada so escreve com a tela na conversa certa

Quarta rodada em Minhas no dia, na v3.333. **Defeito grave achado, sem dano:** a aba congelou 60s,
a tela ficou no contato de Sao Vendelino e a rodada escreveu o rascunho do **Peco Grazziotin** no
campo daquela conversa. Eu tinha posto, ali, o texto aprovado para Sao Vendelino e dei Enter: ele
foi para a pessoa certa (conferido no banco, "entregue"), e o Peco nao recebeu nada (continua
em_atendimento). Mas um Enter no rascunho mandaria o texto de um eleitor para outro.
`telaNaConversaDaRodada()` agora confere a tela contra `idQueARodadaAbriu` antes de escrever no
campo (rascunho e resposta pronta inserida), e discordando a rodada PULA. O contato de Sao
Vendelino ficou em_atendimento (o tempo de 10 min venceu antes do Enter). **Ajustes da rodada:**
a Isabel ("Boa tarde. Meu dep. Martin.") agora fecha sem mensagem (o fecho conhecia "martim" e
"deputado", nao "martin" nem "dep"); o Cleomar so agradeceu e abencoou, e a regra do temporal que
eu escrevi mandava a Defesa Civil sempre — agora o caminho so entra se ela pedir ajuda com clareza,
e quem agradece recebe solidariedade (o texto dele virou exemplo); o Andre ("JANJA NA ESPANHA,
GOSTARAM ??") recebeu "prefiro que... seja acompanhada de transparencia" e eu mandei o texto dele;
"prefiro que" e "acompanhada de transparencia" agora pedem reescrita. Conferido ao vivo: a Bernadette
Breton recebeu a mensagem do momento pela regra nova da fala antiga. Prova: 13 assercoes novas em
`diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.** Pendente: o Peco e o contato de Sao
Vendelino ficaram abertos; o Rogerio Senna ainda precisa ser reaberto e respondido por ele.

## 2026-11-21 - v3.333.0 - HISTORICO - a cobranca partida segura a fala antiga, e pergunta retorica nao vira licao

Terceira rodada em Minhas no dia, na v3.332 (3 enviados, 1 pulado, 5 concluidos sem enviar; parada
por mim). **Defeito MEU que chegou a um eleitor:** a regra nova da v3.332 mandou a mensagem do
momento ao Rogerio Senna e concluiu o atendimento dele — a excecao que ele escolheu (pergunta ou
pedido na fala antiga) olhava `perguntaPendente`, e a cobranca dele veio partida em mensagens
separadas ("E ai capitao", "Ate quando", "????"), que aquele sinal nao junta. **A historia dele
(perseguido, aluguel, Minha Casa Minha Vida) continua sem resposta e o atendimento esta concluido:
ele precisa reabrir para atender.** Hoje `fala-antiga.js` olha as proprias falas antigas JUNTAS:
interrogacao em qualquer uma (fora de link), cobranca ("ate quando", "e ai capitao") ou pedido de
ajuda seguram o caso com a IA e com ele. **A logos.veit** ("qual o QI de um cidadao que fala mal do
proprio pais?") recebeu "nao da para medir o QI... o mais importante e manter o respeito" — mandei o
texto dele ("Pois e, quem ama o Brasil fala dele com respeito e trabalha para ele melhorar! Um
abraco!"); a regra 13 ganhou a pergunta retorica de apoiadora e `falhasDeAcolhimento` reescreve a
licao. Conferido ao vivo: a Isabel, a Bernardete e outros com reacao de outro dia receberam a
mensagem do momento; a Iria ficou com o rascunho no campo quando parei (limpei, nada saiu). Prova:
6 assercoes novas em `diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.**

## 2026-11-21 - v3.332.0 - HISTORICO - o que ela mandou HOJE decide, e teoria nao vira nota oficial

Segunda rodada em Minhas no mesmo dia, na v3.331 (a aba recarregou no meio; nada saiu para a
Bernadette Breton). **A v3.331 melhorou o Cleomar e o Rogerio Senna ao vivo** (sem "Entendo", sem
lei, sem "revolta"; ele pulou os dois para atender). Tres causas novas, as tres corrigidas:
(1) **a Bernadette Flores** ("obrigada pelo carinho" em 17/11, so 🌹🙏 hoje) recebeu um rascunho de
cortesia em vez da mensagem do momento: `cortesiaParaRascunho` lia tudo desde a nossa ultima, e
agora le so o DIA da ultima fala dela — mandei a do momento pela tecla 1, como ele escolheu.
(2) **a Bernadette Breton** (historia do supermercado em 19/11, so repasses depois) foi a IA, que
respondeu a historia de dois dias atras: `preservarFalasPendentes` guarda de proposito a fala sem
resposta. Regra dele, escolhida hoje: **nossa ultima de outro dia + hoje so gesto, link ou repasse =
mensagem do momento**, exceto se a fala antiga tinha pergunta ou pedido (o Rogerio Senna, "Ate
quando ????", continua com a IA e com ele). Mora em `fala-antiga.js` (o sinal) e
`sugestao.momentoSobreFalaAntiga` (ajuste DEPOIS da decisao, nos dois motores; vale no quadro
salvo). Post repassado com hashtag e texto sem letra contam como repasse. (3) **a Iria** (granizo com
"arsenico", "colete amostras") recebeu "a preocupacao e legitima, mas... orgaos e laboratorios
competentes" + o formulario; ele pulou. `falhasDeAcolhimento` agora pede reescrita para "e legitima"
e "orgaos competentes", e a regra do boato cobre teoria sobre temporal. Prova: 22 assercoes em
`diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.** O push da v3.331 foi barrado; o desta
tambem pode ser.

## 2026-11-21 - v3.331.0 - HISTORICO - acolher nao e rotular nem discursar

Rodada em Minhas na v3.330 (3 enviados, 2 pulados, 5 concluidos sem enviar; parada por mim para
corrigir). **A v3.330 funcionou ao vivo:** o Claudio Stefanello e a Rosa, com reacao de ontem por
ultimo, receberam a mensagem do momento; o Rogerio Castilho e a Nara, com "Amem" depois da nossa de
hoje, foram concluidos sem nada. **Tres rascunhos ruins, todos de acolhimento:** a Vanda (temporal,
"capeta do Lula") recebeu *"Da muita revolta ver o nosso povo sofrendo"* e ele trocou pelo texto
*"Pois e, tempos dificeis aqui no Sul. Seguimos trabalhando para ajudar quem foi atingido! Um
abraco!"*; o Cleomar (mae tirada dos escombros, casa para reconstruir) recebeu *"Entendo... um
mandato nao pode doar... a lei eleitoral proibe"*; o Rogerio Senna (perseguido, aluguel, inscrito no
Minha Casa Minha Vida) recebeu *"Eu entendo a sua revolta... seguranca e moradia precisam ser
tratadas com seriedade"*. Os dois ultimos ele pulou para atender. Hoje `ia.falhasDeAcolhimento` pede
UMA reescrita quando o rascunho fala em "revolta", abre com "entendo"/"eu entendo" (mesmo depois da
saudacao, que escondia o `ABRE_REPETINDO`) ou fecha com "precisa ser tratado com seriedade"; e a
regra 11 ganhou, depois da excecao de saude, a linha de quem foi atingido por temporal (solidariedade
primeiro, depois Defesa Civil e assistencia social do municipio, sem abrir negando nem citar lei).
Prova: 10 assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.** Pendente, decisao
dele: o texto do Rogerio Senna e do Cleomar continuam sem resposta (ele vai atender).

## 2026-11-19 - v3.330.0 - HISTORICO - virou o dia, nada de ontem fecha a conversa

Relato dele: *"estou tendo conversas encerradas de ontem que a pessoa enviou link ou emoji por
ultimo, hoje e outro dia e era pra ser mensagem do momento"*. **Duas portas concluiam sem olhar o
dia:** (1) `cortesiaDeFechamento` media a janela (16h) so da nossa fala ate a reacao dela — o emoji
de ontem a tarde fechava a conversa na rodada desta manha, com o log dizendo "(o fluxo ia: tecla
5)"; (2) `encerrouAConversa` (vocabulario de despedida, o fecho e a conferencia paga da IA) virava
`ultimaEhDespedida` e a tecla 3, inclusive para link com emoji. Hoje os dois so valem quando a nossa
ultima fala e de HOJE (a previa tambem). Virou o dia, o fluxo decide, e `ultima-e-so-reacao` manda a
mensagem do momento. **Isto inverte a regra de 31/10** (fecho no dia seguinte), registrada no
CLAUDE.md. Conferido no painel: a mensagem do momento de hoje esta atualizada (quinta-feira), entao
nao era ela vencida. Testes de 31/10 e 17/11 passaram a dizer qual e o "agora" deles; o "Gratidao
de ontem" foi invertido. Prova: 4 assercoes em `diagnostico-minhas.test.mjs` + `previa-sem-ia`.
**Nao conferido ao vivo.** O commit da v3.329 ainda nao tinha subido para o GitHub (push barrado).

## 2026-11-18 - v3.329.0 - HISTORICO - fale com ela, nao sobre o texto dela

Setima rodada em Minhas na v3.328 (2 enviados, 1 pulado, 5 concluidos sem enviar; parada por mim
para corrigir). **A Lia** mandou reflexoes longas ("as escolas civico militares sao o ALICERCE...
desde que alicercadas na educacao espiritual") e o rascunho saiu *"A reflexao interior... pode
trazer mais serenidade. E uma mensagem de fe e de esperanca que merece ser acolhida com respeito"* —
parecer sobre o texto, sem ninguem falando com ela. Mandei o texto que ele aprovou (*"Que bonita
reflexao! Concordo que as Escolas Civico-Militares ganham muito com valores, disciplina e fe. Um
grande abraco!"*). Hoje ha regra no prompt (FALE COM ELA, NAO SOBRE O TEXTO DELA) e
`ia.falhasDeImpessoal` pede UMA reescrita quando o rascunho e parecer sobre "a mensagem/a reflexao"
sem nenhuma marca de conversa; resposta objetiva a pergunta continua valendo (os testes do tom
publico e da cortesia pegaram a primeira versao, larga demais). A Dino Cattani (repasse + palmas
recebeu a mensagem do momento) esta certa pela regra de 28/10. Prova: 6 assercoes em
`diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.** Pendente: a trava de autoria da Dirce.

## 2026-11-18 - v3.328.0 - HISTORICO - concluir marca o que ja foi tratado

O pendente do odone (v3.326): ele escolheu resolver sem enviar o texto espirita da manha; a tarde
ele mandou dois links, e a rodada releu o texto da manha como se fosse novo — a IA escreveu sobre
ele de novo. Concluir sem enviar nao mexia em `nossaUltimaAt`, e e por ela que todo detector corta
"o que chegou desde a nossa ultima". Hoje `concluirPeloPainel` grava uma marca local por conversa
(`conv:<id>` / `tratado-ate`, no `sentLog`) e as duas leituras da conversa usam
`nossaUltimaComConclusao`: concluida depois da nossa ultima fala, so o que chegou DEPOIS conta.
**`respondidoHoje` continua pela fala ENVIADA** (`nossaUltimaEnviadaAt`): concluir sem enviar nao
vira "ja respondemos hoje", entao a figura de outro dia continua recebendo a mensagem do momento.
Limite: a marca e desta maquina e so vale para conclusoes feitas pelo painel (o Resolver clicado a
mao na plataforma nao marca). Prova: 4 assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido
ao vivo.** Continua pendente: a trava de autoria da Dirce.

## 2026-11-18 - v3.327.0 - HISTORICO - "seguimos firmes" era bordao; opiniao nao e cortesia; xingar eleitor nao e deboche

Sexta rodada em Minhas na v3.326 (5 enviados, 1 pulado, 11 concluidos sem enviar). Conferido ao
vivo: a troca pela tecla 1 registra "voce trocou pela tecla 1" (Jaime). Ele, no meio da rodada:
*"nao adianta responder e nao arrumar pro caso de algo assim aparecer novamente"*. Os tres:
1. **A Maria Teresa** ("pessoas burras e analfabetas que votam no Lula... a luz vai aumentar")
   recebeu o rascunho *"E isso ai! Obrigado pelo apoio... Seguimos firmes!"* — **copiado do exemplo
   de deboche da regra 17, escrito por mim** (o ima pela setima vez). Ele mandou o dele: *"Pois e, a
   conta de luz pesa no bolso de todo mundo. Seguimos trabalhando para recuperar nosso estado! Um
   abraco"*. Hoje o exemplo nao tem mais "e isso ai" nem "seguimos firmes", e ha paragrafo proprio:
   insulto a ELEITOR nao e deboche do adversario (nao concordar, nao agradecer apoio nao declarado,
   responder ao ponto concreto).
2. **"Seguimos firmes" virou bordao** (*"quase toda mensagem agora tem esse seguimos firmes"*): a
   regra o proibe pelo nome e `ia.falhasDeBordao` pede UMA reescrita quando ele aparece.
3. **A Gabriela** ("Boa tarde Capitao, lamentavel... Por mais Escolas Civico Militares") recebeu
   *"Agradeco o carinho e a mensagem"*: o "Boa tarde" acendia a cortesia, cujo tom obriga a agradecer
   o carinho. Hoje `cortesiaParaRascunho` se cala com opiniao, comentario politico ou bandeira
   ("por mais", escolas civico-militares) e o caso vai ao rascunho comum. Mandei o texto que ele
   aprovou.
Prova: 8 assercoes em `diagnostico-minhas.test.mjs`; `ia.test.mjs` ajustado ao exemplo novo.
**Nao conferido ao vivo.**

## 2026-11-18 - v3.326.0 - HISTORICO - sugestao de lei vai ao formulario; "nao e cidade" nao se paga duas vezes

Quinta rodada em Minhas na v3.325 (1 enviado, 2 pulados, 9 concluidos sem enviar; parada por mim).
Conferido ao vivo: `encerrouDepoisDeHoje` concluiu a Vanda sem rascunho pago. Dois consertos:
1. **A Dirce** pediu que o Capitao crie uma lei como a de Gramado ("se fizerem um PL me informem");
   a IA tentou duas vezes e a trava de autoria descartou. Regra dele: *"temos o formulario para
   demandas"* — mandei o texto com o link, aprovado por ele, e concluí. O bloco DEMANDA agora cobre
   SUGESTAO de lei, projeto ou ideia (agradecer em uma frase, sem resumir o video nem prometer).
2. A conferencia de cidade pagava a cada rodada palavras comuns que sao municipios ("Feliz",
   "Saude", "Cerrito", "Carmo"). Hoje o `semcidade` fica em memoria por contato e palpite
   (`cidadesSemCidade`) e nao chama a IA de novo na mesma sessao do painel. Nao vira recusa gravada.
Observado e nao mexido: (a) o odone — concluir sem enviar nao zera a rajada, e na passada seguinte
o texto antigo voltou como novo; (b) a espera de 10 min do Jaime venceu enquanto eu perguntava, e
a tela ficou no Jaime com a rodada na Maria Teresa — parei a rodada; nada saiu para nenhum dos dois
(conferido no banco e na tela); (c) a trava de autoria pode estar barrando assunto que ela tambem
escreveu (a Dirce), sem como medir sem o rascunho descartado.
Prova: 4 assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.**

## 2026-11-18 - v3.325.0 - HISTORICO - o boato no jeito dele, e a IA nao paga para ler o vazio

Quarta rodada em Minhas na v3.324 (17 enviados, 2 pulados, 11 concluidos sem enviar; a fila
acabou). Dois consertos:
1. **O boato no jeito DELE.** O rascunho da regra nova (*"Esse boato circula bastante por ai.
   Seguimos firmes."*) ele nao gostou: *"podia ser — bom dia, pois e, esse boato circula bastante
   por ai mas nao tenho como confirmar nada, abraco"*. Mandei o texto dele para a Evani. A regra 17
   agora traz essa frase como modelo, e a trava do tom juridico deixa passar o "nao tenho como
   confirmar NADA" casual; "nao tenho como confirmar essa informacao", "nao tenho nada que confirme"
   e "nao tenho como afirmar" continuam barrados. **Corrige a minha leitura da v3.323/3.324**, em que
   eu tratei qualquer "nao tenho como confirmar" como nota.
2. **Seis conferencias de encerramento pagas diziam "nao ha mensagem da pessoa (conversa vazia)"**,
   e um rascunho pago saiu "nao ha o que responder": a IA le a conversa cortada pelo limite de horas
   (16h) e a rodada decide pela conversa inteira. Hoje `sobrouFalaDelaParaAIA` confere o que a IA
   vai ler: sem fala dela depois da nossa ultima, o encerramento nao e chamado e o rascunho devolve
   direto o desfecho de "nao ha o que responder" (mensagem do momento ou concluir), sem pagar.
Observado e nao mexido: o Gilberto voltou pela quarta vez (pulado de novo; ele fica na fila ate
alguem responder); a conferencia de cidade paga palavras comuns que sao municipios ("Feliz",
"Saude", "Carmo", "Cerrito") a cada passada.
Prova: 6 assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.**

## 2026-11-18 - v3.324.0 - HISTORICO - a regra do boato mandava dizer a frase barrada

Terceira rodada em Minhas na v3.323 (4 enviados, 3 pulados, 5 concluidos sem enviar). Conferido ao
vivo: o contato de emojis que ontem foi pulado pela lista atrasada recebeu a mensagem do momento
(o envio com o id da rodada funciona). A Evani voltou pela terceira vez com o rascunho robo
(*"Sobre ter visto o Lula, nao tenho uma experiencia pessoal para relatar"*). **A causa era o texto
da propria regra 17:** ela mandava dizer *"que voce nao tem nada que confirme"*, a frase que a
trava do tom juridico barra desde a v3.323, e mandava responder o *"voce ja viu ele?"*. Hoje a
regra da o exemplo leve (*"esse boato circula bastante por ai!"*) e diz que aquela pergunta NAO se
responde. Ele mandou pular a Evani e mudar a regra. O Gilberto foi pulado pela terceira vez.
Prova: 3 assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.**

## 2026-11-18 - v3.323.0 - HISTORICO - encerrou hoje, envio com o id da rodada, tom juridico reescreve

Segunda rodada de verdade em Minhas na v3.322 (27 enviados, 6 pulados, 19 concluidos sem enviar;
cada rascunho avaliado e perguntado a ele). Conferido ao vivo: o Taura recebeu a resposta pronta de
link e o Gilberto ficou com PORTO ALEGRE. Tres consertos:
1. **O odone:** mensagem do momento as 10:07, texto espirita copiado as 10:24, a conferencia de
   encerramento disse "encerrou" e mesmo assim saiu um rascunho pago (a caixa da tecla 6 por
   TAMANHO fica acima da despedida). Ele escolheu resolver sem enviar. Hoje
   `sugestao.encerrouDepoisDeHoje` troca essa tecla 6 por concluir quando ja respondemos hoje e ela
   encerrou, sem pergunta, desabafo, queixa ou pedido. Ajuste depois da decisao (tabela e quadro).
2. **A Claudete e um contato de emojis** foram pulados com "os dois sinais nao concordaram a tempo"
   ao mandar a mensagem do momento. `page-mob.sendText` agora aceita o `id` que a rodada abriu (como
   o Resolver desde 17/11): o texto sai pela API para a conversa do painel, entao a lista atrasada
   nao muda o destino. Mostrando outra conversa, recusa; sem id, continua exigindo os dois sinais.
3. **A Evani** recebeu de novo um rascunho de nota (*"nao tenho nada que confirme... nao tenho como
   afirmar experiencias pessoais"*). O tom juridico so avisava; hoje entra na conferencia que pede
   UMA reescrita (`ia.falhasTomJuridico`), e "nao tenho nada que confirme" entrou na lista.
Observado e nao mexido: a Edileusa e marcada "sem interesse" pelo fluxo a cada passada e a IA
recusa (pergunta sobre terceiros), pagando a conferencia toda vez.
Prova: 14 assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.**

## 2026-11-18 - v3.322.0 - HISTORICO - "o que e isso?" com link, e a tecla que troca o rascunho

Rodada de verdade em Minhas na v3.321 (18 enviados, 5 pulados, 2 concluidos sem enviar; ele
aprovou ou trocou cada rascunho). Tres defeitos:
1. **O Taura** mandou *"O que e isso Jesus Querido?.."* + um video do Facebook, e o rascunho disse
   que o video era *"um alerta sobre temporal"* (o assunto do NOSSO aviso de ontem) e colou o
   formulario. `linkComOpiniao` nao conhecia "o que e isso" (hoje conhece, e pergunta de conteudo
   depois continua indo para a IA), e a regra MIDIA E LINK nem entrava quando o link vira
   `[REPASSADO]` (`temMidiaOuLink` passou a contar `m.repassado`); a regra agora proibe supor que o
   link e sobre a nossa ultima fala. Pulado sem enviar.
2. **A Julita:** ele trocou o rascunho pela tecla 1 (mensagem do momento) e a rodada registrou
   *"IA escreveu e voce mandou"*, marcando `ia-rascunho` e tirando etiquetas e o pedido de dados do
   texto que NAO saiu. Hoje a troca pela tecla conclui com a linha certa e sem as marcas do rascunho;
   o mesmo vale na resposta pronta do modo "Eu mando". Conferido no banco: saiu a do momento.
3. Observado e **nao mexido**: video repassado com transcricao vai para a IA pela tecla 6
   (`ultima-pede-resposta-pessoal`: a fala do video conta como dela) — a Isabel e a Julita. E a
   Claudete foi pulada porque `sendText` exige os dois sinais e eles discordaram.
Prova: 8 assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.**

## 2026-11-18 - v3.321.0 - HISTORICO - legenda de foto nao troca a cidade; visita em curso sem formulario

Rodada de verdade em Minhas na v3.320. O Gilberto (cadastro em Porto Alegre) mandou a foto de uma
visita com a legenda "Santa Maria" e *"Estamos aqui no Gabinete pra fazer uma visita"*. **A extensao
gravou SANTA MARIA no cadastro dele** (medido no banco: `updated_at` 09:37, durante a rodada), e o
rascunho mandou *"Para solicitar a visita, preencha este formulario da agenda"* para uma visita que
ja estava acontecendo. **Causa da cidade:** `mob.conversa` poe a legenda da imagem em `incoming`, e o
parser a leu como mensagem que E a cidade (`informada: true`, que substitui o CRM); a conferencia da
IA via so o texto e aceitou. Hoje a legenda sai da primeira passada (`extract.semAsLegendas`), volta
rebaixada (`rebaixarParaPalpite(..., 'legenda de foto ou video')`: nao substitui nem grava sozinha), e
a conferencia da IA recebe a marca de legenda. **Causa do rascunho:** a regra do formulario da agenda
nao separava pedir visita de estar visitando; hoje separa. Pulei o Gilberto sem enviar e parei a
rodada. **Devolvido a pedido dele** (18/11, 09:52): cidade/city PORTO ALEGRE e as etiquetas de antes
(as duas grafias do COREDE Metropolitano, que a troca tinha tirado; saiu o "central" que ela pos),
conferido relendo o banco. As grafias do Metropolitano foram reconstruidas pelas que existem na base
e pelo comeco que a tela mostrava, nao por um registro do valor antigo. Prova: 8 assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido ao vivo.**

## 2026-11-17 - v3.320.0 - HISTORICO - nao repetir o que dissemos nos ultimos dias

Rodada de verdade, o Jandir (*"Boa tarde Capitao, ta tudo bem com voce, abencoe"*): o rascunho
*"Estou bem, gracas a Deus, na correria do mandato"* repetia a nossa resposta de dias antes (*"O
Capitao Martim esta bem, na correria do mandato"*). Ele: *"nao queremos repeticao, nao em curto
prazo ao menos"*. **Duas causas:** a conversa que a IA le e cortada pelo limite de horas do contexto
(16h na config dele), entao a resposta antiga nem chegava a ela; e a regra "como ele esta" mandava a
frase pronta "esta bem e na correria". Hoje o painel manda as NOSSAS falas dos ultimos 7 dias
(sessao atual e anterior ja carregada, ate 8) num bloco "O QUE JA DISSEMOS", a regra "como ele esta"
manda dizer de outro jeito se ja dissemos, e a revisao tira a frase quase identica a uma fala
recente (a regua de 80% da ultima). Prova: 5 assercoes em `diagnostico-minhas.test.mjs`; o `ia.js`
anterior derruba-as. **Nao conferido ao vivo.** A rodada da minha aba ficou parada no Jandir.

## 2026-11-17 - v3.319.0 - HISTORICO - o contato do orgao em frase natural

Na mesma rodada, o rascunho da Lia (conteudo certo: o BPC primeiro) colou a linha do catalogo de
orgaos inteira: *"INSS - Central 135 - aposentadoria, auxilio-doenca, BPC/LOAS, pericia, pensao,
beneficio do INSS: tel. 135"*. A ordem era "COPIE o contato exatamente como esta aqui", e o modelo
copiou a LINHA. Hoje o bloco (`gabinete.blocoDeOrgaos`) e a regra 20 colada no pedido mandam copiar
o NUMERO, o site e o horario exatos, em frase natural, nunca a linha nem a lista de assuntos. A trava
dos telefones (`telefoneForaDoDossie`) nao mudou. Prova: 2 assercoes em
`diagnostico-minhas.test.mjs`; `orgaos.test.mjs` ajustado para a nova ordem. Combinado com ele: na
rodada eu avalio cada rascunho e PERGUNTO antes de cada envio. **Nao conferido ao vivo.**

## 2026-11-17 - v3.318.0 - HISTORICO - boato do adversario sem aula e sem inventar o candidato

Rodada de verdade em Minhas na v3.317, primeiro contato a Evani: *"qual a tua opiniao sobre que o
Lula ja tenha morrido em 2022? Voce ja viu ele?"*. O rascunho veio com tom de nota (*"nao tenho
informacao confiavel que confirme"*), licao em apoiadora (*"importante conferir fontes oficiais e
veiculos confiaveis"*) e invencao sobre o candidato (*"eu nao tenho contato pessoal com ele para
dizer que o vi"*). Eu apresentei sem avaliar e ele corrigiu: *"avalie da proxima vez, estamos
refinando a extensao para que as respostas sejam boas"* (virou memoria). Hoje a regra 17 tem o
paragrafo do BOATO: leve e curto, nem confirma, nem da aula, nem tom de nota; e a IA nunca afirma o
que o candidato viu, onde esteve ou com quem tem contato ("o candidato", e nao o nome, porque o
prompt e dos dois perfis). Prova: 3 assercoes em `diagnostico-minhas.test.mjs`. **Nao conferido ao
vivo.** A rodada ficou parada na Evani, sem nada enviado.

## 2026-11-17 - v3.317.0 - HISTORICO - dois defeitos da rodada de verdade (Ivo e Jandir)

Rodei o automatizado na fila Minhas com a v3.316, a pedido dele (*"mande executar o automatizado"*).
A Lia saiu com o BPC primeiro, como ele queria, e ele mandou pular; nada enviado por mim. Dois
defeitos novos, os dois corrigidos:
- **O Ivo foi PULADO com "os dois sinais nao concordaram a tempo"** — causado pela v3.315: o
  Resolver passou a recusar `discordam` mesmo com o `id`, e a lista da plataforma atrasa 3 a 12s
  (a espera e de 4s). Com o `id` que a rodada abriu e o PAINEL mostrando essa conversa, a lista
  atrasada e atraso e nao conflito: passa. Sem `id` (clique a mao) e com o painel em OUTRA
  conversa, recusa como antes. Enviar continua exigindo os dois.
- **O Jandir ("Boa tarde Capitao, ta tudo bem com voce, abencoe, abraco") parou a rodada** com "a
  IA nao conseguiu rascunhar (maximo de 3 frases)". "Boa tarde!" contava como frase, e responder o
  "tudo bem?", retribuir a bencao, agradecer o carinho e mandar o abraco nao cabia; a reescrita
  falhava igual e o rascunho saia vazio. `tom-cortesia.contarFrases` ignora a saudacao e a
  exclamacao de ate duas palavras, e os tres tons (cortesia, publico, repasse) usam a mesma conta.
Prova: assercoes em `page-mob.test.mjs` e `diagnostico-minhas.test.mjs`; cada arquivo anterior
derruba as suas. 60 suites e os dois verificadores passam. **A rodada da aba que eu abri ficou
parada na caixa do Jandir** — nao respondi por ele.

## 2026-11-17 - v3.316.0 - HISTORICO - a preocupacao mais grave do bloco nao some

Primeiro contato da rodada depois da v3.315, a Lia (engajada): ela contou que o governo ameaca
cortar o BPC e depois escreveu dez mensagens sobre o apartamento. O rascunho da rodada falou so do
imovel; o que eu gerei pelo "Chamar a IA" tocou o BPC (com o INSS 135), e ele: *"a sua pegou uma
resposta mais aceitavel"*. **Causa:** o prompt manda o EIXO ser a mensagem mais recente que pede
algo ("se souber de alguem interessado..."), e a variacao entre chamadas decidia se o BPC entrava.
Hoje a linha do eixo diz que a preocupacao mais GRAVE do bloco (perder beneficio, renda, salario ou
moradia, doenca, fome, violencia, fraude) nunca fica de fora. **Desfeito no caminho, antes de
publicar:** eu tinha condicionado o contato do orgao a ela pedir orientacao e proibido comentar
assunto particular — os dois empurrariam para o rascunho que ele achou pior. Prova: 3 assercoes em
`diagnostico-minhas.test.mjs`; o `ia.js` anterior derruba 2. **Nao conferido ao vivo.**

## 2026-11-17 - v3.315.0 - HISTORICO - quatro defeitos achados usando a extensao na fila Minhas

Pedido dele: *"acesse o mobiliza pelo meu navegador, responda as pessoas e faca um diagnostico"* —
e depois *"a intencao era usar a extensao e chamar a IA dela"*. Feito pelo Chrome dele, na v3.314,
nove conversas de Minhas, a IA chamada em quatro; **nada enviado**: o modo dele e "a extensao manda
sozinha", e as respostas prontas sairiam sem conferencia. Os quatro, com causa e conserto:
- **O painel travava na troca de conversa.** Medido de 500 em 500ms: depois do clique o painel da
  direita troca na hora e a marca `ativa` da LINHA da fila fica no contato anterior por 3 a 12s;
  discordando, `conversaAberta` devolvia nada e o painel ficava em "Nenhum atendimento aberto". E o
  `load()` que estava no meio terminava por cima, com "Cannot read properties of null (reading
  'name')" — com Elma e Lia ficou preso por minutos. Hoje o gancho devolve o PAINEL com
  `por: 'discordam'` (serve para LER; enviar e mexer no atendimento continuam recusando, e a recusa
  leva a marca que faz a rodada PULAR), e cada `load()` tem um numero: o que ficou para tras para
  antes de por o contato dele, de gravar e de escrever erro.
- **Quem respondeu ao FORMULARIO recebia a mensagem do momento** (o Itamar: *"Ja fiz agendamento"*
  depois do link da agenda; o fluxo mandaria o alerta de tempestade). `cortesia.respostaAoFormulario`
  + `sugestao.decisaoDaRespostaAoFormulario`, ajuste depois da decisao nos tres lugares; quem so
  agradece continua no fecho. A IA da extensao, chamada a mao, escreveu certo.
- **A IA sem o que responder mandava REPETIR a mensagem do momento** (o Andre: uma corrente depois
  da nossa mensagem das 10:44). Na rodada, com a do momento ja saida hoje e sem pergunta, conclui sem
  enviar; fora dela a tela diz tecla 3 e nao 5.
- **O engajado ja respondido era concluido mesmo contando algo DELE** (a Lia, preocupada com o BPC).
  `cortesia.falaPessoalDela`: a ULTIMA fala, em primeira pessoa, curta, sem link, que nao seja
  agradecimento, apoio, voto ou fe; so a regra do engajado le, e troca o "conclui" pela IA (tecla 6),
  que ainda pode abster-se.
Prova: `diagnostico-minhas.test.mjs` (nova) e assercoes em `dom-mob`, `page-mob` e
`carregamento-paralelo`; cada arquivo voltado a versao anterior derruba as suas. 60 suites e os dois
verificadores passam. **Ficou sem conferencia:** os tres rascunhos da IA (Lia, Itamar, Iraci) estao
no campo da conversa, nao enviados.

## 2026-11-17 - v3.314.0 - HISTORICO - a cortesia nao passa por cima do "encerrou"

Pergunta dele, sobre a print da v3.313: *"esse nao e um problema da IA reconhecendo que precisa
responder?"*. **Era, e a causa nao estava na IA.** Medido: `rascunhoDeCortesia` (o ajuste que
manda a IA escrever um obrigado curto para cortesia elaborada) sobrescrevia qualquer decisao com
tecla 3 — inclusive a de `ultima-e-despedida`, que e o veredito de `encerrouAConversa`
(vocabulario, fecho gratuito OU a conferencia paga da IA). Entao a IA dizia "encerrou" e o
rascunho escrevia "obrigado pelo carinho" assim mesmo; ampliar o vocabulario (v3.312, v3.313) so
tapava os casos que a lista conhecia. Hoje `rascunhoDeCortesia` se cala com `ultimaEhDespedida`,
nos dois motores (a arvore chama a mesma funcao). A cortesia que a conferencia NAO julga encerrada
continua indo para o rascunho. Prova: 3 assercoes novas em `fechamento-cortesia.test.mjs`; o
`sugestao.js` anterior derruba 1. **Nao conferido ao vivo.**

## 2026-11-17 - v3.313.0 - HISTORICO - o dia da semana tambem e cortesia

Print dele no mesmo dia, depois da v3.312: *"Bom dia Deus no comando boa terca feira pra voce
tambem querido obrigada pelo carinho"* recebeu o rascunho "Eu que agradeco pelo carinho. Um grande
abraco!" — *"como eu havia falado"*. **Medido: a frase nao fechava.** O vocabulario do fecho so
conhecia sabado e domingo, e "boa" solta (sem dia/tarde/noite colado) sobrava como conteudo; com
isso a cortesia ia para o rascunho da IA. Hoje entram segunda a sexta (com ou sem "feira"), feriado,
"boa"/"bom" soltos e os adjetivos depois do dia ("sexta abencoada"). **As guardas nao mudaram** e
foram medidas com dia da semana: "Boa terca, quero o material", "na quinta tem reuniao?", "quinta
vou no posto de saude", "segunda fui no CRAS e nao me atenderam" e "boa ideia" continuam abertas.
Prova: 13 assercoes novas em `fechamento-cortesia.test.mjs`; o vocabulario da v3.312 derruba 7. 59
suites e `checar-modulos` passam. **Nao conferido ao vivo** — recarregar a extensao e F5.

## 2026-11-17 - v3.312.0 - HISTORICO - retribuir o bom dia e o carinho fecha, sem a IA

Relato dele: *"a IA quer sempre ter a ultima palavra e esta gastando creditos de graca; eu mando o
bom dia, a pessoa responde bom dia de volta e a IA responde obrigado pelo carinho"*. **Medido em 21
respostas ficticias ao nosso "bom dia": so 7 fechavam.** As outras 14 escapavam do fecho gratuito
(`cortesiaDeFechamento`) porque sobrava vocabulario de carinho que ele nao conhecia (carinho,
saudade, bencao, ilumine, "uma otima semana", "tenha um abencoado dia", querido, "tudo de bom",
sucesso, "sua semana", "toda sua equipe", "Bom diaaa"). Dai a pergunta "ela encerrou?" ia PAGA para
a IA, que nao tinha "retribuir" na lista do "sim", dizia "nao", e o rascunho de cortesia escrevia
"obrigado pelo carinho".
- **O vocabulario do fecho cresceu** e as 21 fecham. As guardas nao mudaram: pergunta, pedido,
  link, midia e texto acima de 160 caracteres continuam fora. Medido o lado caro: **19 frases com
  conteudo** (pedido, cadastro, doenca, queixa, ofensa, "sucesso nao tive no INSS") continuam sem
  fechar. A cortesia LONGA, com conteudo, segue no rascunho (a da v3.305).
- **O fecho gratuito vem antes da chamada paga** em `encerrouAConversa`: reconhecido, responde
  "encerrou" sem perguntar a IA.
- **O prompt do encerramento ganhou o "sim" de quem so retribui** o cumprimento, a bencao ou o
  carinho.
Prova: 41 assercoes novas em `fechamento-cortesia.test.mjs`; o vocabulario antigo derruba 14, o
painel antigo 2, o prompt antigo 1. 59 suites, `checar-modulos` e `checar-referencias` passam.
**Nao conferido ao vivo.**

## 2026-11-13 - v3.311.0 - HISTORICO - o log empurrava as teclas para fora da coluna

Relato dele: *"as opcoes de escrita sumiram ao botar o log"*. Causa: na v3.310 o log morava DENTRO
do controle, que e a primeira caixa da coluna, com quase a tela inteira de altura
(`100vh - 190px`); toda caixa que a rodada abre depois (as teclas da conferencia, a pergunta, a da
cidade) entra na coluna DEPOIS dele e ficava fora da vista. Hoje o log e filho DIRETO da coluna, a
coluna e flex, e o log tem `order: 99` com `flex: 1` e piso de 120px: as caixas de decidir vem
antes e nao encolhem, e o log ocupa so o que sobra, rolando dentro dele. Ao sair da rodada so as
caixas voltam a flutuar. Medido com o CSS real numa pagina de teste: controle 10-100, teclas
110-329 (entrando depois do log no DOM), log 339-466. Prova: 5 assercoes novas em
`parar-rodada.test.mjs`. **Nao conferido na tela dele.**

## 2026-11-12 - v3.310.0 - HISTORICO - o Andamento na coluna da rodada

Pedido dele: *"adicione o log do automatizado no painel que fica ao iniciar"*. Na rodada o painel
some e a coluna (`wf-coluna-rodada`) toma o lugar dele, entao o Andamento ficava escondido justo
enquanto a rodada anda. Hoje o controle da rodada traz as mesmas linhas, pela mesma funcao
(`linhaDoLog`), repintadas a cada `registrarNaRodada` e rolando para a mais nova. So aparece NA
COLUNA (a janelinha solta tem 150px). Prova: tirando a repintura, cai 1 assercao em
`parar-rodada.test.mjs`. **Nao conferido ao vivo.** O resto do estado e o da v3.309 abaixo.

## 2026-11-12 - v3.309.0 - HISTORICO - post encaminhado, e a fila que caia no primeiro "Failed to fetch"

**1. Post encaminhado nao e fala dela** (a Suely). Ela repassou o post de um senador — titulo em
negrito, a assinatura dele, o link do Instagram e "Faca parte do meu canal do WhatsApp", 1.952
caracteres — e a caixa mandou responder a mao: "escreveu 1952 caracteres". Medido com texto
ficticio no mesmo formato: o post acende `conversaPedeRespostaPessoal` (TAMANHO) e
`denunciaOuCorrente`, e cai na tecla 6. O curso de Black Friday encaminhado nao acendia nada.
- **Detector novo, `post-encaminhado.js`:** texto de 200+ caracteres com DUAS marcas de post, no
  minimo (assinatura de outra pessoa, chamada de canal, link de rede social, negrito de publicacao;
  a marca de encaminhada da plataforma conta por duas). Uma marca so nao basta: negrito e link
  aparecem em texto proprio. Pedido dela dirigido a nos ("preciso de ajuda", "voces podem") desfaz.
  Junto do post so passam link solto, video, figura e recado curto sem pergunta.
- **Politico -> rascunho da IA** (`sugestao.decisaoDoPostEncaminhado`, id `post-encaminhado`), com
  `TOM_POST_POLITICO`: uma ou duas frases na primeira pessoa do candidato com a indignacao ou o apoio
  que o tema pede, sem resumir, sem citar quem assinou nem o nome dela, sem pergunta, sem "equipe",
  sem beijo, sem cadastro, saudacao do horario (ou nenhuma, se ja falamos hoje) e "um grande
  abraco". `falhasTomPost` faz a reescrita que ja existe. No prompt, a linha da denuncia ("agradeca
  as informacoes... PARE") e a do "compartilhamento politico PROPRIO" saem nesse caso.
- **Comercial -> tecla 3**, conclui sem enviar (id `post-comercial`).
- **Vale no quadro salvo sem importar** (ajuste depois da decisao, como a cortesia), e nao passa por
  cima de: sem interesse, assessor, a conversa que termina em nos, engajado, o limite de horas, os
  pulos (2) e as respostas prontas de pedido. Texto longo escrito por ela com pedido continua tecla
  6; com pedido de dinheiro, continua a caixa do dinheiro (IA).

**2. "conversas -> Failed to fetch" encerrava a rodada dos Minhas na primeira falha.** A leitura da
fila e o fim do percurso em `openQueueSession`, e `mob.buscar` nao repetia nada nem dizia o motivo.
Hoje sao tres tentativas (0,8 s e 2 s de espera), com a SESSAO RELIDA a cada uma — o cliente
Supabase da propria aba renova o token, e e dali que a renovacao vem. **A extensao nao usa o
`refresh_token`:** ele e rotativo, e renovar daqui deslogaria a aba. Repete rede, tempo esgotado
(20 s), 401, 408, 429 e 5xx; 400, 403 e 404 nao repetem. Desistindo, o texto traz a rota (sem a
query, que leva o tenant e os filtros), o motivo em portugues e o que fazer ("Recarregue a aba do
Mobiliza (F5)", "se pedir, faca login de novo", "o computador esta sem internet"). A forma
`conversas -> Failed to fetch` continua na frente, porque e por ela que `ehErroDeRede` reconhece.
**O que NAO foi medido:** a causa real daquele `Failed to fetch` na maquina dele. Da proxima vez o
motivo aparece no Andamento.

**Prova:** suites novas `post-encaminhado.test.mjs` e `busca-mob.test.mjs`. Sem o ajuste do post
caem 6 assercoes; sem a repeticao da busca caem 4. 59 suites, `checar-modulos` e
`checar-referencias` passam. **Nao conferido ao vivo.**

**Em aberto (da v3.301):** as regras do fluxo ainda leem a fala transcrita de dentro do video
como fala dela.

## 2026-11-12 - v3.308.0 - HISTORICO - concluir fora da rodada, e a data de conclusao saiu

**1. Concluir pelo painel fora da rodada** (a Dirce, a Simone e o Gilmar).
- **"Classificado, mas undefined"**: o resolver da plataforma nova devolvia so `{ok, estado}`, o
  painel lia `reason`, e o corpo da funcao do banco era jogado fora. Hoje `resolverConversa`
  guarda a resposta e devolve `reason` em portugues (`api-mob.motivoDoResolver`: "a conversa
  continua sem atendente (aguardando atendente)", "ainda em atendimento", "nao consegui reler",
  com a recusa da plataforma junto quando ela der uma). O painel completa o motivo que faltar.
- **Sem a rodada o concluir ia SEM id**, e sem id a guarda exige os dois sinais da tela — a linha da
  fila, virtualizada, muitas vezes nao esta desenhada. Hoje vai o id da conversa que o painel
  CARREGOU (`state.session.id`, so na plataforma nova); a tela mostrando outra continua recusando.
- **"nao esta renderizada na lista" NAO era o concluir**: a conversa ja estava resolvida, e quem
  falhou foi ABRIR A SEGUINTE. A mensagem separa: "concluido (Resolvido, conferido no banco). Nao
  abri o proximo: ...". E a plataforma nova devolve `ok` (nao `changed`), entao o proximo aberto
  com sucesso era dito como falha.
- **"Aguardando atendente" depois da falha — medido na base, so leitura:** a conversa da Dirce
  manteve `assumido_em` 14:49 e o mesmo atendente; nada liberou e reassumiu. Foi a TELA
  desatualizada (assumir pela funcao do banco nao avisa o React — o caso da Marileide, 28/10), nao
  o concluir devolvendo para a fila. Nenhum caminho nosso chama `liberar_conversa`.
- **O que NAO foi medido:** por que o resolver daquele momento nao virou `resolvido`. A conversa
  aparece resolvida as 16:14:53 de 12/11 (a unica resolucao em 20 min), e nao deu para saber de
  qual aba saiu. Da proxima vez o motivo aparece na tela.

**2. A gravacao da "Data de conclusao do contato" saiu, a pedido dele** ("funcao antiga, nao e
mais usada"). Fora do `saveClassification`, da gravacao automatica, do cabecalho ("Primeiro
contato: vai gravar..."), dos campos essenciais da conferencia e o botao "Aprender data
(conclusao)". `fields.js` perdeu `deveGravarPrimeiroContato`, `primeiroContato`, `diaLocalDe` e
`COMPLETION_FIELD`, com os testes deles. Cidade, nome, etiquetas e a retirada do "sem retorno"
continuam iguais. **O que ja estava gravado no CRM nesse campo fica la, intocado.**

**Prova:** suite nova `concluir-pelo-painel.test.mjs`; com o resolver antigo ela quebra, sem o id
da conversa carregada cai 1, com o painel antigo caem 9. 57 suites, `checar-modulos` e
`checar-referencias` passam. **Nao conferido ao vivo.**

**Em aberto (da v3.301):** as regras do fluxo ainda leem a fala transcrita de dentro do video
como fala dela.

## 2026-11-12 - v3.307.0 - HISTORICO - despedida nao e cidade, anexo com texto vai para a IA, link com opiniao

Tres ajustes pedidos por ele, com casos reais de 11 e 12/11.

**1. "Abracao" virava Barracao (aproximada)** — o Tenente Fraga, de Imbe. Mesma familia do
"casada" -> Chapada: a mensagem curta e inteira aceita o aproximado. Causas medidas:
- a despedida estava a duas letras de um municipio e nao havia lista de palavras de fecho;
- "Pertenco ao Republicanos de Imbe" nao era lido ("de" sozinho nao e pista, de proposito);
- entre mensagens, a mais nova vencia mesmo sendo aproximada contra uma exata.

Conserto: despedida, saudacao e apoio (abraco/abracao/abs, beijo/bjs, amem, obrigado/a, grato/a,
gratidao, parabens, valeu, fe, sucesso) saem antes de casar, provado contra os 5.325 municipios
(RS + Brasil) — so "fe" (Santa Fe, Maria da Fe) e "sucesso" (Bom Sucesso) aparecem em nome de
cidade e levam guarda de contexto. "<partido> de X" e "diretorio de X" viram pista, so com
casamento EXATO ("PL" tambem e projeto de lei). Entre mensagens, o exato vence; o aproximado vira
reserva. De brinde: "Pertenco ao ..." deixou de virar nome no modo resposta ao formulario.

**2. Arquivo com texto proprio travava o rascunho** (tecla 6, "mandou um arquivo"). Hoje
`cortesiaParaRascunho` tem um ramo do ANEXO (`tom-anexo.js`): arquivo + texto que basta, sem
pedido nem pergunta, vira rascunho da IA, que responde ao texto e agradece o material sem dizer
que leu (conferido: "li sua apresentacao" e reescrito). Continua na tecla 6: so o arquivo, pedido
sobre ele ("veja o documento", "o que acha?"), audio sem transcricao junto, e as guardas da
cortesia (saude, denuncia, desabafo, queixa, hostilidade). Vale no quadro salvo, sem importar.

**3. Regra nova: UM link + texto que puxa a nossa opiniao** ("viu isso?", "o que acha?",
"absurdo", "olha o que fizeram", comentario politico). Sai a resposta pronta `link-compartilhado`
("{{saudacao}}! Obrigado por compartilhar, darei uma olhada. Um grande abraco!"), sem a IA; ja
tendo falado hoje (mensagem do momento ou qualquer resposta nossa), a forma sem saudacao.
Detector `cortesia.linkComOpiniao`, decisao `sugestao.respostaLinkComOpiniao`, aplicada na tabela
e na arvore DEPOIS da decisao — vale no quadro salvo, sem importar. Fora dela, com o desfecho de
hoje mantido (ha teste comparando): link sozinho, dois ou mais links, link com so saudacao ou
bencao, pergunta de conteudo ("isso e verdade?"), pedido, texto acima de 280 caracteres. Nao passa
por cima de sem interesse, assessor, ultima e nossa, engajado, limite de 48h, pulos e respostas de
pedido. As duas respostas chegam a lista gravada por migracao.

**Decisao minha, dita a ele:** a forma sem saudacao vale tambem quando ja respondemos hoje por
outro motivo (nao so a mensagem do momento) — dois "Bom dia!" no mesmo dia e o que denuncia a
maquina.

**Prova:** suite nova `despedida-anexo-link.test.mjs`. Desligando cada conserto caem 6 (cidade),
4 (anexo) e 13 (link) assercoes. 56 suites, `checar-modulos` e `checar-referencias` passam.
**Nao conferido ao vivo.**

**Em aberto (da v3.301):** as regras do fluxo ainda leem a fala transcrita de dentro do video
como fala dela.

## 2026-11-12 - v3.306.0 - HISTORICO - Fala própria antes de repasse no rascunho

Caso idolesia: o áudio de comentarista chegava como fala do contato e tomava o lugar da fala
própria pendente sobre transparência do voto. O painel agora preserva tipo e encaminhamento
até a chamada da IA. `repasse-ia.js` identifica encaminhados, vídeos, links puros, chamadas de
repasse e assinaturas reconhecíveis de comentarista; mera menção ao nome não basta.

O prompt marca FALA DELA / REPASSADO e omite o discurso do terceiro. Repasses não entram na
contagem de falas próprias sem resposta. O corte temporal preserva as próprias ainda pendentes
antes de um repasse recente, junto à última resposta nossa; não reabre assunto já respondido.
Compartilhamento político próprio pede posição em primeira pessoa, agradecimento caloroso e
abraço. Só repasse pede agradecimento curto. Voz passiva genérica, lista de temas e resumo de
assunto exclusivo do terceiro disparam a reescrita já existente; reincidência fica para revisão.

Verificação: 55 suítes passaram, incluindo o caso real, apenas repasse, fala já respondida,
áudio próprio, menção ao comentarista, corte temporal e worker simulado. Checagem de módulos
passou. Sem API ou navegador ao vivo. A identificação de autoria é heurística, não universal.
Versão 3.306.0 no manifest; recarregar a extensão para aplicar.
Pendência de fluxo da v3.301 mantida: esta mudança resolve atribuição no rascunho, não altera
todos os classificadores determinísticos de transcrições de vídeo.

## 2026-11-12 - v3.305.0 - HISTORICO - Cortesia elaborada gera rascunho sem pedir atendente

Caso Simone: além do tamanho, `falouAlgoProprio` e a pergunta social sobre os galos levavam à
tecla 6. `cortesiaParaRascunho` agora reconhece a cortesia antes desses critérios, preservando
perguntas/pedidos reais, saúde, desabafo, denúncia, queixa e mídia sem transcrição. A tabela e
a árvore (inclusive salva) encaminham o sinal ao ramo existente de geração automática da IA,
sem "Responda à mão" e sem formulário de cadastro no fecho. Configuração de IA e travas de envio
continuam valendo. Cumprimentos simples e cortesia de fechamento mantêm seus caminhos.

Mantidos os ajustes de tom das versões 3.303/3.304: reescrita de paráfrase, normalização de
lugares, bênção/agradecimento/abraço em até três frases e troca de beijo/bjs/beijão por abraço.

Verificação: 54 suítes passaram. Novo teste cobre tabela, árvore padrão e árvore de regras,
texto longo e transcrição longa, todos os negativos pedidos e decisão seguida de chamada ao
worker simulado com resposta aprovada. Não testado com API nem navegador ao vivo.
Versão 3.305.0 no manifest; recarregar a extensão para aplicar, sem reimportar o fluxo.
Pendência anterior mantida: atribuição da fala transcrita de vídeos ao contato (v3.301).

## 2026-11-12 - v3.304.0 - HISTORICO - Cortesia sem retomar temas incidentais

Caso: bênção carinhosa seguida de "Gratidão" gerava comentário sobre soluções climáticas e
despedida com beijo. `tom-cortesia.js` considera a rajada pendente inteira, reconhece a pergunta
social sobre madrugar com os galos e pede bênção, agradecimento pelo carinho e abraço em até
três frases, sem pergunta nem tema incidental. Perguntas, pedidos e relatos concretos preservam
o conteúdo; a cortesia não impõe o tratamento de tragédia quando menciona enchentes de passagem.

Checagem normaliza acentos e lugares (nosso estado / Rio Grande do Sul / RS / gaúcho), compara
expressões e rejeita retomada de tema. Reutiliza uma tentativa de reescrita; reincidência retorna
rascunho vazio para revisão. Beijo/bjs/beijão são trocados por "um grande abraço" na revisão geral.
A comparação com nossa mensagem anterior agora preserva a saudação de hoje quando a anterior
é de outro dia. As demais travas continuam em vigor.

Verificação: 53 suítes passaram, incluindo worker simulado do caso real, aliases de lugar,
troca de despedida, perguntas/pedidos reais e falha persistente. Checagem de módulos passou.
Não testado com API ao vivo. Detecção lexical, sem garantia de reconhecer toda paráfrase possível.
Versão no manifest: 3.304.0. Recarregar a extensão para aplicar.

Pendência anterior mantida: as regras do fluxo leem a fala transcrita de dentro do vídeo como
fala do contato (v3.301).

## 2026-11-12 - v3.303.0 - HISTORICO - Ajuste de tom em comentários públicos e tragédias

Rascunho: a rajada pendente sobre problemas públicos recebe instrução de acolher em primeira
pessoa, posicionar-se sem recontar o fato e agradecer, sem perguntas, em até três frases.
Perguntas explícitas e indiretas preservam resposta ao conteúdo. Mantidas as validações existentes.
O novo módulo `tom-publico.js` verifica termos específicos compartilhados, abertura proibida,
acolhimento, posicionamento, agradecimento e extensão. Falha gera uma reescrita pelo mesmo modelo;
persistindo, devolve texto vazio para revisão. Custos das duas chamadas são somados.

Verificação: 52 suítes passaram, incluindo integração com worker simulado do caso real,
reescrita persistente e perguntas reais; checagem de módulos passou. Não testado com API ao vivo.
A detecção é lexical e conservadora, não um classificador semântico universal de paráfrases.

## 2026-11-11 - v3.302.0 - HISTORICO - o link da agenda e o fecho, nao a mensagem

Print dele: ela escreveu que espera conversar com ele antes de ele assumir a secretaria, no
gabinete, e o rascunho saiu so com "Para solicitar uma visita ao Capitao Martim, preencha este
formulario da agenda:" e o link. Ele: "a resposta ficou seca".

**Causa:** a frase-modelo que eu pus na linha da AGENDA na v3.299 virou a mensagem inteira. E a
mesma classe do ima da v3.296: texto-modelo numa regra e copiado quando nada diz para quem e e
onde ele entra.

**Conserto (so prompt):** logo depois da frase-modelo, o bloco FORMULARIOS diz que ela e o FECHO.
Antes dela vem a resposta ao que ela disse, no tom dela, em uma ou duas frases calorosas (acolher
o pedido, agradecer o carinho ou os parabens, reconhecer o motivo). Continua proibido prometer que
ele vai receber, dar data ou dizer que ele vai ver o pedido.

**Prova:** com o texto da v3.301 cai 1 assercao em `formularios.test.mjs`. Todas as suites,
`checar-modulos` e `checar-referencias` passam. **Nao conferido ao vivo.**

**Em aberto (decisao dele, da v3.301):** as regras do fluxo ainda leem a fala transcrita de
dentro do video como fala dela.

## 2026-11-11 - v3.301.0 - HISTORICO - a fala de dentro do video nao e fala dela

Print dele: link do Instagram e um video repassado ("STF = DONOS DO BRASIL"), e o rascunho
respondeu "Eu entendo a sua indignacao. O mais preocupante e quando o absurdo deixa de causar
reacao...". Pergunta dele: "de onde saiu esse contexto? a IA abriu os links?".

Medido: a IA NAO abre link (nenhuma ferramenta vai na chamada). A plataforma transcreve a fala
de dentro dos VIDEOS, nao so dos audios — na base, desde 04/11: video 686 de 806 com
transcricao, audio 296 de 298, imagem 0 de 1.301. mob.mensagemDoBanco poe a transcricao no
texto com transcrito: true, e o painel marcava TODA transcricao como "(audio, transcrito
automaticamente)": a IA leu o discurso do video como a voz da eleitora.

Conserto (decisao dele: "Yes, fix it"): ia.rotuloDaTranscricao da a marca. Video vira "(VIDEO
que ela mandou — e o que se fala dentro do video... quase sempre material repassado, nao e fala
dela nem dirigido a nos; responda ao gesto de compartilhar e ao que ELA escreveu)". Audio fica
como estava, com o resumo da plataforma.

Prova: com o panel.js anterior cai 1 assercao; sem a funcao no ia.js a suite nem importa.
Todas as suites e os verificadores passando.

Fica de fora, dito a ele: os detectores do fluxo ainda leem a transcricao do video como texto
dela (pergunta pendente, conversa longa, palpite de cidade rebaixado). ehRepasse ja trata video
como repasse; mexer nos outros muda quanta gente vai para a tecla 6 e e decisao dele.

## 2026-11-11 - v3.300.0 - HISTORICO - convite de carinho se agradece, sem o formulario

Print dele: audio de uma apoiadora convidando o candidato a visitar a casa dela "se um dia
estiver por Venancio", e o rascunho respondeu "Que carinho bom receber. Para solicitar uma
visita, preencha este formulario da agenda: <link>". Ele: "ela fez o contrario, pediu uma visita
caso passe por perto; a resposta devia ser um agradecimento pelo convite".

Causa: a linha AGENDA do bloco FORMULARIOS dizia para que serve o link (visita, reuniao,
evento...) e, desde a v3.299, como chamar o pedido — e nao dizia onde ela PARA. Convite de
carinho, sem data, casa com "visita" e puxou o formulario. Regra sem escopo cumprida ate onde
nao devia ir (08/09), agora com uma frase minha da vespera ajudando.

Conserto (so o que a IA le):
- a linha AGENDA diz que o link e para quem quer MARCAR (data, evento, reuniao, ou pergunta como
  agendar), e que convite de carinho sem data se agradece, sem o link e sem prometer ir;
- exemplosDeEscopo ganhou o caso, ao lado do convite com data (que continua indo para a agenda):
  "Que convite carinhoso, muito obrigado! Fico muito feliz com o seu carinho. Um abraco!".

Prova: com o ia.js anterior caem 2 assercoes. Todas as suites e os verificadores passando.

Em aberto, esperando ele: a transcricao de VIDEO vai para a IA marcada como audio dela
(medido: 686 de 806 videos da semana tem transcricao) — o conserto proposto e marca-la como
conteudo do video, quase sempre repassado.

## 2026-11-11 - v3.300.0 - HISTORICO - acolhimento sem compromisso pessoal

Removido conte comigo dos exemplos de voz. Regra de saude nao manda mais investigar qualquer
mencao a doenca. Desabafo recebe acolhimento breve, sem perguntas clinicas nem promessa aberta
de cuidado, pagamento, acompanhamento ou solucao. Pedido explicito permite somente perguntas
necessarias para orientar o canal responsavel. Recarregar extensao e F5; conferir 3.300.0.

## 2026-11-11 - v3.299.0 - HISTORICO - o formulario da agenda pede VISITA, nao conversa

Print dele: o rascunho mandou "Para solicitar uma conversa com o Capitao Martim, preencha este
formulario de agenda: <link>". Ele: "solicitar uma conversa ficou estranho, seria solicitar uma
visita".

Causa: o bloco FORMULARIOS dizia para que serve o link da agenda (visita, reuniao, evento...) e nao
dizia como CHAMAR o pedido; o modelo escolheu "conversa", que soa como se fosse preciso formulario
para falar com a gente no proprio WhatsApp.

Conserto: a linha da AGENDA manda chamar o pedido de visita (ou reuniao/evento, se foi o que ela
disse), nunca de "conversa", com a frase dele como modelo: "Para solicitar uma visita, preencha
este formulario da agenda:" e o link.

Prova: com o ia.js anterior caem 2 assercoes. Todas as suites e os verificadores passando.

## 2026-11-11 - v3.298.0 - HISTORICO - a plataforma grava a cidade em maiusculas

Print dele: "Gravado: nada — PROBLEMA: Cidade: gravar: a plataforma aceitou e NAO gravou cidade —
releitura nao bate | Cidade: a API aceitou mas nao gravou", com ela tendo escrito "Sou de Porto
alegre. Rs".

Medido na base, so leitura e so a forma (nomes de cidade, nenhum dado de eleitor): as 40 cidades
gravadas mais recentes em base_dados estao TODAS em caixa alta com acento (PORTO ALEGRE, BAGE com
acento, SAO GABRIEL com til); codigo_ibge e ibge_code existem e estao nulos.

Causa raiz: a plataforma passou a normalizar a cidade para maiusculas ao gravar. Mandamos "Porto
Alegre", o banco devolve "PORTO ALEGRE", e as DUAS conferencias (a do PATCH em api-mob e a
releitura do painel, mesmoValor) comparavam letra a letra. A escrita funcionou; o alarme era falso.
Em 30/10 ele confirmou a cidade gravando: a normalizacao chegou depois.

Conserto: as duas conferencias ignoram a CAIXA e espaco sobrando (api-mob.mesmoTextoGravado e o
mesmoValor do painel). Acento continua contando, e qualquer outra diferenca continua sendo "nao
gravou". Sem loop de reescrita: conferirGrafia ja trata "PORTO ALEGRE" como grafia certa.

Provavel, nao confirmado: a cidade desta contato JA ESTA gravada (o banco aceitou). A tela so
dizia o contrario.

Prova: sem o conserto do painel cai 1 assercao; sem o do api-mob a suite nem importa. Todas as
suites, checar-modulos e checar-referencias passando.

## 2026-11-11 - v3.297.0 - HISTORICO - nome que e numero nao e nome, e fe nao dispensa o cadastro

Print dele: Nome no cadastro valendo o proprio telefone, cidade vazia, ela respondeu "Amem. A nos"
e "Sem Deus nao somos nada... sempre nos dara a vitoria", e o rascunho nao pediu nada. Ele: "o nome
e numeros e sem cidade, preciso do pedido para essa pessoa desses dados".

Medido no bloco que a IA le:
- "Ja temos no cadastro desta pessoa — Nome: 5551..." e, logo abaixo, a ordem de pedir "Nome ,
  Cidade": duas ordens opostas, e a IA ficou com a que dispensava. pedidoDeCadastroDoRascunho ja
  sabia que telefone nao e nome; a linha do "ja temos" nao;
- a EXCECAO do pedido listava "mandou so carinho (esperanca, fe e bencao contam como carinho...)",
  que eu alarguei na v3.295 — a mensagem dela e exatamente isso.

Conserto:
- nomeDoCadastroServe, uma conta so para o pedido e para a linha do "ja temos": telefone, "contato",
  "[NOVO]" nao contam como nome;
- carinho, fe, bencao, apoio e deboche SAIRAM da excecao: agradece-se no tom dela e fecha-se com o
  bloco. Ficam a despedida e quem disse que nao e do RS;
- a regra 17 (esperanca e deboche) deixou de proibir o cadastro: ele segue o bloco do contato.

Consequencia dita a ele: o caso da apoiadora da v3.295, com cadastro incompleto, passa a receber o
pedido no fim, depois da bencao. Com cadastro completo, nada muda.

Nao conferido: se este contato ja tinha recebido o formulario antes (jaPediramDados). Nesse caso o
painel nao pede no rascunho, e isso nao mudou.

Prova: com o ia.js anterior caem 5 assercoes. Todas as suites, checar-modulos e
checar-referencias passando.

## 2026-11-11 - v3.296.0 - HISTORICO - deboche do adversario pede o tom dela

Print dele, um dia depois da v3.295: dois reels do Instagram com legenda zombando da "extrema
canhota" ("talvez na proxima eleicao eles abram os zoinhos", com emojis de riso), e o rascunho
respondeu "Muito obrigado pelo carinho e por estar atento ao futuro do nosso pais. Seguimos firmes,
com esperanca e responsabilidade, pelo Rio Grande do Sul e pelo Brasil". Ele: "resposta nao ficou
condizente com o contexto".

Medido (as duas mensagens da print, com links ficticios):
- apoio, denuncia, desabafo, repasse, agradecimento, pergunta, sem interesse: todos nulos;
- so conversaPedeRespostaPessoal casou (2 mensagens, 348 caracteres) -> tecla 6 -> IA;
- o bloco do contato nao tinha linha nenhuma sobre o caso, e a IA puxou o modelo mais proximo:
  o texto da esperanca que eu pus na regra 17 na vespera ("carinho", "esperanca", "RS e Brasil").

Causa raiz: texto-modelo numa regra e ima, e o da v3.295 nao dizia onde parava. Proximidade
lexical pela sexta vez, e desta vez o texto puxado era um exemplo meu.

Conserto (so o que a IA le, sem detector novo — "canhota" e uma das mil formas):
- o modelo da esperanca agora diz que e SO para quem mandou esperanca, fe ou bencao, e nomeia as
  frases que soam a texto pronto fora dele;
- a regra 17 ganhou o deboche e a ironia contra o adversario: responder curto e bem-humorado,
  concordando com a ideia dela ("E isso ai! Obrigado por compartilhar. Quem sabe na proxima
  eleicao eles abram mesmo os olhos. Seguimos firmes!"), sem solenidade, sem repetir o xingamento,
  sem cadastro.

Prova: com o ia.js anterior caem 4 assercoes. Todas as suites, checar-modulos e
checar-referencias passando.

Nao medido ao vivo: o texto novo depende do modelo seguir a regra. Se ele escrever "carinho" de
novo num deboche, a proxima alavanca e uma linha colada no bloco do contato, que exige detector.

## 2026-11-11 - v3.295.0 - HISTORICO - esperanca e preocupacao com o pais sao apoio

Print dele: audio de uma apoiadora com fe num RS melhor, "sera que vai ter outra eleicao? O Lula
vai ser cassado?" no meio, e bencaos no fim. O rascunho respondeu "nao tenho confirmacao sobre uma
nova eleicao... o debate precisa ser conduzido com respeito a lei e a vontade dos eleitores" e
pediu a cidade. Ele reescreveu: agradecer o carinho, animar a fe, "seguiremos atentos e fazendo a
nossa parte", devolver a bencao, sem cadastro.

Medido:
- nenhum detector reconheceu o carinho (soAgradeceOuElogia, soExpressaApoio, desabafo: nulos); as
  perguntas abriram perguntaPendente e falouAlgoProprio, e o caso foi para a IA (tecla 6);
- o dossie foi puxado ("Lula", "Flavio"), entao entrou a linha colada da regra 14 ("falta o dado:
  diga em uma frase e responda o TEMA, o que precisa estar no debate") — foi ela que produziu o
  texto. Regra 14 cumprida fora do escopo;
- o rascunho saiu com zero avisos.

O que mudou (so prompt):
- regra 17 ganhou "preocupacao e esperanca com o rumo do pais tambem sao apoio", com o texto dele
  como modelo e as frases proibidas escritas;
- regra 14 e a linha colada dela dizem onde param: pergunta sobre o MANDATO, nunca especulacao de
  apoiador sobre o pais;
- a excecao do cadastro conta esperanca, fe e bencao como carinho mesmo com pergunta retorica.

A trava do tom juridico NAO foi alargada: o texto que ele aprovou em 22/09 diz "ainda nao tenho
confirmacao" sobre agenda, e barrar a forma pararia a rodada no texto dele.

Prova: com o ia.js anterior caem 5 assercoes. Nao conferido ao vivo.
Recarregar a extensao e F5 no CRM; conferir 3.295.0.

## 2026-11-11 - v3.294.0 - HISTORICO - "com revisao": para so no que a IA escreveu

Pedido dele: "adicione um box de marcar para a opcao com revisao no automatizado para parar para
revisao somente quando a IA escrever mensagem".

O que mudou:
- no box "Quem manda a mensagem" (aba Automatizado e Config), com "A extensao manda sozinha"
  marcado, aparece a caixa "Com revisao: parar so quando a IA escrever a mensagem"
  (`settings.revisarIA`);
- marcada, a resposta pronta continua saindo e concluindo sozinha; o rascunho da IA vai para o
  campo e a rodada espera o Enter dele (o mesmo caminho do "Eu mando": espera, grava, conclui);
- `autoSend` nao mudou de significado: a caixa e lida so no ramo do rascunho, por
  `revisaOQueAIaEscreve()`. Sem escolha gravada fica desmarcada, o comportamento de antes.

Prova: devolvendo a funcao a `!autoSend` cai 1 assercao em page-mob.test.mjs.
Nao conferido ao vivo. Recarregar a extensao e F5 no CRM; conferir 3.294.0.

## 2026-11-11 - v3.293.0 - HISTORICO - o link de curriculo tambem para quem pede emprego

Decisao dele, respondendo a pergunta da v3.288: "quem pede emprego tambem". Ate aqui o link de
curriculo so ia para quem dizia que queria MANDAR o curriculo; quem pedia vaga recebia so
"infelizmente nao estamos contratando".

O que mudou (so prompt, nenhum detector):
- regra 12: com o link no bloco FORMULARIOS, quem pede emprego ou vaga recebe "infelizmente nao
  estamos contratando, mas se quiser pode deixar seu curriculo por aqui:" e o link;
- o bloco do contato diz o mesmo, e que quem so pergunta o preco ("quanto paga?", engano de
  destinatario pela regra 9) nao recebe o link;
- continua proibido prometer vaga, analise, retorno ou prazo. Sem o link na Config, a regra 12
  vale inteira como antes.

Prova: com o ia.js anterior caem 4 assercoes em formularios.test.mjs.
Recarregar a extensao e F5 no CRM; conferir 3.293.0.

## 2026-11-10 - v3.292.0 - HISTORICO - previa sem IA e remocao ao abrir

Previa chamava encerrouAConversa, que consultava IA paga. Em simulacao usa apenas detector local.
Pedido do usuario: lista de remover tambem se aplica ao carregar contato, antes do automatico e
previa, com releitura de verificacao. Na rodada permanece no ponto original. Nenhuma mensagem enviada.
Recarregar extensao e F5 no CRM; conferir 3.292.0.

## 2026-11-10 - v3.291.0 - HISTORICO - remocao usa etiquetas do contato

Lista de remover agora resolve primeiro nas etiquetas do contato aberto. Catalogo amostrado
nao pode impedir remocao de etiqueta presente no proprio cadastro. Fallback preserva aliases.
API verifica tambem se alguma etiqueta removida permaneceu na resposta, nao apenas as mantidas.
Recarregar extensao e F5 no CRM; conferir 3.291.0. Sem alteracao em contato real nos testes.

## 2026-11-10 - v3.290.0 - HISTORICO - desabafo politico nao e emergencia, e o resumo do audio vai para a IA

Print dele: audio de 2min25 contra a distribuicao de celulares caros para politicos, com uma frase
no meio ("doi na alma... se enterrar de uma vez, nao comer mais e ver se morre para nao ver isso"),
e o rascunho respondeu como crise: SAMU 192, Bombeiros 193, CVV 188, "voce esta pensando em se
machucar?". Ele: "a IA da transcricao ja deu um contexto tambem e a IA errou ao escrever".

Medido:
- nenhuma regra nossa fala de CVV, SAMU ou crise: foi o modelo sozinho, agarrado a uma frase;
- todos os detectores (desabafo, denuncia, sem interesse, saude) deram nulo para o audio;
- a linha "IA: ..." embaixo da transcricao e a coluna `transcricao_resumo` de `whatsapp_mensagens`
  (medido na aba dele, so a forma: ~100 caracteres, em 39 de 40 audios, no formato
  "<resumo> • <sentimento> • <intencao>"). O select ja trazia a coluna; `mob.mensagemDoBanco` a
  jogava fora.

O que mudou:
- `mob.mensagemDoBanco` traz `resumoDaPlataforma` (so em audio transcrito), e a marca do audio no
  prompt passa a dizer `a plataforma resumiu: "..."` (`ia.resumoDoAudio`, cortado em 200);
- regra no prompt do rascunho: exagero de desespero dito no meio da revolta politica e jeito de
  dizer a indignacao, nao pedido de socorro — acolher a dor numa frase e responder a indignacao,
  sem SAMU, 192, 193, 188, CVV, emergencia ou "voce pensa em se machucar". A fronteira esta
  escrita: quando ela fala em tirar a propria vida como intencao DELA, desligada da politica,
  acolhe e diz uma vez que o CVV atende pelo 188.

O piso de proporcao do padrao no prompt (teste) baixou de 35% para 30%: estava em 35,2% e foi a
34,4% so com a regra nova; o corte continua pego pela assercao que exige o texto inteiro.

Provas: sem a proibicao no prompt cai 1 (ia.test); sem o resumo no banco cai 1 (mob.test). 49
suites, checar-modulos e checar-referencias limpos. Nao conferido na tela dele: o rascunho ja
escrito nao muda; pedir de novo.

## 2026-11-10 - v3.289.0 - HISTORICO (substituida pela 3.290.0) - a cidade cortada pela janela da pista

Print dele: "nao pegou a cidade". A resposta ao nosso pedido de cidade foi, na forma, "Sou
Sargento <nome>, trabalho em pelotao rodoviario de Palmeira das Missoes", e o painel ficou sem
cidade.

Medido: a pista "em" casava "pelotao" com Pelotas por aproximacao (distancia 2) e devolvia na
hora. A cidade de verdade estava 22 caracteres adiante, e a janela de 40 depois da pista a cortava
em "Palmeira das Missoe". O palpite aproximado nao grava sozinho e foi descartado; ela ficou sem
cidade nenhuma. O modo de resposta ao formulario nao salvava: o que sobra depois da cidade
("Sou Sargento ..., trabalho em pelotao rodoviario") nao e nome de gente, entao ele recusa.

O que mudou (`cities.matchCityComContexto`): casamento APROXIMADO depois de pista vira reserva.
Antes de usa-la, procura-se um casamento EXATO numa janela do dobro depois da mesma pista e nas
outras pistas; so nao havendo, a reserva volta. Exato continua exigindo pista antes ("de" sozinho
continua nao sendo pista), e o RS continua vencendo o de fora.

Medido depois: a frase da print da Palmeira das Missoes (exata); "moro em pelotas", "material
impresso em Pelotas" e "moro em Canoas mas trabalho em Esteio" saem como antes.

Ficou como estava: "trabalho em pelotao" sozinho ainda vira palpite aproximado de Pelotas - nao
grava sem o clique dele ou a conferencia da IA.

Prova (tests/parser.test.mjs): devolvendo o aproximado na hora, cai 1. Nao conferido na tela dele;
o contato da print precisa ser reaberto para o painel reler.

## 2026-11-10 - v3.288.0 - HISTORICO (substituida pela 3.289.0) - o formulario de CURRICULO

Pedido dele: "para casos de pessoas querendo mandar curriculo
https://capitaomartim.com.br/formulario/curriculo".

Mesmo caminho dos formularios de demanda e agenda (3.282): campo novo no cartao "Formularios" da
Config, por candidato (`linkCurriculo` em `perfis.CHAVES_DO_PERFIL`), variavel `{{link_curriculo}}`
(vazia bloqueia o envio com o motivo), bloco FORMULARIOS do prompt do contato e lista de permissao
do `linkForaDoCadastro`.

O que a IA faz: quem QUER MANDAR o curriculo (diz que quer mandar ou deixar, pergunta para onde,
ou ja mandou pela conversa) recebe o link, dito como o lugar por onde o curriculo entra. Isto e a
EXCECAO da regra 12, que proibia "mande seu curriculo"; a outra metade da 12 continua: nada de
dizer que estamos contratando, que ha vaga, que o curriculo vai ser analisado, que alguem entra em
contato, nem prazo. Quem so pede emprego, sem falar em curriculo, continua na regra 12 ("nao
estamos contratando") - interpretacao literal do pedido, perguntada a ele.

Migracao propria (`migrarLinkDoCurriculo`, marca `linkDoCurriculo`): a marca dos dois primeiros ja
esta gravada na maquina dele, entao uma linha nova la nunca rodaria. So preenche o que esta vazio.

Medido: os pedidos de curriculo ja chegam a IA (pedeEmprego ou falouAlgoProprio, caixa acao.ia).

Provas (tests/formularios.test.mjs): sem o bloco do curriculo caem 3; a migracao usando a marca
antiga, 2. Tirando `linkCurriculo` da lista do perfil o teste nem roda. Nao conferido na tela.

## 2026-11-10 - v3.287.0 - HISTORICO (substituida pela 3.288.0) - apoiadora contra o governo: nem desconversa, nem "sem interesse"

Print dele: dois audios de uma apoiadora indignada com o governo federal (celulares para
deputados, "governo do PT", show "sem licitacao", "a gente votou em voces, se nao fizerem nada nao
voto mais"), e o rascunho no campo: "Seguimos por aqui. Se precisar de alguma coisa, e so
escrever." - "a resposta nao ficou boa".

Medido (textos redigitados da print, so no rascunho):
- o primeiro audio dava `contraOAdversario: true`; o segundo dava `false` - e o ramo do prompt que
  saiu foi o de DENUNCIA JA AGRADECIDA, que manda escrever exatamente aquela frase neutra;
- o que derrubava o segundo era a palavra "licitacao": ela estava em `ALVO_LOCAL` e bastava
  sozinha para o desabafo virar denuncia local a desconversar;
- e pior: `semInteresse` devolvia "veio hostilizar" para o segundo audio. A menor janela que
  disparava era "eu tenho certeza que TU NAO E UM DELES... nao tem que ter medo do LADRAO": a regra
  so pedia um pronome e um xingamento na mesma mensagem, em qualquer lugar. Numa fala longa contra o
  PT os dois aparecem, apontando para lados opostos. O desfecho seria etiqueta permanente de sem
  interesse e conclusao em silencio, em quem votou em nos.

O que mudou:
- obra, verba, licitacao e convenio so contam como alvo LOCAL com uma marca de lugar daqui (aqui, a
  rua, o bairro, a cidade, o municipio); prefeitura, vereador, secretaria e o resto continuam
  valendo sozinhos;
- com o adversario na mensagem, o xingamento so e hostilidade a nos se estiver DITO sobre nos
  ("voces sao uns ladroes", "tu e sem vergonha", "voces, vagabundos"); um "nao" entre o pronome e o
  verbo desfaz ("tu nao e um deles"). Sem o adversario, nada muda;
- "janja" entrou na lista do adversario;
- a linha do prompt do desabafo contra o adversario ganhou a COBRANCA: quando ela cobra o mandato
  ("votei em voces", "se nao fizerem nada"), responder a cobranca dizendo que seguimos firmes do
  lado dela, sem prometer acao, prazo ou resultado.

Medido depois: os dois audios viram desabafo contra o adversario, nenhum vira sem interesse, e o
pedido leva a linha do desabafo, nao a do "ja agradecemos". Bateria de hostilidade com o
adversario junto: as cinco formas ditas sobre nos continuam pegas.

Provas (tests/cortesia.test.mjs): sem a guarda do insulto caem 4; objeto sem lugar contando como
local, 2; sem "janja", 2. 49 suites, checar-modulos e checar-referencias limpos.

Nao consertado, so registrado: "seus ladroes" (sem "voce"/"tu") nunca foi lido como hostil - e
anterior a isto. Nao conferido na tela dele.

## 2026-11-10 - v3.286.0 - HISTORICO (substituida pela 3.287.0) - o ■ fecha a pergunta aberta e o painel volta

Print dele com a 3.285: a caixa da tecla 6 aberta na coluna e o controle ainda dizendo "Andando..."
depois de ele apertar o ■ - "eu parei mas nao retornou ao painel".

Causa raiz (anterior a coluna, so ficou visivel agora): o ■ so marcava `state.auto.parar`, e a
rodada estava parada no `await` da pergunta. O laco le a bandeira em varios pontos, nenhum deles
DENTRO da espera por um clique: a rodada so terminava quando ele respondesse a caixa, e e o fim da
rodada que devolve o painel. O Esc sempre funcionou porque e a propria caixa que o escuta e se
fecha com 'parar'.

O que mudou: toda pergunta aberta se registra (`perguntasAbertas`) com o valor que para ela vale
"parei", e o clique no ■ fecha todas. As da rodada fecham com 'parar' - o mesmo valor do Esc, que
todos os chamadores ja tratam. A da cidade fecha CANCELADA: 'parar' cairia no ramo que RECUSA a
cidade e anota a recusa no armazenamento, e parar a rodada nao e dizer que a cidade esta errada;
cancelada, o palpite fica pendente e nao grava, como na troca de contato. As duas esperas longas
(Eu mando / voce conclui) ja liam a bandeira e nao mudaram.

Provas (tests/parar-rodada.test.mjs): sem o fechamento no clique cai 1; a cidade fechando com
'parar' cai 1; sem tirar a pergunta do registro ao fechar caem 4. 49 suites, checar-modulos e
checar-referencias limpos. Nao conferido na tela dele.

Pendente: ver na tela dele parar com uma pergunta aberta e o painel voltando; o resto das
pendencias da 3.285 continua.

## 2026-11-10 - v3.285.0 - HISTORICO (substituida pela 3.286.0) - os quadros da rodada tomam o LUGAR do painel

Print dele com a v3.284: o controle da rodada e o popup das teclas flutuando por cima da conversa -
"ficou solto, era pra substituir o painel pra nao ficar em cima da conversa".

Causa: a v3.284 escondia o painel E tirava o empurrao da pagina. As caixas da rodada moram numa
camada fixa por cima de tudo (desenho de 31/08, para sobreviverem ao painel escondido), entao com
a conversa voltando a ocupar a largura inteira elas ficaram em cima dela.

O que mudou: o empurrao FICA. Ao comecar a rodada o painel some e no lugar dele, mesma borda e
mesma largura, entra uma coluna com os quadros da rodada empilhados - o controle (parar /
continuar) em cima, as teclas embaixo. TODA caixa que a rodada abre vai para a coluna, inclusive
a pergunta da rodada e a da cidade: nada fica por cima da conversa. Ao terminar a rodada (parada,
fila no fim ou erro) a coluna sai e o painel volta; o controle parado, com o ▶, volta a flutuar,
porque ele precisa continuar alcancavel.

Detalhes:
- na coluna as caixas nao se arrastam (arrastar gravaria uma posicao de flutuar que ele nunca
  escolheu) e a posicao arrastada antiga e ignorada ali;
- o icone da extensao esconde a coluna como esconderia o painel;
- so com o painel ABERTO e so no modo encaixado: escondido pelo icone, as caixas flutuam como
  antes, porque nao ha lugar encaixado para ocupar;
- a mudanca da 3.284 no main.js (nao gravar a preferencia) saiu: a rodada nao mexe mais no
  empurrao, entao nao havia o que deixar de gravar.

Conferido com o CSS real numa pagina de teste (conversa ficticia, tema escuro): coluna de x 986 a
1366 numa janela de 1366, controle e teclas dentro dela e empilhados, mesmo com posicao arrastada
escrita nas caixas.

Provas (tests/parar-rodada.test.mjs): caixas fora da coluna derrubam 1; nao sair da coluna no fim,
2; a posicao arrastada vencendo a coluna, 1.

Pendencias: validacao ao vivo disto; a das teclas 2 e 3; a dos dois formularios no rascunho; e a
do titulo da conversa como fonte de cidade (v3.270.0).

Recarregar extensao e F5 no mobiliza.me; conferir 3.285.0 no cabecalho antes de comecar a rodada.

## 2026-11-10 - v3.284.0 - HISTORICO (substituida pela 3.285.0) - a rodada esconde o painel e o devolve ao parar

Pedido dele: "quando a automacao comeca a extensao se oculta e fica so o painel do automatizado
de respostas e de parar", e em seguida "substitua o painel atual da extensao pelo do automatizado
e ao parar retorna o painel normal".

O que mudou: ao comecar QUALQUER rodada o painel sai da tela e a pagina ganha a largura de volta
(o mesmo gesto do icone da extensao). Ficam o controle da rodada (parar / continuar) e o popup das
teclas - eles ja moravam fora do painel desde 31/08, entao o esconder nao os leva junto. Quando a
rodada termina - parada por ele, fila no fim ou erro - o painel volta, com o veredito e o
Andamento a vista.

Tres cuidados:
- NAO grava a preferencia "painel aberto": esconder para a rodada e estado da rodada. Gravado, um
  F5 no meio da rodada abriria o painel escondido para sempre. O clique no icone continua gravando.
- So devolve o que ele tinha: se o painel ja estava escondido antes da rodada, continua escondido
  no fim. Se ele o abrir pelo icone no meio da rodada, ele fica aberto.
- So no modo encaixado. Na janela separada o painel E a janela, e esconde-lo ali nao devolve
  espaco nenhum a conversa.

Provas (tests/parar-rodada.test.mjs): sem esconder no comeco cai 1 assercao; sem devolver no fim,
1; gravando a preferencia sempre, 1.

Ao PARAR pelo botao o painel volta, como ele pediu, e o controle com o ▶ de continuar fica na
tela junto dele. Continuando pelo ▶, a rodada nova esconde o painel de novo.

Pendencias: validacao ao vivo disto; a das teclas 2 e 3; a dos dois formularios no rascunho; e a
do titulo da conversa como fonte de cidade (v3.270.0).

Recarregar extensao e F5 no mobiliza.me; conferir 3.284.0 no cabecalho antes de comecar a rodada.

## 2026-11-09 - v3.283.0 - HISTORICO - relato pessoal sem repeticao

Relato de trajetoria sem pergunta recebe uma frase breve, sem repetir profissao, datas,
instituicoes ou etapas e sem elogios excessivos. Exemplo aprovado pelo usuario incorporado.
Preservadas as alteracoes concorrentes ate 3.282.0, inclusive limite de contexto ja integrado.
Recarregar extensao e F5 no CRM; conferir 3.283.0 e gerar novamente o rascunho.

## 2026-11-09 - v3.282.0 - HISTORICO - os dois formularios, no cadastro e na IA

Pedido dele: "iremos passar esse formulario para demandas
https://capitaomartim.com.br/formulario/demanda-cidada e para visitas
https://mobiliza.me/capitaomartim/formulario/agenda", e em seguida "adicione na extensao para que o
formulario possa ser mudado caso necessario e seja utilizado pela ia".

As duas paginas foram ABERTAS e lidas antes de qualquer linha de codigo, porque o texto que a IA
escreve nao pode descrever um formulario que ninguem viu:

| formulario | o que a pagina diz | o que ela pede |
|---|---|---|
| demanda | "Registre um pedido ou problema da sua comunidade. O gabinete recebe com protocolo e da retorno." | nome, WhatsApp, em nome de quem fala, assunto (infraestrutura, saude, educacao, seguranca, transporte, saneamento, Defesa Civil...), ENDERECO do problema, o que esta acontecendo, o que quer que o deputado faca, prazo, e SE JA PROCUROU ALGUM ORGAO |
| agenda | "Preencha o formulario para solicitar uma visita, reuniao, evento ou entrevista." | tipo de agenda (visita, reuniao, evento publico, entrevista, live, carreata), cidade e UF, data e horario sugeridos, local, descricao |

Os dois encaixam em regras que o prompt JA tinha, e e por isso que nenhuma regra nova foi
inventada: a 20 (reclamacao de servico publico - "Meu papel e cobrar providencias", que agora tem
um canal com protocolo) e a 21 (assunto nosso - que ate hoje prometia "vou passar para o
responsavel pela agenda" e passa a mandar o link).

O que entrou:

- dois campos na aba Config, cartao "Formularios", POR CANDIDATO. O endereco carrega o dominio
  dele (capitaomartim.com.br, mobiliza.me/capitaomartim), entao compartilhado ele mandaria o
  eleitor registrar a demanda no gabinete do outro;
- as variaveis {{link_demanda}} e {{link_agenda}}, para ele por o link nas respostas prontas sem
  colar o endereco no texto - a licao do link do grupo (07/09): colado, trocar o endereco seria
  reescrever resposta por resposta;
- o bloco FORMULARIOS no prompt do CONTATO (nunca no sistema, que leva cache e e igual para todos),
  com o endereco LITERAL e a ordem de copiar;
- a trava linkForaDoCadastro: endereco que nao esta nos campos da Config, no bloco ORGAOS, na
  conversa, no dossie, nas regras nem nas respostas prontas BARRA o envio automatico.

CAMPO VAZIO E O DESLIGAMENTO, e isso e deliberado: sem link nao ha bloco no prompt (a IA nao fica
sabendo de um formulario que nao existe) e a variavel bloqueia o envio. E o que faz o candidato
novo nao mandar o formulario do Martim.

Medido, com a lista de permissao ligada:

| rascunho | desfecho |
|---|---|
| o endereco do cadastro, com ponto final, em maiuscula ou com www | SAI |
| /formulario/demanda no lugar de /formulario/demanda-cidada | BARRA |
| capitaomartim.com no lugar de capitaomartim.com.br | BARRA |
| o site do orgao que ESTA no bloco ORGAOS | SAI |
| o site do orgao escrito de memoria | BARRA (e e a regra 20 sendo cumprida) |
| "ja registrei sua demanda com protocolo" | BARRA (afirmouAcao, que ja existia) |

Link redigitado e o numero de urna de novo (09/09): um caractere trocado manda o eleitor para uma
pagina que nao existe achando que registrou a demanda dele.

Prova de regressao, reintroduzindo cada defeito: sem a trava do link caem 3 assercoes; sem o bloco
no prompt, 8; com a migracao passando por cima do link que ele trocou, 1; com o motivo generico na
variavel, 1; e tirando as duas chaves de perfis.CHAVES_DO_PERFIL o teste NEM RODA - exigirChaveConhecida
estoura, que e a lista de permissao de 25/09 fazendo o trabalho dela.

O que NAO entrou, e e decisao dele: nenhuma resposta pronta nova e nenhuma caixa no quadro. O
pedido foi "seja utilizado pela ia", entao quem manda o link e o rascunho. Querendo uma tecla para
mandar o formulario sem a IA, e uma resposta pronta com a variavel dentro.

Duas observacoes sobre as paginas, que sao dele e nao foram tocadas: a de demanda diz "o gabinete
recebe" (o vocabulario daqui e equipe/assessoria desde 07/09) e a de agenda fala em "equipe da
campanha", que acabou em 04/10.

Pendencias: validacao ao vivo dos dois formularios no rascunho; a da tecla 2 e da tecla 3 segue
aberta; e a do titulo da conversa como fonte de cidade (v3.270.0).

Recarregar extensao e F5 no CRM; conferir 3.282.0. Os links ja entram preenchidos pela migracao -
confira no cartao "Formularios" da aba Config.

## 2026-11-09 - v3.281.0 - ESTADO DE AGORA - a tecla 3 nao resolvia por falta de UMA testemunha

Print dele com a tecla 3: "a tecla 3 nao resolveu: Resolver: sei qual conversa esta aberta por UM
sinal so (so-um-sinal) — recuso, porque errar aqui mexe no atendimento de outra pessoa", com a
conversa certa na tela e o rascunho no campo.

Medido no codigo, e a premissa da guarda estava invertida. Quem le a conversa aberta devolve:

| o que ha na tela                        | resposta      |
|-----------------------------------------|---------------|
| os dois sinais, com ids DIFERENTES      | nada          |
| os dois sinais, com o mesmo id          | os-dois       |
| so o painel da direita, ou so a linha   | so-um-sinal   |

Ou seja: DISCORDAR nunca produz "so-um-sinal" — produz nada, e ai quem recusa e o "Nenhuma
conversa aberta". "so-um-sinal" significa que uma das duas testemunhas nao esta desenhada, e a que
falta e quase sempre a da FILA: a lista e virtualizada e, com a conversa aberta, a linha pode nem
existir no DOM.

No modo "Eu mando" isso virava recusa garantida: ali o unico ato que exige os dois sinais e a
CONCLUSAO (o texto vai ao campo por um caminho que nao exige nada, e quem envia e voce), entao a
espera inteira terminava em pulado por falta de uma linha de fila.

O que mudou: havendo o id que a rodada abriu, um sinal que BATE com ele passa a bastar. Nao e
palpite sobre qual conversa esta na tela: e confirmacao de que a tela mostra a que a rodada abriu,
e a comparacao do id ja acontecia uma linha acima. E a mesma releitura que o id trouxe em 28/10
para o "Nenhuma conversa aberta".

O que NAO mudou, e e o que protege de verdade: a tela mostrando OUTRA conversa recusa, e os dois
sinais discordando recusam. Sem id — o clique a mao — a exigencia dos dois continua inteira. Hoje
so o Resolver carrega id; Assumir e Reabrir seguem exigindo os dois.

Isto alcanca tambem a conclusao da propria rodada, que falhava pelo mesmo motivo (a familia do
relato de 09/11 em Minhas).

Nao foi medido QUAL dos dois sinais faltava na sua tela. O conserto nao depende disso: ele vale
para a ausencia de qualquer um dos dois. A espera de 4s nao mudou, entao o tempo por contato
continua o mesmo (antes ela esperava 4s e recusava).

Pendencias: validacao ao vivo da tecla 3 e da tecla 2 na sua tela; e segue aberta a do titulo da
conversa como fonte de cidade (v3.270.0).

Recarregar extensao e F5 no CRM; conferir 3.281.0. Sem chamada paga ou envio real na validacao.

## 2026-11-09 - v3.280.0 - ESTADO DE AGORA - a tecla 2 pula e a 3 resolve

Pedido dele: "adicione a opcao de pular no numero 2" e "na opcao 3 bote para resolver e ir pro
proximo". As duas eram tecla de TEXTO livre e estavam VAZIAS na tela dele, entao a espera do modo
"Eu mando" so sabia enviar: para largar um contato sem resposta sobrava o Parar, que encerra a
rodada inteira.

O que mudou no popup:

| tecla | antes            | agora                                              |
|-------|------------------|----------------------------------------------------|
| 1     | mensagem do momento | igual                                            |
| 2     | texto livre (vazio) | PULA: nao envia, nao conclui, nao grava nada     |
| 3     | texto livre (vazio) | RESOLVE sem enviar, grava a classificacao, segue |
| 4, 5… | nao existiam     | as teclas de texto que ele guardar                  |

As teclas de texto dele NAO foram apagadas: a lista gravada (`atalhosDaConferencia`) e a mesma, so
entra depois das duas acoes. Na tela dele ela esta vazia, entao nada mudou de lugar.

Pular nao grava nada, que e a decisao dele de 31/08 ("ao pular tem gravado dados no CRM, o que faz
eu perder tempo"). Resolver grava como toda conclusao deste projeto (cidade, etiquetas marcadas e a
data) antes de fechar: resolver sem gravar tiraria o contato da fila sem nada do que o painel
acabou de classificar. Gravacao que falha NAO resolve, e o atendimento fica aberto com o motivo na
barra. Se a plataforma pedir um motivo de conclusao, a rodada para, como nos outros caminhos que
concluem.

As teclas 2 e 3 so valem com o foco FORA de campo de texto, e a barra diz isso. O popup deixa o
numero valer dentro do campo de MENSAGEM de proposito (a tecla 1, com o rascunho nele); com as duas
vazias isso era inofensivo, e com acao atras delas nao e: "22" e o numero do candidato e a colinha
e "10122" — cada digito corrigido no rascunho pularia ou resolveria o atendimento. Os BOTOES do
popup continuam valendo sempre.

No log da rodada o desfecho e o que de fato aconteceu: "pulado" na tecla 2 e "concluido" na tecla
3, com o motivo escrito ("voce apertou 2 — pulei este contato sem enviar nem gravar nada").

Valido nos dois caminhos da espera: a resposta pronta e o rascunho da IA.

Pendencias: validacao ao vivo das duas teclas na tela dele (nada foi executado em producao nesta
sessao); e segue aberta a do titulo da conversa como fonte de cidade (v3.270.0).

Recarregar extensao e F5 no CRM; conferir 3.280.0. Sem chamada paga ou envio real na validacao.

## 2026-11-09 - v3.279.0 - MINHAS - Resolver vazio nao encerra a rodada

A rodada de Minhas parava no Resolver com "Nenhuma conversa aberta na tela" mesmo com a
conversa visivel e o resto da lista aberto. O primeiro quadro sem leitura virava erro, e erro
para a fila. Agora o Resolver espera a conversa que a rodada ja abriu. Se a tela mostrar outra
pessoa, a rodada para. Se nao confirmar ninguem, esse contato e pulado e continua na lista.
Um no do React que estoura, ou o mesmo id em dois botoes, nao apaga mais a leitura da tela.
Recarregar extensao e F5 no CRM; conferir 3.279.0. Sem chamada paga ou envio real na validacao.

## 2026-11-09 - v3.278.0 - ESTADO DE AGORA - limite de contexto chega a IA

O prazo antes decidia somente o fluxo por inatividade; a IA lia o historico inteiro.
Agora o mesmo prazo corta a conversa do encerramento, do rascunho, do historico anterior
e do texto que escolhe dossie e orgaos. 0 desliga. Datas ausentes ficam, porque nao
provam antiguidade. A conferencia de cidade nao entra neste corte. Cadastro nao e apagado.
Recarregar extensao e F5 no CRM; conferir 3.278.0. Sem chamada paga ou envio real na validacao.

## 2026-11-09 - v3.277.0 - HISTORICO - status 24h no controle flutuante

Caixa Rodada mostra nome do contato e tempo restante em horas/minutos, PRAZO VENCIDO ou prazo
desconhecido. Atualiza localmente, inclusive parada; remove timer quando a caixa fecha.
Cabecalho tambem mostra status dentro da janela, nao apenas aviso apos vencer.
Recarregar extensao e F5 no CRM; conferir 3.277.0. Nenhuma mensagem enviada.

## 2026-11-09 - v3.276.0 - HISTORICO - atendimento assumido com status antigo

A tela ja tinha campo de mensagem, mas estadoDaConversa mantinha isPending pelo status aberto
do objeto da conversa. Agora a evidencia positiva do composer tambem prevalece no isPending.
Sem campo confirmado, preserva a leitura de status. Identidade por dois sinais permanece obrigatoria.
A mudanca de velocidade nao alterou esse trecho. Teste reproduz status aberto com composer visivel.
Recarregar extensao e F5 no CRM; conferir 3.276.0. Sem envio ou rodada real nesta validacao.

## 2026-11-09 - v3.275.0 - HISTORICO - finalidade nos pedidos salvos

A correcao anterior cobria o rascunho IA, mas boas-vindas e sua variante ainda tinham a frase
antiga na fabrica e no storage. Atualizados os padroes e adicionada migracao independente,
que substitui apenas a frase antiga conhecida em textos/variantes, preservando personalizacoes.
A normalizacao das boas-vindas tambem corrige a frase na insercao. Recarregar extensao e F5;
conferir 3.275.0. Texto ja presente no composer precisa ser gerado novamente.
Reclamacoes: a pergunta sobre registro agora exige tambem nome e canal oficial verificados
na mesma resposta; sem prestadora confirmada, perguntar qual consta na conta, sem adivinhar.

## 2026-11-09 - v3.274.0 - HISTORICO - reclamacao de servico e cobranca

Pedido do usuario: antes de encaminhar reclamacao de servico publico, perguntar se ja foi
registrada no canal responsavel. Se ja informado, nao repetir. Sem atendimento apos registro,
explicar o papel de cobrar providencias e pedir protocolo/retorno apenas se ausentes.
Regra 20 e lembrete junto ao catalogo de orgaos atualizados para nao se contradizerem.
Sem promessa de solucao, prazo ou cobranca ja feita. Desabafos e emergencias preservados.
Recarregar extensao e F5 no CRM; conferir 3.274.0. Nenhuma mensagem enviada.

## 2026-11-09 - v3.273.0 - HISTORICO - alerta de prazo de resposta

Alerta fixo no cabecalho de todas as abas ao completar 24h desde a ultima mensagem recebida.
Usa entrantes antes dos filtros de texto (audio e imagem tambem contam), nao nossa resposta.
Atualiza localmente a cada 30 segundos, sem consultas adicionais. Sem data, avisa que nao pode
confirmar. Nova mensagem lida renova o prazo. Nao muda bloqueios nem envia mensagens.
A explicacao distingue a regra da API oficial do provedor nao oficial presumido pelo codigo antigo.
Fonte: https://business.whatsapp.com/policy (consultada em 09/11/2026).
Recarregar extensao e F5 no CRM; conferir 3.273.0.

## 2026-11-09 - v3.272.0 - HISTORICO - leitura do contato em paralelo

A leitura das mensagens agora comeca junto com cadastro e campos, antes de etiquetas e memoria.
A sessao e o numero do canal tambem sao consultados em paralelo; falha na ponte continua sem
impedir o carregamento. Nenhuma alteracao nas pausas de envio ou nas verificacoes do campo.

A insercao no composer ja usa uma operacao para o texto inteiro, seguida da verificacao de
persistencia apos o redesenho. O tempo da geracao pela IA continua separado e nao foi alterado.
Ganho depende da latencia das consultas; nao houve medicao ao vivo nem envio de mensagens.

Validacao: teste de concorrencia com cadastro pendente, preservacao dos resultados e falhas
sincronas/assincronas da ponte. Para usar: recarregar a extensao e dar F5 no CRM; conferir 3.272.0.

## 2026-11-05 - v3.271.0 - HISTORICO - desejar sucesso tambem e carinho

> **Esta e a entrada de passagem de contexto.** Se a versao do `manifest.json` for maior que
> **3.271.0**, ela envelheceu: confira antes de confiar e **reescreva-a**, nao acrescente uma
> segunda.

### O QUE VOCE PRECISA FAZER

1. `chrome://extensions` -> **recarregar** a extensao
2. **F5** na aba do mobiliza.me
3. Confira **3.271.0** na linha pequena do topo do painel
4. Abra uma conversa de felicitacao pelo cargo novo: a previsao nao pode mais dizer que a IA nao
   achou o que responder

### A SUA PERGUNTA: POR QUE A IA NAO ACHOU ALGO NUMA MENSAGEM DE AGRADECER

**Porque nao era um agradecimento**, e eu medi antes de consertar:

```
soAgradeceOuElogia ... null   <- NULL ate cortando o texto em 200 caracteres
soExpressaApoio ...... null       nenhuma das cinco formas de agradecer casa
desabafoPessoal ...... null
semInteresse ......... null
falouAlgoProprio ..... casou  <- o unico, e e ele que leva a tecla 6
```

A mensagem **nunca diz "obrigado" nem "parabens"**. Ela diz *"tenho plena confianca"*, *"sucesso
nessa nova missao"*, *"um forte abraco"* — **voto de bem**, e o projeto inteiro nao tinha nada
para essa classe. **Ela ficou comum agora:** o anuncio da Defesa Civil (29/10) passou a trazer
felicitacao pelo cargo todos os dias.

**E a IA cumpriu a regra ao pe da letra.** A regra 16 diz *"quando a fala dela nao pede nada E nao
da para saber a que se refere"* — e **felicitacao cumpre a primeira metade sempre**. Nada dizia
que carinho tem resposta.

### O QUE MUDOU

| o caso | antes | agora |
|---|---|---|
| felicitacao pelo cargo | a IA se abstem, vai para a sua mao | carinho: a IA escreve um obrigado curto |
| desejar sucesso, torcer, "bem merecido" | nao contava | conta |
| o corte de 200 caracteres | descartava toda felicitacao | **saiu** — felicitacao e longa |
| *"nao tive sucesso no INSS"* | — | continua fora: e exito, nao voto |

**O teto de 200 era a guarda errada.** O que ele protegia de verdade era o desabafo que abre
agradecendo (a Cris, 02/09), e isso tem detector proprio. No lugar entraram tres guardas que
dizem o que o tamanho so insinuava: desabafo, denuncia/corrente e hostilidade.

**E o detector de APOIO nao foi alargado**, de proposito: la o desfecho e agradecer o apoio **e
concluir**, e a sua medicao de 06/09 (15 falsos em 19) continua valendo. Aqui o sinal **nunca
envia e nunca conclui** — ele so impede a mensagem do dia e pede um obrigado curto. A mesma
palavra decide num lugar e nao no outro porque o preco de errar e outro.

### O QUE ACHEI E NAO FIZ (e decisao sua)

- **Elogio ironico** (*"Parabens mesmo, voces so aparecem na eleicao"*) entra como carinho — e
  **ja entrava antes desta mudanca**. Nao mexi: detectar ironia por texto e a lista que nao
  fecha, e o detector de hostilidade devolve null nela (criticar NOS nao e hostilidade pelas
  guardas de 01/09). O custo e limitado: o sinal nao envia e nao conclui.

### E UMA COISA DESTA PASTA

Havia uma **v3.270.0 pronta e nao commitada** de outra sessao aqui, escrita as 10:48 (o titulo da
conversa respondendo a cidade no rascunho). Voce mandou commitar, e ela esta no ar. **Eu conferi
as 43 suites, os dois verificadores e a cadeia do campo novo ate o painel — nao revisei linha a
linha**, e a entrada dela diz que a hipotese do caso real nao foi validada ao vivo.

### PENDENCIAS QUE CONTINUAM ABERTAS

A validacao ao vivo do titulo da conversa (da v3.270.0); o painel esvaziar 3 a 4 segundos a cada
troca de conversa; o falso positivo antigo do `desvio` (rota x verba); conversa sem `contato_id`
fora da fila; otimizacao do dossie por secao; consulta exata de etiquetas.

### O QUE FOI CONFERIDO

**43 suites**, `checar-modulos` e `checar-referencias` limpos. **Bateria de 17 casos: 16 certas**
(a que sobra e o elogio ironico, que ja errava). **A prova de cada peca e o defeito
reintroduzido:** com o teto de 200 de volta caem 2 assercoes; sem os votos de bem, 5; sem a
guarda do "sucesso" de exito, 2; sem a do desabafo, 1; sem a da denuncia, 1.
**Nenhuma rodada foi iniciada, nenhuma mensagem saiu, nenhuma chamada paga de IA foi feita e
nenhum nome ou telefone de eleitor entrou em arquivo do repositorio** — o teste usa nome ficticio.

## 2026-11-05 - v3.270.0 - Estado anterior - titulo da conversa no cadastro do rascunho

A correcao anterior olhava apenas o nome de base_dados. O titulo da conversa e outra fonte:
mob.conversaDoBanco lia nome, mas api-mob.getSession o descartava. Agora contactDisplayName
preserva o titulo e o rascunho usa Cidade - Nome dele como fallback, com municipio validado.
Campo explicito prevalece. Nao grava nem confirma cidade no CRM. Teste com titulo contendo
Viamão e contato sem cidade percorre composicao ate decidir nao pedir formulario.
Sem envio ou chamada paga. Hipotese do caso real baseada na diferenca visivel entre titulos;
validacao ao vivo pendente. Recarregue extensao e aba para 3.270.0.

## 2026-11-05 - v3.269.0 - Estado anterior - relato de perda e atendimento neutro

A pedido do usuario, regra 11 e reforco no prompt passam a definir atendimento respeitoso,
claro e sem finalidade eleitoral. Comentarios com a finalidade anterior foram identificados
como orientacao substituida. Relato de dano climatico sem solicitacao nem sinais de perigo
recebe acolhimento breve, sem formulario nem catalogo de orgaos. Pedido explicito e indicios
de risco nao entram nessa excecao. Testes com texto ficticio, sem chamadas pagas ou envios.
Detector textual conservador nao substitui avaliacao humana de emergencias. Validacao ao vivo
pendente. Recarregue extensao e aba para 3.269.0.

## 2026-11-05 - v3.268.0 - Estado anterior - nome valido antes de dispensar formulario

Esclarecimento do usuario: a instrucao de pedir nome protege cadastros com emojis e telefones.
A verificacao anterior aceitava qualquer trecho com duas letras. Agora reutiliza plausivelNome
do parser: rejeita numeros misturados, identificadores, emojis e textos genericos conhecidos.
Nome plausivel + cidade dispensa formulario; nome invalido pede nome, ou nome/cidade se ambos
faltarem. Isto e validacao sintatica, nao comprovacao de identidade. Sem escrita no CRM.
Recarregue extensao e aba para ver 3.268.0.

## 2026-11-05 - v3.267.0 - Estado anterior - cadastro no pedido de dados

A verificacao ignorava campos.Nome e o piso recebia apenas Cidade. Prompt e complemento
agora compartilham Nome e Cidade, com leitura do formato Cidade - Nome pelo parser existente.
Essa leitura nao grava cidade no CRM. Nome numerico nao basta; indicacao de telefone emprestado
impede usar o titular como identidade do interlocutor. Testes com dados ficticios.
Recarregue extensao e aba do Mobiliza. Validacao ao vivo ainda pendente; nenhum envio executado.

## 2026-11-05 - v3.266.0 - Estado anterior - a fila de "Novos" voltava vazia com gente esperando

> **Esta e a entrada de passagem de contexto.** Se a versao do `manifest.json` for maior que
> **3.266.0**, ela envelheceu: confira antes de confiar e **reescreva-a**, nao acrescente uma
> segunda.

### O QUE VOCE PRECISA FAZER

1. `chrome://extensions` -> **recarregar** a extensao
2. **F5** na aba do mobiliza.me
3. Confira **3.266.0** na linha pequena do topo do painel
4. Aperte **"Comecar pelos Novos"**: a fila tem de trazer o mesmo numero que o botao **Novos** da
   plataforma escreve ao lado

### O QUE ESTAVA ERRADO, MEDIDO NA SUA BASE ANTES DE MEXER

A rodada encerrava com *"a fila de Novos veio VAZIA"* **com a sua tela escrevendo Novos 27**.

```
status=aberto ...... 360   ->  @g.us 145 | @lid 206 | @s.whatsapp.net 8 | @newsletter 1
das 49 primeiras linhas (a janela que a rodada le): 48 eram GRUPO, sobrava 1
```

**A guarda do grupo estava certa; errada era a ORDEM.** Ela roda depois de ler, e a consulta vem
ordenada pela ultima mensagem — grupo e a conversa mais barulhenta que existe. Com 145 deles, a
folga de 40 linhas nao alcanca ninguem. Aumentar a folga so adiaria.

**E consertar so a ordem teria sido pior que o defeito.** O `@lid` e o endereco NOVO do WhatsApp:
pelo endereco e pessoa, entao a guarda o deixa passar e a fila passaria a ter **206 conversas que
voce nunca viu na tela** — e a regra de "a ultima mensagem ja era minha" as concluiria em silencio,
uma a uma. Medido no que elas sao: ultima direcao de SAIDA ou nenhuma, sem prazo de atendimento e
**205 de 206 sem cadastro**.

### O QUE MUDOU

| | antes | agora |
|---|---|---|
| quem peneira o grupo | o painel, depois de ler 49 linhas | a **consulta**, no servidor |
| o que entra na fila | tudo o que nao e grupo | **pessoa com cadastro**, como na sua tela |
| a fila de "Novos" hoje | 1 (ou 0) | **9** — o mesmo numero da plataforma |

**A regra nao foi deduzida: e a que a plataforma usa.** O modulo da fila dela faz junta INTERNA com
o cadastro (`contato_id`) mais as duas negacoes de endereco, e a contagem bateu campo a campo com a
dela — aberto **9 = 9**, em atendimento **268 = 268**, minhas **50 = 50**.

**A guarda antiga nao saiu**: ela virou a segunda linha. Protecao que o servidor passou a fazer nao
se apaga do cliente, porque a consulta e texto numa URL.

### O PRECO, E ELE E REAL

**Conversa sem cadastro sai da fila da rodada.** Ela tambem nao aparece na sua tela — a plataforma
a descarta pela mesma regra —, entao a rodada percorre o que voce ve, que e o que se quer. Mas no
dia em que a plataforma criar a conversa ANTES do cadastro, essa pessoa fica de fora **sem nada
avisar**. Se voce vir alguem na tela que a rodada nao abre, e aqui que se olha.

### O QUE ACHEI E NAO FIZ (e decisao sua)

- **As 206 conversas `@lid`**, que ninguem ve. Elas ficaram de fora da fila. Se um dia a plataforma
  passar a mostra-las, elas voltam a ser assunto — e ai a pergunta e se concluir em silencio uma
  conversa em que so nos falamos e o certo.
- **Grupos**: continuam fora, como sempre. Sao 145 abertos.

### PENDENCIAS QUE CONTINUAM ABERTAS

Da v3.265.0: o item 8 (o campo de mensagem so existe depois de Assumir, medido em 28/10 e nao e
defeito da extensao); o desastre nao ser reconhecido como desabafo; `semInteresse` ser chamado sem
a hora da nossa ultima mensagem; briga de familia sem o nome no vocativo. De antes: o painel
esvaziar 3 a 4 segundos a cada troca de conversa; o falso positivo antigo do `desvio` (rota x
verba); otimizacao do dossie por secao; rascunho manual descartado quando a IA se abstem; consulta
exata de etiquetas; `seus`/`seu` fora de `DIRIGIDA_A_NOS`.

### O QUE FOI CONFERIDO

**43 suites**, `checar-modulos` e `checar-referencias` limpos. **A prova de cada peca e o defeito
reintroduzido:** tirando `...SO_PESSOAS` da fila cai 1 assercao; devolvendo o filtro de valor unico
ao montador de consulta, caem 2.
**A medicao foi SO LEITURA, numa aba separada da sua**: nenhuma rodada foi iniciada, nenhuma
mensagem saiu, nada foi escrito no banco, nenhuma chamada paga de IA foi feita e **nenhum nome ou
telefone de eleitor entrou em arquivo do repositorio** — o que saiu da medicao foram contagens e
nomes de coluna.

## 2026-11-05 - v3.265.0 - Estado anterior - o que a simulacao de 10 conversas encontrou

### O QUE VOCE PRECISA FAZER

1. `chrome://extensions` -> **recarregar** a extensao
2. **F5** na aba do mobiliza.me
3. Confira **3.265.0** na linha pequena do topo do painel
4. Reabra as conversas da sua lista e peca a previsao / o rascunho: o 😢 nao pode mais receber
   formulario, o elogio nao pode mais receber a mensagem do dia, e a saudacao tem de ser a do
   horario

### O QUE ESTAVA ERRADO, MEDIDO ANTES DE MEXER

**Duas familias, e os oito itens da sua lista caem nelas.**

**(1) A abstencao da IA virava a mensagem do dia.** A Clarice (*"Muito obrigada por zelar pela
nossa seguranca!"*), o Glenio (🙏) e a Maria Luiza (*"Parabens Capitao Martim!"*) tinham o painel
decidindo certo — tecla 3 ou 6 — e a IA respondendo *"nao ha o que responder"*, o que pela sua
regra de 24/09 manda a tecla 5.

```
dos doze detectores, so falouAlgoProprio casava no agradecimento e no elogio
soExpressaApoio -> null  (e NAO foi alargado: "parabens" e voto de boa vontade, medido em 06/09)
```

**(2) O tom.** O 😢 da Rosicler recebendo formulario, *"Bom dia!"* as 14:17, *"nao tenho como
confirmar"* em cima do desastre da Noeli, *"obrigado pelo apoio"* a quem nao declarou apoio, e a
briga de casal no celular do Adriano lida como hostilidade contra o mandato.

### O QUE MUDOU

| o caso | antes | agora |
|---|---|---|
| agradecimento, elogio | tecla 5 (mensagem do dia) | o fluxo decide; a IA escreve um obrigado curto |
| 😢 depois da nossa | tecla 4 (pede nome e cidade) | tecla 6 — acolhimento |
| cidade no texto | pede nome **e** cidade | pede **so o nome** |
| saudacao as 14:17 | *"Bom dia!"* sobrevivia em dois casos | trocada sempre |
| *"nao posso confirmar"* | saia sozinho | barra o envio e voce le |
| *"obrigado pelo apoio"* sem apoio | saia sozinho | barra o envio e voce le |
| xingamento ao titular | tecla `s`, etiqueta permanente | nao e hostilidade contra nos |

### AS TRES COISAS QUE A MEDICAO DESMENTIU, E ELAS MUDAM O DIAGNOSTICO

**(a) A troca de saudacao JA FUNCIONAVA.** O conserto de 04/09 esta de pe — eu ia refaze-lo. O que
havia eram dois caminhos em que ele nao e alcancado: a abertura ser tudo o que ha no texto (*"Bom
dia!"*) com voce ja tendo falado hoje, e a saudacao vir depois de *"Ola!"*.

**(b) O PARSER ACERTOU a cidade do sergio** — Cacequi, confianca exata. O popup *"Cidade a gravar"*
tambem esta certo e **nao foi mexido**: cidade de palpite espera o seu clique desde 31/08. O que
estava errado era pedir na mensagem o que estava escrito na tela.

**(c) O CONSERTO DE ONTEM (v3.263) NAO ALCANCAVA O CASO DO ADRIANO.** Ele ensinou o PROMPT a
distinguir quem fala de quem e o titular — e `semInteresse` e a PRIMEIRA regra da tabela e **nunca
chega a consultar a IA**. A guarda nova e um dado e nao uma lista: o nome do proprio contato no
vocativo (*"Adriano voce e um babaca"*) diz que o "voce" e ele.

### O QUE NAO AFROUXOU

A hostilidade de verdade continua sendo reconhecida (*"voces sao uns vagabundos"* marca, com nome
no cadastro ou sem), o fecho por cortesia continua concluindo o 👍, o formulario continua saindo
para quem nao deu cidade nenhuma, e *"vou verificar isso"* continua passando limpo.

### O QUE ACHEI E NAO FIZ (e decisao sua)

- **Item 8, o Assumir.** A plataforma **so cria o campo de mensagem depois de assumir** — isso esta
  medido desde 28/10 e nao e defeito da extensao. A previsao do fluxo (03/11) ja le sem assumir; o
  rascunho nao, porque o texto nao teria onde ser inserido. Mudar isso e desenho novo.
- **O desastre nao e reconhecido como desabafo.** Medido: `desabafoPessoal` devolve **null** para o
  texto da Noeli, e o que a levou para a IA foi `falouAlgoProprio`. Reconhecer "desastre" exige uma
  lista de texto, e este arquivo registra seis vezes que lista de texto nao fecha. **A trava do tom
  juridico cobre o estrago sem depender disso**; o acolhimento em si continua sendo a IA e voce.
- **`semInteresse` e chamado sem a hora da nossa ultima mensagem** no painel
  (`semInteresse(state.entrantes)`), entao ele le a conversa inteira em vez da rajada. Nao mexi:
  muda o alcance da regra mais destrutiva do projeto e isso e decisao sua.
- **Briga de familia sem o nome no vocativo** continua indo para a tecla `s`. Fazer
  `desabafoPessoal` vencer `semInteresse` seria uma porta de saida larga (bastaria citar a esposa
  numa mensagem hostil), e preferi a guarda estreita que resolve a print.

### PENDENCIAS QUE CONTINUAM ABERTAS

O painel esvaziar 3 a 4 segundos a cada troca de conversa (medido em 03/11, nao consertado); o
falso positivo antigo do `desvio` (rota x verba, de 23/09); otimizacao do dossie por secao;
rascunho manual descartado quando a IA se abstem; consulta exata de etiquetas; `seus`/`seu` fora de
`DIRIGIDA_A_NOS`.

### O QUE FOI CONFERIDO

**43 suites** (a nova e `tests/acolhimento.test.mjs`), `checar-modulos` e `checar-referencias`
limpos. **A prova de cada peca e o defeito reintroduzido:** sem `reacaoDeTristeza` caem 2
assercoes; sem `soAgradeceOuElogia`, 4; sem `abstencaoNaoCabe`, 1; sem a guarda do vocativo, 2; sem
a trava do tom juridico, 4; sem a do apoio, 1; sem a cidade do texto, 2; com o `else if` da
saudacao de volta, 1; sem a interjeicao, 1.
**Nenhuma rodada foi iniciada, nenhuma mensagem saiu, nenhuma chamada paga de IA foi feita, e
nenhum nome ou telefone de eleitor entrou em arquivo do repositorio** — os testes usam nomes
ficticios.

## 2026-11-04 - v3.264.0 - Estado anterior - finalidade do pedido de dados

Pedido de cidade e formulario completo agora explicam: salvar o contato e melhorar o atendimento.
A selecao dos dados faltantes permanece. O reconhecimento do pedido parcial aceita a redacao
nova e a anterior para preservar o historico. Recarregar extensao e aba para ver 3.264.0.

## 2026-11-04 - v3.263.0 - Estado anterior - publicacao das correcoes locais

As correcoes de apresentacao, identidade do falante e conflito familiar abaixo agora integram
esta versao. Antes, o manifest permanecia em 3.262.0, mesmo com os arquivos locais alterados.
Recarregue a extensao em chrome://extensions e depois de F5 no Mobiliza. Confira 3.263.0.
O botao Recarregar do painel nao substitui a recarga da extensao pelo navegador.

Limites: o resumo externo do audio ainda nao foi corrigido; a resposta da IA nao foi validada
com chamada real. Apresentacao reconhecida pelo novo detector exige frase curta e nome composto
com iniciais maiusculas. As correcoes foram testadas localmente, sem enviar mensagens.

## 2026-11-04 - Correcao local: formulario apos apresentacao

O prompt e o piso do painel usavam sempre Nome, Cidade. Apresentacao explicita no historico
agora seleciona pedido so de cidade; com Cidade conhecida, nao acrescenta formulario.
O bloco literal ja gerado tambem e substituido; pedido parcial e reconhecido no historico.
Detector conservador: nome composto com iniciais maiusculas, sem inferir nome de cargo ou
cidade. Nomes em minusculas, apresentacoes em frase longa e parafrases do formulario ainda
exigem ampliacao/validacao. Testes com nomes ficticios. Sem envio ou chamada paga.

## 2026-11-04 - Correcao local em validacao: falante e conflito familiar

Prompt do rascunho distingue titular, interlocutor e alvo de insultos; historico de telefone
emprestado produz aviso explicito de identidade incerta. Conflito familiar inclui casal e
empresa familiar. Xingamento com contexto familiar reconhecido como desabafo.
Testes usam somente nomes ficticios. Resumo do audio do CRM ainda nao corrigido: o adaptador
le transcricao externa. Sem chamada paga, envio ou teste em contato real. Esta mudanca nao
comprova ainda que o modelo produz a resposta aprovada; precisa de validacao do rascunho.

## 2026-11-04 - v3.262.0 - Estado anterior - o preterito, os dois alvos, e a tecla que contradizia

> **Esta e a entrada de passagem de contexto.** Se a versao do `manifest.json` for maior que
> **3.262.0**, ela envelheceu: confira antes de confiar e **reescreva-a**, nao acrescente uma
> segunda.

### O QUE VOCE PRECISA FAZER

1. `chrome://extensions` -> **recarregar** a extensao
2. **F5** na aba do mobiliza.me
3. Confira **3.262.0** na linha pequena do topo do painel
4. Reabra a conversa da print de ontem (a do textao sobre o Lula): o rascunho nao pode sair com
   *"agradeco as informacoes / estamos atentos"*, e tem de responder a pergunta dela

### O QUE ACONTECEU

Na v3.261.0 eu medi quatro buracos no detector de denuncia e os deixei parados, porque tapa-los
manda MAIS gente para a desconversa — direcao oposta a daquele conserto. Voce respondeu
**"Sim, alargue"**, e e isso.

**O que faltava nas listas:**

```
"o prefeito daqui desviou a verba da creche"   -> null   (a lista nao tinha "desviou")
"o prefeito daqui roubou a verba"              -> null   (nem "roubou")
"esses comunistas ladroes acabaram com o pais" -> null   (ALVO_PUBLICO nao tinha "comunista")
"a esquerda so sabe fazer corrupcao"           -> null   (nem "esquerda")
```

A lista de acusacao era toda de **presente, gerundio e participio**; o preterito, que e como se
conta o que ja aconteceu, nao estava la. E os dois alvos que esta base mais nomeia tambem nao.

### O QUE MUDOU, E O QUE ISSO CUSTA

**Medido: 10 casos novos passaram a casar, e SEIS deles vao para o ramo do DESABAFO** — o ramo
caloroso da v3.261.0, nao o da desconversa:

```
denuncia (desconversa)   o prefeito desviou a verba da creche
denuncia (desconversa)   o prefeito roubou a verba
denuncia (desconversa)   o vereador roubou na licitacao da escola
denuncia (desconversa)   o secretario desviou o convenio do hospital
DESABAFO (acolhe)        esses comunistas ladroes acabaram com o pais
DESABAFO (acolhe)        a esquerda so sabe fazer corrupcao
DESABAFO (acolhe)        o Lula desviou dinheiro do povo
DESABAFO (acolhe)        o PT roubou o pais inteiro
DESABAFO (acolhe)        a esquerda e uma quadrilha
DESABAFO (acolhe)        esses comunistas sao ladroes
```

Entao `comunista`/`esquerda` quase nao aumentam a desconversa — as duas ja estavam em
`ADVERSARIO`, e e o `contraOAdversario` que responde por elas. **Quem aumenta a desconversa e o
preterito com alvo local** (prefeitura, vereador, secretaria, obra, verba), que e onde ha de
verdade para onde o caso ir.

### AS DUAS GUARDAS QUE O ALARGAMENTO OBRIGOU

Nao sao zelo: sem elas o alargamento transformaria em acusacao de corrupcao duas coisas que chegam
aqui todo dia.

- **DESVIAR DE e desvio de rota, nunca de verba.** *"desviou do buraco da rua e quase bati, a
  prefeitura nao arruma"* viraria denuncia, com a prefeitura servindo de alvo. A guarda e
  morfologica e nao uma lista de objetos: na acusacao o verbo leva objeto DIRETO (*"desviou a
  verba"*); com preposicao e desvio de rota.
- **Crime contra ELA no preterito.** *"roubou a minha moto na frente da prefeitura"* viraria
  denuncia politica. A guarda que protegia as outras formas nao conhecia o preterito — nem o
  artigo no meio (*"roubou o meu celular"* escapava por causa do "o").

**E `roubou` nao e `rouba` + `ou`: e `roub` + `ou`.** Escrevi a alternancia errada e as duas
assercoes do preterito cairam na hora — o mesmo escorregao que a lista original tinha.

### A CONTRADICAO QUE O ALARGAMENTO ACENDEU

Com o detector vendo mais casos, apareceu uma coisa que ja estava la: a **tecla `c`** oferecia
*"Agradeco as informacoes. Estamos atentos e acompanhando o assunto."* — **byte a byte o texto que
a v3.261.0 existe para impedir**, agora na frente de bem mais gente.

Era a terceira vez neste projeto em que uma decisao escrita num lugar nao alcanca o lugar onde ela
decide: ontem o conserto entrou na colada do prompt e **nada mais lia o `contraOAdversario`**.
Hoje a tecla `c` nao e oferecida no desabafo, e o motivo que trava a tecla 1 diz a verdade de cada
caso — o antigo mandava procurar um texto encaminhado que, num desabafo, nao existe.

A tecla 1 continua travada nos dois casos: material de campanha em cima de uma acusacao responde ao
lado venha ela de onde vier.

### O QUE CONTINUA PROIBIDO

O merito da acusacao, nos dois ramos: nada de dizer se e grave, o que precisa ser apurado, nem
prometer levar adiante. E o sinal continua **verdadeiro** nos dois — e ele que cala o formulario no
rascunho.

### O QUE ACHEI E NAO CONSERTEI (e decisao sua)

**Um falso positivo ANTIGO, que nao e deste alargamento:** *"tive que fazer um desvio por causa da
obra da prefeitura"* e lido como denuncia. A causa e a palavra `desvio` sozinha, que significa as
duas coisas — e esta na lista desde 23/09. **Nao mexi de proposito:** consertar isso ESTREITA o
detector no mesmo commit em que voce mandou alargar, e as duas guardas obvias (exigir o objeto, ou
olhar o artigo antes) quebram *"o desvio de verba na prefeitura"*, que e o caso para o qual a regra
existe.

### PENDENCIAS QUE CONTINUAM ABERTAS

O painel esvaziar 3 a 4 segundos a cada troca de conversa (medido em 03/11, nao consertado);
otimizacao do dossie por secao; rascunho manual descartado quando a IA se abstem; medicao de cache;
consulta exata de etiquetas; cadastro sem mensagem do momento; detector de convite pessoal;
`seus`/`seu` fora de `DIRIGIDA_A_NOS`.

### O QUE FOI CONFERIDO

42 suites, `checar-modulos` e `checar-referencias` limpos. **A prova de cada peca e o defeito
reintroduzido:** sem o preterito caem 3 assercoes; sem `comunista`/`esquerda`, 3; sem a guarda do
DESVIAR DE, 1; sem o preterito em `CRIME_CONTRA_ELA`, 2; com a tecla `c` de volta no desabafo, 1.
Bateria de 26 frases medida antes e depois: 10 casos novos, **nenhum falso positivo novo**.
**Nenhuma rodada foi iniciada e nenhum dado de eleitor entrou em arquivo do repositorio.**

## 2026-11-03 - v3.260.0 - Estado anterior - o "sem interesse" marcaria um apoiador, e as duas guardas

> **Esta e a entrada de passagem de contexto.** Se a versao do `manifest.json` for maior que
> **3.260.0**, ela envelheceu: confira antes de confiar e **reescreva-a**, nao acrescente uma
> segunda.

### O QUE VOCE PRECISA FAZER

1. `chrome://extensions` -> **recarregar** a extensao
2. **F5** na aba do mobiliza.me
3. Confira **3.260.0** na linha pequena do topo do painel
4. Abra a conversa do **Caxias do Sul - Eraldo**: a linha "O fluxo faria" nao deve mais dizer
   *"marca sem interesse"* — deve mandar responder a mao ou concluir

### DE ONDE ISTO VEIO

Voce pediu para eu simular as respostas de 10 conversas. Abri as 10 na sua aba e li a linha
**"O fluxo faria"** de cada uma — **sem rodada**: nada enviado, nada concluido, nada gravado, a IA
nao foi chamada em nenhuma e o console nao teve erro.

**Das 10: seis concluiriam em silencio (tecla 3), tres iriam para voce (tecla 6), e UMA mandaria
marcar sem interesse.** Nenhuma enviaria mensagem.

A unica fora do padrao era a do **Eraldo**, que manda video de direita todo dia. A ultima mensagem
dele e *"Os vagabundos, que usaram o PL, para se eleger, ja comecaram a trair."* — ele esta
**defendendo** o PL — e o fluxo marcaria a etiqueta **permanente** de sem interesse e concluiria
**sem responder**.

### AS DUAS CAUSAS, ISOLADAS UMA A UMA

**(1) O insulto era o SUJEITO de quem usou o partido.**
```
"os vagabundos usaram o PL"                              -> falou mal do nosso partido
"os vagabundos que ja usaram todo mundo ... o PL" (>30)  -> null
```
A janela de 30 caracteres mede **distancia** ate a sigla e mais nada: nao sabia que o objeto do
xingamento e *quem usou* o PL. Com a oracao relativa no meio (`que` + verbo de agir SOBRE alguem),
o insulto e o sujeito e o partido e a vitima da frase.

**(2) O que disparava o "veio hostilizar" era a palavra "voces".**
```
"parabens ... voces da direita ... derrubar esses vagabundos bandidos"  -> veio hostilizar
a MESMA frase sem a palavra "voces"                                     -> null
```
Ele estava falando com os aliados dele, e o `voces` foi lido como segunda pessoa dirigida a nos.
**A guarda nao e a palavra: e o OBJETO do xingamento.** *"esses vagabundos"* aponta para longe;
*"voces sao uns vagabundos"* prediga o xingamento em nos. Entao a neutralizacao exige o
demonstrativo **colado** no insulto, e so plural e coletivo — *"esse cara"* pode ser o candidato.

**E ha a excecao da excecao:** xingamento predicado em nos vence o demonstrativo. Sem ela bastaria
escrever "esses" numa frase para a hostilidade deixar de ser reconhecida.

### O QUE ISSO NAO AFROUXOU

Bateria de 25 casos, todos passando: xingar o partido continua marcando, na ordem direta e na
inversa; o nome do aliado continua valendo (o Sergio Nunes, 08/09); o adversario no meio continua
desfazendo; segunda pessoa direta e imperativo nao mudaram. **Prova do defeito reintroduzido:**
tirando a guarda do "esses" cai 1 assercao, tirando a do "que usaram o PL" caem 2.

### O QUE ACHEI E NAO CONSERTEI

- **O painel fica 3 a 4 segundos dizendo "Abra um atendimento na plataforma" a cada troca de
  conversa.** Medi os dois sinais a cada segundo: o painel da direita ja aponta para a conversa
  nova enquanto **a linha da fila ainda esta marcada na anterior**; discordando, o estado vira
  `sessionId: null` e o contato carregado some da tela. A espera de 4s da v3.222 existe so em
  `openQueueSession`; o laco de 500ms do painel nao a tem, e **joga fora o `ganchoRespondeu` /
  `so-um-sinal`** que `page-mob` devolve justamente para distinguir "nao sei ainda" de "nao ha
  conversa". Clicando rapido chega a 16s. Conserto provavel: por a espera no `watchPageState`, ou
  fazer `applyPageState` calar quando o gancho nao respondeu.
- **O cabecalho termina alguns segundos depois da barra de status** — ela ja diz "Contato
  carregado" e o topo ainda diz "Carregando...".
- **`seus`/`seu` sozinhos nao estao em `DIRIGIDA_A_NOS`** (so `teu`, `tua`, `seu candidato`), entao
  *"seus vagabundos, nao fazem nada"* nunca foi reconhecido. **Lacuna antiga, nao regressao** — e
  nao alarguei por conta propria: alargar faz a regra mais destrutiva do projeto disparar MAIS, e
  essa direcao e sua.

### O QUE FOI CONSERTADO DE QUEBRA

O ponto duplo da linha da previsao (*"conclua e siga.."*): varios motivos ja terminam em ponto e a
linha acrescentava o dela.

### PENDENCIAS QUE CONTINUAM ABERTAS

Otimizacao do dossie por secao; rascunho manual descartado quando a IA se abstem; medicao de cache;
consulta exata de etiquetas; cadastro sem mensagem do momento; detector de convite pessoal.

### O QUE FOI CONFERIDO

42 suites, `checar-modulos` e `checar-referencias` limpos. A simulacao rodou na sua aba com dados
reais, **so leitura**; nenhum nome ou telefone de eleitor entrou em arquivo do repositorio (a
bateria usa frases, nao contatos).

## 2026-11-03 - v3.259.0 - Estado anterior - os grupos por cidade sairam, e a promessa que eles faziam

> **Esta e a entrada de passagem de contexto.** Se a versao do `manifest.json` for maior que
> **3.259.0**, ela envelheceu: confira antes de confiar e **reescreva-a**, nao acrescente uma
> segunda.

### O QUE VOCE PRECISA FAZER

1. `chrome://extensions` -> **recarregar** a extensao
2. **F5** na aba do mobiliza.me
3. Confira **3.259.0** na linha pequena do topo do painel
4. Na **Config**, o cartao agora se chama **"Grupo do WhatsApp"** e tem **um campo so**: o link.
   Confira que o seu link continua la (a chave e a mesma, nao foi apagada)
5. Na **aba Respostas**, a resposta **"Enviar link do grupo"** foi reescrita. Se voce a tinha
   editado a mao, ela **nao** foi tocada — veja o aviso no fim desta entrada

### O QUE MUDOU

Voce mandou remover o cartao: *"funcao nunca foi utilizada, pode ser removida"*. A tabela por
cidade saiu, e com ela a funcao de editar, a leitura e a chave do perfil. **Ficou o campo do
link**, agora chamado "Link do grupo" em vez de "Link padrao" — ele deixou de ser o segundo lugar
depois da tabela e passou a ser o unico, que e o que ele sempre foi na pratica.

**E ela nao era so inutil: era o que fazia a resposta do grupo mentir.** Medi antes de remover,
com o estado que a sua print mostra (tabela VAZIA, link preenchido):

```
cityLinks {} + link preenchido + cidade "Caxias do Sul"
  -> missing: []
  -> "Prontinho! Este e o grupo de Caxias do Sul:  <link geral>"
```

Ou seja: o eleitor de Caxias recebia o link do grupo **geral** com o nome da cidade dele em cima,
e **nada bloqueava**. A guarda que o projeto citava para isso era `{{cidade}}`, e ela so barra a
cidade **vazia**. Com a tabela vazia desde sempre, isso esta no ar desde 07/09, quando a migracao
preencheu o link — **a remocao nao criou o defeito, revelou**.

E o caminho esta a um clique: o botao **"Enviar grupo + salvar + concluir"** da aba Respostas manda
exatamente esse texto, grava a classificacao e **conclui** o atendimento. A descricao dele dizia
*"so funciona com os grupos cadastrados na aba Config"*, o que era falso pelo mesmo motivo.

**Com um link so, a promessa por cidade e impossivel de cumprir** — entao o conserto e o texto, e
nao uma trava: a resposta passou a dizer *"este e o nosso grupo no WhatsApp"*. `{{cidade}}` saiu
dela, e com isso ela passa a servir tambem na **chegada**, que e quando alguem pede o grupo.

**O que mais mudou de tela:** o motivo do bloqueio deixou de mandar cadastrar o grupo de uma cidade
(nao ha mais onde) e passou a apontar o campo que existe; a linha do grupo na aba Dados deixou de
dizer "(padrao)", que com uma fonte so nao informava nada; e o rotulo de `{{link_grupo}}` deixou de
falar de "tabela em Config".

### O QUE ISSO CUSTA, E E SEU

- **Se voce tinha reescrito a resposta "Enviar link do grupo" a mao, ela nao foi tocada** — essa e a
  disciplina de todas as migracoes de texto aqui (quem editou fica com o dele). Nesse caso o
  `{{cidade}}` continua no seu texto, e a mensagem continua dizendo "o grupo de <cidade>" sobre o
  link geral. Se for o caso, me diga e eu reescrevo.
- **Grupo por cidade deixou de existir como conceito.** Querendo um grupo diferente por regiao,
  nao ha mais onde cadastrar — e a volta e a tabela inteira, nao um campo.
- **O seu dado nao foi apagado:** a chave antiga continua no armazenamento, so nao e mais lida.

### DOIS BOTOES QUE MANDAM O MESMO LINK, e e decisao sua

Com um link so, **"Enviar link do grupo"** e **"Agenda: entrar no grupo"** mandam o mesmo link, com
molduras diferentes (uma e "aqui esta o grupo", a outra e "a agenda sai no grupo"). Pela regra de
28/10, mesmo ato em momentos diferentes nao e redundancia — entao mantive as duas. Achando ruido,
uma sai.

### O QUE FOI CONFERIDO

42 suites passaram, `checar-modulos` e `checar-referencias` limpos. A medicao do defeito foi feita
com dado ficticio, fora do repositorio; **nenhuma rodada foi iniciada e nenhum contato real foi
tocado**. A tela depois de recarregar ainda nao foi conferida ao vivo.

Testes novos: a migracao do texto (reescreve as tres variantes, nao mexe duas vezes, nao toca em
texto reescrito por voce) e o cartao do painel (nao le a tabela, nao tem o editor dela, o titulo e
a descricao do caminho antigo nao falam mais dela). E a assercao que gravava o defeito foi
**invertida**, com o motivo escrito: ela dizia que `{{cidade}}` protegia a resposta, e nao
protegia.

### PENDENCIAS QUE CONTINUAM ABERTAS

Otimizacao do dossie por secao; rascunho manual descartado quando a IA se abstem; medicao de cache;
consulta exata de etiquetas (o catalogo aqui e amostra de 0,9%); cadastro sem mensagem do momento;
detector de convite pessoal. Nenhuma foi mexida nesta entrega.

Sobraram sem destino, da revisao do Cursor: `lista-erros-cursor.md`,
`whatsfill-ia-proposal-v11.diff` e `whatsfill-ia-v11-para-v12.diff` — o conteudo deles ja esta
aplicado desde a 3.244. Posso apagar quando voce mandar.

## 2026-11-03 - v3.258.0 - Estado anterior - parar pela pergunta conserva o reinicio

Causa: fechar(valor) devolvia parar, mas nao marcava state.auto.parar. O finally fechava
entao o controle flutuante. Botao e Esc da pergunta agora marcam a parada, como o quadrado.
Pular e concluir nao mudam essa bandeira. Teste executa o fechamento real nas tres escolhas.
Nenhuma rodada em producao foi iniciada. Validacao visual ao vivo ainda pendente.
Recarregue a extensao e a aba do Mobiliza. Demais pendencias permanecem na entrada anterior.

## 2026-11-03 - v3.257.0 - Estado anterior - aviso de etiquetas respeita amostra

loadTags descartava completa e lidos ao transformar a lista da API. Agora preserva os dois.
O aviso de etiquetas a remover informa quando o catalogo e parcial; nao afirma inexistencia
no CRM a partir da amostra. Catalogo antigo sem esse campo mantem a compatibilidade.
Teste cobre os textos para amostra e lista completa. Nenhuma remocao foi executada para testar.
A consulta exata por nome continua pendente; esta entrega corrige a informacao exibida.
As outras pendencias da v3.256.0 continuam abertas. Recarregue a extensao e a aba do Mobiliza.

## 2026-11-03 - v3.256.0 - Estado anterior - avisos visiveis e confirmacao manual

Recarregue a extensao e a aba do Mobiliza para ver a versao 3.256.0.

- 39 declaracoes de avisos receberam data-fica. Teste exige a marca nas declaracoes wf-block
  do painel, inclusive classes condicionais. Avisos nao perdem o restante do texto nos detalhes.
- Mandar junto ligado sem arquivo nem link HTTPS mostra aviso; a escolha nao e desligada.
- Pedido confirmado nesta conversa: Automatizar desmarcado deve perguntar antes de concluir.
  O ramo antecipado de contato respondido agora confirma antes de gravar e concluir. Pular ou
  parar preserva o atendimento aberto. A previsao informa que pedira confirmacao.
- Fechamento por cortesia ja depende de rodadaAutomatica para executar a escolha sozinho;
  acrescentada verificacao de regressao. Parada solicitada ja conserva a janelinha no finally;
  o desaparecimento relatado ainda nao foi reproduzido ao vivo.

Escopo pendente: otimizacao do dossie, rascunho manual, medicao de cache, consulta exata de
etiquetas, cadastro sem momento e convite pessoal. Nao foram implementados nesta rodada.
As mudancas de geracao/selecao de mensagens politicas personalizadas nao foram realizadas.
Validacao: 42 suites passaram, sintaxe do painel e diff conferidos.
Validacao visual na extensao carregada continua pendente. Nenhum contato real foi usado.

## 2026-11-03 - v3.255.0 - Estado anterior - "o fluxo faria", sem a rodada agir

> **Esta e a entrada de passagem de contexto.** Se a versao do `manifest.json` for maior que
> **3.255.0**, ela envelheceu: confira antes de confiar e **reescreva-a**, nao acrescente uma
> segunda.

### O QUE VOCE PRECISA FAZER

1. `chrome://extensions` -> **recarregar** a extensao
2. **F5** na aba do mobiliza.me
3. Confira **3.255.0** na linha pequena do topo do painel
4. Abra uma conversa: no cabecalho, logo abaixo de "Primeiro contato", aparece
   **"O fluxo faria: ..."**. E a decisao que a rodada tomaria para aquele contato — **sem a
   rodada rodar, sem gravar, sem enviar e sem chamar a IA**

### Revisao da continuacao (Codex)

A previsao agora inclui o fechamento por cortesia antes de devolver a decisao, mostra o motivo
legivel da regra e informa os pulos antecipados. Canal removido respeita tambem o modo automatico.
Falhas na simulacao nao fecham dialogos da plataforma. A linha nao promete IA quando desligada e
avisa que a remocao configurada de etiquetas pode mudar a decisao (a previa usa as atuais).
Teste executavel reproduz a troca de mensagem do momento por conclusao por cortesia, sem log.
Validacao: 42 suites passaram e sintaxe do painel conferida. A suite page-mob agora normaliza
CRLF ao ler o painel: nove falhas eram ancoras de texto dependentes de LF no Windows.
Validacao local; a exibicao na extensao carregada ainda precisa ser conferida apos recarregar.

### O QUE MUDOU

Voce escolheu a linha do fluxo. O buraco que ela fecha e o que me pegou ontem: **a unica forma de
ler o que o fluxo decidiria era iniciar uma rodada de verdade, e a rodada age** — ela concluiu
cinco atendimentos enquanto eu media um caso. E todo diagnostico aqui comeca igual, medindo o
sinal e a ordem, entao esse primeiro passo custava uma rodada em producao.

**A previsao e a MESMA funcao que decide, parada antes de agir.** Nao e uma funcao nova: medi, e
**28 valores atravessam** a fronteira entre o que `processarRespondido` calcula e a decisao, ao
longo de 900 linhas. Remonta-los noutro lugar seria a armadilha de 14/10 — a copia divergiria da
rodada na primeira regra nova, **em silencio**, e a linha passaria a mentir justamente quando voce
fosse confiar nela.

**O que `simular` desliga sao sete pontos, e medi que so eles agem** antes da decisao: a remocao
de etiquetas, as duas conclusoes, as duas caixas de pergunta, as duas marcas de etiqueta e as
linhas do Andamento. Mais o `load()`, porque o contato ja esta carregado — quem simula e a tela
que voce esta vendo.

**A linha para depois do ajuste do anuncio e antes da IA.** O anuncio ainda pode TROCAR o
desfecho, entao parar antes mostraria a primeira decisao e nao a que sairia; e dali para baixo a
funcao pode chamar a IA, que e dinheiro por clique. A linha diz *que* o caso iria para a IA —
quem decide pagar continua sendo voce, no botao.

**E um efeito colateral quase passou:** `sugerirAcaoComFluxo` **conta vitorias e grava**. A
previsao roda em todo contato que voce abre, entao contando ela **dobraria** essa medicao contra
as rodadas de verdade e escreveria no armazenamento a cada conversa aberta.

### O QUE NAO MUDOU

**Sem `simular`, o comportamento de `processarRespondido` foi preservado** — a rodada de verdade nao mudou
em nada. Nenhuma trava afrouxou. Regua 0,9. Modo Normal. Conferencia do canal desligada. Modo "Eu
mando" ligado. Fecho por cortesia ligado. O quadro nao foi tocado.

### O QUE CONTINUA ABERTO

Da lista que eu te dei, ficaram as outras duas que eu recomendei — **o dossie por secao** (ele e
um terco do prompt: 8.671 tokens de 25.255) e **o teste do `data-fica`** (33 dos 68 avisos do
painel podem sumir atras do "detalhes"). E as de antes: o aviso de etiqueta que **nega existencia
a partir de uma amostra** (`⛔ 2 Sem Retorno` existe no CRM, eu li), o rascunho descartado quando a
IA se abstem no botao manual, a janelinha da rodada que some ao parar, a tecla 4 em vez do
silencio sem momento, e o convite pessoal sem detector.

Prova: tirando a guarda da remocao, a do log do anuncio e o `contar`, caem 3 assercoes em
`tests/previsao-do-fluxo.test.mjs` (suite nova, a 42a). O teste conta os sete nomes que agem antes
da decisao — escrita nova ali quebra a contagem.

## 2026-11-03 - v3.254.0 - o Esc nao parava a rodada onde ele mais serve

### O QUE VOCE PRECISA FAZER

1. **Troque o texto da mensagem do momento.** O salvo continua sendo o de **domingo, 01/11**, e
   enquanto ele estiver ai a **tecla 5 nao sai para ninguem**. Cartao "Mensagem do momento
   (tecla 5)", aba **Automatizado**
2. `chrome://extensions` -> **recarregar** a extensao
3. **F5** na aba do mobiliza.me
4. Confira **3.254.0** na linha pequena do topo do painel
5. **Decida sobre a imagem junto da mensagem do momento.** As duas caixas "mandar junto" estao
   LIGADAS e aqui a arte **nao sai** — agora o cartao diz isso onde voce liga a caixa. Para o
   Andamento parar de escrever "a imagem nao saiu" a cada envio, desmarque "mandar junto". Eu nao
   desmarquei: ligar e desligar o que sai para eleitor e sua decisao

### O QUE MUDOU

**O Esc nao parava a rodada com o foco no campo da conversa** — a sua medicao de ontem
(*"o Parar e o Esc nao encerram a espera de 'responda a mao'"*). O ■ exige ponteiro de verdade e
funcionava; o Esc, nao.

A causa era uma guarda minha, copiada de onde ela faz sentido para onde ela nao faz.
`ehCampoDeTexto` existe para nao roubar tecla de quem esta **digitando** — e ela que impede o "2"
digitado na conversa de virar a tecla Pular —, e os **dois** escutadores de Esc a consultavam antes
de olhar a tecla. **O Escape nao digita nada**, entao ali ela nao protegia de nada.

E o preco era o atalho morrer exatamente onde ele serve: nas duas esperas longas o painel sai da
frente e **o foco vive no campo da conversa**, que e onde voce le e responde; a caixa da pergunta
ja fechou, entao nao ha outro Esc escutando. O que sobrava era achar e clicar o ■.

O recorte ja estava decidido neste projeto, no painel do Facebook (21/10): *"passam so as setas e o
Escape; os DIGITOS continuam barrados"*. **Nada afrouxou** — `defaultPrevented`, `isTrusted` (a
propria extensao dispara Esc em toda passada que envia) e "so enquanto a rodada anda" continuam. E
parar sem querer custa um ▶: a janelinha fica dizendo PARADA, o log diz "pelo Esc" e quem ja foi
tratado nao recebe duas vezes.

**E o cartao da imagem ficava calado justo onde voce liga a caixa.** O aviso perguntava se falta
contrato aprendido — e o contrato **esta** la, aprendido no mobiliza.app em 20/09 —, entao ele se
calava, enquanto `page-mob.enviarImagem` recusa e a rodada escreve "a imagem nao saiu" a cada
envio. **Contrato aprendido nao e contrato que serve aqui**, e a pergunta certa e a da plataforma,
pelo mesmo mecanismo do aviso de modelo aprovado. Junto, a linha do "envio aprendido" parou de
pedir *"me avise para eu ligar o envio automatico"*, que esta ligado desde 20/09.

### O QUE EU MEDI E NAO MEXI

**Por que o prompt triplicou: foi o DOSSIE.** Voce mediu 26.175 tokens de entrada; a conta fecha.
```
arquivo gabinete.md ............. 41.702 chars   (eram 13.184 em 07/09)
o que de fato vai no prompt ..... 31.217 chars  ~8.671 tok
sistema do rascunho SEM dossie .. 48.894 chars ~13.582 tok
sistema do rascunho COM dossie .. 90.918 chars ~25.255 tok
maior secao: "O que o mandato FEZ" 12.506 chars ~3.474 tok
```
Ou seja: **o dossie e um terco do prompt**, e ele so entra nas conversas que o puxam
(`precisaDoDossie`). **Nao cortei nada**: e pesquisa sua, marcada linha a linha, e o que sair de la
a IA deixa de saber. Se quiser cortar, a maior peca unica e a secao das emendas e projetos.

**O "SEM CACHE" de uma chamada so NAO prova defeito**, e e honesto dizer isso: na OpenAI o cache e
automatico e **o primeiro pedido de um prefixo novo nunca tem cache para ler**. O que provaria e
duas chamadas seguidas, as duas com cache zero. O que eu achei de errado foi a **prosa**: tres
comentarios do projeto ainda diziam que o prompt tem ~1.300 tokens (29/08) e que o Haiku nunca
cacheia — com 13.582 sem dossie, ele passa dos 4.096 e "SEM CACHE em chamadas seguidas" voltou a
ser alarme de verdade. Os numeros foram remedidos em `ia.js` e `gabinete.js`.

### O QUE NAO MUDOU

Nenhuma trava afrouxou. Regua 0,9. Modo Normal. Conferencia do canal desligada. Modo "Eu mando"
ligado. Fecho por cortesia ligado. O quadro nao foi tocado. Nenhuma mensagem foi enviada e nenhum
atendimento concluido ou assumido.

### O QUE CONTINUA ABERTO, E E SUA DECISAO

- **as duas melhorias de fluxo/IA medidas e nao implementadas**, as mesmas de ontem: sem momento
  disponivel, quem nao tem cadastro ir para a **tecla 4** em vez do silencio (medido: 6 de 6
  cairam em "concluir sem enviar", inclusive gente sem cidade que escreveu no dia); e **convite
  pessoal** ("tomar um cafe") nao tem detector nem resposta — a IA ignorou um;
- `1 TESTE DISPARO` e `2 Sem Retorno` nao foram achadas no CRM na lista "Etiquetas que a rodada
  REMOVE" — pode ser grafia, pode ser a amostra de 0,9% do catalogo;
- cortar o dossie, com os numeros acima na mesa.

Prova: reintroduzindo as duas guardas do Esc caem 2 assercoes em `tests/parar-rodada.test.mjs`
(suite nova, a 41a); `imagemRecusadaAqui = false` ou a frase velha do envio aprendido derrubam 2
em `tests/page-mob.test.mjs`.

## 2026-11-03 - v3.253.0 - no modo "Eu mando" o rodizio nunca andava

### O QUE VOCE PRECISA FAZER

1. **Troque o texto da mensagem do momento** (o salvo e de domingo, 01/11). Enquanto ele
   estiver ai a tecla 5 nao sai para ninguem. Cartao "Mensagem do momento (tecla 5)", aba
   Automatizado
2. `chrome://extensions` -> **recarregar** a extensao
3. **F5** na aba do mobiliza.me
4. Confira **3.253.0** na linha pequena do topo do painel

### O QUE MUDOU

Relato dele: *"a mensagem do momento nao esta variando"*. **Estava certo, e era maior que a
variacao.**

`avancarVariante` e `markSent` moram depois do `page.sendText`, e o ramo do modo **"Eu mando"**
devolve `true` antes de chegar la. E o buraco de 02/10 (*"colar nao e enviar, e marca que mora
depois do `page.sendText` nao acontece em metade dos envios"*) **na metade em que o envio
ACONTECEU**: quem apertou Enter foi ele, a mensagem foi para o eleitor, e o painel nao anotou
nada.

Duas consequencias, desde 28/10, no modo que ele usa:

1. **o rodizio nunca andava** — toda resposta pronta com variacoes saiu sempre com o MESMO
   texto, contato apos contato. O comentario que monta o momento na rodada dizia *"mesmo
   mecanismo das respostas prontas: `sendTemplate` reveza sozinho"*, verdade ate 28/10. E
   variar nao e cosmetica: em 26/09 ele derrubou um numero mandando a mesma mensagem em
   sequencia para menos de dez pessoas;
2. **`momentoJaEnviado` nunca ficava verdadeiro**, porque ele e `wasSent(contato, momento.id)`.
   A guarda que impede a mesma pessoa de receber a mensagem do momento duas vezes — o caso da
   Carmem Souza, 03/09 — estava desligada.

O ramo de **so inserir** continua sem anotar nada, de proposito: la o texto so foi para o
campo. Aqui ele saiu, e quem prova e o ato dele que `esperarVoceEnviar` esperou.

As ETIQUETAS continuam de fora, como a decisao de 02/10 deixou.

### O QUE NAO MUDOU

Regua 0,9. Modo Normal. Conferencia do canal desligada. Modo "Eu mando" ligado. Fecho por
cortesia ligado. O quadro nao foi tocado.

### O QUE FICOU NO CLAUDE.md (para a proxima sessao)

As TRES armadilhas de hoje entraram na secao "Armadilhas do proprio painel", no topo: o rodizio
que nunca andou no modo "Eu mando" (com a guarda do momento desligada junto), o veredito contando
linha de servico como contato pulado, e o aviso de estado sem `data-fica` sumindo atras do
"ⓘ detalhes". O comando de testes de la foi corrigido: eram 30 nomes com 39 suites no diretorio, e
hoje sao as 40.

**O que NAO esta no CLAUDE.md e continua aberto, por decisao sua:**

- a imagem junto da mensagem do momento esta LIGADA e nao pode sair aqui (envio aprendido e da
  plataforma antiga; `page-mob.enviarImagem` recusa — cai para texto e registra "a imagem NAO saiu");
- `1 TESTE DISPARO` e `2 Sem Retorno` nao foram achadas no CRM na lista "Etiquetas que a rodada
  REMOVE" — pode ser grafia, pode ser a amostra de 0,9% do catalogo;
- as duas melhorias de fluxo/IA medidas e NAO implementadas: sem momento disponivel, quem nao tem
  cadastro devia ir para a tecla 4 em vez do silencio; e convite pessoal ("tomar um cafe") nao tem
  detector nem resposta — a IA ignorou um.

Prova: tirar as duas linhas do ramo derruba 2 assercoes em `tests/templates.test.mjs`.

## 2026-11-03 - v3.252.0 - o veredito contava a IA como contato pulado

### O QUE VOCE PRECISA FAZER

1. **Troque o texto da mensagem do momento.** O salvo e de **domingo, 01/11**. Enquanto ele
   estiver ai a **tecla 5 nao sai para ninguem**. Medido numa rodada real das Minhas: **6 de 6
   contatos** cairam em "concluir sem enviar", incluindo gente **sem cidade e sem etiqueta que
   escreveu hoje**. O campo esta na aba **Automatizado**, cartao "Mensagem do momento (tecla 5)"
2. `chrome://extensions` -> **recarregar** a extensao
3. **F5** na aba do mobiliza.me
4. Confira **3.252.0** na linha pequena do topo do painel (`encaixado na aba`)
5. **Decida sobre a imagem junto da mensagem do momento.** As duas caixas estao ligadas e o
   envio aprendido e da plataforma ANTIGA (`api.mobiliza.app`, 20/09): aqui
   `page-mob.enviarImagem` recusa. Nao quebra a rodada (cai para texto), mas registra
   "a imagem NAO saiu" a cada envio

### O QUE MUDOU

**O veredito da rodada contava linha de SERVICO como contato pulado.** Medido: *"0 enviado(s),
**14** pulado(s)"* numa rodada com **cinco** contatos pulados no Andamento — e antes disso
*"2 pulado(s)"* numa rodada de um contato so. Sempre o dobro.

A causa e que `resultado: 'pulado'` virou o rotulo generico de linha informativa: o custo de
cada chamada da IA, o aviso do keepalive, o status do canal, o "carreguei mais da fila" e o
proprio botao Parar entram no log com ele, e `conta('pulado')` contava tudo como gente. Os
cinco contatos mais nove linhas de servico davam exatamente 14.

Isso importa porque o veredito e justamente a linha que deveria distinguir *"a rodada
trabalhou"* de *"a rodada nao conseguiu fazer nada"* (25/09) — inflado, ele deixa de
distinguir, e dobra sozinho em toda rodada que usa a IA.

Agora ha `NOMES_DE_SERVICO` e o veredito conta so contato. **O teste e que impede a lista de
envelhecer:** ele varre os nomes fixos de `registrarNaRodada` no proprio `panel.js` e exige
que cada um esteja na lista — e ja achou tres que eu tinha perdido (`aba`, `rede`, `sonda`),
dois deles contando como pulado.

**E o comando de testes do CLAUDE.md listava 30 suites com 39 no diretorio.** As nove de fora
(`corrente`, `desabafo`, `fechamento-cortesia`, `memoria`, `modos`, `momento-desatualizado`,
`momento-no-gesto`, `orgaos`, `rascunho-vazio`) nunca rodavam por aquele comando. Agora sao as
40, com o laco do Git Bash do lado para nao depender da lista.

### O QUE EU MEDI NA SUA TELA (nao mexi em nada disso)

- **O fluxo esta sendo decidido pelo momento vencido.** 6 de 6 na tecla 3. Quando
  `podeMandarMomento` e falso, `contexto-de-outro-dia` e `ultima-e-so-reacao` caem em
  "concluir sem enviar" — inclusive para quem nunca foi perguntado o nome. **Decisao sua:**
  nesse caso o desfecho mais util seria a tecla 4 (pedir dados) para quem nao tem cadastro,
  em vez do silencio
- **O rascunho da IA num apoiador:** ela mandou uma mensagem longa e calorosa com sugestoes
  sobre jovens e trabalho, e **convidou o Capitao para um cafe**. O rascunho (a) abriu
  qualificando a ideia dela com ressalva legal ("qualquer medida precisa respeitar a idade
  minima legal, as regras de protecao ao trabalho") — que e dar licao de moral em apoiador, o
  caso de 25/09 por outra porta — e (b) **ignorou o convite**, que era a coisa mais humana da
  mensagem. Nao ha regra cobrindo convite pessoal
- **O rascunho custou US$ 0,0064 com entrada de 26.175 tokens e SEM CACHE.** O prompt era de
  ~8.400 tokens em 25/09: triplicou. "SEM CACHE" numa chamada dessas e dinheiro recorrente
- **O Parar e o Esc nao encerram a espera de "responda a mao"** quando a caixa ja fechou. O ■
  exige clique de verdade (`isTrusted` + `detail !== 0`, guarda de 29/10) e funciona; o Esc do
  controle flutuante nao pegou

### O QUE NAO MUDOU

Nenhuma trava afrouxou. Regua 0,9. Modo Normal. Conferencia do canal desligada. Modo "Eu
mando" ligado. Fecho por cortesia ligado. O quadro nao foi tocado. Nenhuma mensagem foi
enviada, nenhum atendimento concluido ou assumido no teste.

Prova: tirar o filtro do `conta` derruba 1 assercao; tirar "IA" da lista derruba 2.

## 2026-11-03 - v3.251.0 - o aviso da mensagem do momento estava escondido

### O QUE VOCE PRECISA FAZER

1. **Troque o texto da mensagem do momento.** O que esta salvo e de **domingo, 01/11**
   ("Que este domingo seja abencoado... Hoje comeca novembro"). Enquanto ele estiver ai, a
   **tecla 5 nao sai para ninguem** e os casos caem em "concluir sem enviar". O campo esta na
   aba **Automatizado**, cartao "Mensagem do momento (tecla 5)"
2. `chrome://extensions` -> **recarregar** a extensao
3. **F5** na aba do mobiliza.me
4. Confira **3.251.0** na linha pequena do topo do painel (`encaixado na aba`)
5. Confira a lista do cartao "Etiquetas que a rodada REMOVE": `1 TESTE DISPARO` e
   `2 Sem Retorno` nao foram achadas no CRM. **Pode ser grafia, pode ser a amostra** (aqui o
   catalogo de etiquetas e 1.000 contatos de ~108.000, entao ele nao prova que a etiqueta nao
   existe). Nao mexi nisso
6. O canal estava **desconectado** na plataforma no dia do teste

### O QUE MUDOU

Rodei a extensao na plataforma, sem mandar mensagem, e os erros que apareceram foram de TELA,
nao de codigo: nenhum erro de JavaScript no console.

**O aviso de que a mensagem do momento venceu estava escondido atras do "ⓘ detalhes".** Ele
nasce como `.wf-hint`, e `encolherExplicacoes` recolhe toda explicacao de mais de uma linha
que nao esteja marcada com `data-fica`. Medido nos dois sentidos: com o cartao fechado o texto
nao aparece; clicando os detalhes, aparece. A regra de 10/09 ja dizia que DADO ou AVISO de
estado marca `data-fica` — este nao marcava, e e o aviso mais caro do cartao, porque enquanto
ele esta escondido a tecla 5 nao sai e a unica pista mora no Andamento, que so aparece depois
de comecar uma rodada.

**E ele mandava para a aba errada.** O texto dizia "atualize em Config", e `renderCartaoMomento`
so e chamado por `renderAutomatizado`: a Config nao tem nem o campo nem o aviso. Agora ele
nomeia o cartao, que existe num lugar so.

**As travas citavam um controle que nao existe mais com aquele nome.** Na aba Respostas o botao
da tecla 4 desabilitava dizendo *"Precisa do 'Enviar automatico' ligado (aba Config)"* — o
controle hoje e o box **"Quem manda a mensagem"**, com "Eu mando" e "A extensao manda sozinha",
e vive no topo do Automatizado e na Config. Sao sete textos de tela mais tres comentarios. A
licao de 28/10 (ao trocar o nome de uma coisa na tela, grep pelo nome ANTIGO) vale tambem para
as travas.

### O QUE NAO MUDOU

**Nenhuma trava afrouxou.** A da tecla 4 continua certa fora da rodada: ali `esperarVoceEnviar`
nao espera (ele clicou em Inserir, o texto esta la), entao concluir fecharia sem a pergunta ter
saido. O que mudou foi o NOME e o ENDERECO.

Regua 0,9. Modo Normal. Conferencia do canal desligada. Modo "Eu mando" ligado. Fecho por
cortesia ligado. Boas-vindas em tom neutro. A ordem dos cartoes nao mudou. O quadro nao foi
tocado.

### O QUE FICOU EM ABERTO

- **A imagem junto da mensagem do momento esta LIGADA e nao pode funcionar aqui.** O envio
  aprendido e de `api.mobiliza.app` (20/09) e `page-mob.enviarImagem` recusa. Nao quebra a
  rodada (cai para texto), mas registra "a imagem NAO saiu" a cada envio. Lido no codigo, nao
  medido ao vivo — medir exigiria mandar imagem para alguem
- **O veredito nao bate com o log:** "0 enviado(s), 2 pulado(s)" com uma linha de contato so.
  Nao diagnosticado
- **As rodadas dos Novos, Outros, Reabrir e do Disparo abrem `confirm()` nativo**, e por isso
  nao da para roda-las daqui. A das Minhas nao tem confirm e foi a que rodou

Prova: tirar o `data-fica` derruba 1 assercao; voltar "atualize em Config" derruba 3; voltar
o nome velho da trava derruba 2.

## 2026-10-31 - v3.250.0 - o clique da aba Novos nao achava o botao

### O QUE VOCE PRECISA FAZER

1. `chrome://extensions` -> **recarregar** a extensao
2. **F5** na aba do mobiliza.me (o gancho da pagina so troca no F5)
3. Confira **3.250.0** na linha pequena do topo do painel (`encaixado na aba`)
4. Comecar pelos Novos deve deixar a aba **Novos** verde. Se nao achar o botao, a rodada
   para e diz, em vez de seguir em Todas

### O QUE MUDOU

A 3.249 pedia a aba Novos, e o clique nao achava o botao. O texto medido na tela e
`Novos78`, o numero colado no nome, e o codigo so aceitava `Novos 78` com espaco. O clique
voltava que a aba nao existia, e a rodada abria quem ja estava desenhado em Todas. Agora o
espaco e opcional. Se a aba nao for achada, a rodada para.

### O QUE NAO MUDOU

A consulta continua sendo as conversas abertas. Minhas continua sendo a fila que ele ja
assumiu. Regua 0,9. Modo Normal. Conferencia do canal desligada. Envio automatico
desligado. Boas-vindas em tom neutro.

Prova: exigir o espaco de novo derruba 2 assercoes, uma no dom-mob e uma na copia do gancho.

## 2026-10-31 - v3.249.0 - a rodada dos novos abre a aba Novos

### O QUE VOCE PRECISA FAZER

1. `chrome://extensions` -> **recarregar** a extensao
2. **F5** na aba do mobiliza.me
3. Confira **3.249.0** na linha pequena do topo do painel (`encaixado na aba`)
4. Na aba Automatizado o botao agora e **Comecar pelos Novos**. A rodada clica a aba Novos
   da plataforma antes do primeiro contato. Nao aperte Comecar por ele
5. Se o campo deste atendimento ainda tiver o "Seja bem-vindo" antigo, apague. Nao de Enter

### O QUE MUDOU

A tela da plataforma voltou a ter a aba Novos (ao lado de Minhas e Todas). O botao do painel
ainda dizia "nao atendidas" e a rodada abria Todas, porque o mapa de 28/10 mandava a fila
aberta para la. Agora o botao diz Novos e o primeiro da fila troca a lista para essa aba
antes de abrir. A consulta continua sendo as conversas abertas que ninguem assumiu.

### O QUE NAO MUDOU

Regua 0,9. Modo Normal. Conferencia do canal desligada. Importacao continua nao
contando como retorno. Envio automatico continua desligado. Fecho por cortesia
continua ligado. Boas-vindas continuam em tom neutro. Minhas continua sendo a fila
que ele ja assumiu. A ordem dos cartoes nao mudou.

Prova: o mapa `Novos: 'Todas'` de volta derruba 1 assercao (`pediu a aba Novos ao gancho (Todas)`).

## 2026-10-31 - v3.248.0 - boas-vindas em tom neutro

### O QUE VOCE PRECISA FAZER

1. `chrome://extensions` -> **recarregar** a extensao
2. **F5** na aba do mobiliza.me
3. Confira **3.248.0** na linha pequena do topo do painel (`encaixado na aba`)
4. Apague o texto que ja esta no campo deste atendimento. E o "Seja bem-vindo" antigo.
   Nao de Enter por cima dele

### O QUE MUDOU

As boas-vindas saiam "Seja bem-vindo" e "atende-lo" quando o nome nao decidia o genero.
Agora a saudacao e "Que bom ter voce aqui!" e o pedido e "para eu atender melhor".
"Boa noite" continua na frente. O formulario Nome, Cidade continua para quem ainda nao
tem cadastro. O texto que ja estava gravado no navegador e reescrito na hora de enviar.

### O QUE NAO MUDOU

Regua 0,9. Modo Normal. Conferencia do canal desligada. Importacao continua nao
contando como retorno. Envio automatico continua desligado. Fecho por cortesia
continua ligado. Mensagem do momento de outro dia continua travada. "todo mundo e
bem-vindo" em outras respostas nao muda.

Prova: `saudacaoNeutra` devolvendo o texto intacto derruba 6 assercoes.

## 2026-10-31 - v3.247.0 - momento de outro dia e desilusao

> **Esta e a entrada de passagem de contexto.** Se a versao do `manifest.json` for maior que
> **3.247.0**, ela envelheceu: confira antes de confiar e **reescreva-a**, nao acrescente uma
> segunda.

### O QUE VOCE PRECISA FAZER

1. `chrome://extensions` -> **recarregar** a extensao
2. **F5** na aba do mobiliza.me
3. Confira **3.247.0** na linha pequena do topo do painel (`encaixado na aba`)
4. Abra a aba Automatizado. Se a mensagem do momento ainda fala de quinta-feira ou de 29 de
   outubro, o cartao avisa em vermelho. Atualize o texto. Enquanto estiver vencido, a rodada
   nao manda a tecla 5
5. Apague o texto que ja estiver no campo deste atendimento. Nao de Enter por cima dele

### O QUE MUDOU

Num sabado a rodada colocou no campo o texto salvo de quinta-feira, 29 de outubro. A tecla 5
so olhava variavel faltando. Agora um dia da semana em tom de saudacao, ou uma data que ja
passou, trava a tecla, avisa na Config e no comeco da rodada. Convite futuro ("2 de novembro",
"domingo tem encontro") continua valendo.

Quem escreveu que nao acredita mais no Brasil caia como denuncia: "estamos atentos", ou a IA
se abstinha e o fallback mandava a mensagem do momento — a segunda do dia, depois de um texto
nosso das 14:04. Agora e desabafo: tecla 6, resposta calorosa, sem formulario e sem abstencao.
Se ja falamos hoje e ela respondeu com conteudo, a mensagem do momento nao sai de novo.

### O QUE NAO MUDOU

Regua 0,9. Modo Normal. Concordancia do tratamento. Conferencia do canal desligada.
Importacao continua nao contando como retorno. Envio automatico continua desligado.
Fecho por cortesia continua ligado. Emoji na primeira visita continua na mensagem do
momento, se o texto dela for de hoje. "Boa tarde" na primeira visita continua nas
boas-vindas. A rodada continua sendo uma passada.

Prova: `datasForaDeHoje` devolvendo null derruba 10 assercoes. Desligar o ramo politico
derruba 13.

## 2026-10-31 - v3.246.0 - quem so agradeceu depois da nossa e concluido

> **Esta e a entrada de passagem de contexto.** Se a versao do `manifest.json` for maior que
> **3.246.0**, ela envelheceu: confira antes de confiar e **reescreva-a**, nao acrescente uma
> segunda.

### O QUE VOCE PRECISA FAZER

1. `chrome://extensions` -> **recarregar** a extensao
2. **F5** na aba do mobiliza.me
3. Confira **3.246.0** na linha pequena do topo do painel (`encaixado na aba`)
4. Na aba Automatizado, a caixa nova nasce marcada: "Concluir sozinho quem so agradeceu ou
   retribuiu depois da nossa resposta (sem mandar nada)"
5. Na proxima rodada, "Gratidao", "Boa tarde obrigado igualmente", "valeu, tmj" e um emoji
   de volta, depois da nossa e dentro do limite de horas, sao assumidos e resolvidos sem
   mensagem. "Boa tarde" sozinho, no dia seguinte e ainda dentro dessa janela, tambem.
   Na primeira visita, "Boa tarde" continua nas boas-vindas

### O QUE MUDOU

Quem so retribuiu depois da mensagem do momento ficava aberto. No mesmo dia a rodada as
vezes concluia por acaso. No dia seguinte, com mensagem do momento nova, mandava de novo.
A guarda troca essa decisao pela tecla 3, antes de chamar a IA. Pergunta, pedido, desabafo,
audio e link nao fecham. A caixa desmarcada desliga.

A falha ao resolver deixou de sair como "mas undefined".

### O QUE NAO MUDOU

Regua 0,9. Modo Normal. Concordancia do tratamento. Conferencia do canal desligada.
Importacao continua nao contando como retorno. Envio automatico continua desligado.
Emoji na primeira visita continua na mensagem do momento. Desabafo continua na tecla 6.
A rodada continua sendo uma passada: quem responde depois dela fica para a proxima.

Prova: `cortesiaDeFechamento` devolvendo null derruba 18 assercoes.

## 2026-10-31 - v3.245.0 - desabafo e emoji na mensagem do momento

> **Esta e a entrada de passagem de contexto.** Se a versao do `manifest.json` for maior que
> **3.245.0**, ela envelheceu: confira antes de confiar e **reescreva-a**, nao acrescente uma
> segunda.

### O QUE VOCE PRECISA FAZER

1. `chrome://extensions` -> **recarregar** a extensao
2. **F5** na aba do mobiliza.me
3. Confira **3.245.0** na linha pequena do topo do painel (`encaixado na aba`)
4. Apague o texto que ja estiver no campo deste atendimento. Nao de Enter por cima dele
5. Primeira visita so com emoji, figura ou sticker, e com a mensagem do momento preenchida:
   sai essa mensagem, nao as boas-vindas. "Boa tarde" continua recebendo as boas-vindas, agora
   em primeira pessoa ("Em que posso ajudar?", sem "equipe")
6. Briga na familia, sofrimento, raiva ou agressao vai para a tecla 6. Sem formulario, sem
   pergunta, e sem aula de 2027 quando a pergunta foi so o cargo. O 190 so entra se houve
   agressao, e no fim

### O QUE MUDOU

Dois casos da lista que a 3.244.0 nao cobria.

- O desabafo pessoal caia na IA como problema ou denuncia. "governador ou deputado" puxava o
  dossie e a resposta saia com secretaria, janeiro de 2027, a historia recontada e uma pergunta.
  Agora a tecla 6 recebe a linha do desabafo: calor, primeira pessoa, cargo em uma frase se ela
  perguntou, e o formulario fica de fora
- So emoji na chegada casava as boas-vindas, porque essa caixa fica acima da reacao. O quadro
  gravado nao recebe condicao nova sozinho, entao a mesma troca mora no codigo. Sem mensagem do
  momento configurada, as boas-vindas continuam. O texto gravado que ainda diz "equipe" e
  reescrito na migracao e de novo na hora de enviar

### O QUE NAO MUDOU

Regua 0,9. Modo Normal. Concordancia do tratamento. Conferencia do canal desligada.
Importacao continua nao contando como retorno. Envio automatico continua desligado.
`interesse-conteudo` continua na voz da equipe. Os tres achados que ficaram de fora na 3.244
continuam de fora.

Prova: `momentoNoGesto` devolvendo null derruba 3 assercoes, as do quadro gravado.

## 2026-10-31 - v3.244.0 - corrente, rascunho vazio e a chave do modelo

> **Esta e a entrada de passagem de contexto.** Se a versao do `manifest.json` for maior que
> **3.244.0**, ela envelheceu: confira antes de confiar e **reescreva-a**, nao acrescente uma
> segunda.

### O QUE VOCE PRECISA FAZER

1. `chrome://extensions` -> **recarregar** a extensao
2. **F5** na aba do mobiliza.me
3. Confira **3.244.0** na linha pequena do topo do painel (`encaixado na aba`)
4. Com so a chave da OpenAI e o rascunho no gpt-5.6-luna, "Chamar a IA" tem de estar ligado.
   O aviso, se a chave faltar, diz qual casa e qual modelo
5. Corrente ou denuncia repassada: a tecla 1 some. A tecla `c` agradece uma vez, sem pedir
   dados e sem concluir. A rodada nao aperta a `c` sozinha
6. Depois de "Chamar a IA", o texto fica na caixa do cartao. "Por no campo de novo" usa essa copia

### O QUE MUDOU

Cinco falhas da 3.243.0, a lista da v9:

- Corrente ja agradecida e um "E ai?" de novo: o modelo devolvia texto vazio com
  "nao ha o que responder", e a tela dizia so "a IA nao devolveu rascunho". A abstencao
  agora chega, e a regra pede uma frase neutra em vez de deixar o campo vazio
- Recusa do modelo aparece com o texto da recusa, nao com a frase generica
- "Chamar a IA", a tecla 8 e o rascunho usam a chave do modelo do rascunho. Cidade e
  etiquetas continuam na chave das conferencias
- A copia do rascunho no painel sobrevive ao redesenho
- Sem a IA, a corrente nao cai na tecla 1 (agradecimento com nome, modelo de conteudo e
  concluir). O formulario do rascunho tambem nao fecha corrente nem denuncia

### O QUE NAO MUDOU

Regua 0,9. Modo Normal. Concordancia do tratamento. Conferencia do canal desligada.
Importacao continua nao contando como retorno. Boas-vindas com cidade na ficha continua
sem pedir o cadastro. Nao religuei envio automatico.

Tres achados da lista ficaram de fora, de proposito: horario igual da rajada e da nossa
resposta, o botao manual jogar fora o texto quando a IA se abstem sem pergunta pendente,
e o botao manual nunca pedir o cadastro fora da rodada.

## 2026-10-31 - v3.243.0 - boas-vindas pedindo o que o cadastro ja tem

> **Esta e a entrada de passagem de contexto.** Se a versao do `manifest.json` for maior que
> **3.243.0**, ela envelheceu: confira antes de confiar e **reescreva-a**, nao acrescente uma
> segunda.

### O QUE VOCE PRECISA FAZER

1. `chrome://extensions` -> **recarregar** a extensao
2. **F5** na aba do mobiliza.me
3. Confira **3.243.0** na linha pequena do topo do painel (`encaixado na aba`)
4. Apague o texto que ficou no campo deste atendimento e siga a rodada. No proximo contato
   com cidade de municipio na ficha, as boas-vindas saem sem pedir nome e cidade

### O QUE MUDOU

A troca para o texto "ja temos o cadastro" escolhia outro modelo. O que esta salvo no
navegador e a redacao sua: se ela ainda pede nome e cidade, trocar o modelo nao muda a frase.
Na rodada, com a cidade da ficha sendo um municipio, essa frase sai antes de o texto ir para
o campo. A saudacao e o "em que podemos ajudar" ficam. Fora da rodada, o clique no cartao
continua mandando o texto que voce escolheu. Importacao continua nao contando como retorno:
a apresentacao sai, o pedido de dados e que nao.

### O QUE NAO MUDOU

Modo Normal, regua 0,9, concordancia do tratamento, conferencia do canal desligada.

## 2026-10-31 - v3.242.0 - modo Campanha ou Normal, e o dossie de orgaos

> **Esta e a entrada de passagem de contexto.** Se a versao do `manifest.json` for maior que
> **3.242.0**, ela envelheceu: confira antes de confiar e **reescreva-a**, nao acrescente uma
> segunda.

### O QUE VOCE PRECISA FAZER

1. `chrome://extensions` -> **recarregar** a extensao
2. **F5** na aba do mobiliza.me
3. Confira **3.242.0** na linha pequena do topo do painel (`encaixado na aba`)
4. Na aba Config, o primeiro cartao depois do candidato e **Modo: Campanha / Normal**.
   O padrao e Normal. Campanha volta o texto e o fluxo de anuncio de antes de 25/10

### O QUE MUDOU

Voce pediu o modo campanha e o modo normal, e o caminho certo quando o assunto e de outro
orgao. Em Normal a rodada nao trata clique de anuncio como chegada de campanha, "Dia 25" sai
da tira do Facebook, e "quer trabalhar na campanha" some da lista (o texto guardado continua
no editor). Pedido de telefone do governador, do prefeito ou de secretario vai para a IA, com
o contato oficial do orgao quando a conversa pede — so o que foi conferido na pagina do orgao.
O Gabinete do Governador de hoje e o do Eduardo Leite; Zucco assume em 06/01/2027.

A frase de repasse, quando o assunto e nosso, e "passo para o responsavel pela agenda" com o
nome do perfil. "nossa equipe" e trocada por essa frase. Prometer que chega ao deputado, falar
de urgencia, ou misturar o contato do orgao com um repasse para o nosso lado, barra o envio
sozinho. No modo Eu mando o texto continua no campo para voce ler.

O resultado da Presidencia nao foi escrito em lugar nenhum. A IA nao afirma.

### O QUE NAO MUDOU

A regua continua em 0,9. O nome do cadastro continua concordando o tratamento, sem ser escrito.
Helena nao conta como prova de retorno. A conferencia do canal continua desligada.

## 2026-10-30 - v3.241.0 - o nome concorda o tratamento

> **Esta e a entrada de passagem de contexto.** Se a versao do `manifest.json` for maior que
> **3.241.0**, ela envelheceu: confira antes de confiar e **reescreva-a**, nao acrescente uma
> segunda.

### O QUE VOCE PRECISA FAZER

1. `chrome://extensions` -> **recarregar** a extensao
2. **F5** na aba do mobiliza.me
3. Confira **3.241.0** na linha pequena do topo do painel (`encaixado na aba`)
4. Abra de novo um contato cujo primeiro nome e de mulher. A boas-vindas tem de sair
   "bem-vinda" e "atende-la". O nome dela nao entra na mensagem

### O NOME DECIDE O GENERO, E NAO E ESCRITO

Voce: *"a plataforma tem o nome da pessoa e a resposta veio como bem-vindo, genero errado"*.

A regra de 06/09 mandava a IA ignorar o nome do cadastro para o genero. Ela obedeceu, e o
texto de fabrica das boas-vindas e masculino. Agora o primeiro nome, quando da para saber,
troca "bem-vindo" e "atende-lo" na hora em que o texto e montado — na resposta pronta e no
rascunho da IA. Sem certeza, o texto fica como esta. "todo mundo e bem-vindo" nao muda.

**A prova:** tirando a troca de dentro do `render`, caem 2 assercoes.

### HISTORICO DESTA DATA — v3.240.0, a eleicao acabou e o rascunho tem corte

1. As teclas 1, 2, 3 da conferencia continuam no ar. **1** e a mensagem do momento
2. A cidade ja grava. O cartao da plataforma so mostra o valor depois de fechar e abrir o contato

### O QUE MUDOU

A regra 19 ainda dizia que o 2o turno de 25/10 estava acontecendo. Ele ja foi. O rascunho nao
pede mais voto, nao trata oferta de evento como "o dia 25" e nao e barrado por dizer que a
eleicao acabou. A trava antiga continua valendo so para uma data anterior a 26/10, que e o que
os testes da print de 15/10 ainda exercitam.

O esquema do rascunho ja prometia "abaixo de 0,9 alguem le antes" e ninguem cobrava. Agora
cobra, no envio sozinho. O numero e 0,9, o mesmo da frase do esquema. Confianca que nao veio
tambem fica para leitura. No modo **Eu mando** isso nao muda a espera: o texto continua no
campo ate o Enter. Trava dura (promessa, marcador, afirmar que ja fizemos) continua barrando
os dois modos.

Quem ja recebeu mensagem nossa volta a ser tratado como conhecido mesmo se a conversa se
perder de novo. A chave e o telefone, daqui para a frente — nao recupera o historico de antes
da migracao. Etiqueta **Sem Retorno** e **Sem Interesse** tambem contam. Helena nao conta
(513 de 600, nao medido como atendimento). Importante nao conta. Importacao nunca conta.

### HISTORICO DESTA DATA — v3.239.0, a cidade voltou a gravar

Voce confirmou: a cidade estava gravada; o cartao da plataforma so atualizou depois de fechar
e abrir o contato. Nao use esse cartao para verificar.

### A CIDADE ERA RECONHECIDA E NAO ERA GRAVADA

Voce pediu: *"preciso que a funcao de identificar cidade e preencher volte a funcionar"*.

O reconhecimento nao tinha parado. Quem parou foi a **porta da gravacao**: o preenchimento
automatico, o botao Salvar e a propria escrita exigiam o contrato aprendido na plataforma
velha. Aqui nao ha contrato para aprender — a cidade e a coluna `cidade`, e a escrita ja
desviava para ela. Com a porta fechada, o palpite nascia e nada era perguntado nem gravado.

Agora as tres portas leem a mesma funcao. Na plataforma nova a gravacao esta liberada. Na
velha, o contrato continua obrigatorio. A regra de sempre fica: cidade de palpite **nao grava
sem a caixa** (ou sem a IA, quando ela esta ligada para isso).

**A prova:** tirando o desvio da plataforma nova, cai 1 assercao.

Voce confirmou no mesmo dia: a cidade gravou, e o cartao da plataforma so mostrou depois de
fechar e abrir o contato.

### AS TECLAS TROCAM O TEXTO E ENVIAM — e o resto nao mexe na rodada

Voce pediu: *"no modo automatizado onde ele para para eu conferir o texto crie uma popup que
tenha o numero 1, 2, 3 e a opcao de adicionar mais"*, e *"a opcao 1 deve ser a mensagem do
momento"*. No mesmo pedido: remover etiqueta e corrigir o contato **nao termina a rodada nem
faz acao nenhuma** ate o clique em enviar ou o Enter.

A tecla 1 le a mensagem do momento na hora (com a variacao que sairia na tecla 5). As outras
ficam em `atalhosDaConferencia`. Numero apertado **dentro de um campo do cadastro** e so um
numero. No campo de mensagem, o numero troca o rascunho e envia.

O clique deixou de ser "qualquer botao perto do campo". Etiqueta e salvar contato moram no
mesmo bloco da conversa, e a conta antiga de seis ancestrais tratava o X da etiqueta como o
aviao. Agora so conta botao na **altura do campo e a direita do texto**. Clique que nao
esvazia o campo nao pula nem conclui. O Enter continua sendo o outro gatilho.

**A prova:** reintroduzindo o clique por ancestral, cai a assercao da etiqueta. Reintroduzindo
o pulo quando o clique nao esvazia o campo, cai a outra. Uma cada.

### QUEM E CONTATO NOVO — ainda esperando a sua conferencia (v3.237.0)

### "NAO ESTA RECONHECENDO QUEM E CONTATO NOVO" — eram tres pernas, e duas estavam cegas

Voce escreveu: *"o fluxo nao esta reconhecendo quem e contato novo e quem nao e, veja o que esta
classificando como contato novo para ajustarmos"*.

Quem responde isso e **um sinal so** (`jaRespondemosAntes`), e e ele que escolhe o ramo da
**chegada** no quadro — a apresentacao e o recibo do anuncio. **Medido, perna por perna:**

```
temConversaAnterior   botao da tela velha      MORTA: o adaptador devolve false fixo — e esta certo
cidadeJaNoCrm         etiqueta pelo catalogo   CEGA: o catalogo aqui e 1.000 de 107.988 (0,93%)
state.nossas          mensagens nossas         deixou de provar: o historico se perdeu na migracao
```

**A perna da etiqueta era a armadilha do ASSESSOR na pior posicao possivel.** As duas metades dela
passam pelo catalogo, e aqui o catalogo e uma **amostra de 0,93%**: a etiqueta de cidade que nao
caiu nessa fatia nao entra, e o sinal fica falso **em silencio**. A pessoa se apresenta de novo —
e a print da Rosa (05/09) voltando por outra porta. O teste que trava aquela armadilha nao pegava
esta, porque ele procura a FORMA do defeito dentro do `panel.js`, e esta mora no `tags.js`.

### AS SUAS DUAS CORRECOES MUDARAM A CONTA

*"Nao existe conversa anterior mais porque e plataforma nova e historico de conversas se perdeu,
mas cidades ainda existem na descricao do contato."*

A primeira metade **mata a terceira perna como prova**: a conversa aqui comeca na troca de
plataforma, entao quem voce atendeu por meses no mobiliza.app chega com a conversa vazia e passa
por contato novo. A segunda metade diz o que sobreviveu: **o cadastro**.

**Agora sao duas pernas novas:**

- **a ETIQUETA de cidade lida do CONTATO**, nao do catalogo — e **aditiva**, as duas antigas
  ficaram, entao o mobiliza.app nao muda em nada
- **o CAMPO Cidade do cadastro**, que e a sua decisao. Exige confianca **exata** (o mesmo corte do
  formulario, de ontem): o campo e livre, e esta extensao ja gravou `vt.tiktok.com` nele

### A GUARDA DA IMPORTACAO, E POR QUE ELA NAO ERA OPCIONAL

Ontem eu medi e escrevi no CLAUDE.md que **cidade de importacao nao responde "ela ja veio
antes?"**: sao **132 contatos** que entraram em lote com o campo preenchido e com quem ninguem
falou. Sem guarda, eles passariam por gente ja atendida e **perderiam a apresentacao**, que e
justamente o que eles precisam.

Entao `origem` passou a atravessar o adaptador (medido na base: `helena 513 | mocao 188 |
importacao 132 | evento 48 | manual 10 | app_mobile 7 | formulario 2`, em 600 contatos), e a
perna do campo **nao conta para `importacao`**. **Vazio e desconhecido, nunca "importado".**

**O custo e o de 05/09 e e real:** contato com cidade no cadastro, conversando pela primeira vez,
recebe a mensagem do momento em vez das boas-vindas.

**O que eu NAO medi:** quantos contatos da sua base viram de lado. Isso exige consultar a base na
sua aba — se deixar a plataforma aberta, eu meco.

**A prova:** reintroduzindo os tres defeitos (a perna da etiqueta, a guarda da importacao e o
`origem` no adaptador), **caem 6 assercoes**.

### O ANUNCIO DE HOJE DO ZUCCO ENTROU NO DOSSIE

Pedido seu: *"atualize o dossie com o anuncio de hoje do zucco"*.

**O que eu achei e confirmei:** Zucco anunciou em **29/10/2026** o **Capitao Martim para a
Secretaria de Protecao e Defesa Civil**, e o governo toma posse em **06/01/2027**. Isso esta
`[CONFIRMADO]` porque veio de **cinco veiculos independentes** — Jornal do Comercio, Brasil de
Fato, SBNews RS, AgoraRS e Grupo A Hora. No mesmo dia sairam General Rogerio Siqueira (Obras),
Rafael Orozco (PGE) e Luis Carlos Heinze (projetos estrategicos); os cinco primeiros nomes foram
em 27/10.

**O que ficou `[CONFERIR]`, porque apareceu em UMA fonte so:** a prioridade que voce declarou
(ampliar a estrutura da defesa civil), a permanencia do **Cel. Boeira** na coordenacao e **a sua
vaga na Assembleia ir para a primeira suplente, Eliana Bayer**. Nesta ultima o que falta nao e a
fonte: e a **mecanica** — licenciar-se do mandato e renunciar sao coisas diferentes, com
consequencias diferentes para quem assume. A IA nao afirma nenhuma das tres.

### A COISA QUE MAIS IMPORTA: HOJE VOCE E DEPUTADO

O cargo foi **ANUNCIADO** e comeca em **janeiro**. Entao a IA diz *"foi anunciado"*, *"foi
indicado"* ou *"vai assumir em janeiro"* — e **nunca** *"ele e secretario"* nem *"ele esta na
Defesa Civil"*. E a familia do *"ja encaminhei seu pedido"* (06/09): afirmar como feito o que
ainda nao aconteceu, **num fato que o eleitor confere no jornal**. A secao do dossie se chama
ANUNCIADO de proposito, e ha teste travando isso.

**E a pasta cria uma classe de pedido NOVA.** A partir de hoje vai chegar gente pedindo emprego na
Defesa Civil, obra, vistoria, prioridade e socorro em enchente. O dossie escreveu as regras:

- **nenhuma promessa** de vaga, contratacao, estagio, indicacao, obra, verba, vistoria ou
  atendimento — a regra 12 e a Lei 9.504/97 nao mudaram, e o governo nem tomou posse
- **quem esta em emergencia AGORA** vai para a **Defesa Civil do municipio** e para **193** e
  **199**: a defesa civil estadual ainda e do governo atual, nao sua
- **quem parabeniza recebe agradecimento, e nada mais** — nao e gancho para falar de plano nem de
  estrutura, que nao estao decididos
- pergunta sobre o que voce vai fazer na pasta: **vou verificar**, sem inventar

### O GATILHO ERA OBRIGATORIO — TRES PERGUNTAS NAO PUXAVAM O DOSSIE

Fato novo no dossie sem gatilho e fato que a IA nunca le (a licao de 10/09). **Medido antes de
escrever**, de oito perguntas que este anuncio gera:

```
nao puxava:  "ele vai assumir a Defesa Civil?"
nao puxava:  "parabens pela secretaria!"
nao puxava:  "vi no jornal que ele foi nomeado, procede?"
```

Sem o arquivo no prompt a IA escreveria de cabeca sobre um cargo que voce ainda nao ocupa — o erro
do Van Hattem (08/09) num assunto novo. Depois do gatilho: **8 de 8 puxam**, e o ruido desta base
(*"Deus abencoe"*, *"quero o material"*, *"preciso de remedio"*) **continua nao puxando**.

**A prova:** tirando o gatilho, **caem 3 assercoes** — exatamente as tres perguntas acima.

### "SEMPRE QUE APERTO BACKSPACE A RODADA PARA" — o campo era o gatilho, e cada tecla sua o mudava

Voce escreveu: *"o gatilho continua errado, sempre que aperto a tecla de backspace a rodada para;
o gatilho e eu clicar em enviar ou apertar enter"*.

**Voce estava certo, e o numero e feio.** A espera testava se *"o texto continua no campo"* com
`includes` dos **vinte primeiros caracteres**. Medido com o texto de uma resposta pronta, de SETE
edicoes comuns **CINCO** derrubavam o teste:

```
true   intacto                        true   backspace no FIM
false  backspace no MEIO dos 20       false  backspace no COMECO
false  apagou uma palavra do comeco   false  trocou "Bom dia" por "Boa tarde"
false  selecionou tudo e apagou
```

E com o texto ja visto no campo, isso caia direto no ramo do *"voce apagou"*: **corrigir o
rascunho encerrava a espera**. Corrigir e exatamente o que este modo existe para voce fazer.

**Agora a espera olha SO O ATO** — o Enter no campo de mensagem ou o clique no botao ao lado,
os dois exigindo teclado/mouse de verdade. O texto pode ser apagado inteiro e digitado de novo:
**nada disso decide nada.** Quem encerra sem ato e o **Parar**, o **Esc** ou o teto de dez
minutos, e a barra agora diz isso: *"Se nao for enviar, aperte Parar."*

**O campo vazio nao saiu — virou CONFIRMACAO, depois do ato.** O ato diz que voce mandou; o campo
esvaziar diz que a plataforma aceitou (com 8s de folga, porque ela nao limpa a caixa no mesmo
instante). Dando Enter com o campo ainda cheio, **nao concluo** e digo por que — e o caso do
canal fora do ar, em que o Enter sai e a mensagem nao.

**A licao que ficou escrita:** campo de texto que VOCE edita nao serve como gatilho de nada — cada
tecla sua muda aquele valor, entao qualquer regra que compare o conteudo decide no meio da sua
digitacao. O que serve e o ATO, que acontece uma vez.

**A prova:** pondo de volta um caminho que olha o campo antes do ato, **cai 1 assercao**.


### SOBROU UMA PASTA SO — e a frase do CLAUDE.md sobre o OneDrive morreu

Voce escreveu: *"exclui as copias ficou so o atualizado"*.

Medido depois de voce apagar:

```
Documents\GitHub\WhatsFill+IA ......... manifest WhatsFill+IA 3.234.0, .git, .cursor/  <- a unica
Documents\GitHub\WhatsFill ............ nao existe mais
OneDrive\Documents\GitHub\WhatsFill ... so um .git, nada dentro (git ali recusa: "not a git repository")
```

**O risco das tres pastas acabou** — era a armadilha do *"o fix nao funcionou pode ser o fix nao
chegou"*. E o CLAUDE.md dizia *"o Chrome carrega de OneDrive/Documents/GitHub/WhatsFill"*: aquela
pasta esta vazia, entao a frase deixou de ser verdade e foi corrigida la. **Quem responde de onde
o Chrome carrega hoje e o "Carregado de" do `chrome://extensions`, e so voce le isso.**

As regras do Cursor (`.cursor/rules/`) estao na pasta certa: as duas de `alwaysApply: true` entram
em toda conversa sozinhas; `@medir`, `@consertar`, `@provar` e `@fechar` voce chama digitando.

### "ENCERRADA PREMATURAMENTE NOVAMENTE" — um contato virou erro da fila

Voce escreveu: *"rodada foi encerrada prematuramente novamente"*.

**Medido na barra, com a extensao ja na 3.233.0:** `1 enviado, 5 pulados, percorri 2 de 7.
Parei em <contato>: "Boas-vindas (ja temos o cadastro)" (ramo do fluxo) nao saiu`.

`sendTemplate` devolveu `false` (a mensagem daquele contato nao saiu) e o ramo do fluxo
transformou isso em `erro`. **`erro` encerra a rodada inteira** — os outros cinco nem abriram.
O rascunho da IA, no mesmo caso, ja pulava e seguia. Este caminho nao.

Agora os cinco retornos de "nao saiu" da rodada pulam o contato, escrevem o motivo de verdade
(variavel faltando, texto que nao apareceu, voce apagou) e abrem o proximo. So o botao Parar
encerra. Campo vazio **antes** de o texto ter aparecido nao conta mais como "voce apagou".

### "EU MANDEI A MENSAGEM E ENCERROU" — a leitura do ato estourava

Voce escreveu: *"rodada encerrando sem eu pedir, eu mandei a mensagem e encerrou era para
continuar pro proximo contato"*.

**Medido na barra, com a mensagem ja na conversa as 10:38 e o atendimento ainda aberto:**
`Parei em <contato>: page.ultimoAtoDeEnvio(...).catch is not a function`.
0 enviados, 2 pulados, 1 de 4 abertos. O prefixo "Parei em" so nasce quando o contato volta
`erro` — por isso a rodada parou em vez de seguir.

**A causa:** no modo "Eu mando", quando o campo esvazia, o painel pergunta se houve Enter ou
clique. Na aba encaixada essa funcao devolve o objeto na hora (`{em, como}`). O codigo chamava
`.catch` nesse objeto. Objeto nao tem `.catch`: TypeError, que sobe como erro e **encerra a
rodada inteira** — com o texto ja no WhatsApp. No modo janela a mesma funcao devolve promessa;
`await` dentro de `try` cobre os dois, e uma leitura que falha vira "sem ato" em vez de parar
a fila.

Aquele atendimento ficou **em atendimento**: a rodada quebrou antes de concluir. Conclua esse
na mao, ou deixe a proxima rodada pegar de novo.

### APAGAR NAO E ENVIAR — o gatilho agora e o SEU ato

Voce escreveu: *"o texto foi pro box de conversa, eu olhei e vi que estava errado, apaguei, e a
automacao pulou ou concluiu; o gatilho continua errado, eu nao dei enter ou clickei pra enviar"*.

**Voce pagou um risco que estava escrito na tela — e isso e a prova de que avisar nao bastava.**
O modo "Eu mando" dava a mensagem por enviada quando o campo **esvaziava**, porque a plataforma
limpa a caixa ao enviar. So que isso vale numa direcao so: **enviar esvazia, e apagar esvazia
igual.**

Agora o painel observa **os dois atos que voce nomeou**: o **Enter no campo** e o **clique no
botao de enviar**. E exige **as duas coisas juntas** — o seu ato *e* o campo ficar vazio. O ato
diz que voce mandou; o campo vazio diz que a plataforma aceitou.

**Apagando o texto, ele diz isso e NAO conclui:** *"o texto saiu do campo e voce nao deu Enter nem
clicou em enviar — entendi que voce apagou, entao NAO conclui este atendimento"*, e segue para o
proximo contato.

**Um limite declarado:** o botao de enviar da tela nova nao tem gancho nenhum (nao ha `data-cy`
nesta plataforma), entao o clique e reconhecido por estar **perto do campo**. Se um dia ele deixar
de ser reconhecido, o custo e a rodada esperar os dez minutos e **pular** — nunca concluir errado.
Pelo Enter nao ha essa duvida.

### O QUADRADO VERMELHO SAIU DE CIMA DA CONVERSA — e ele estava desligado no codigo

Voce escreveu: *"eu deletei a mensagem errada e no mesmo momento deu erro"*.

A janelinha da rodada (⏹ / ▶) nascia **no centro da tela**, em cima das mensagens. O clique para
apagar a mensagem errada caia nela — e o log *"voce parou a rodada."*, com ponto final, **so esse
quadrado escreve**. Agora, sem posicao gravada, ela nasce no **canto de cima**, ao lado do painel;
arrastada uma vez, a sua posicao continua valendo. E o ⏹ passou a exigir clique de mouse de
verdade: Enter ou Delete com o botao em foco nao param mais a rodada.

**O conserto estava escrito e DESLIGADO:** a linha era `if (false && !state.settings.controlePos)`,
ou seja, codigo morto com um comentario em cima explicando por que ele precisava existir. **Quem
pegou foi o teste** — a assercao exigia a forma viva e acusou. Reintroduzindo o `false &&`, cai de
novo (medido: 2 assercoes caem, com o numero da largura junto).

### O CURSOR PASSOU A TRABALHAR DO MESMO JEITO

Pedido seu. `.cursor/rules/` tem seis arquivos: dois que valem sempre (o **metodo** e as
**armadilhas do ambiente**) e quatro que voce chama no chat — **`@medir`**, **`@consertar`**,
**`@provar`**, **`@fechar`** —, um por etapa.

**Comando de arquivo (`/nome`) eu NAO consegui confirmar nos docs oficiais** (a pagina devolve
404), entao nao inventei: os quatro passos sao regras manuais, chamadas com `@`. Isso esta
confirmado na documentacao.

**Os FATOS nao foram copiados para la**, de proposito — eles continuam so no `CLAUDE.md`, porque
duas copias da mesma armadilha divergem na primeira semana. As regras do Cursor carregam o
**metodo** e mandam abrir os arquivos.

Para outra IA ou outra ferramenta, ha `.cursor/PROMPT-AVULSO.md`: um bloco para colar como
primeira mensagem.

### "A ETIQUETA DE ASSESSOR PAROU DE FUNCIONAR" — e levou mais tres listas junto

Voce estava certo, e a causa nao era a regra: era **o rotulo da etiqueta nao resolver**.

O painel guarda as etiquetas do contato como **ids**, e ia buscar o nome delas num catalogo. Na
plataforma velha esse catalogo era a tabela de etiquetas inteira. **Aqui nao existe tabela de
etiquetas** — elas sao texto solto dentro do contato —, entao o catalogo so pode ser *"o que ja
apareceu numa fatia da base"*: **1.000 contatos de 107.988**. ASSESSOR e de uso interno e
praticamente nunca cai nessa fatia.

Resultado: o painel nao achava o nome, a lista nao casava, e **a regra morria em silencio** — sem
erro, sem linha no Andamento, com o contato indo para a IA como se nao tivesse etiqueta nenhuma.

**O mesmo buraco matava outras tres listas**: a que dispensa da fila, as que pulam o disparo e a
de endereco (o caso de material). E o sinal de *"ja veio por anuncio alguma vez"*.

O conserto e olhar o que o contato **ja traz**: aqui a etiqueta vem do banco com o nome dentro, e
o catalogo era um desvio que so podia perder informacao.

### "O GATILHO ESTA ERRADO" — voce estava certo, e o buraco era de ALCANCE

Voce pediu que o gatilho fosse **voce enviar**, e o que aconteceu na print foi a extensao encher a
caixa e parar ali.

**A espera pelo seu Enter existia desde a v3.224 e morava dentro do caminho da RESPOSTA PRONTA.**
O rascunho da IA nao passa por la: ele e texto livre e sai por outro caminho, o segundo ponto de
saida do painel. Entao o modo que voce acabou de pedir funcionava na tecla e era **ignorado pela
IA**, que seguia tentando mandar sozinha — e, nao conseguindo, encerrava a rodada.

Agora, com **"Eu mando"** marcado, a IA faz o que a resposta pronta ja fazia: escreve no campo,
**espera voce dar Enter**, e so entao conclui e abre o proximo. Com **"A extensao manda"** nada
muda — la quem envia e o painel, e nao ha Enter para esperar.

**O que o Andamento passa a dizer:** *"IA escreveu e voce mandou"*. Escrever *"a IA mandou"* num
envio que foi seu esconde o unico ato humano daquela passada.

**O sinal deixou de ser o campo esvaziar na v3.232** — apagar esvazia igual. O que conta e o
Enter ou o clique no botao, e o campo vazio junto. O paragrafo antigo desta entrada dizia o
contrario e envelheceu; a secao do topo desta versao e a que vale.

### E a rodada parava onde devia so pular

A outra metade da print: *"Parei em contato"*. A recusa por **um sinal so** (a protecao que impede
mandar a mensagem de uma pessoa para outra) estava escrita para **pular e seguir** — e so no
caminho dos **Novos**. O motor que atende as **tres** filas continuava chamando aquilo de erro, e
erro para a rodada inteira. Agora a decisao mora num lugar so e vale em todos os caminhos.

### A UNICA PENDENCIA: a gravacao no contato

A escrita de etiqueta e de campo entrou na **v3.229** e **nao foi confirmada**. Eu tentei medir e
fui **barrado** — era uma escrita no seu banco de producao, sem voce ter mandado, e barrar foi o
certo.

Entao o que esta no ar **nao e um palpite silencioso: e um palpite que se denuncia.** A gravacao
pede a linha de volta e compara; nao batendo, **estoura com o nome do campo** em vez de dizer
"Gravado".

| o que a barra disser | o que significa |
|---|---|
| *"Gravado: ..."* com os campos | funcionou |
| *"a plataforma aceitou e NAO gravou X"* | **errei o nome da coluna** — a mensagem diz qual |
| *"respondeu OK e NAO devolveu a linha"* | o filtro nao alcancou ninguem (tenant ou permissao) |

### O ARCO DE HOJE, em uma tabela

Dez relatos seus, e vale registrar porque **tres deles eram o mesmo defeito** e **quatro eram
coisa que eu mesmo tinha acabado de quebrar**:

| versao | o que voce viu | o que era |
|---|---|---|
| 3.209 | sobrepos em vez de empurrar | `fixed` nao obedece padding: o app e que precisava ser preso |
| 3.210 | erro ao inserir texto | era uma recusa escrita — e achei um defeito maior junto |
| 3.211 | exigindo modelo aprovado | duas travas de uma plataforma que nao tem modelo aprovado |
| 3.212 | travou e ficou parado | o "ver mais" mentia `ok: true` e o laco girava 20 vezes |
| 3.213 | abre e fecha sozinho | **a causa**: converter a linha duas vezes esvaziava a fila |
| 3.214/.215 | so pulando de contato | a barreira do candidato, certa e sem saida |
| 3.216 a .221 | varios | Dulce, modelo aprovado, folga na fila, o campo, a aba, o botao Assumir |
| 3.222 | erro nas nao atendidas | a **pressa**: assumia no mesmo quadro do clique |
| 3.223 | "a aba trocou de atendimento" | a MESMA pressa, num ponto acima do conserto anterior |
| 3.224/.225 | so escrever nao funcionava | a opcao existia; as rodadas e que recusavam rodar sem envio |
| 3.226/.227 | box pela metade, modo bloqueado | eu destravei as funcoes e esqueci as travas da TELA |
| 3.228 | botoes redundantes | dois iguais lado a lado, e um Parar que duplicava o flutuante |
| 3.229 | "Gravado: nada" | **nenhuma** escrita no contato tinha caminho |
| 3.230 | pediu cidade de quem ja tem | o formulario olhava a ETIQUETA, nunca o CAMPO |
| 3.231 | o rascunho da IA parado no campo | o modo "Eu mando" valia so para a resposta pronta |
| 3.232 | apaguei o texto e ele concluiu | o gatilho era o campo esvaziar, e apagar esvazia igual |
| 3.233 | mandei e a rodada encerrou | `.catch` no objeto do ato de envio estourava e virava erro |
| 3.234 | encerrou de novo, "nao saiu" | `false` do envio virava `erro`, e erro para a fila inteira |
| 3.234 | deletei a mensagem e deu erro | o quadrado vermelho nascia em cima da conversa — e estava desligado |
| 3.235 | backspace parava a rodada | o CAMPO era o gatilho, e cada tecla dele mudava o campo |
| 3.236 | — | o dossie ganhou o cargo na Defesa Civil, com o gatilho que faltava |
| 3.237 | nao reconhece contato novo | 2 das 3 pernas cegas: catalogo de 0,93% e historico perdido |
| 3.232 | a etiqueta de assessor parou | o rotulo saia de um catalogo que aqui e uma amostra de 0,9% |

**As tres licoes que eu escrevi para nao repetir:**

1. **Consertar o sintoma onde ele aparece nao conserta quem le a tela antes.** Eu pus a espera em
   `conversaDaTela`, e quem lia a tela primeiro era `processarNovo` — por isso voce reportou duas
   vezes a mesma coisa com nomes diferentes.
2. **Trava que nao deixa APERTAR e mais forte que a que recusa depois do clique** — e e a que
   escapa quando se procura pelo texto do erro, porque nunca chega a produzir erro.
3. **Ao criar um MODO que muda o que um botao faz, olhe os botoes VIZINHOS.** Dois deles podem ter
   virado o mesmo.

### O QUE ESTA NO AR

Painel no mobiliza.me, logado como Capitao Martim. Fila **Todas** (Pessoas). Modelo aprovado
desligado nesta plataforma. Conferencia do numero do candidato desligada (`auto.conferirCanal`).
Repasse de link nao pede o formulario; se ainda nao respondemos hoje, sai a mensagem do momento.
Modo de envio no box **"Quem manda a mensagem"**, na aba Automatizado.

**A tabela peca a peca mora no `CLAUDE.md`**, na secao da plataforma nova — uma so, porque duas
tabelas da mesma coisa divergem na primeira semana.

**NAO FACA, e cada uma destas custou uma print:**

- **nao afrouxe os dois sinais** da conversa aberta: assumir com um sinal so mexe no atendimento
  de outra pessoa;
- **nao religue `conferirCanal`** — ele desligou, e com uma instancia so na conta ela nao tem o
  que separar;
- **nao apare a grafia de etiqueta** com `.trim()`: `"SERRA "` tem 504 contatos e `"SERRA"` tem
  zero;
- **nao invente disparo para quem nunca escreveu**: aqui a conversa nasce da mensagem da pessoa;
- **nao aperte Enter no campo pela extensao** no modo "Eu mando" — o Enter e dele, e e ele que
  prova que a mensagem saiu;
- **nao rode uma rodada de centenas na conta dele so para diagnosticar**;
- **nao escreva no banco dele sem ele mandar** — a sonda de escrita foi barrada, e estava certo.

### O QUE NAO FUNCIONA AQUI, E POR QUE

- **Modelo aprovado nao existe nesta plataforma.** O canal e Z-API ("WhatsApp nao oficial"): sem
  janela de 24h e sem modelo da Meta. A lista vem vazia porque **a resposta certa e vazia** — e
  isso nao impede a rodada, que decide em 100% dos casos sem modelo nenhum.
- **Disparo para quem NUNCA escreveu: nao da.** Na plataforma velha a extensao criava a sessao;
  aqui a conversa so existe depois que a pessoa manda mensagem, e a funcao de envio exige o id da
  conversa. Eu **recuso** em vez de percorrer a lista sem mandar nada e contar como enviado.
- **Audio ENCAMINHADO deixou de ser reconhecido.** A deteccao dependia do relogio do WhatsApp e do
  tamanho do arquivo, e o banco novo nao tem nem um nem outro.
- **De qual anuncio a pessoa veio nao existe nas tabelas que a rodada le.** Sobra o TEXTO
  pre-preenchido, que ja e reconhecido — mas anuncio sem texto (o CONVERSE CONOSCO) deixa de ser
  reconhecivel. **Hoje isso quase nao morde:** em 1.500 mensagens de 12 horas, UMA tinha a forma
  de texto de anuncio. **Decisao sua; nao religo nada disso por conta propria.**
- **A conferencia de "de quem e o numero" esta DESLIGADA aqui**, a seu pedido. A caixa esta na aba
  Automatizado, junto dos botoes de comecar. Com uma instancia so na conta ela nao tem o que
  separar; havendo um segundo numero um dia, remarque — senao o texto de um candidato pode sair
  pelo numero do outro sem aviso.

### SE VOCE ABRIR UMA SESSAO NOVA

Leia, nesta ordem: `REGRAS.md`, esta entrada, o `CLAUDE.md` (a secao **"A PLATAFORMA MUDOU:
mobiliza.app -> mobiliza.me"**, que tem a tabela de em que pe esta a migracao) e o `README.md`.

**Tudo o que esta no CLAUDE.md ANTES daquela secao descreve a plataforma ANTIGA.** Continua
valendo enquanto ela estiver no ar, e **nada daquilo se aplica ao mobiliza.me** — a plataforma nao
foi atualizada, foi reescrita.

## 2026-10-26 - v3.200.0 - a plataforma mudou, e a migracao comecou pelo chao

> **Esta entrada ERA a de passagem de contexto e hoje e historia** (rotulo retirado em 28/10/2026).
> A de agora e a do topo. Duas entradas dizendo "ESTADO DE AGORA" fazem uma sessao nova ler a
> errada — e a errada aqui descreve uma migracao que ainda nao tinha nada no ar.

**A coisa mais importante deste registro:** o **mobiliza.app acabou**. A plataforma nova e o
**mobiliza.me**, e ela nao foi atualizada — foi **reescrita**. Medi a dele por dentro em 26/10 e a
secao 0 conta o que se sabe. **Nada do painel atual funciona la ainda**, e a extensao que esta no
ar continua sendo a do mobiliza.app, intacta.

O que foi ao ar hoje e **o chao da migracao**: o modulo que fala com a plataforma nova
(`src/lib/mob.js`), so de LEITURA, com teste e com a leitura provada ao vivo na base dele. **Ele
ainda nao tem gatilho nenhum** — nenhum botao do painel o chama, de proposito: o que vem depois
depende de uma escolha sua, e ela esta no fim da secao 0.

Abaixo da secao 0, as dezesseis secoes do **painel do Facebook**, que continua sendo a parte viva
da extensao e nao depende do mobiliza em nada.

---

## 0. A plataforma nova: o que foi medido, o que ja esta pronto e a escolha que falta (v3.198.0)

**Pedido dele:** *"atualize para utilizar na nova plataforma,
https://mobiliza.me/admin/interacoes/conversas, entre pela extensao claude se necessario"*.

### O tamanho da coisa, em uma tabela

| | mobiliza.app | mobiliza.me |
|---|---|---|
| frente | Angular + Material | **React + Vite** |
| dados | `api.mobiliza.app` | **Supabase / PostgREST**, direto do navegador |
| login | Bearer interceptado no mundo MAIN | **`localStorage`** (`sb-<ref>-auth-token`) |
| ganchos de tela | `data-cy` em tudo | **nenhum** |
| contato | campos com contrato APRENDIDO | `base_dados`, colunas de verdade |
| etiquetas | ids, rotulo repetido | coluna de texto |
| clientes | um | **varios (multi-tenant)** |
| canal | Z-API | Z-API (nao mudou) |

### A boa noticia, e ela e grande

**A cabeca da extensao sobrevive inteira.** O quadro, a tabela de regras, os detectores, o parser,
as cidades e COREDEs, os anuncios, os perfis, a IA e as suas respostas **decidem O QUE sai para o
eleitor, nao COMO** — mudaram as maos, nao a cabeca. Dois meses de decisoes suas continuam valendo.

**E metade das armadilhas mais caras do projeto some:** o contrato de escrita aprendido, o
*"a API responde 200 e ignora"*, as keys desalinhadas, o rotulo repetido das etiquetas, o
`Origin not allowed` e a interceptacao do token. Na base nova, cidade e uma coluna e etiqueta e
texto.

### O erro que a medicao impediu antes de existir

Escrevi a guarda obvia de "isto e grupo?" como `!!linha.grupo_id`. Medido na sua base:

```
conversas com external_chat_id terminando em @g.us ....... 109
dessas, com grupo_id preenchido ...........................   0
conversas com grupo_id preenchido na base inteira .........   0
```

**A coluna e nula sempre.** As 109 teriam entrado na fila como contato comum, e a rodada publicaria
resposta de atendimento dentro de grupos de dezenas de pessoas. Quem responde e o endereco do chat
(`@g.us`), que e o que a propria plataforma filtra. **Na duvida, e grupo.**

### O que esta no ar hoje

`src/lib/mob.js` — o unico arquivo que sabe como a plataforma nova e montada por dentro:

- le a sessao do `localStorage` e sabe dizer quando ela venceu;
- monta consulta com o **`tenant_id` obrigatorio** (sem ele a consulta e recusada aqui, antes de
  sair — consulta sem tenant le a base de outra campanha);
- traduz a linha do banco para a forma que a rodada, os detectores e a IA **ja leem**;
- le a fila, a conversa, o contato, os numeros e as respostas rapidas da plataforma.

**Provado ao vivo na sua base** (so leitura): a fila voltou 200 com 100 conversas, e as mensagens
de uma conversa vieram com os dois lados separados. **27 suites verdes**, e a guarda do grupo cai
em 8 assercoes se alguem reintroduzir o `grupo_id`.

### O que NAO esta, e por que

**Nada escreve.** Assumir, responder, resolver e gravar cidade passam por
`enviar-mensagem-atendimento` e pelas funcoes `assumir_conversa` / `resolver_conversa`, que foram
**lidas no pacote e nunca executadas** — e a regra deste projeto e sonda no contato de teste antes
da fila. **E o painel ainda nao monta no mobiliza.me**: um painel que abre e falha em silencio e
pior que um painel que nao abre.

### Duas perdas conhecidas, para voce decidir se doem

1. **Audio ENCAMINHADO deixa de ser reconhecido.** O banco novo nao tem o relogio do WhatsApp
   separado do da plataforma nem o tamanho do arquivo — os dois campos de que a conta da Irene
   (07/09) vive. Nao ha contorno sem um campo que o banco nao tem.
2. **A plataforma ja tem IA propria** (`sugerir-resposta-whatsapp`, `transcrever-audio-whatsapp`,
   `gerar-templates-whatsapp-ia`). Vale olhar o que ela faz antes de reconstruir o mesmo caminho —
   pode ser que parte do que pagamos ja venha incluso.

### As duas escolhas que voce fez, e o que elas mudam

**"Ja migrei de vez".** O painel passa a ser so do mobiliza.me. `dom.js`, `api.js`, `contract.js` e
`recorder.js` deixam de ser destino de conserto — **nao apaguei nada**: enquanto a plataforma nova
nao envia uma mensagem sequer, jogar fora o que funcionou seria trocar certeza por aposta.

**"Mostrar ANTES, com a tela junto".** Voce nao escolheu entre as opcoes: deu a condicao —
*"na antiga eu ainda tinha que ver o que estava acontecendo, pois 90% das vezes o fluxo e a IA
respondiam correto, mas faltava os 10% que eu tinha que apagar e responder novamente manualmente"*.

Fui medir, e **a plataforma nova nao apaga mensagem**: nos 33 pacotes dela (~2,9 MB) as funcoes sao
`enviar-mensagem-atendimento`, `transcrever-audio-whatsapp`, `sugerir-resposta-whatsapp`,
`classificar-conversa-whatsapp`, `enviar-reacao-whatsapp`, `gerar-audio-tts` — **nenhuma apaga**.
Apagar continua existindo no seu celular, nao na tela. **Entao o seu laco inverteu:** era *deixa
sair, eu leio, e apago os 10%*; passa a ser **ver antes**. Com esse custo na mesa voce escolheu
parar a rodada, e e assim que ela vai ser construida.

### 0.1 Abrir a conversa CERTA na tela (v3.199.0)

A linha da fila e um `<button>` com **so `class`** — sem id, sem `data-*`. Casar por nome seria
adivinhacao, e aqui adivinhar e voce conferir a mensagem de uma pessoa e apertar a tecla que
responde a outra.

**O React guarda a linha do banco no proprio no**, e e dali que sai a identidade:

```
no -> __reactFiber$<hash> -> ate 8 niveis de .return -> memoizedProps.conversa -> { id, ... }
```

Medido ao vivo na sua fila, com o codigo que foi ao ar:

```
clicaveis na tela ......... 104
reconhecidos como linha ...  78
ids distintos .............  78
achar o alvo pelo id ...... achou, por identidade, mesmo registro, no clicavel
```

Tres coisas que ficam escritas: **so funciona no mundo MAIN** (as chaves do React sao expando, e
expando nao atravessa mundo isolado no Chrome); **"nao esta na tela" e o caso comum e nao e erro**
(78 linhas no DOM para uma fila de centenas — ai a conversa se le dentro do painel); e **o nome e so
reserva, que avisa**, com empate devolvendo nada.

**Abrir clica e para ai** — nao marca lida, nao assume, nao digita. A mesma fronteira do `Ocultar`
no painel do Facebook.

### O que vem agora

A rodada: decidir pelo quadro, **parar para voce** e so entao enviar. O envio tem sonda no
**Thiago Tim** antes de qualquer fila — `enviar-mensagem-atendimento` foi lida no pacote e nunca
executada.

---

## 0.2 Eu comecei errado, voce corrigiu, e a correcao esta no codigo (v3.200.0)

**Voce disse:** *"voce misturou tudo, a aba facebook era pra plataforma do facebook, todo o resto
era mobiliza e era isso pra ser trazido e deixar intocada a aba do facebook"*.

**Esta certo.** Eu tinha comecado um painel NOVO para o mobiliza.me (`mob-main.js`), citando o
painel do Facebook como molde. O molde nao vale: **o painel do Facebook e pequeno porque o trabalho
dele e pequeno** — listar comentario e responder. O trabalho do mobiliza e a operacao inteira, e ela
ja existe, com dois meses de decisoes suas dentro. **O painel novo foi apagado antes de ser
commitado.**

### O desenho certo

```
panel.js  (a rodada, o quadro, a Config, as respostas, a IA)   <- intocado
   |
page.js ->  mobiliza.app (DOM + REST antiga)  |  mobiliza.me (mob.js: Supabase)
```

Um painel so, com um **adaptador por plataforma** — que e exatamente o que o cabecalho do `page.js`
ja descreve desde sempre ("dois modos, mesma interface"). **A aba do Facebook nao e tocada.**

### A costura, medida

| | quantos | o que acontece com eles |
|---|---|---|
| `page.*` | 24 | parte vira consulta, parte **morre** (os cliques do Angular, o gravador) |
| `api.*` | 22 | parte vira Supabase, parte **morre** (`getCustomFields`, `createTag`, `updateTag`) |

**Boa parte simplesmente deixa de existir**, porque na base nova cidade e uma coluna e etiqueta e
texto — o contrato de escrita aprendido nao tem mais o que aprender.

### O que ficou pronto nesta versao

**Qual conversa esta aberta na SUA tela** — a peca de que o `getState` depende, e que eu tinha
deixado devolvendo `null` por nao ter medido. Agora esta medido, e sao **dois sinais**:

```
(1) a LINHA da fila com props.ativa === true          0,19 ms
(2) o PAINEL da direita, pela ASSINATURA das props    0,75 ms
    (conversa + onStatusChange + onClose)

na sua tela, com uma conversa aberta: os dois apontaram para o mesmo id -> "os-dois"
```

Juntos custam **menos de 1 ms**, entao uso os dois. **Discordando, nao afirmo nada** — afirmar a
conversa aberta errada e o painel classificar uma pessoa e responder outra. Duas linhas marcadas
ativas ao mesmo tempo tambem devolvem nada.

O painel da direita e reconhecido pela **assinatura das props**, nunca por classe: as classes sao
Tailwind geradas e mudam com o tema e com cada publicacao da plataforma.

### O que NAO foi ao ar

**O painel ainda nao monta no mobiliza.me**, e o manifesto nao o registra la. Montar agora seria um
painel que sobe e trava: o boot espera o Bearer do `page-hook`, que naquela plataforma nao existe.
Ele monta quando o adaptador fechar a costura — e o envio, quando a sonda sair no **Thiago Tim**.

---

## 1. O botao IA do comentario nunca funcionou (v3.180.0)

**Print dele:** o painel no ar, os comentarios lidos certos, e embaixo **"a IA nao devolveu um
rascunho legivel"**.

**Medido antes de mexer:** `validarComentario` devolvia `null` para a forma que a API entrega.

```
validarComentario(string) -> null
validarComentario(objeto) -> { texto: "Obrigado pelo apoio!", ... }
```

`PROVEDORES[*].texto()` entrega `message.content` (OpenAI) ou o bloco `text` (Anthropic): **o JSON
do modelo como STRING**. Os **sete** validadores vizinhos fazem o `JSON.parse`; este nasceu sem ele.
**Entao o botao falhava em 100% das chamadas, e cada uma saiu paga.**

**Por que o teste de ontem ficou verde:** o simulado do worker devolvia `decisao` como **objeto ja
pronto** — a forma que eu supus, nao a que o worker entrega. Corrigido o simulado e reintroduzido o
defeito, **11 assercoes caem**.

**O que impede a nona vez:** `tests/ia-validadores.test.mjs` varre os oito e trava a propriedade que
nao depende de conhecer os campos — **ler a string da o mesmo resultado que ler o objeto**.

A varredura achou que `validarRascunho` **aceita prosa solta**, e isso e deliberado (texto puro com
`confianca: 0`, nunca sai sozinho). **No comentario a escolha e a oposta e tambem de proposito:** o
canal e publico, e prosa e recusada com o motivo na tela.

---

## 2. Respostas rapidas, sem IA (v3.181.0)

**Pedido dele:** *"preciso de respostas rapidas para o facebook, a ia nao e necessaria para tudo"*.
Escolhas dele: **eu proponho os textos e ele corrige**, e **tudo se gerencia no painel do Facebook**.

### A lista e PROPRIA, e isso e regra e nao preferencia

**Medido contra as 21 respostas prontas do WhatsApp: 3 serviriam.**

| problema | quantas |
|---|---|
| **pedem o cadastro** (`Nome , Cidade`) | 5 |
| tem `{{saudacao}}` / `{{cidade}}` / `{{link_grupo}}` | 16 |
| passam de 260 caracteres | 6 |

Pedir nome e cidade e **proibicao escrita do canal publico** — reusa-las mandaria o formulario para
a pagina onde todo mundo ve. E no Facebook **nao ha contato carregado**: a variavel nao resolve,
sairia `{{saudacao}}` cru para o eleitor.

### Como funciona

- A **tira de botoes** fica junto do campo, no rodape. **Uma so, nunca uma por comentario** — a
  lista tem N comentarios, e seis botoes em cada um enterrariam o que ele veio ler.
- **Clicar enche o CAMPO, nunca insere na pagina.** Mesma fronteira da IA: ele le, depois clica em
  "Abrir e inserir" no comentario que quiser.
- **"Guardar como rapida"** pega o que esta no campo. O rotulo sai do proprio texto, entao guardar
  nao exige digitar nome nenhum.
- **O ⚙ abre o modo de organizar**, e so nele aparecem o ✎ (editar) e o ✕ (apagar). **Duas razoes,
  e a primeira foi medida na conta de altura:** seis pares de `[rotulo][✎][✕]` empilham seis linhas
  no rodape e enterram a lista de comentarios — a poluicao de que ele ja reclamou em 10/09. A
  segunda e que o apagar deixa de ficar a um dedo de quem so queria usar a resposta.
- **✕ apaga — e devolve o texto ao campo.** E o desfazer barato: um clique em guardar traz de
  volta, sem pilha de desfazer.
- **"Reler a pagina" atualiza as duas coisas:** os comentarios e a tira. E por ali que a tira do
  candidato certo chega depois de ele trocar de candidato no mobiliza.

### Os seis botoes de fabrica — **a primeira variacao de cada um**

**As outras 25 estao na secao 4**, e todas sao suas para corrigir.

| botao | primeira variacao |
|---|---|
| Apoio | Muito obrigado pelo apoio! Seguimos juntos. 🙏 |
| **Dia 25 — 2o turno** | Dia 25 é 22! Leva a família e os amigos para votar. 💪 |
| Pro privado | Me chama na mensagem da página que a gente vê isso com calma por lá. |
| Obrigado pela info | Obrigado por trazer, vamos acompanhar. 🙏 |
| Está junto | É isso aí! Obrigado por estar junto nessa. 💪 |
| Seguir a página | Obrigado! Segue a página para não perder nada. 👊 |

Cada um sai de uma regra que ja existe: **pedido pessoal vai para o privado** (nao se nega em
publico), **denuncia se agradece e nao se discute** (23/09), e **quem xinga o adversario esta do
nosso lado — agradece, nunca modera** (regra 17, 25/09).

**Os seis passam pela propria `revisarRascunho`**, com teste: nenhum promete entrega, nenhum afirma
que ja fizemos, nenhum afirma que temos, nenhum pede cadastro, nenhum tem variavel, e nenhum passa
de 140 caracteres.

### Duas coisas para ele saber

- **"Dia 25 — 2o turno" EXPIRA.** Texto com data dentro envelhece sozinho (19/10), e por isso a
  data esta no NOME do botao: passado **25/10** ele tem de sair ou ser reescrito.
- **A tira e POR CANDIDATO**, como tudo o que sai para o eleitor. O candidato novo **nao comeca
  vazio**: as de fabrica servem de ponto de partida, porque **nenhuma cita candidato pelo nome** —
  ha teste exigindo isso.

---

## 3. O teclado do mobiliza, no painel do Facebook (v3.182.0)

**Pedido dele:** *"faca o mesmo esquema de teclado que existe no mobiliza"*. O mapa e **a escolha
dele**, perguntada antes de escrever linha — tecla e musculo, e este projeto ja registrou que
trocar o significado de uma tecla que ele tem no dedo e defeito.

| tecla | faz |
|---|---|
| **1..9** | a enesima resposta rapida: poe no campo **e insere** no comentario da vez |
| **⏎** | inserir no comentario da vez |
| **↑ ↓** | trocar o comentario da vez |
| **I** | pedir o rascunho a IA |
| **R** | reler a pagina |
| **G** | guardar o campo como resposta rapida |
| **Esc** | sair do modo de organizar |

**A tecla EXECUTA, como no mobiliza** (escolha dele: *"escolhe e ja insere"*). **Continua sem
enviar nada** — quem aperta Enter no Facebook e ele.

### As tres guardas sao COPIADAS do `panel.js`, e cada uma custou caro

1. **`composedPath()[0]`, nunca `ev.target`.** Dentro de shadow DOM o `target` e o HOST, entao a
   checagem de campo de texto olharia a div de fora: o "2" digitado no campo do painel inseriria a
   segunda resposta.
2. **Campo de texto sai da frente — e aqui isso e MAIOR que no mobiliza.** A caixa de resposta do
   Facebook e `contenteditable`, e ele digita nela o tempo todo. Sem `isContentEditable`, **cada
   "2" que ele escrevesse disparava uma insercao.**
3. **`isTrusted` no Escape**, porque a extensao dispara `Escape` no document para fechar overlay
   (07/09) — atalho sem isso e atalho que ela aperta sozinha.

### Tres decisoes que o teclado obrigou

- **O comentario da vez e guardado por ID, nunca por indice.** O painel rele a cada 2s e a lista
  encurta quando um comentario e respondido: com indice, o foco pularia para outra pessoa sem
  ninguem mexer. Ele fica **realcado** — inserir escreve na pagina, entao o que esta aceso tem de
  dizer onde a tecla bate. Clicar num comentario tambem o torna o da vez.
- **A tecla so aparece onde e verdade:** `⏎ Abrir e inserir` e `I IA` so no comentario da vez.
  Escrever a tecla nos seis botoes prometeria que o Enter atinge qualquer um deles.
- **UMA insercao por vez, com a trava dentro de `inserir`.** `fb.inserirNaCaixa` **ACRESCENTA** —
  apagar na caixa do Facebook nao funciona (medido em 19/10) —, entao duas chamadas deixam o texto
  **duplicado numa caixa publica**. O botao se protegia desabilitando; **a tecla nao tem como**, e
  apertar "1" duas vezes e o gesto mais natural quando a primeira parece nao ter respondido.

### O custo, e ele e seu para decidir

**Com o painel aberto e o foco fora de campo de texto, as setas deixam de rolar a pagina.** Foi o
preco de ↑↓ trocarem o comentario. Trocar por `j`/`k` ou Alt+setas e **uma linha** — e so dizer.

---

## 4. Cada botao virou uma CATEGORIA com variacoes que revezam (v3.183.0)

**Pedido dele:** *"numero 1 = apoio e dentro dele quero 10 variacoes e a opcao de editar elas que
ao apertar o numero 1 ira seguir na sequencia das variacoes para cada resposta e nao se repetir
ate ter ido as 10"*.

**Nao foi mecanismo novo:** e o rodizio que a mensagem do momento ja usa desde 02/09
(`templates.varianteAtual` / `avancarVariante`), com as duas disciplinas de la.

- **O ponteiro mora em `varianteIndex`** — a mesma chave compartilhada, com id prefixado `fb:`.
  Ela **sai do backup** por ser *"ponteiro de rotacao, nao configuracao"*, e reusa-la mantem isso
  verdadeiro de graca.
- **Ele so anda depois que o texto ENTROU na caixa.** `inserir` passou a devolver booleano so por
  isso: avancar numa falha faria a volta de dez virar uma volta de nove, em silencio.
- **A volta e CIRCULAR** (0,1,…,9,0), e e ela que cumpre o *"nao repetir ate ter ido as 10"* sem
  sortear nada — sorteio repetiria antes de fechar a volta. Medido: dez usos, dez textos
  distintos, e so o decimo primeiro volta ao comeco.
- **Ponteiro maior que a lista e modulado:** ele usa a oitava variacao e depois edita deixando
  tres — sem isso, quebraria.

### Por que variar importa MAIS aqui que no WhatsApp

Os comentarios ficam na **mesma pagina**, um embaixo do outro. Seis *"Muito obrigado pelo apoio!"*
identicos em sequencia e o que denuncia robo — a mesma razao do rodizio da mensagem do momento.

### Quantas variacoes cada botao tem — e por que nao sao dez em todos

| botao | variacoes | por que |
|---|---|---|
| **Apoio** | **10** | e o que mais chega, e onde a repeticao aparece |
| Esta junto | 6 | tambem sai muito |
| Dia 25 — 2o turno | 5 | **expira em 25/10** |
| Obrigado pela info | 4 | |
| Pro privado | 3 | sai pouco; dez formas da mesma frase viram texto ruim |
| Seguir a pagina | 3 | |

**O teto e dez e o editor esta no painel** — completar e seu. **Os 31 textos passam pela propria
`revisarRascunho`**, com teste.

### O editor

O **⚙** abre o modo de organizar; o **✎** abre o editor, que **toma o corpo do painel** — dez
variacoes nao cabem numa tira de 380px, e dialogo num content script e feio e a pagina pode
bloquear.

- **Uma variacao POR LINHA**, o mesmo formato das tabelas da Config. O editor conta enquanto voce
  digita: *"7 variacao(oes) — a volta fecha em 7 uso(s)"*.
- **Esvaziar o editor APAGA a resposta** — e o gesto natural de quem quer tirar um botao, e a tela
  avisa antes.
- **O que voce digita mora no ESTADO, como o campo principal.** O painel redesenha sozinho a cada
  2s, e a guarda de foco so segura enquanto o cursor esta no campo: bastava clicar fora para o
  redesenho restaurar o valor GRAVADO e comer as variacoes recem-digitadas.
- O **✕** apaga a resposta inteira e **pergunta** quando ha mais de uma variacao; a primeira volta
  para o campo, entao "Guardar como rapida" ainda desfaz em parte.

### Onde voce ve em que variacao esta

**No `title` do botao** (passando o mouse) e **na linha de status depois de usar**:
*"Texto posto na caixa de Fulana (Apoio, variacao 3 de 10)"*. **Nao vai escrito no botao** de
proposito: "3/10" em seis botoes e ruido numa tira de 380px, e o numero so interessa no instante
da duvida.

### O que voce ja tinha guardado nao se perde

`sanitizar` **aceita a forma antiga** (`texto` solto) e a converte em primeira variacao. As
respostas que voce guardou de manha continuam la.

---

## 5. O alarme da ordenacao saiu (v3.184.0)

**Decisao dele**, vendo o painel no ar: *"nao tem problema estar nos relevantes pois quero
responder eles e nao todos"*.

O aviso amarelo tomava **um quarto da tela** mandando trocar a ordenacao para "Todos os
comentarios" — ou seja, **mandando fazer o contrario do que ele quer**. E a regra que este arquivo
ja tinha (*alarme que toca sempre e alarme que se aprende a ignorar*) aplicada a uma
**preferencia**: a ordenacao e escolha dele, nao defeito.

| antes | agora |
|---|---|
| amarelo: "o post diz ter 42… troque para Todos os comentarios" | **linha cinza**: "Mostrando os mais relevantes. Role dentro do post e releia para carregar mais." |
| amarelo: nome da pagina nao lido | **continua amarelo** — este ele nao escolheu |

**`ordenacaoEsconde` nao virou funcao morta:** ela passou a decidir **se o total e citado**. Com
"Mais relevantes" ligado, dizer *"o post tem 42"* compara a lista com um conjunto que ele nao quer
percorrer — soa como se faltassem quarenta. **O total so e meta quando a ordenacao nao esconde
ninguem**, e ai a frase volta a ser "O post tem 42. Role… para carregar o resto."

### E o realce ganhou uma barra azul de 4px

Na print **nao dava para distinguir qual comentario estava aceso** — o fundo azul claro com borda
de 1px some numa tela cheia. Para a marca que diz **onde o Enter e as teclas 1..9 escrevem na
pagina**, "nao da para distinguir" ja e defeito.

---

## 6. Os respondidos ficam na lista, em amarelo (v3.185.0)

**Pedido dele:** *"troque a cor dos que receberam resposta na lista para amarelo"*.

Ate entao eles eram **descartados**, entao nao havia o que colorir: o comentario **sumia da lista
dois segundos depois de ele responder**. Bom como fila, desorientador como tela — ele perdia a
referencia de onde estava no post.

**Devolver a marca nao custou leitura nenhuma:** `comentariosSemResposta` ja calculava
`respondidos` para poder filtrar. Hoje:

- **`comentariosDoPost`** devolve todos, cada um com `respondido`;
- **`comentariosSemResposta`** e ele peneirado — **uma fonte de verdade**, senao a tela mostraria
  como pendente quem o painel considera respondido.

### Tres decisoes que o amarelo obrigou

- **O comentario DA VEZ pula os respondidos.** Com eles na lista, cair no primeiro cru poria o
  teclado em cima de quem ja foi atendido — e a tecla 1 **escreve na pagina**. Clicando ou com as
  setas ele ainda alcanca um respondido; o que nao pode e isso por padrao.
- **Sem o nome da pagina, NADA fica amarelo.** Nao da para saber quem respondeu, e marcar por
  chute **esconderia da fila quem nunca foi atendido**. Erra mostrando demais, que e o lado
  barato — e esse caso continua com aviso amarelo proprio.
- **A conta entrou na linha cinza:** *"2 esperando, 3 em amarelo ja respondido"*. Sem o numero ele
  teria de contar os cartoes.

### E um defeito meu que quase foi para a sua tela

Escrevi um comentario CSS citando **`.davez` entre crases**, dentro do template literal do CSS. **O
`checar-modulos` passou** — e o painel **nao teria aparecido**.

**Duas crases nao se cancelam:** a primeira fecha a string, o meio vira acesso a propriedade e a
segunda abre um **tagged template**. E sintaticamente valido, entao nenhum checador de sintaxe
acusa; estoura em **runtime**, no instante em que o painel desenha. Medido:
`TypeError: "...".davez is not a function`.

**Com UMA crase** (o caso de 19/10) da `SyntaxError` e o checador pega. **Com duas, nao pegava.**
Agora pega: toda funcao que devolve um template literal so pode ter as duas crases, a que abre e a
que fecha. **A varredura e estreita de proposito** — a primeira versao olhava todo comentario de
bloco e acusou **1277** ocorrencias, porque os comentarios daqui citam nomes entre crase o tempo
todo.

---

## 7. "Ler tudo": o amarelo nao funcionava pela MESMA razao de ele rolar a mao (v3.186.0)

**Print dele:** *"nao alterou a cor e preciso que faca uma leitura do post pegando todos os
comentarios, estou tendo que fazer isso manualmente; a leitura ira servir pra ver quais foram
respondidos tambem"*.

### A causa estava na propria print

```
Rita Jesus
Essa matematica na fecha · Dito isso bora de 22
1h · Curtir · Responder · Enviar mensagem · Ocultar
    Capitao Martim respondeu · 1 resposta        44 min
```

**A nossa resposta esta COLAPSADA.** O Facebook so cria o `[role="article"]` dela depois que
alguem clica em "1 resposta" — entao o painel nao via resposta nossa nenhuma e `respondido` era
falso para todo mundo. **Era a mesma razao de ele estar rolando a mao:** o que nao foi expandido
nao existe na arvore. **Os dois pedidos tinham uma solucao so.**

### O botao "L Ler tudo"

Expande as respostas, rola o post e **acumula** o que achar, em voltas. Clicar de novo para.

- **A PROVA E O EFEITO, nunca o rotulo do botao.** Cada volta clica no que parece revelar, rola, e
  conta **quem entrou na lista acumulada** (na v3.186 ela contava os articles DA TELA, e a secao 8
  mostra por que isso nao mede nada sob virtualizacao). Acertar o texto exato de cada botao do
  Facebook e adivinhacao que envelhece na primeira traducao; contar o que surgiu, nao.
- **Para com DUAS voltas secas**, porque uma so erraria no instante em que o Facebook esta
  carregando o lote seguinte.
- **Nada ali envia, responde nem curte.** Os unicos cliques sao em botoes que REVELAM, por lista
  de permissao com **teto de caracteres e uma linha so** (nasceu em 40 e virou 80 na secao 8) —
  sem o teto, um comentario que por acaso seja um `role="button"` entraria na lista e o painel
  clicaria no que o eleitor escreveu.

### A lista passou a ACUMULAR, e isso nao era opcional

O DOM e virtualizado: rolando para carregar os de baixo, **os de cima saem da arvore**. Com a
lista sendo a foto de agora, "ler o post inteiro" nao produziria lista nenhuma — ela so trocaria
de conteudo. **Era exatamente por isso que ele estava anotando a mao.**

**O preco e o `no` obsoleto**, tratado nos dois lugares que o usam: **"Abrir e inserir" e "Ver na
pagina" reacham o article pelo id** antes de desistir. O `comment_id` e estavel; o elemento nao.
Sem isso, "Ver na pagina" rolaria para um elemento solto **em silencio**.

### E o amarelo funciona ANTES de ler tudo

`respostaNossaColapsada` le o resumo *"<pagina> respondeu"*. **A guarda e a POSICAO:** so conta
depois do primeiro marcador de tempo/botao — no meio do texto, *"o Capitao Martim respondeu meu
pedido"* e o eleitor falando de nos.

**Tecla nova: L.** E o rodape ficou com `L Ler tudo · R Reler · G Guardar`, encurtados porque tres
botoes nao cabiam numa linha de 380px.

---

## 8. A leitura terminava em "0 ja respondido" com tres resumos a vista (v3.187.0)

**Print dele**, logo depois da secao 7:

```
Leitura terminada: 19 comentario(s), 0 ja respondido(s) — o post declara 51.
```

E na pagina, abaixo de tres comentarios diferentes, ainda colapsado:
**"Capitao Martim respondeu · 1 resposta"**.

### Medido primeiro, porque as causas dao a MESMA print

```
"Capitao Martim respondeu · 1 resposta" -> botoesDeExpandir NAO pega
respostaNossaColapsada (linha no innerText)  -> true   (logo: na pagina dele a linha esta FORA)
mesmoNome('Capitao Martim ', 'Capitao Martim') -> true (descartado como causa)
```

**Eram tres defeitos independentes.** Consertar um so teria devolvido a mesma print.

### (1) A lista de permissao exigia que o texto FOSSE "1 resposta"

O botao real diz *"<pagina> respondeu · 1 resposta"* — resumo e contagem no **mesmo clicavel** —, e
com 15 caracteres de nome ele ja passa do teto de 40. Hoje o padrao **TERMINA** em "N resposta(s)",
o teto subiu para **80** e entrou **"uma linha so"**: o teto existe para o painel nunca clicar no
que o eleitor escreveu, e uma linha faz esse trabalho melhor que um numero de caracteres.

Entrou junto `ver … coment` largo, porque *"Ver 30 comentarios anteriores"* nao casava com nenhuma
das tres formas que eu havia escrito a mao.

### (2) O resumo nao esta DENTRO do article

O caminho pelo `innerText` funciona num layout de teste e deu **0 de 19** na pagina dele. Hoje ha o
**caminho 2**: sobe no maximo **quatro ancestrais** procurando um `[role="button"]` cujo texto seja
*"<pagina> respondeu…"* — mais preciso que varrer o texto do ancestral, que traz o comentario
inteiro junto.

**A guarda e parar no ancestral que ja mistura DOIS comentarios.** Dali para cima o "respondeu"
encontrado pode ser do vizinho, e **pintar de amarelo quem nunca foi atendido o esconde da fila**.
O teste prova os tres estados:

```
resumo como IRMAO do article                      : true
sem resumo nenhum                                 : false
resumo so no pai, onde ha 2 comentarios (nao pode): false
```

### (3) A rolagem saltava para o fim, e a "volta seca" contava a tela

`scrollTop = scrollHeight` pula o miolo: sob virtualizacao o meio do post **nunca entra na arvore**,
e a lista acumulada ficaria com o comeco e o fim. Hoje o passo e **80% da altura visivel** (garante
sobreposicao entre as fotos) e a funcao **devolve se andou**.

E a volta "seca" comparava `articles(raiz).length` antes e depois — numero que **nao cresce** sob
virtualizacao, porque os de cima saem quando os de baixo entram. Hoje ela so e seca com **nenhum
botao aberto, nenhuma rolagem e nenhum nome novo no ACUMULADO**.

> **A regra que fica:** leitura que percorre DOM virtualizado mede o progresso no que ela GUARDOU,
> nunca no que esta na tela.

### O que continua em aberto

Os padroes de `REVELAM` vieram da **print**, nao de medir o DOM dele. Se "Ler tudo" ainda parar
antes do fim, o que resolve e o **texto exato** do botao que sobrou — quantos ele trouxe e o que o
botao diz.

---

## 9. O modo de responder: barra embaixo, setas, Enter, e o proximo sozinho (v3.188.0)

**Pedido dele:** *"criei um botao de comecar a responder onde vai esconder a extensao e ter as
opcoes de resposta, subir e descer comentarios nas setas e enter para mandar a mensagem; crie o
botao de parar tambem e ao apertar enter vai pro proximo comentario sozinho"*.

**"Comecar a responder"** fica no rodape do painel, em azul. Ao clicar: o painel **solta o
empurrao** (a pagina volta ao tamanho inteiro) e sobra uma **barra fina embaixo** com a quem ele
esta respondendo, as respostas rapidas, a IA, o "Ver na pagina", o **Parar** e a linha de status.

### O Enter e o do FACEBOOK, e essa e a decisao que sustenta o resto

Com o foco dentro da caixa de resposta o Enter dele e **nativo** — e assim que ele envia hoje, sem
extensao nenhuma. **O painel nao intercepta.** Interceptar trocaria um envio que funciona por um
despacho sintetico que **nunca foi medido**, e o preco de errar e ele achar que respondeu sem ter
respondido.

Depois de apertar `1`, o foco **ja esta na caixa** (`inserirNaCaixa` o poe la). Entao o gesto e:

```
1   -> a resposta entra na caixa, com a mencao
⏎   -> o Facebook envia
        o painel ve a resposta aparecer -> proximo comentario, na vista
```

`fb.enviarDaCaixa` existe so para o outro caso: ele clicou num botao da barra e o foco saiu da
caixa. Ela **devolve "despachei", nunca "enviou"**, e leva os quatro campos juntos (`key`, `code`,
`keyCode`, `which`) porque editor olha campos diferentes e faltar um e a forma silenciosa de nao
enviar nada.

### O avanco so acontece COM PROVA

Quem prova o envio e **a resposta aparecer no post** — o mesmo sinal que o amarelo da lista ja usa.
Nunca a tecla. Com isso os **tres** jeitos de enviar andam pelo mesmo mecanismo (o Enter dele, o
nosso despacho e o botao do proprio Facebook), e **nao existe avanco sem prova**: pular sem
resposta esconderia da fila quem nunca foi atendido.

A vigia pergunta de **700ms em 700ms** (o laco normal do painel e de 2s, e esperar 2s depois de
cada envio faz o "sozinho" parecer travado) e so avanca na **transicao** para respondido — armar em
cima de quem ja esta respondido faria o painel sair de cima dele no primeiro tique, sem nada ter
sido enviado.

**O proximo e o proximo que ESPERA**, olhando para a frente e depois voltando ao comeco (quem
comeca no meio do post nao deixa ninguem para tras), e **no fim ele FICA no lugar** em vez de dar a
volta. As **setas circulam** — ali ele esta navegando a mao.

### As duas guardas do teclado brigavam com o modo

A guarda de campo de texto e medida e continua valendo: a caixa do Facebook e `contenteditable`, e
sem ela cada "2" que ele digitasse inseriria a segunda resposta. **Mas no modo o foco VIVE na
caixa**, e manter a guarda inteira mataria justamente as setas que ele pediu.

- **Passam so as setas e o Escape.** Os **digitos continuam barrados**: "22" e o numero do
  candidato, e ele digita isso na resposta.
- **`soltarOFoco()`** e o que mantem o teclado vivo: sem soltar a caixa depois de cada avanco, ele
  nao conseguiria apertar 1..9 de novo; e trocar de comentario com a caixa do ANTERIOR em foco faria
  um Enter mandar a resposta **para a pessoa errada**, com a barra dizendo um nome e o Facebook
  enviando para outro.
- **`isTrusted` passou a valer para TODA tecla** (era so o Escape): o despacho do Enter borbulha ate
  o document, onde o escutador esta em captura — sem a guarda ele atenderia o proprio despacho.

### A barra nao tem campo de texto, e a IA escreve na caixa

A caixa do Facebook esta na tela e mostra exatamente o que vai sair, com a mencao: **ela e o
campo**. Um segundo campo criaria a pergunta "qual dos dois vai?".

Por isso a **IA no modo escreve direto na caixa** — manter o rascunho num campo invisivel seria
texto pago que ninguem ve. **A leitura antes de publicar nao se perde; muda de lugar**, e o Enter
continua sendo o segundo ato deliberado. Os avisos da revisao sao repetidos depois da insercao,
porque `inserir` escreve a propria linha de status e apagaria *"ATENCAO: promessa de entrega"* justo
no texto que vai para a pagina.

**Escape tambem para o modo**, e o Parar volta o painel. A tira da barra nao tem o engrenagem: o ✕
a um dedo de quem responde em sequencia e o gesto destrutivo escondido no inofensivo.

### O que fica em aberto, e e medicao que so o uso dele da

- **Que a resposta apareca no post logo depois do envio e o que o avanco pressupoe** — e isso nao
  foi medido ao vivo. Se ele enviar e o painel nao andar, o ↓ anda a mao e **a medicao e me dizer
  se o comentario ficou amarelo** depois de alguns segundos.
- **Sem o nome da pagina nada fica respondido**, entao o modo nao avanca nunca. A barra escreve a
  consequencia e a saida, em vez de parecer travada.
- **Trocar a resposta escolhida continua sem conserto:** apagar na caixa do Facebook nao funciona
  (medido em 19/10), entao o texto errado se arruma na pagina, a mao.

---

## 10. Quem escreve DUAS vezes sumia da fila (v3.189.0)

**Print dele**, com a barra no ar sobre o segundo comentario da mesma eleitora: *"a marta ja foi
respondida, ela tem duas mensagens, mostre quando for o caso"*.

Na pagina estavam, em ordem:

```
Marta Fictinha — "Estou em oracao..."        Capitao Martim respondeu · 1 resposta   <- atendida
James Machado  — "..."
Marta Fictinha — "Estou com o Flavio 22"     (nada embaixo)                          <- esperando
```

### A causa, e ela e maior que a print

**O painel escolheu certo** (ele estava no comentario que ainda esperava). O que faltava era ele
saber que ja havia respondido a mesma pessoa noutro lugar.

**Mas medindo, apareceu o defeito de verdade:** o `aria-label` da resposta so diz o **nome** do pai
— *"Resposta de X ao comentario de Marta"* —, e era por nome que `comentariosDoPost` marcava. Entao
responder UM comentario dela marcava **os dois**, e o que nunca foi respondido ficava amarelo e
**saia da fila em silencio**.

**Por que a print ainda mostrava a lista certa:** com as respostas COLAPSADAS quem decide e
`respostaNossaColapsada`, que le o resumo na POSICAO de cada comentario e acerta. O defeito nasce
depois do **"Ler tudo"**, que expande as respostas e traz os rotulos — ou seja, estava a um clique
de distancia.

### O id do pai estava a um parametro de distancia

O permalink da resposta leva os **dois** ids:

```
/post?comment_id=<O PAI>&reply_comment_id=<A RESPOSTA>
```

`idDoComentario` ja lia os dois campos desde 19/10; faltava usar o primeiro. Hoje
`paiDoComentario` devolve o id do pai e o casamento e por **id**.

**A reserva por nome fica**, e nao e indecisao: a forma do permalink foi lida do CODIGO, nao medida
na pagina dele. Sem reserva, um formato diferente deixaria **tudo** como pendente e ele responderia
a base inteira duas vezes. Por id quando o id veio; por nome so nas respostas que nao trouxeram id.
**Errar mostrando demais e barato; esconder quem nunca foi respondido nao e.**

### E a barra passou a dizer quando a pessoa escreveu mais de uma vez

Em ambar, ao lado do nome:

```
Marta Fictinha   2º de 2 desta pessoa · 1 ja respondido   Estou com o Flavio 22
```

Numa barra que mostra **uma pessoa por vez**, sem isso ele repete a mesma frase para a mesma pessoa
— e repeticao e o maior sinal de maquina respondendo (12/09). O da vez nao entra na propria conta,
e quem escreveu uma vez so **nao ganha marca**: alarme que toca sempre se aprende a ignorar.

**A prova de regressao e o defeito reintroduzido:** voltando a casar por nome, a assercao *"o OUTRO
continua esperando"* cai sozinha. Medido.

---

## 11. Os digitos 2, 3 e 4 viraram acoes (v3.190.0)

**Pedido dele:** *"troque a funcao do botao dois para curtir a mensagem, botao 3 para ocultar a
mensagem, botao 4 responder a mao"*.

A tira ficou assim, no painel e na barra:

```
1 Apoio   [2 Curtir] [3 Ocultar] [4 Responder a mao]   5 Dia 25   6 Pro privado   7 ...
```

As respostas rapidas ficam com o **1** e seguem do **5** em diante — nenhuma se perdeu.

### Um mapa so, senao o botao promete uma coisa e a tecla faz outra

`ACOES_DA_TIRA` + `doDigito` sao a fonte unica: o rotulo do botao e o que a tecla executa saem do
MESMO lugar. Duas listas divergiriam na primeira correcao, e aqui a divergencia seria o botao
dizendo *"3 Ocultar"* e a tecla 3 mandando uma resposta pronta na pagina dele.

### Clicar e agir na pagina dele, entao o casamento e justo

`botaoDoComentario` procura por **texto exato** e **dentro do article**. A fileira medida em 19/10
e `Curtir | Responder | Enviar mensagem | Ocultar`:

- **"contem"** faria "Ocultar" casar com *"Ocultar todos os comentarios desta pessoa"*;
- **buscar no `document`** pegaria a fileira do comentario VIZINHO — curtir ou ocultar a pessoa
  errada.

### Curtir nunca DESCURTE

O botao do Facebook e o mesmo nos dois sentidos. `jaCurtido` tem **tres** estados — `true`, `false`
e **`null` para "nao da para saber"** —, e e a licao do `donoDoCanal` (25/09): colapsar "nao sei"
em "nao curtido" faria o painel desfazer o que ele fez.

- Ja curtido: **nao clica**, e a linha diz *"JA estava curtido — nao mexi"*.
- Na duvida: **clica**, porque a assimetria que importa e nao desfazer.
- Depois do clique **relê o botao**: so diz *"Curtido"* com a pagina confirmando; sem confirmacao,
  *"cliquei — confira na pagina"*. **O estado "curtido" do comentario nunca foi medido na pagina
  dele**, e a tela nao afirma o que nao leu.

### Ocultar clica e para ai

Abrindo dialogo ou menu, **quem confirma e ele**: clicar em botao de dialogo que ninguem mediu e
onde o estrago de verdade acontece — aqui, moderar a pagina dele por conta propria.

### Curtido e ocultado NAO viram amarelo — e so o ocultado sai da fila

Amarelo significa *"ja tem resposta nossa"*, e curtir nao e responder. Eles ganham marca propria,
em cinza (`· curtido`, `· ocultado`).

**Correcao dele, no mesmo dia:** *"ao curtir nao precisa pular a mensagem, somente ao responder"*.
Entao:

- **Curtir FICA no comentario.** E um complemento, e a resposta pode vir logo depois para a mesma
  pessoa — o realce nao se move e ele continua na fila.
- **Ocultar PULA.** Nao ha o que responder num comentario oculto: deixar o cursor nele seria beco
  sem saida.

Sao **duas perguntas, e por isso dois campos**: `marca` (o que ele fez — a tela) e `foraDaFila` (se
ainda espera — a fila). `proximoPendente` so le o segundo; quem decide o porque e o painel.

**So memoria, nunca armazenamento:** gravar faria o painel esconder gente numa sessao futura por
causa de um clique que ninguem lembra. No F5 eles voltam, e quem decide e a pagina.

### Medido

- 26 suites verdes, com teste novo para os tres botoes (17 assercoes, metade sobre o que **nao**
  pode ser clicado).
- O smoke do painel num DOM falso prova que **o clique cai no comentario DA VEZ e nao no vizinho**,
  que a tira numera `1, 2, 3, 4, 5...` na ordem certa, que a linha de status conta o que fez e que
  **depois de curtir o realce NAO se move**.

**O que fica em aberto:** o rotulo do botao de curtir ja curtido (*"Descurtir"*?) e o que acontece
ao clicar em **Ocultar** (dialogo? menu?) **nao foram vistos na pagina dele** — as duas coisas
aparecem no primeiro uso, e a tela diz "confira na pagina" em vez de afirmar.

---

## 12. O amarelo na volta do comentario selecionado, NA PAGINA (v3.192.0)

**Pedido dele:** *"faca uma marcacao amarela na volta do comentario selecionado"*.

No modo de responder o painel esta guardado e ele le a **pagina**. A barra diz o NOME de quem esta
na vez — e nada mostrava ONDE. E o mesmo contrato do realce da lista (**o que esta aceso diz onde a
tecla bate**), so que aqui a tecla escreve num comentario publico.

### `outline`, nunca `border`

Borda muda o tamanho do elemento e **empurra o layout do Facebook**; outline desenha por cima, sem
ocupar espaco. E o **offset e negativo** (`-1px`): com offset positivo o traco some quando o
container do comentario corta o que transborda.

### O defeito desta funcao e o RASTRO

Sem limpar o anterior, andar pela fila com as setas deixa **meia pagina amarela** — e o realce para
de dizer onde a tecla bate, que e a unica coisa que ele existe para dizer. Por isso
`realcarComentario(no, antigo)` recebe os dois e `estado.realcado` e quem lembra.

**E o valor que estava la volta.** O comentario e elemento da pagina DELE: limpar para vazio
apagaria um inline-style do Facebook se um dia existir.

### Reposto a cada tique, e nao so no desenho

O DOM e virtualizado: rolando, o Facebook **troca** o article do comentario, e o amarelo iria
embora com o no antigo — justo enquanto ele rola para ler o que vai responder. O realce e reposto
na vigia (700ms) e no laco de 2s, reachando o article **pelo id**.

**Painel escondido tira o realce:** amarelo na pagina sem nada na tela explicando o que significa e
sujeira no Facebook dele.

### Medido

- 11 assercoes novas, e metade e sobre o rastro e sobre devolver o que estava la.
- O smoke do painel prova, num DOM falso, que **o da vez fica amarelo e o ja respondido nao**, que
  **a seta leva o amarelo junto sem deixar rastro**, e que **esconder o painel limpa a pagina**.

---

## 13. O Enter nao pulava para o proximo (v3.193.0)

**Relato dele:** *"ao mandar o enter nao esta pulando para o proximo comentario"*.

### A causa: a prova do envio era UMA so, e ela depende de um rotulo

O avanco acontece quando a **resposta aparece no post** — o mesmo sinal do amarelo. Ler isso exige
o `aria-label` da resposta, e `lerRotulo` **so aceita rotulo com o marcador de tempo**:

```
RE_RESPOSTA = ^resposta de (.+?) ao comentario de (.+?)\s+h[aá]\s
```

A resposta **recem-criada pode nao ter o "ha ..." ainda** — item fresco no Facebook aparece como
*"Agora"*. Sem rotulo lido, a resposta existe na tela e **o painel nao a ve**: nada fica
respondido, e o avanco nunca acontece. Um minuto depois ela viraria *"ha 1 minuto"* e passaria a
ser lida — tarde demais para quem esta percorrendo a fila.

**Nao afrouxei o `lerRotulo`.** Qual e o rotulo de uma resposta recem-enviada **nao foi medido**, e
relaxar a guarda por hipotese marcaria como respondido quem nunca foi — o erro caro deste painel.
**O conserto nao depende de rotulo nenhum.**

### A segunda prova e o TEXTO, com duas condicoes

O painel guarda o trecho que `inserirNaCaixa` **confirmou** ter entrado (os mesmos 20 caracteres
que ela usa para conferir, e so quando a insercao devolveu `true`). Dai:

```
saiu da caixa   E   continua na pagina   ->  foi enviado, segue para o proximo
saiu da caixa   e   sumiu da pagina      ->  ele so FECHOU a caixa: nao anda
continua na caixa                        ->  nada aconteceu ainda
```

**As duas metades importam.** So a primeira acusaria envio quando ele fecha a caixa sem mandar — e
**avancar sem envio esconde da fila quem nunca foi atendido**. A caixa *sumir* tambem conta: quem
decide e o texto estar na pagina.

### A linha de status diz por qual prova andou

```
Resposta a Marta apareceu no post.                      <- prova forte
O texto saiu da caixa de Marta — segui sem ver a        <- prova fraca
resposta no post. (rotulo que nao entendi: "...")
```

**O rotulo citado e a medicao que falta.** Vendo essa segunda linha, e so me dizer o que esta entre
aspas: e ele que diz por que a prova forte falhou, e com ele a prova forte volta a funcionar sem
hipotese nenhuma.

### A print dele confirmou a causa, e nao por deducao

Depois da v3.193 ele mandou a tela com a resposta **ja enviada** e o painel parado:

```
Capitao Martim
Leandro Reus Seguimos juntos, Flavio 22!
Postando...                                 <- no lugar do carimbo de tempo

[Responder a Leandro Reus]                  <- uma caixa NOVA, vazia
```

**"Postando..." e exatamente o que faltava:** `lerRotulo` exige o `ha ...`, e enquanto o Facebook
nao confirma a resposta esta na tela e o painel nao a ve. **A prova forte so volta quando o carimbo
chega** — a fraca e quem cobre essa janela.

**E a caixa nao some: o Facebook abre uma nova, vazia, com o mesmo rotulo.** A prova fraca funciona
nos dois desenhos porque pergunta se o TEXTO saiu da caixa, nao se a caixa existe.

### A versao foi para a BARRA

```
6 de 23 · 17 esperando · v3.194.0
```

No modo o painel esta guardado, e e no modo que ele relata defeito. **Sem a versao na tela, "o fix
nao funcionou" e "o fix nao chegou" produzem a MESMA print** — e este projeto ja perdeu uma tarde
consertando codigo que nunca tinha rodado.

### Medido

- O smoke do painel, num DOM falso, prova as tres situacoes: **inserir sozinho nao pula**, **caixa
  limpa sem o texto na pagina nao pula** (ele so fechou a caixa) e **caixa limpa com o texto
  publicado PULA**, com a linha dizendo por qual prova.
- 26 suites verdes, `checar-modulos` e `checar-referencias` limpos.

---

## 14. Marcacao: o painel estava no caminho dela (v3.195.0)

**Pedido dele:** *"preciso que ao comentar tambem consiga fazer marcacao"*.

### A causa: as setas do modo sao as teclas do menu de marcacao

**Marcacao no Facebook nao e texto: e uma ESCOLHA.** Digitar `@` abre um menu, e a marcacao so
existe depois de escolher um nome ali — com **↑ ↓ e Enter**.

E no modo de responder, desde 21/10, a guarda de campo de texto tem **uma excecao justamente para
as setas** (foi o que permitiu andar na fila com o foco dentro da caixa). Entao:

```
ele digita "@Mar"   -> o menu do Facebook abre
ele aperta ↓        -> o PAINEL troca de comentario
                       soltarOFoco() fecha o menu
                       o nome meio digitado vai junto
```

**A marcacao nunca podia ser concluida**, e nada na tela dizia por que. Medido no codigo
(`facebook-main.js`, a excecao `passamNoCampo`), nao na pagina.

### O conserto: a seta volta a ser do Facebook no instante exato

Sem `preventDefault` — e isso que a deixa chegar ao menu — e **com a linha de status dizendo para
onde ela foi**, senao uma seta que nao faz nada e um defeito novo aos olhos dele.

Quem responde "o menu esta aberto?" tem **duas portas**:

| porta | le | medido? |
|---|---|---|
| `menuDeMarcacaoAberto` | ARIA da caixa (`aria-activedescendant`, `aria-expanded`, `aria-controls`) | **nao** — o menu nunca foi aberto com o CDP ligado |
| `mencaoInacabada` | so o TEXTO da caixa: termina em `@...` sem espaco | sim, no proprio texto |

A segunda existe porque a primeira e hipotese. E ela **so e consultada quando o painel comecou a
marcacao** (a tecla M): a caixa de resposta **ja nasce com a mencao dentro**, e vindo sem espaco no
fim essa leitura travaria as setas no instante em que a caixa abre — a navegacao inteira do modo.

**O espaco no fim e o que diz que a marcacao acabou.** Escolhido o nome, quem continua escrevendo
digita um espaco antes da frase.

### A tecla M escreve "@Nome" e PARA AI

```
M  ->  abre a caixa, escreve "@Marta Fictinha", letra por letra
       e nao clica em nada
```

**Quem escolhe no menu e ele.** Clicar numa opcao que ninguem conferiu **marcaria um estranho num
comentario publico**, com o nome dele em cima — a mesma fronteira do "Ocultar", que clica e para.

Tres decisoes que vao junto:

- **Letra por letra**, porque o menu reage a cada `input` e **se ele abre com uma insercao unica de
  quinze caracteres nao foi medido**. Teclar e o caminho provado; a funcao o imita.
- **Duas palavras, sem emoji** (`nomeParaMarcar`): o nome que o Facebook mostra carrega emoji
  (`"Marta Fictinha 🇧🇷"`), e digitado inteiro devolveria lista vazia — a marcacao falharia sem
  ninguem entender por que.
- **NAO solta o foco**, ao contrario de todo o resto do modo: o menu morre com o blur. O preco esta
  na status — enquanto a marcacao esta aberta os digitos 1..9 estao barrados, e voltam quando ele
  escolhe o nome e digita um espaco.

**O Esc ganhou camada:** com a marcacao aberta ele fecha o MENU; sem ela, para o modo.

### O que a medicao pegou e eu nao previ

A primeira versao de `mencaoInacabada` exigia **uma palavra so** (`@[^\s@]+$`) — e **nao
reconhecia `"@Marta Fictinha"`**, que e exatamente o que a tecla M escreve. O smoke acusou a seta
sendo roubada no meio da marcacao. Hoje o teto e **tres palavras**, com o custo escrito: uma
palavra depois do nome e a seta continua indo para a pagina.

### Medido

- `tests/dom-facebook.test.mjs`: 39 assercoes novas nos quatro pontos (o nome, os tres sinais de
  ARIA, o texto, e o `comecarMencao` que **nao clica em opcao nenhuma**).
- O smoke do painel, num DOM falso: o **M acrescenta** `@Nome` na caixa, a seta com a marcacao
  aberta **nao e impedida e nao troca de comentario**, e depois do espaco ela volta a andar na fila.
- 26 suites verdes, `checar-modulos` e `checar-referencias` limpos.

---

## 15. A barra do modo cobria o post; hoje ela empurra (v3.196.0)

**Print dele:** o painel no ar, a barra ocupando a faixa de baixo do post — *"bote pro lado, em
baixo esta atrapalhando a visualizacao"*.

### A causa era um argumento meu, e ele estava escrito no CSS

```
/* O MODO DE RESPONDER: barra fina embaixo, e a tela inteira e do post.
   Ela NAO empurra a pagina (o dock e soltado) de proposito -- esconder a
   extensao foi metade do pedido dele. */
```

**O que flutua cobre.** A barra nao tirava largura do post, entao ficava POR CIMA — e justamente
sobre o fim da lista de comentarios, que e onde esta quem ainda nao foi respondido. Na print, o
comentario da Sueli esta metade atras dela.

### O conserto ja estava medido, de 19/10

O painel **empurra** a pagina (`dock.js`), e o **modal do post se recentra na area encolhida**.
Entao coluna na lateral **nao cobre nada**:

```
antes:  [ ---------- post ---------- ]      barra flutuando por cima do rodape
agora:  [ ------ post ------ ][ coluna ]    o modal se recentra sozinho
```

A coluna reusa **a largura e o `applyDock` do painel**. Largura propria ou empurrao proprio
divergiriam do painel na primeira semana — a mesma razao pela qual o painel do Facebook reusa o
`dock.js` em vez de ter o seu.

**"Esconder a extensao" continua valendo onde ele pediu:** o painel de LISTA sai da tela; o que
fica e a tira de teclas, agora ao lado.

**O texto do comentario ganhou tres linhas** na coluna: numa faixa de 380px uma linha so mostraria
duas palavras.

### Medido

- O smoke confere o **EMPURRAO**, nao o CSS: no modo, o `<html>` continua com a classe do dock.
  **Reintroduzindo a condicao antiga, a assercao cai** — conferido nos dois sentidos.
- `checar-modulos` acusou uma crase que eu pus num comentario DENTRO do `css()` (a terceira vez
  neste arquivo). Corrigida antes de qualquer teste rodar.
- 26 suites verdes, `checar-modulos` e `checar-referencias` limpos.

---

## 16. So emoji: a pessoa sumia da fila (v3.197.0)

**Print dele:** tres comentarios no post, dois deles so com emoji (as palmas, a bandeira, o 22) —
e o painel so enxergava o do meio, o unico com texto escrito.

### Medido antes de mexer, nos dois formatos em que o emoji chega

```
emoji como TEXTO no innerText -> limparTextoDoComentario devolve os emoji inteiros
emoji como <img>              -> innerText nao traz linha de corpo -> texto ""
```

Era o segundo. E `comentariosDoPost` tinha, no filtro, um **`c.texto &&`** escrito no dia em que o
painel nasceu (19/10) e **nunca medido**: sem corpo legivel, a pessoa era **descartada em
silencio** — e a tecla so alcanca quem esta na lista.

### Duas metades, e a regressao mostra qual cobre o que

| metade | o que resolve |
|---|---|
| ler o `alt` das imagens (`emojiDasImagens`) | o **corpo** da linha: a lista mostra os emoji |
| tirar o `c.texto &&` | a **fila**: quem nao tem corpo legivel nenhum volta a ser atendido |

Reintroduzindo **so o filtro**, cai o teste do *so figura*; reintroduzindo **as duas**, caem
tambem os do emoji — conferido nos dois sentidos. **O filtro e a metade que nao depende de como o
emoji chega na pagina dele.**

### A peneira do `alt` e lista de permissao, por FORMA

Alt com **letra** nao entra: *"Foto de perfil de Maria"* e *"Pode ser uma imagem de duas pessoas"*
sao legenda da plataforma, nao fala da pessoa — e entrariam no prompt da IA como se fossem. Exige
tambem um caractere fora do ASCII, senao um icone com `alt="-"` passaria por emoji.

**Comentario so com FIGURA ou GIF continua com `texto` vazio, de proposito.** Quem escreve
*"(sem texto — emoji, figura ou GIF)"* e a **tela**, em cinza e italico. Rotulo nosso dentro do
dado iria para o prompt da IA e para a caixa de resposta como fala dela.

### E a IA nao e chamada sem texto

A chamada **nem sai**, com o motivo na barra: pagar para o modelo inventar o que um aplauso quis
dizer e a familia do `naoHaOQueResponder` (24/09). Um emoji pede uma resposta rapida (1, 5..9) ou
o **Curtir** (2).

### Medido

- `tests/dom-facebook.test.mjs`: os dois formatos de emoji, a peneira do `alt` item a item, e a
  lista trazendo o so-emoji **e** o so-figura.
- O smoke do painel ganhou um comentario so com emoji: ele **aparece na lista** e a linha mostra os
  emoji. Com o codigo antigo, as duas assercoes caem.
- 26 suites verdes, `checar-modulos` e `checar-referencias` limpos.

---

## Para usar

**Recarregue a extensao** (`chrome://extensions` -> recarregar) e abra um post. O cabecalho tem de
dizer **v3.197.0** — e assim que se sabe que chegou. **No modo de responder a versao fica na
coluna**, ao lado da contagem.

## O que falta, e e decisao dele

- **Comentario de uma palavra** (**"22"**, boa parte desta pagina): agora ha o botao rapido, que era
  o que faltava. `facebook.pedeRascunho` continua existindo e sabendo quando nao vale pagar;
  **ligar isso para a IA nem ser oferecida nesses casos e escolha dele.**
- ~~Trocar a ordenacao para "Todos os comentarios"~~ — **decidido em 20/10: nao.** Ele trabalha
  nos relevantes de proposito, e o alarme saiu (secao 5).
- **805 KB em toda aba do Facebook.** Da para cortar para ~38 KB movendo a IA para `import()` sob
  demanda. Agora que ha caminho sem IA, o corte vale ainda mais — mas so depois de ele confirmar
  que o botao IA funciona de verdade.
- **A aba Facebook da Graph API (v3.172) continua no ar** e sai quando ele confirmar que este
  caminho substitui.
- **"Ler tudo" trouxe 19 de 51 na ultima medicao DELE**, com a v3.186. Os tres consertos da secao
  8 miram exatamente isso, e **a conferencia e ele rodar de novo**: quantos vem agora, e, parando
  antes do fim, qual o texto do botao que sobrou.
- **O texto rapido "Dia 25 — 2o turno" EXPIRA em 25/10.** Passada a data ele sai do painel ou e
  reescrito — texto com data dentro envelhece sozinho.
- **Os tres sinais de ARIA do menu de marcacao nao foram medidos na pagina dele.** Se o `M
  Marcar` escrever o `@Nome` e a seta **continuar** trocando de comentario, a porta que faltou e
  a do ARIA — e a reserva (`estado.marcando` + o texto) e que esta decidindo. **Nao abrindo o menu
  nenhuma vez**, o que resolve e medir com o CDP: abrir a caixa, digitar `@` a mao e ler os
  atributos da caixa.
- **O custo por rascunho nao foi medido ao vivo.** Calculado: **572 tokens de sistema + ~37 do
  comentario**, o que da ~**US$ 0,0014 por rascunho** no gpt-5, a frio. O numero real aparece no
  painel depois do uso.
