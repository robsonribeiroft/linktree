import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

const codigo = readFileSync("apps-script/Code.gs", "utf8");

function ambiente({ segredo = "segredo", turnstile = true, falhaEmail = false } = {}) {
  const enviados = [];
  const cache = new Map();
  const contexto = vm.createContext({
    console: { error() {} },
    MailApp: {
      sendEmail(m) {
        if (falhaEmail) throw new Error("cota");
        enviados.push(m);
      },
    },
    Session: { getEffectiveUser: () => ({ getEmail: () => "dona@exemplo.test" }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => segredo }) },
    UrlFetchApp: { fetch: () => ({ getContentText: () => JSON.stringify({ success: turnstile }) }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    CacheService: {
      getScriptCache: () => ({ get: (k) => cache.get(k) ?? null, put: (k, v) => cache.set(k, v) }),
    },
    ContentService: {
      MimeType: { JSON: "json" },
      createTextOutput: (texto) => ({ setMimeType: () => texto }),
    },
  });
  vm.runInContext(codigo, contexto);
  const enviar = (parameter) => JSON.parse(contexto.doPost({ parameter }));
  return { enviar, enviados, contexto };
}

const valido = {
  nome: "Pessoa Teste",
  email: "pessoa@exemplo.test",
  whatsapp: "",
  servico: "supervisao",
  mensagem: "Olá",
  consentimento: "sim",
  campo_extra: "",
  "cf-turnstile-response": "token",
};

test("envia para a conta dona do script, com resposta para quem escreveu", () => {
  const a = ambiente();
  assert.deepEqual(a.enviar(valido), { ok: true });
  assert.equal(a.enviados.length, 1);
  assert.equal(a.enviados[0].to, "dona@exemplo.test");
  assert.equal(a.enviados[0].replyTo, "pessoa@exemplo.test");
  assert.match(a.enviados[0].subject, /Supervisão clínica/);
});

test("ignora destinatário enviado pelo visitante", () => {
  const a = ambiente();
  a.enviar({ ...valido, to: "outro@exemplo.test", bcc: "outro@exemplo.test" });
  assert.equal(a.enviados[0].to, "dona@exemplo.test");
  assert.equal(a.enviados[0].bcc, undefined);
});

for (const [nome, mudanca] of Object.entries({
  "sem nome": { nome: " " },
  "e-mail inválido": { email: "abc" },
  "dois e-mails": { email: "a@b.com,c@d.com" },
  "serviço desconhecido": { servico: "constructor" },
  "sem mensagem": { mensagem: "" },
  "mensagem longa": { mensagem: "a".repeat(2001) },
  "sem consentimento": { consentimento: undefined },
})) {
  test(`recusa: ${nome}`, () => {
    const a = ambiente();
    assert.deepEqual(a.enviar({ ...valido, ...mudanca }), { ok: false, erro: "dados" });
    assert.equal(a.enviados.length, 0);
  });
}

test("aceita 2000 caracteres com quebras de linha do navegador", () => {
  const mensagem = "a\r\n".repeat(1000).slice(0, -2) + "b";
  assert.equal(ambiente().enviar({ ...valido, mensagem }).ok, true);
});

test("remove quebras de linha do nome no assunto", () => {
  const a = ambiente();
  a.enviar({ ...valido, nome: "Pessoa\r\nBcc: x@y.test" });
  assert.doesNotMatch(a.enviados[0].subject, /[\r\n]/);
});

test("recusa campo-armadilha preenchido", () => {
  assert.equal(ambiente().enviar({ ...valido, campo_extra: "x" }).erro, "antispam");
});

test("recusa verificação reprovada, ausente ou sem segredo configurado", () => {
  assert.equal(ambiente({ turnstile: false }).enviar(valido).erro, "antispam");
  assert.equal(ambiente().enviar({ ...valido, "cf-turnstile-response": "" }).erro, "antispam");
  assert.equal(ambiente({ segredo: null }).enviar(valido).erro, "antispam");
});

test("limita envios por hora", () => {
  const a = ambiente();
  for (let i = 0; i < 20; i++) assert.equal(a.enviar(valido).ok, true);
  assert.equal(a.enviar(valido).erro, "limite");
  assert.equal(a.enviados.length, 20);
});

test("informa falha de envio sem expor detalhes", () => {
  assert.deepEqual(ambiente({ falhaEmail: true }).enviar(valido), { ok: false, erro: "geral" });
});

test("a lista de serviços do script acompanha a do site", () => {
  const ids = readdirSync("src/content/servicos").map((f) => f.replace(/\.md$/, ""));
  const doScript = vm.runInContext("Object.keys(SERVICOS)", ambiente().contexto);
  assert.deepEqual([...doScript].sort(), [...ids, "outro"].sort());
});
