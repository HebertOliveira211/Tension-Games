/* ==========================================================================
   TENSION GAMES — script.js
   Controla catálogo em R$, tags exclusivas, lista de desejos, carrinho
   persistente, checkout seguro simulado, biblioteca e sessão do usuário.
   ========================================================================== */
"use strict";

/* 1. CATÁLOGO DE JOGOS (mantendo os 6 títulos originais em R$)
   Cada jogo possui uma tag exclusiva da Tension Games (badge + badgeTone),
   criada para fugir do visual padrão de descontos da Steam e da Epic Games. */
const games = [
  {
    id: "fallout-new-vegas",
    name: "Fallout: New Vegas",
    price: 39.99,
    genre: "RPG",
    image: "falloutnewvegas.jpeg",
    badge: "Pulso Clássico",
    badgeTone: "voltage",
    rating: "4.9 • RPG de mundo aberto",
    description: "Explore o deserto de Mojave, faça alianças e decida o destino de New Vegas nesta aventura pós-apocalíptica."
  },
  {
    id: "project-zomboid",
    name: "Project Zomboid",
    price: 19.99,
    genre: "Sobrevivência",
    image: "projectzomboid.jpeg",
    badge: "Zona Crítica",
    badgeTone: "pulse",
    rating: "4.8 • Sobrevivência sandbox",
    description: "Um sandbox de sobrevivência em que cada recurso conta. Procure abrigo, cuide das necessidades e tente sobreviver ao apocalipse zumbi."
  },
  {
    id: "fallout-3",
    name: "Fallout 3",
    price: 39.99,
    genre: "RPG",
    image: "fallout3.jpeg",
    badge: "Alta Tensão",
    badgeTone: "voltage",
    rating: "4.7 • RPG pós-apocalíptico",
    description: "Saia do Refúgio e descubra uma Washington devastada, repleta de personagens, perigos e escolhas que moldam sua jornada."
  },
  {
    id: "street-fighter-v",
    name: "Street Fighter V",
    price: 119.99,
    genre: "Luta",
    image: "streetfighters.png",
    badge: "Choque Direto",
    badgeTone: "surge",
    rating: "4.6 • Combate competitivo",
    description: "Entre na arena, domine combinações de golpes e enfrente lutadores em batalhas intensas da clássica franquia de luta."
  },
  {
    id: "tekken-8",
    name: "Tekken 8",
    price: 289.97,
    genre: "Luta",
    image: "Tekken8.jpg",
    badge: "Carga Máxima",
    badgeTone: "critical",
    rating: "4.9 • Nova geração de luta",
    description: "Dispute confrontos intensos nesta nova fase da série Tekken, com batalhas cinematográficas e um elenco de lutadores marcante."
  },
  {
    id: "resident-evil-4",
    name: "Resident Evil 4 Remake",
    price: 299.99,
    genre: "Terror",
    image: "re4 remake.jpeg",
    badge: "Modo Noturno",
    badgeTone: "phantom",
    rating: "5.0 • Terror e sobrevivência",
    description: "Acompanhe Leon S. Kennedy em uma missão perigosa para resgatar a filha do presidente, em uma experiência de terror e ação."
  }
];

/* 2. DESTAQUES DO CARROSSEL PRINCIPAL */
const featured = [
  { id: "fallout-new-vegas", kicker: "EXPLORE O DESCONHECIDO", title: "Escolha seu<br><span>próximo desafio.</span>", description: "Encontre mundos inesquecíveis, histórias marcantes e jogos para todos os estilos.", image: "fallout.jpeg" },
  { id: "project-zomboid", kicker: "SOBREVIVA MAIS UM DIA", title: "Cada escolha<br><span>faz a diferença.</span>", description: "Planeje seus próximos passos, encontre recursos e tente sobreviver em um mundo implacável.", image: "projectzomboid.jpeg" },
  { id: "tekken-8", kicker: "ENTRE NA ARENA", title: "Lute pelo<br><span>próximo nível.</span>", description: "Encare grandes desafios e mostre suas habilidades em combates intensos.", image: "Tekken8.jpg" },
  { id: "resident-evil-4", kicker: "O MEDO ESTÁ À ESPREITA", title: "Sua coragem<br><span>será testada.</span>", description: "Mergulhe em uma jornada de terror, mistério e sobrevivência.", image: "re4 remake.jpeg" }
];

/* 3. FUNÇÕES UTILITÁRIAS */
const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

/**
 * Formata números para o padrão brasileiro em Reais (R$ 39,99).
 */
const money = value =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function escapeAttribute(value) { return escapeHtml(value); }

const productGrid = $("#product-grid");
const searchInput = $("#search-input");
const pageSearchInput = $("#page-search-input");
const clearSearchInputBtn = $("#clear-search-input");
const genreFilter = $("#genre-filter");
const sortFilter = $("#sort-filter");
const wishlistFilterBtn = $("#wishlist-filter");
const isSearchPage = Boolean(pageSearchInput);

/* Map em memória sincronizado com o localStorage via TensionStore */
const cart = new Map();
let showOnlyWishlist = false;
let activeGameId = null;
let activeFeature = 0;
let selectedPayment = "pix";
let toastTimeout;

/**
 * Carrega o carrinho salvo no navegador ao abrir a página.
 */
function hydrateCartFromStorage() {
  if (!window.TensionStore) return;
  const saved = window.TensionStore.getCartItems();
  saved.forEach(({ id, quantity }) => {
    const game = games.find(item => item.id === id);
    if (game && quantity > 0) {
      cart.set(id, { game, quantity });
    }
  });
}

/**
 * Atualiza o cabeçalho para mostrar Entrar/Criar conta ou o usuário logado.
 */
function renderAccountHeader() {
  const session = window.TensionStore ? window.TensionStore.getSession() : null;
  const guestBox = $("#account-guest");
  const userBox = $("#account-user");

  if (session && session.username) {
    guestBox.hidden = true;
    userBox.hidden = false;
    $("#user-name").textContent = session.username;
    $("#user-avatar").textContent = session.username.trim().charAt(0).toUpperCase();
  } else {
    guestBox.hidden = false;
    userBox.hidden = true;
  }
}

/**
 * Gera a capa do jogo com um fundo de reserva caso a imagem falhe ao carregar.
 */
function imageMarkup(game, extraClass = "") {
  const icon = game.genre === "Luta" ? "bi-lightning-charge" :
    game.genre === "Terror" ? "bi-eye" :
    game.genre === "Sobrevivência" ? "bi-shield-exclamation" : "bi-controller";
  return `<div class="game-art-fallback"><i class="bi ${icon}"></i><span>${escapeHtml(game.name)}</span></div>
    <img class="${extraClass}" src="${escapeAttribute(game.image)}" alt="Capa de ${escapeAttribute(game.name)}" loading="lazy"
      onerror="this.remove()">`;
}

/**
 * Retorna o termo de pesquisa ativo (na tela de pesquisa prioriza #page-search-input).
 */
function getActiveSearchQuery() {
  const input = pageSearchInput || searchInput;
  return input ? input.value.trim().toLocaleLowerCase("pt-BR") : "";
}

/**
 * Sincroniza os parâmetros da pesquisa na URL de pesquisa.html sem recarregar a página.
 */
function syncSearchUrl() {
  if (!isSearchPage || !window.history || !window.history.replaceState) return;
  const params = new URLSearchParams();
  const q = pageSearchInput.value.trim();
  const genre = genreFilter ? genreFilter.value : "all";
  if (q) params.set("q", q);
  if (genre && genre !== "all") params.set("genre", genre);
  if (showOnlyWishlist) params.set("favoritos", "1");
  const qs = params.toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  window.history.replaceState(null, "", nextUrl);
}

/**
 * Filtra, ordena e desenha os cards dos jogos no catálogo, incluindo as
 * tags exclusivas da Tension Games e o botão de Lista de Desejos.
 */
function renderGames() {
  if (!productGrid) return;

  const query = isSearchPage ? getActiveSearchQuery() : "";
  const genre = genreFilter ? genreFilter.value : "all";
  const sort = sortFilter ? sortFilter.value : "featured";
  const wishlist = window.TensionStore ? window.TensionStore.getWishlist() : [];

  if ($("#wishlist-count")) {
    $("#wishlist-count").textContent = wishlist.length;
  }

  let visible = games.filter(game => {
    const matchesQuery = !query || `${game.name} ${game.genre} ${game.description} ${game.badge}`.toLocaleLowerCase("pt-BR").includes(query);
    const matchesGenre = genre === "all" || game.genre === genre;
    const matchesWishlist = !showOnlyWishlist || wishlist.includes(game.id);
    return matchesQuery && matchesGenre && matchesWishlist;
  });

  if (sort === "price-asc") visible.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") visible.sort((a, b) => b.price - a.price);
  if (sort === "name") visible.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  if ($("#results-count")) {
    $("#results-count").textContent = `${visible.length} ${visible.length === 1 ? "jogo encontrado" : "jogos encontrados"}`;
  }
  if ($("#empty-state")) {
    $("#empty-state").hidden = visible.length !== 0;
  }
  productGrid.hidden = visible.length === 0;

  productGrid.innerHTML = visible.map(game => {
    const isFav = wishlist.includes(game.id);
    const ratingScore = game.rating.split("•")[0].trim();
    return `
    <article class="game-card">
      <div class="game-art">
        ${imageMarkup(game)}
        <span class="tension-tag" data-tone="${escapeAttribute(game.badgeTone)}">
          <span class="tension-tag-dot" aria-hidden="true"></span>
          ${escapeHtml(game.badge)}
        </span>
        <button type="button" class="wishlist-toggle ${isFav ? "active" : ""}" data-wishlist="${game.id}"
          aria-label="${isFav ? "Remover dos favoritos" : "Adicionar aos favoritos"}"
          title="${isFav ? "Remover dos favoritos" : "Salvar na lista de desejos"}">
          <i class="bi ${isFav ? "bi-heart-fill" : "bi-heart"}"></i>
        </button>
      </div>
      <div class="card-body">
        <div class="card-meta">
          <span class="genre">${escapeHtml(game.genre)}</span>
          <span class="card-rating"><i class="bi bi-star-fill"></i> ${escapeHtml(ratingScore)}</span>
        </div>
        <h3>${escapeHtml(game.name)}</h3>
        <div class="card-trust-line"><i class="bi bi-patch-check-fill"></i> Chave digital • Entrega imediata</div>
        <div class="card-bottom">
          <div class="price">${money(game.price)}<small>À vista no Pix ou cartão</small></div>
          <div class="card-actions">
            <button class="card-action" data-details="${game.id}" aria-label="Ver detalhes de ${escapeAttribute(game.name)}" title="Ver detalhes"><i class="bi bi-eye"></i></button>
            <button class="card-action add" data-add="${game.id}" aria-label="Adicionar ${escapeAttribute(game.name)} ao carrinho" title="Adicionar ao carrinho"><i class="bi bi-bag-plus"></i></button>
          </div>
        </div>
      </div>
    </article>`;
  }).join("");
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove("show"), 2600);
}

/* -------------------- CARRINHO -------------------- */

function addToCart(id) {
  const game = games.find(item => item.id === id);
  if (!game) return;
  const current = cart.get(id);
  cart.set(id, { game, quantity: current ? current.quantity + 1 : 1 });
  renderCart();
  showToast(`${game.name} adicionado ao carrinho.`);
}

function changeQuantity(id, delta) {
  const item = cart.get(id);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) cart.delete(id);
  else cart.set(id, item);
  renderCart();
}

function renderCart() {
  if (window.TensionStore) {
    window.TensionStore.saveCartMap(cart);
  }
  const quantity = [...cart.values()].reduce((sum, item) => sum + item.quantity, 0);
  const total = [...cart.values()].reduce((sum, item) => sum + item.game.price * item.quantity, 0);

  $("#cart-count").textContent = quantity;
  $("#drawer-count").textContent = `(${quantity})`;
  $("#cart-total").textContent = money(total);
  $("#cart-empty").hidden = cart.size > 0;
  $("#cart-footer").hidden = cart.size === 0;

  $("#cart-items").innerHTML = [...cart.entries()].map(([id, item]) => `
    <div class="cart-item">
      <div class="cart-thumb"><i class="bi bi-controller"></i><img src="${escapeAttribute(item.game.image)}" alt="" onerror="this.remove()"></div>
      <div>
        <h3>${escapeHtml(item.game.name)}</h3>
        <div class="cart-item-price">${money(item.game.price * item.quantity)}</div>
        <div class="quantity-controls">
          <button data-quantity="${id}" data-delta="-1" aria-label="Diminuir quantidade"><i class="bi bi-dash"></i></button>
          <span>${item.quantity}</span>
          <button data-quantity="${id}" data-delta="1" aria-label="Aumentar quantidade"><i class="bi bi-plus"></i></button>
        </div>
      </div>
      <button class="remove-item" data-remove="${id}" aria-label="Remover ${escapeAttribute(item.game.name)}" title="Remover"><i class="bi bi-trash3"></i></button>
    </div>`).join("");
}

function syncBodyScrollLock() {
  const anyOpen =
    !$("#product-modal").hidden ||
    !$("#checkout-modal").hidden ||
    !$("#library-modal").hidden ||
    $("#cart-drawer").classList.contains("open");
  document.body.classList.toggle("no-scroll", anyOpen);
}

function openCart() {
  $("#cart-drawer").classList.add("open");
  $("#cart-drawer").setAttribute("aria-hidden", "false");
  $("#cart-backdrop").hidden = false;
  syncBodyScrollLock();
  $("#close-cart").focus();
}

function closeCart() {
  $("#cart-drawer").classList.remove("open");
  $("#cart-drawer").setAttribute("aria-hidden", "true");
  $("#cart-backdrop").hidden = true;
  syncBodyScrollLock();
}

/* -------------------- MODAL DE DETALHES -------------------- */

function updateModalWishlistButton(id) {
  const btn = $("#modal-wishlist");
  const wishlist = window.TensionStore ? window.TensionStore.getWishlist() : [];
  const isFav = wishlist.includes(id);
  btn.innerHTML = `<i class="bi ${isFav ? "bi-heart-fill" : "bi-heart"}"></i> ${isFav ? "Nos favoritos" : "Favoritar"}`;
}

function openDetails(id) {
  const game = games.find(item => item.id === id);
  if (!game) return;
  activeGameId = id;
  $("#modal-genre").textContent = `${game.genre.toUpperCase()} • ${game.badge.toUpperCase()}`;
  $("#modal-title").textContent = game.name;
  $("#modal-description").textContent = game.description;
  $("#modal-price").textContent = money(game.price);
  $("#modal-rating").textContent = game.rating;
  $("#modal-image").src = game.image;
  $("#modal-image").alt = `Capa de ${game.name}`;
  $("#modal-image").onerror = () => { $("#modal-image").style.display = "none"; };
  $("#modal-image").onload = () => { $("#modal-image").style.display = "block"; };
  updateModalWishlistButton(id);
  $("#product-modal").hidden = false;
  syncBodyScrollLock();
  $("[data-close-modal]").focus();
}

function closeDetails() {
  $("#product-modal").hidden = true;
  syncBodyScrollLock();
}

/* -------------------- CHECKOUT SEGURO SIMULADO -------------------- */

function openCheckout() {
  if (cart.size === 0) {
    showToast("Adicione pelo menos um jogo antes de finalizar.");
    return;
  }

  closeCart();
  const session = window.TensionStore ? window.TensionStore.getSession() : null;
  $("#checkout-account-note").innerHTML = session
    ? `Pedido vinculado à conta <strong>${escapeHtml(session.username)}</strong> (${escapeHtml(session.email)}).`
    : 'Comprando como visitante. <a href="cadastro.html" style="color:var(--accent-bright);text-decoration:underline;">Crie uma conta</a> se quiser salvar em seu perfil.';

  const items = [...cart.values()];
  const total = items.reduce((sum, item) => sum + item.game.price * item.quantity, 0);

  $("#checkout-summary").innerHTML =
    items.map(({ game, quantity }) => `
      <div class="checkout-summary-row">
        <span>${escapeHtml(game.name)} × ${quantity}</span>
        <strong>${money(game.price * quantity)}</strong>
      </div>`).join("") +
    `<div class="checkout-summary-total"><span>Total do pedido</span><span>${money(total)}</span></div>`;

  $("#checkout-modal").hidden = false;
  syncBodyScrollLock();
}

function closeCheckout() {
  $("#checkout-modal").hidden = true;
  syncBodyScrollLock();
}

function switchPaymentTab(method) {
  selectedPayment = method;
  $$(".payment-tab").forEach(tab => {
    tab.classList.toggle("active", tab.dataset.payment === method);
  });
  $("#payment-pix-panel").hidden = method !== "pix";
  $("#payment-card-panel").hidden = method !== "card";
}

/**
 * Valida o método selecionado, gera chaves digitais e move os itens
 * do carrinho para a Biblioteca do jogador.
 */
function confirmSimulatedOrder() {
  if (selectedPayment === "card") {
    const holder = $("#card-holder").value.trim();
    const number = $("#card-number").value.replace(/\s+/g, "");
    const expiry = $("#card-expiry").value.trim();
    const cvv = $("#card-cvv").value.trim();
    if (holder.length < 3 || number.length < 12 || expiry.length < 4 || cvv.length < 3) {
      showToast("Preencha os dados fictícios do cartão para concluir o teste.");
      return;
    }
  }

  const purchased = [...cart.values()];
  const paymentLabel = selectedPayment === "pix" ? "Pix Instantâneo" : "Cartão de Crédito";

  if (window.TensionStore) {
    window.TensionStore.addGamesToLibrary(purchased, paymentLabel);
    window.TensionStore.clearCartStorage();
  }

  cart.clear();
  renderCart();
  closeCheckout();
  showToast("Pedido simulado aprovado! Suas chaves foram liberadas na Biblioteca.");
  openLibrary();
}

/* -------------------- BIBLIOTECA DO JOGADOR -------------------- */

function openLibrary() {
  const session = window.TensionStore ? window.TensionStore.getSession() : null;
  const library = window.TensionStore ? window.TensionStore.getLibrary() : [];

  $("#library-subtitle").textContent = session
    ? `Conta ativa: ${session.username} — ${library.length} ${library.length === 1 ? "jogo adquirido" : "jogos adquiridos"}.`
    : `Modo visitante — ${library.length} ${library.length === 1 ? "jogo adquirido" : "jogos adquiridos"} neste navegador.`;

  const list = $("#library-list");
  if (library.length === 0) {
    list.innerHTML = `
      <div class="empty-state" style="padding:28px 10px;">
        <i class="bi bi-collection-play"></i>
        <h3>Sua biblioteca ainda está vazia</h3>
        <p>Adicione jogos ao carrinho e finalize o checkout simulado para gerar suas chaves digitais.</p>
      </div>`;
  } else {
    list.innerHTML = library.map(entry => {
      const dateFormatted = new Date(entry.purchasedAt).toLocaleDateString("pt-BR");
      return `
        <div class="library-item">
          <div class="library-thumb">
            <img src="${escapeAttribute(entry.image)}" alt="" onerror="this.remove()">
          </div>
          <div>
            <h3>${escapeHtml(entry.name)}</h3>
            <div class="library-meta">${escapeHtml(entry.genre)} • ${escapeHtml(entry.paymentMethod)} • ${dateFormatted}</div>
            <div class="key-pill"><i class="bi bi-key-fill"></i> ${escapeHtml(entry.activationKey)}</div>
          </div>
          <button type="button" class="button button-ghost" data-copy-key="${escapeAttribute(entry.activationKey)}" style="min-height:36px;padding:8px 12px;font-size:0.8rem;">
            <i class="bi bi-clipboard"></i> Copiar
          </button>
        </div>`;
    }).join("");
  }

  $("#library-modal").hidden = false;
  syncBodyScrollLock();
}

function closeLibrary() {
  $("#library-modal").hidden = true;
  syncBodyScrollLock();
}

/* -------------------- CARROSSEL HERO -------------------- */

let activeBgLayer = "a";
let heroTextTimer = null;

/**
 * Pré-carrega as imagens de destaque para evitar travamentos na primeira troca.
 */
function preloadFeaturedImages() {
  featured.forEach(item => {
    const img = new Image();
    img.src = item.image;
  });
}

/**
 * Troca o destaque do banner usando crossfade entre duas camadas de fundo
 * e transição suave de opacidade/posição no bloco de texto.
 */
function showFeature(index, immediate = false) {
  activeFeature = (index + featured.length) % featured.length;
  const feature = featured[activeFeature];
  const game = games.find(item => item.id === feature.id);
  const safeImage = feature.image.replace(/["\\]/g, "");

  $("#hero-current").textContent = String(activeFeature + 1).padStart(2, "0");
  $("#hero-total").textContent = String(featured.length).padStart(2, "0");
  $("#hero-dots").innerHTML = featured.map((item, i) =>
    `<button class="hero-dot ${i === activeFeature ? "active" : ""}" data-feature="${i}" aria-label="Mostrar destaque ${i + 1}" aria-pressed="${i === activeFeature}"></button>`
  ).join("");
  $("#hero-details").dataset.details = game ? game.id : "";

  const layerA = $("#hero-bg-a");
  const layerB = $("#hero-bg-b");
  const textGroup = $("#hero-text-group");

  const applyText = () => {
    $("#hero-kicker").textContent = feature.kicker;
    $("#hero-title").innerHTML = feature.title;
    $("#hero-description").textContent = feature.description;
  };

  if (immediate) {
    layerA.style.backgroundImage = `url("${safeImage}")`;
    layerA.classList.add("active");
    layerB.classList.remove("active");
    activeBgLayer = "a";
    applyText();
    return;
  }

  /* Alterna entre a camada A e B para criar crossfade contínuo */
  const nextKey = activeBgLayer === "a" ? "b" : "a";
  const nextLayer = nextKey === "a" ? layerA : layerB;
  const currentLayer = activeBgLayer === "a" ? layerA : layerB;

  nextLayer.style.backgroundImage = `url("${safeImage}")`;
  void nextLayer.offsetWidth;
  nextLayer.classList.add("active");
  currentLayer.classList.remove("active");
  activeBgLayer = nextKey;

  clearTimeout(heroTextTimer);
  textGroup.classList.add("is-fading");
  heroTextTimer = setTimeout(() => {
    applyText();
    requestAnimationFrame(() => textGroup.classList.remove("is-fading"));
  }, 200);
}

let carouselTimer;
function startCarousel() {
  clearInterval(carouselTimer);
  carouselTimer = setInterval(() => {
    const canAdvance =
      !document.hidden &&
      $("#product-modal").hidden &&
      $("#checkout-modal").hidden &&
      $("#library-modal").hidden &&
      !$("#cart-drawer").classList.contains("open");
    if (canAdvance) showFeature(activeFeature + 1);
  }, 6000);
}

/* -------------------- EVENTOS E INICIALIZAÇÃO -------------------- */

function handleWishlistToggle(gameId) {
  if (!window.TensionStore) return;
  const added = window.TensionStore.toggleWishlist(gameId);
  const game = games.find(item => item.id === gameId);
  renderGames();
  if (activeGameId === gameId) updateModalWishlistButton(gameId);
  if (game) {
    showToast(added ? `${game.name} salvo nos favoritos.` : `${game.name} removido dos favoritos.`);
  }
}

function updateClearSearchVisibility() {
  if (!clearSearchInputBtn || !pageSearchInput) return;
  clearSearchInputBtn.hidden = pageSearchInput.value.trim().length === 0;
}

function setGenreSelection(genre) {
  if (genreFilter) genreFilter.value = genre;
  $$("[data-genre-chip]").forEach(chip => {
    chip.classList.toggle("active", chip.dataset.genreChip === genre);
  });
}

function resetFilters() {
  if (searchInput) searchInput.value = "";
  if (pageSearchInput) pageSearchInput.value = "";
  setGenreSelection("all");
  if (sortFilter) sortFilter.value = "featured";
  showOnlyWishlist = false;
  if (wishlistFilterBtn) {
    wishlistFilterBtn.classList.remove("active");
    wishlistFilterBtn.setAttribute("aria-pressed", "false");
  }
  updateClearSearchVisibility();
  renderGames();
  syncSearchUrl();
}

/**
 * Na Home, enviar a barra de pesquisa do topo leva o usuário à tela dedicada
 * pesquisa.html. Na própria tela de pesquisa, filtra em tempo real.
 */
if ($("#search-form")) {
  $("#search-form").addEventListener("submit", event => {
    event.preventDefault();
    const term = searchInput ? searchInput.value.trim() : "";
    if (!isSearchPage) {
      window.location.href = term ? `pesquisa.html?q=${encodeURIComponent(term)}` : "pesquisa.html";
      return;
    }
    if (pageSearchInput) pageSearchInput.value = term;
    updateClearSearchVisibility();
    renderGames();
    syncSearchUrl();
  });
}

if (isSearchPage) {
  $("#page-search-form").addEventListener("submit", event => {
    event.preventDefault();
    if (searchInput) searchInput.value = pageSearchInput.value;
    renderGames();
    syncSearchUrl();
    $(".search-results-section").scrollIntoView({ behavior: "smooth" });
  });

  pageSearchInput.addEventListener("input", () => {
    if (searchInput) searchInput.value = pageSearchInput.value;
    updateClearSearchVisibility();
    renderGames();
    syncSearchUrl();
  });

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      pageSearchInput.value = searchInput.value;
      updateClearSearchVisibility();
      renderGames();
      syncSearchUrl();
    });
  }

  if (clearSearchInputBtn) {
    clearSearchInputBtn.addEventListener("click", () => {
      pageSearchInput.value = "";
      if (searchInput) searchInput.value = "";
      updateClearSearchVisibility();
      renderGames();
      syncSearchUrl();
      pageSearchInput.focus();
    });
  }

  $$("[data-genre-chip]").forEach(chip => {
    chip.addEventListener("click", () => {
      setGenreSelection(chip.dataset.genreChip);
      renderGames();
      syncSearchUrl();
    });
  });
}

if (genreFilter) {
  genreFilter.addEventListener("change", () => {
    setGenreSelection(genreFilter.value);
    renderGames();
    syncSearchUrl();
  });
}

if (sortFilter) {
  sortFilter.addEventListener("change", () => {
    renderGames();
    syncSearchUrl();
  });
}

if (wishlistFilterBtn) {
  wishlistFilterBtn.addEventListener("click", () => {
    showOnlyWishlist = !showOnlyWishlist;
    wishlistFilterBtn.classList.toggle("active", showOnlyWishlist);
    wishlistFilterBtn.setAttribute("aria-pressed", String(showOnlyWishlist));
    renderGames();
    syncSearchUrl();
  });
}

if ($("#clear-filters")) $("#clear-filters").addEventListener("click", resetFilters);
if ($("#empty-reset")) $("#empty-reset").addEventListener("click", resetFilters);

if (productGrid) {
  productGrid.addEventListener("click", event => {
    const details = event.target.closest("[data-details]");
    const add = event.target.closest("[data-add]");
    const wish = event.target.closest("[data-wishlist]");
    if (details) openDetails(details.dataset.details);
    if (add) addToCart(add.dataset.add);
    if (wish) handleWishlistToggle(wish.dataset.wishlist);
  });
}

$("#modal-add").addEventListener("click", () => {
  if (activeGameId) addToCart(activeGameId);
  closeDetails();
});
$("#modal-wishlist").addEventListener("click", () => {
  if (activeGameId) handleWishlistToggle(activeGameId);
});

$$("[data-close-modal]").forEach(button => button.addEventListener("click", closeDetails));
$("#product-modal").addEventListener("click", event => {
  if (event.target === $("#product-modal")) closeDetails();
});

$("#open-cart").addEventListener("click", openCart);
$("#close-cart").addEventListener("click", closeCart);
$("#cart-backdrop").addEventListener("click", closeCart);
$("#continue-shopping").addEventListener("click", () => {
  closeCart();
  if ($("#catalogo")) {
    $("#catalogo").scrollIntoView({ behavior: "smooth" });
  } else if (pageSearchInput) {
    pageSearchInput.focus();
  }
});

$("#cart-items").addEventListener("click", event => {
  const quantityButton = event.target.closest("[data-quantity]");
  const removeButton = event.target.closest("[data-remove]");
  if (quantityButton) changeQuantity(quantityButton.dataset.quantity, Number(quantityButton.dataset.delta));
  if (removeButton) {
    cart.delete(removeButton.dataset.remove);
    renderCart();
  }
});

$("#checkout-button").addEventListener("click", openCheckout);
$$("[data-close-checkout]").forEach(btn => btn.addEventListener("click", closeCheckout));
$("#checkout-modal").addEventListener("click", event => {
  if (event.target === $("#checkout-modal")) closeCheckout();
});
$$(".payment-tab").forEach(tab => {
  tab.addEventListener("click", () => switchPaymentTab(tab.dataset.payment));
});
$("#confirm-order-btn").addEventListener("click", confirmSimulatedOrder);

$("#open-library-nav").addEventListener("click", openLibrary);
if ($("#open-library-cta")) $("#open-library-cta").addEventListener("click", openLibrary);
$$("[data-close-library]").forEach(btn => btn.addEventListener("click", closeLibrary));
$("#library-modal").addEventListener("click", event => {
  if (event.target === $("#library-modal")) closeLibrary();
});
$("#library-list").addEventListener("click", event => {
  const copyBtn = event.target.closest("[data-copy-key]");
  if (!copyBtn) return;
  const key = copyBtn.dataset.copyKey;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(key).then(() => showToast(`Chave ${key} copiada!`)).catch(() => showToast(`Chave: ${key}`));
  } else {
    showToast(`Chave: ${key}`);
  }
});

$("#logout-button").addEventListener("click", () => {
  if (!window.TensionStore) return;
  window.TensionStore.logout();
  renderAccountHeader();
  renderGames();
  showToast("Você saiu da conta.");
});

if ($("#hero-bg-a")) {
  $("#hero-prev").addEventListener("click", () => { showFeature(activeFeature - 1); startCarousel(); });
  $("#hero-next").addEventListener("click", () => { showFeature(activeFeature + 1); startCarousel(); });
  $("#hero-dots").addEventListener("click", event => {
    const dot = event.target.closest("[data-feature]");
    if (dot) { showFeature(Number(dot.dataset.feature)); startCarousel(); }
  });
  $("#hero-details").addEventListener("click", () => openDetails($("#hero-details").dataset.details));
}

$("#menu-toggle").addEventListener("click", () => {
  const nav = $("#main-nav");
  const isOpen = nav.classList.toggle("open");
  $("#menu-toggle").setAttribute("aria-expanded", String(isOpen));
  $("#menu-toggle").setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
  $("#menu-toggle").innerHTML = `<i class="bi ${isOpen ? "bi-x-lg" : "bi-list"}"></i>`;
});

$$(".main-nav a, .main-nav button").forEach(item => item.addEventListener("click", () => {
  $("#main-nav").classList.remove("open");
  $("#menu-toggle").setAttribute("aria-expanded", "false");
  $("#menu-toggle").innerHTML = '<i class="bi bi-list"></i>';
}));

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeDetails();
    closeCheckout();
    closeLibrary();
    closeCart();
    $("#main-nav").classList.remove("open");
  }
});

/* Lê filtros iniciais da URL ao abrir pesquisa.html (ex.: ?q=fallout&favoritos=1) */
if (isSearchPage) {
  const params = new URLSearchParams(window.location.search);
  const initialQuery = params.get("q") || "";
  const initialGenre = params.get("genre") || "all";
  const initialFavs = params.get("favoritos") === "1";

  pageSearchInput.value = initialQuery;
  if (searchInput) searchInput.value = initialQuery;
  setGenreSelection(initialGenre);
  if (initialFavs && wishlistFilterBtn) {
    showOnlyWishlist = true;
    wishlistFilterBtn.classList.add("active");
    wishlistFilterBtn.setAttribute("aria-pressed", "true");
  }
  updateClearSearchVisibility();
}

$("#year").textContent = new Date().getFullYear();
hydrateCartFromStorage();
renderAccountHeader();
renderGames();
renderCart();
if ($("#hero-bg-a")) {
  preloadFeaturedImages();
  showFeature(0, true);
  startCarousel();
}
