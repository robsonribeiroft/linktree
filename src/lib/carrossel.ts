/** Em telas estreitas os cartões formam um carrossel. A rolagem e o encaixe são do CSS;
    aqui ficam as setas, os marcadores e o aviso para leitores de tela. */
export function iniciarCarrossel(secao: HTMLElement) {
  const trilho = secao.querySelector<HTMLElement>("[data-trilho]")!;
  const slides = Array.from(trilho.children) as HTMLElement[];
  const setas = secao.querySelector<HTMLElement>("[data-setas]")!;
  const anterior = setas.querySelector<HTMLButtonElement>("[data-anterior]")!;
  const proximo = setas.querySelector<HTMLButtonElement>("[data-proximo]")!;
  const marcadores = secao.querySelector<HTMLElement>("[data-marcadores]")!;
  const botoes = Array.from(marcadores.querySelectorAll("button"));
  const aviso = secao.querySelector<HTMLElement>("[data-aviso]")!;
  const estreita = matchMedia("(max-width: 39.99rem)");

  /** Cartão para onde uma seta ou um marcador está levando. */
  let destino: number | undefined;
  /** Último cartão em que a rolagem parou. */
  let assentado = 0;
  let quadro = 0;

  /** Posição de rolagem que encaixa o cartão: centralizado, dentro dos limites. */
  function posicao(i: number) {
    const slide = slides[i]!;
    const centro = slide.offsetLeft - (trilho.clientWidth - slide.offsetWidth) / 2;
    return Math.max(0, Math.min(centro, trilho.scrollWidth - trilho.clientWidth));
  }

  const distancia = (i: number) => Math.abs(posicao(i) - trilho.scrollLeft);
  const atual = () => slides.reduce((melhor, _, i) => (distancia(i) < distancia(melhor) ? i : melhor), 0);

  function marcar(i: number) {
    botoes.forEach((botao) => botao.removeAttribute("aria-current"));
    botoes[i]!.setAttribute("aria-current", "true");
  }

  function limitar(i: number) {
    const focado = document.activeElement;
    anterior.disabled = i === 0;
    proximo.disabled = i === slides.length - 1;
    // Uma seta desativada perde o foco: passe-o para a outra.
    if (focado === anterior && anterior.disabled) proximo.focus();
    if (focado === proximo && proximo.disabled) anterior.focus();
  }

  function assentar() {
    if (!estreita.matches) return;
    // Um fim de rolagem anterior ao destino pedido não conta.
    if (destino !== undefined && distancia(destino) > 2) return;
    destino = undefined;
    const i = atual();
    marcar(i);
    limitar(i);
    if (i !== assentado) {
      assentado = i;
      const slide = slides[i]!;
      aviso.textContent = `${slide.querySelector("h3")!.textContent}, ${slide.dataset.posicao}`;
    }
  }

  function irPara(i: number) {
    destino = Math.max(0, Math.min(i, slides.length - 1));
    marcar(destino);
    if (distancia(destino) <= 2) assentar();
    // A suavidade vem do CSS, que respeita a preferência por menos movimento.
    else trilho.scrollTo({ left: posicao(destino) });
  }

  anterior.addEventListener("click", () => irPara((destino ?? atual()) - 1));
  proximo.addEventListener("click", () => irPara((destino ?? atual()) + 1));
  botoes.forEach((botao, i) => botao.addEventListener("click", () => irPara(i)));

  trilho.addEventListener(
    "scroll",
    () => {
      if (!estreita.matches || destino !== undefined || quadro) return;
      quadro = requestAnimationFrame(() => {
        quadro = 0;
        marcar(atual());
      });
    },
    { passive: true },
  );

  // Se a pessoa assume a rolagem, o destino pedido deixa de valer.
  for (const evento of ["pointerdown", "wheel", "keydown"]) {
    trilho.addEventListener(evento, () => (destino = undefined), { passive: true });
  }

  // Pelo teclado, o cartão com foco precisa aparecer inteiro: o navegador não rola
  // quando uma fresta do link já está visível.
  trilho.addEventListener("focusin", (e) => {
    const alvo = e.target as Element;
    const i = slides.findIndex((slide) => slide.contains(alvo));
    if (estreita.matches && i >= 0 && alvo.matches(":focus-visible")) irPara(i);
  });

  if ("onscrollend" in window) {
    trilho.addEventListener("scrollend", assentar);
  } else {
    let espera = 0;
    trilho.addEventListener(
      "scroll",
      () => {
        clearTimeout(espera);
        espera = window.setTimeout(assentar, 150);
      },
      { passive: true },
    );
  }

  const definir = (el: Element, nome: string, valor: string) =>
    estreita.matches ? el.setAttribute(nome, valor) : el.removeAttribute(nome);

  /** Liga ou desliga o carrossel: em telas largas os cartões continuam em grade. */
  function ajustar() {
    setas.hidden = marcadores.hidden = !estreita.matches;
    definir(secao, "aria-roledescription", "carrossel");
    definir(trilho, "role", "group");
    definir(trilho, "aria-label", "Cartões de serviços");
    definir(trilho, "tabindex", "0");
    for (const slide of slides) {
      definir(slide, "role", "group");
      definir(slide, "aria-roledescription", "slide");
      definir(slide, "aria-label", slide.dataset.posicao!);
    }
    destino = undefined;
    aviso.textContent = "";
    if (!estreita.matches) return;
    assentado = atual();
    marcar(assentado);
    limitar(assentado);
  }

  // Roda na carga, quando a tela cruza o limite e quando o trilho muda de tamanho.
  estreita.addEventListener("change", ajustar);
  new ResizeObserver(ajustar).observe(trilho);
  ajustar();
}
