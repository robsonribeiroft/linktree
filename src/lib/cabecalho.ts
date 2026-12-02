/** Um único <nav>: vira menu suspenso apenas quando os links não cabem na linha. */
export function iniciarMenu(topo: HTMLElement) {
  const linha = topo.querySelector<HTMLElement>(".topo__linha")!;
  const menu = topo.querySelector<HTMLElement>(".topo__menu")!;

  function ajustar() {
    const aberto = menu.hasAttribute("popover") && menu.matches(":popover-open");
    menu.removeAttribute("popover");
    topo.classList.remove("topo--recolhido");
    topo.classList.add("topo--largo");
    // A logo pode estar deslocada pela animação; meça sem o deslocamento.
    topo.classList.add("topo--medindo");
    const cabe = linha.scrollWidth <= linha.clientWidth;
    topo.classList.remove("topo--medindo");
    if (!cabe) {
      topo.classList.replace("topo--largo", "topo--recolhido");
      menu.setAttribute("popover", "auto");
      if (aberto) menu.showPopover();
    }
  }

  if (!("popover" in HTMLElement.prototype)) {
    topo.classList.add("topo--simples");
    return;
  }
  let larguraAnterior = 0;
  new ResizeObserver(() => {
    if (linha.clientWidth !== larguraAnterior) {
      larguraAnterior = linha.clientWidth;
      ajustar();
    }
  }).observe(linha);
  document.fonts.ready.then(ajustar);
  // Links para âncoras na mesma página não recarregam: feche o menu.
  menu.addEventListener("click", (e) => {
    if ((e.target as Element).closest("a") && menu.matches("[popover]:popover-open")) menu.hidePopover();
  });
}

/** Transparente enquanto a primeira seção está sob o cabeçalho; sólido depois dela. */
export function iniciarEstadoDoTopo(topo: HTMLElement) {
  if (!topo.classList.contains("topo--sobre")) return;
  const abertura = document.querySelector<HTMLElement>(".abertura");
  if (!abertura) return;

  let observador: IntersectionObserver | undefined;
  const observar = () => {
    observador?.disconnect();
    observador = new IntersectionObserver(
      ([entrada]) => topo.classList.toggle("topo--sobre", entrada!.isIntersecting),
      { rootMargin: `-${topo.offsetHeight + 2}px 0px 0px 0px` },
    );
    observador.observe(abertura);
  };
  observar();
  addEventListener("resize", observar);

  const marcarRolagem = () => topo.classList.toggle("topo--rolando", scrollY > 4);
  marcarRolagem();
  addEventListener("scroll", marcarRolagem, { passive: true });
}

/** A logo grande da abertura viaja com a rolagem e se encaixa no cabeçalho. */
export function iniciarMarca(topo: HTMLElement) {
  const grande = document.querySelector<HTMLImageElement>(".abertura__marca");
  if (!topo.classList.contains("topo--marca") || !grande) return;
  const marca = topo.querySelector<HTMLElement>(".topo__marca")!;
  const imagem = marca.querySelector<HTMLImageElement>("img")!;

  const menosMovimento = matchMedia("(prefers-reduced-motion: reduce)");
  const nativo = CSS.supports("(animation-timeline: scroll()) and (animation-range: 0% 100%)");
  let medida = { x: 0, y: 0, escala: 1 };
  let quadro = 0;

  // Alternativa para navegadores sem animação ligada à rolagem.
  function desenhar() {
    quadro = 0;
    const p = Math.min(1, Math.max(0, scrollY / medida.y));
    const suave = p * p * (3 - 2 * p);
    marca.style.translate = `0 ${medida.y * (1 - p)}px`;
    imagem.style.translate = `${medida.x * (1 - suave)}px 0`;
    imagem.style.scale = String(1 + (medida.escala - 1) * (1 - suave));
  }
  const agendar = () => (quadro ||= requestAnimationFrame(desenhar));

  let observador: IntersectionObserver | undefined;

  function preparar() {
    // Volta ao estado de repouso para medir as posições reais.
    topo.classList.remove("topo--voando", "topo--aparecendo", "topo--marca-visivel");
    grande!.classList.remove("abertura__marca--cedida");
    marca.style.translate = imagem.style.translate = imagem.style.scale = "";
    removeEventListener("scroll", agendar);
    observador?.disconnect();

    if (menosMovimento.matches) {
      // Sem movimento: a logo do topo só aparece depois que a grande sai da tela.
      topo.classList.add("topo--aparecendo");
      observador = new IntersectionObserver(
        ([e]) => topo.classList.toggle("topo--marca-visivel", !e!.isIntersecting),
        { rootMargin: `-${topo.offsetHeight}px 0px 0px 0px` },
      );
      observador.observe(grande!);
      return;
    }

    const destino = imagem.getBoundingClientRect();
    const origem = grande!.getBoundingClientRect();
    medida = {
      x: origem.left - destino.left,
      y: origem.top + scrollY - destino.top,
      escala: origem.width / destino.width,
    };
    if (!(medida.y > 0) || !destino.width) return;

    topo.style.setProperty("--marca-x", `${medida.x}px`);
    topo.style.setProperty("--marca-y", `${medida.y}px`);
    topo.style.setProperty("--marca-escala", String(medida.escala));
    grande!.classList.add("abertura__marca--cedida");
    topo.classList.add("topo--voando");
    if (!nativo) {
      desenhar();
      addEventListener("scroll", agendar, { passive: true });
    }
  }

  // Remede quando a posição da logo grande pode mudar.
  let pendente = 0;
  const remedir = () => (pendente ||= requestAnimationFrame(() => ((pendente = 0), preparar())));
  const observadorDeTamanho = new ResizeObserver(remedir);
  observadorDeTamanho.observe(grande.closest("section")!);
  // O bloco de texto muda de altura quando o botão de contato aparece ou some.
  observadorDeTamanho.observe(grande.parentElement!);
  menosMovimento.addEventListener("change", remedir);
  Promise.all([document.fonts.ready, grande.decode().catch(() => {})]).then(remedir);
}
