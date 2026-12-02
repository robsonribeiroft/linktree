/**
 * Recebe o formulário do site e envia a mensagem para a própria conta
 * que publicou este script. Nenhum endereço de e-mail fica no código.
 *
 * Publicação: ver apps-script/README.md
 */
const LIMITE_POR_HORA = 20;
// Etiqueta "+site": o Gmail entrega em usuario+site@gmail.com na mesma caixa de entrada,
// o que permite filtrar as mensagens que vieram pelo site.
const ETIQUETA_DESTINO = "site";

const SERVICOS = {
  "supervisao": "Supervisão clínica e psicossocial",
  "avaliacao-psicologica-pericia": "Avaliação psicológica e perícia",
  "psicoterapia": "Psicoterapia",
  "cursos-e-palestras": "Cursos e palestras",
  "outro": "Outro assunto",
};

function doPost(e) {
  try {
    const p = (e && e.parameter) || {};
    // Campo-armadilha: pessoas não o veem; robôs costumam preenchê-lo.
    if (p.campo_extra) return responder_({ ok: false, erro: "antispam" });

    const dados = validar_(p);
    if (!dados) return responder_({ ok: false, erro: "dados" });
    if (!verificarTurnstile_(p["cf-turnstile-response"])) return responder_({ ok: false, erro: "antispam" });
    if (!reservarEnvio_()) return responder_({ ok: false, erro: "limite" });

    MailApp.sendEmail({
      to: destino_(),
      replyTo: dados.email,
      name: "Site Vitória Lisboa",
      subject: "[Site] " + dados.servico + " — " + dados.nome,
      body: [
        "Nova mensagem pelo site",
        "",
        "Nome: " + dados.nome,
        "E-mail: " + dados.email,
        "Serviço: " + dados.servico,
        "",
        "Mensagem:",
        dados.mensagem,
      ].join("\n"),
    });
    return responder_({ ok: true });
  } catch (erro) {
    // Não registrar os dados da pessoa nos logs.
    console.error("Falha no envio: " + (erro && erro.message));
    return responder_({ ok: false, erro: "geral" });
  }
}

function validar_(p) {
  // Uma linha só: impede quebras de linha em nome, e-mail e assunto.
  const linha = (v) => String(v || "").replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").trim();
  const nome = linha(p.nome);
  const email = linha(p.email);
  const mensagem = String(p.mensagem || "").trim();
  const servico = Object.prototype.hasOwnProperty.call(SERVICOS, p.servico) ? SERVICOS[p.servico] : "";

  const valido =
    nome && nome.length <= 100 &&
    email.length <= 150 && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) &&
    // O navegador conta cada quebra de linha como 1 caractere, mas envia 2.
    mensagem && mensagem.replace(/\r\n/g, "\n").length <= 2000 &&
    servico;

  return valido ? { nome, email, mensagem, servico } : null;
}

function verificarTurnstile_(token) {
  const segredo = PropertiesService.getScriptProperties().getProperty("TURNSTILE_SECRET");
  if (!segredo) {
    console.error("Propriedade TURNSTILE_SECRET não configurada.");
    return false;
  }
  if (!token) return false;
  const resposta = UrlFetchApp.fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "post",
    payload: { secret: segredo, response: token },
    muteHttpExceptions: true,
  });
  return JSON.parse(resposta.getContentText()).success === true;
}

/** Limita envios por hora para preservar a cota diária de e-mails da conta. */
function reservarEnvio_() {
  const trava = LockService.getScriptLock();
  if (!trava.tryLock(5000)) return false;
  try {
    const cache = CacheService.getScriptCache();
    const chave = "envios-" + new Date().toISOString().slice(0, 13);
    const total = Number(cache.get(chave) || 0);
    if (total >= LIMITE_POR_HORA) return false;
    cache.put(chave, String(total + 1), 3600);
    return true;
  } finally {
    trava.releaseLock();
  }
}

/** Endereço da conta que publicou o script, com a etiqueta "+site" antes do @. */
function destino_() {
  const conta = Session.getEffectiveUser().getEmail();
  const arroba = conta.lastIndexOf("@");
  if (arroba < 1 || conta.indexOf("+") !== -1) return conta;
  return conta.slice(0, arroba) + "+" + ETIQUETA_DESTINO + conta.slice(arroba);
}

function responder_(corpo) {
  return ContentService.createTextOutput(JSON.stringify(corpo)).setMimeType(ContentService.MimeType.JSON);
}

/** Execute uma vez no editor para autorizar o script e testar o recebimento. */
function testarEnvio() {
  MailApp.sendEmail({
    to: destino_(),
    subject: "[Site] Teste do formulário",
    body: "Se esta mensagem chegou, o envio está autorizado. Confira também se o celular notificou.",
  });
}
