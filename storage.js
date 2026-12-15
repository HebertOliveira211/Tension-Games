/* ==========================================================================
   TENSION GAMES — storage.js
   Módulo compartilhado para gerenciar contas, sessão, carrinho,
   lista de desejos e biblioteca de jogos usando localStorage do navegador.
   ========================================================================== */
"use strict";

(function (global) {
  const KEYS = {
    USERS: "tension_games_users_v1",
    SESSION: "tension_games_session_v1",
    CART: "tension_games_cart_v1",
    WISHLIST_PREFIX: "tension_games_wishlist_v1_",
    LIBRARY_PREFIX: "tension_games_library_v1_"
  };

  /**
   * Lê e converte um valor JSON do localStorage com segurança.
   * Caso não exista ou esteja corrompido, retorna o valor padrão (fallback).
   */
  function readJson(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      console.warn("Não foi possível ler do localStorage:", key, error);
      return fallback;
    }
  }

  /**
   * Salva qualquer objeto/lista como texto JSON no localStorage.
   */
  function writeJson(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn("Não foi possível gravar no localStorage:", key, error);
      return false;
    }
  }

  /**
   * Gera um resumo simples da senha apenas para não deixá-la em texto puro
   * no navegador. Em um site real com servidor, a senha deve ser protegida
   * no back-end com algoritmos próprios como bcrypt ou Argon2.
   */
  function hashDemoPassword(password) {
    let hash = 2166136261;
    const text = String(password);
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return `tg_${(hash >>> 0).toString(16)}`;
  }

  /**
   * Retorna o identificador de armazenamento do usuário atual ("guest" se deslogado).
   * Assim, cada conta cadastrada mantém sua própria lista de desejos e biblioteca.
   */
  function getUserScope() {
    const session = getSession();
    return session && session.email ? session.email.toLowerCase() : "guest";
  }

  /* -------------------- CONTAS E SESSÃO -------------------- */

  function getUsers() {
    return readJson(KEYS.USERS, []);
  }

  function getSession() {
    return readJson(KEYS.SESSION, null);
  }

  function logout() {
    try {
      global.localStorage.removeItem(KEYS.SESSION);
    } catch (error) {
      console.warn("Erro ao encerrar sessão:", error);
    }
  }

  /**
   * Cria uma nova conta no navegador após validar duplicidade de e-mail
   * e já inicia a sessão do usuário automaticamente.
   */
  function registerUser({ username, email, password }) {
    const cleanName = String(username || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();

    if (cleanName.length < 3) {
      return { ok: false, message: "O nome de usuário precisa ter pelo menos 3 caracteres." };
    }
    if (!cleanEmail.includes("@")) {
      return { ok: false, message: "Informe um e-mail válido." };
    }
    if (String(password || "").length < 6) {
      return { ok: false, message: "A senha deve ter no mínimo 6 caracteres." };
    }

    const users = getUsers();
    const alreadyExists = users.some(user => user.email === cleanEmail);
    if (alreadyExists) {
      return { ok: false, message: "Já existe uma conta cadastrada com este e-mail." };
    }

    const newUser = {
      id: `usr_${Date.now()}`,
      username: cleanName,
      email: cleanEmail,
      passwordHash: hashDemoPassword(password),
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    writeJson(KEYS.USERS, users);

    const sessionData = {
      id: newUser.id,
      username: newUser.username,
      email: newUser.email
    };
    writeJson(KEYS.SESSION, sessionData);

    return { ok: true, user: sessionData };
  }

  /**
   * Valida e-mail e senha comparando o hash salvo no navegador.
   */
  function loginUser({ email, password }) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const users = getUsers();
    const user = users.find(item => item.email === cleanEmail);

    if (!user) {
      return { ok: false, message: "Nenhuma conta encontrada para esse e-mail. Cadastre-se primeiro!" };
    }
    if (user.passwordHash !== hashDemoPassword(password)) {
      return { ok: false, message: "Senha incorreta. Tente novamente." };
    }

    const sessionData = {
      id: user.id,
      username: user.username,
      email: user.email
    };
    writeJson(KEYS.SESSION, sessionData);

    return { ok: true, user: sessionData };
  }

  /* -------------------- CARRINHO PERSISTENTE -------------------- */

  function getCartItems() {
    const saved = readJson(KEYS.CART, []);
    return Array.isArray(saved) ? saved : [];
  }

  function saveCartMap(cartMap) {
    const serialized = [...cartMap.entries()].map(([id, item]) => ({
      id,
      quantity: item.quantity
    }));
    writeJson(KEYS.CART, serialized);
  }

  function clearCartStorage() {
    writeJson(KEYS.CART, []);
  }

  /* -------------------- LISTA DE DESEJOS (WISHLIST) -------------------- */

  function getWishlist() {
    const list = readJson(`${KEYS.WISHLIST_PREFIX}${getUserScope()}`, []);
    return Array.isArray(list) ? list : [];
  }

  /**
   * Adiciona ou remove um jogo da lista de desejos e retorna o novo estado (true/false).
   */
  function toggleWishlist(gameId) {
    const current = new Set(getWishlist());
    let added = false;
    if (current.has(gameId)) {
      current.delete(gameId);
    } else {
      current.add(gameId);
      added = true;
    }
    writeJson(`${KEYS.WISHLIST_PREFIX}${getUserScope()}`, [...current]);
    return added;
  }

  /* -------------------- BIBLIOTECA E CHAVES DIGITAIS -------------------- */

  function getLibrary() {
    const items = readJson(`${KEYS.LIBRARY_PREFIX}${getUserScope()}`, []);
    return Array.isArray(items) ? items : [];
  }

  /**
   * Gera um código de ativação fictício estilo chave digital (ex.: TG-A8K2-91LP-X4Q7).
   */
  function generateActivationKey() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const block = () =>
      Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
    return `TG-${block()}-${block()}-${block()}`;
  }

  /**
   * Registra os jogos comprados na biblioteca da conta atual, gerando uma
   * chave digital e salvando o método de pagamento utilizado na simulação.
   */
  function addGamesToLibrary(purchasedItems, paymentMethod) {
    const currentLibrary = getLibrary();
    const newEntries = [];

    purchasedItems.forEach(({ game, quantity }) => {
      for (let i = 0; i < quantity; i += 1) {
        const entry = {
          purchaseId: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          gameId: game.id,
          name: game.name,
          image: game.image,
          genre: game.genre,
          pricePaid: game.price,
          paymentMethod,
          activationKey: generateActivationKey(),
          purchasedAt: new Date().toISOString()
        };
        currentLibrary.unshift(entry);
        newEntries.push(entry);
      }
    });

    writeJson(`${KEYS.LIBRARY_PREFIX}${getUserScope()}`, currentLibrary);
    return newEntries;
  }

  /* Expõe as funções de forma organizada para todas as páginas HTML */
  global.TensionStore = {
    getSession,
    logout,
    registerUser,
    loginUser,
    getCartItems,
    saveCartMap,
    clearCartStorage,
    getWishlist,
    toggleWishlist,
    getLibrary,
    addGamesToLibrary
  };
})(window);
