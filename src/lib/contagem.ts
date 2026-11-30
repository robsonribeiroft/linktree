const DURACAO = 1600;

/** Faz cada número subir de zero até o valor quando o cartão aparece na tela.
    Sem JavaScript ou com menos movimento, fica o valor final que já está no HTML. */
export function iniciarContagem(numeros: Iterable<HTMLElement>) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const pendentes = new Map<Element, () => void>();
  const observador = new IntersectionObserver(
    (entradas) => {
      for (const { isIntersecting, target } of entradas) {
        if (!isIntersecting) continue;
        observador.unobserve(target);
        pendentes.get(target)?.();
      }
    },
    { threshold: 0.6 },
  );

  for (const numero of numeros) {
    const final = numero.textContent!.trim();
    const partes = final.match(/^(\d+)(\D*)$/);
    if (!partes) continue;
    const [, valor, sufixo] = partes;

    // Leitores de tela recebem só o valor final; a contagem é apenas visual.
    const leitura = document.createElement("span");
    leitura.className = "somente-leitor";
    leitura.textContent = final;
    const visivel = document.createElement("span");
    visivel.setAttribute("aria-hidden", "true");
    visivel.textContent = `0${sufixo}`;
    numero.replaceChildren(leitura, visivel);

    const cartao = numero.parentElement!;
    pendentes.set(cartao, () => {
      let inicio: number | undefined;
      const passo = (agora: number) => {
        inicio ??= agora;
        const t = Math.min(1, (agora - inicio) / DURACAO);
        // Desacelera no fim, para o valor final ser percebido.
        visivel.textContent = `${Math.round(Number(valor) * (1 - (1 - t) ** 3))}${sufixo}`;
        if (t < 1) requestAnimationFrame(passo);
      };
      requestAnimationFrame(passo);
    });
    observador.observe(cartao);

    // Na impressão, o valor final, mesmo que o cartão não tenha aparecido.
    addEventListener("beforeprint", () => {
      observador.unobserve(cartao);
      visivel.textContent = final;
    });
  }
}
