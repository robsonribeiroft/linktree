type Campo = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

interface Turnstile {
  render(alvo: HTMLElement, opcoes: Record<string, unknown>): string;
  reset(id: string): void;
}
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SCRIPT_TURNSTILE = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

const ERROS: Record<string, string> = {
  dados: "Revise os campos e tente novamente.",
  antispam: "Não foi possível confirmar a verificação de segurança. Tente novamente ou use o WhatsApp.",
  limite: "O formulário recebeu muitos envios agora. Tente mais tarde ou use o WhatsApp.",
  geral: "Não foi possível enviar. Sua mensagem continua preenchida: tente novamente ou use o WhatsApp.",
};

function mensagemDeErro(campo: Campo): string {
  const valor = campo.value.trim();
  if (campo instanceof HTMLInputElement && campo.type === "checkbox") {
    return campo.required && !campo.checked ? "Marque a concordância para enviar." : "";
  }
  if (campo.required && !valor) {
    return campo.name === "servico" ? "Selecione um serviço." : "Preencha este campo.";
  }
  if (campo.name === "email" && valor && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)) {
    return "Digite um e-mail completo, como nome@exemplo.com.";
  }
  return "";
}

export function iniciarFormulario(form: HTMLFormElement) {
  const botao = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const estado = form.querySelector<HTMLElement>(".formulario__estado")!;
  const alternativa = form.querySelector<HTMLElement>(".formulario__alternativa")!;
  const alvo = form.querySelector<HTMLElement>(".formulario__verificacao")!;
  const campos = [...form.querySelectorAll<Campo>("input, select, textarea")].filter(
    (c) => c.name && c.name !== "campo_extra" && !c.closest(".formulario__verificacao"),
  );
  let widget: string | undefined;
  let token = "";
  let carregando: Promise<void> | undefined;

  const validar = (campo: Campo) => {
    const erro = mensagemDeErro(campo);
    const saida = form.querySelector<HTMLElement>(`#erro-${campo.name}`);
    if (saida) saida.textContent = erro;
    if (erro) campo.setAttribute("aria-invalid", "true");
    else campo.removeAttribute("aria-invalid");
    return !erro;
  };

  const informar = (texto: string, falhou = false) => {
    estado.textContent = texto;
    estado.classList.toggle("formulario__estado--erro", falhou);
    alternativa.hidden = !falhou;
  };

  // A verificação só é baixada quando a pessoa começa a usar o formulário.
  function carregarVerificacao() {
    carregando ??= new Promise<void>((resolver, rejeitar) => {
      const script = document.createElement("script");
      script.src = SCRIPT_TURNSTILE;
      script.async = true;
      script.onload = () => {
        widget = window.turnstile!.render(alvo, {
          sitekey: form.dataset.turnstile,
          language: "pt-br",
          size: "flexible",
          callback: (t: string) => (token = t),
          "expired-callback": () => (token = ""),
          "error-callback": () => (token = ""),
        });
        resolver();
      };
      script.onerror = () => {
        script.remove();
        carregando = undefined;
        rejeitar(new Error("turnstile"));
      };
      document.head.append(script);
    });
    return carregando;
  }

  form.noValidate = true;
  form.addEventListener("focusin", () => void carregarVerificacao().catch(() => {}), { once: true });

  const editados = new WeakSet<Campo>();
  for (const campo of campos) {
    campo.addEventListener("input", () => {
      editados.add(campo);
      if (campo.getAttribute("aria-invalid")) validar(campo);
    });
    campo.addEventListener("blur", () => editados.has(campo) && validar(campo));
  }

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const invalidos = campos.filter((c) => !validar(c));
    if (invalidos.length) {
      informar("Há campos a corrigir.");
      invalidos[0]!.focus();
      return;
    }

    botao.disabled = true;
    informar("Enviando…");
    try {
      await carregarVerificacao();
      if (!token) {
        informar("Conclua a verificação de segurança acima do botão e envie novamente.", true);
        return;
      }
      const dados = new URLSearchParams();
      for (const [chave, valor] of new FormData(form)) dados.set(chave, String(valor));
      dados.set("cf-turnstile-response", token);

      // application/x-www-form-urlencoded: requisição simples, aceita pelo Apps Script.
      const resposta = await fetch(form.action, {
        method: "POST",
        body: dados,
        signal: AbortSignal.timeout(20_000),
      });
      const resultado: { ok?: boolean; erro?: string } = await resposta.json();
      if (!resposta.ok || !resultado.ok) {
        informar(ERROS[resultado.erro ?? ""] ?? ERROS.geral!, true);
        return;
      }
      const servico = form.querySelector<HTMLSelectElement>("#servico")!.value;
      form.reset();
      form.querySelector<HTMLSelectElement>("#servico")!.value = servico;
      informar("Mensagem enviada. Obrigada pelo contato!");
    } catch {
      informar(ERROS.geral!, true);
    } finally {
      botao.disabled = false;
      // Cada token vale para um único envio.
      if (widget !== undefined && token) {
        token = "";
        window.turnstile?.reset(widget);
      }
    }
  });
}
