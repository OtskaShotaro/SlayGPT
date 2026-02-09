(() => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const seedInput = document.getElementById("seedInput");
  const newRunButton = document.getElementById("newRun");
  const turnInfo = document.getElementById("turnInfo");

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;

  const COLORS = {
    bg: "#151515",
    panel: "#202020",
    text: "#f5f5f5",
    muted: "#b0b0b0",
    green: "#58d68d",
    red: "#e74c3c",
    blue: "#5dade2",
    purple: "#af7ac5",
    yellow: "#f4d03f",
  };

  const STATUS_META = {
    Weak: { color: COLORS.yellow, desc: "与ダメ-25%" },
    Vulnerable: { color: COLORS.red, desc: "被ダメ+50%" },
    Strength: { color: COLORS.purple, desc: "与ダメ+" },
  };

  const CARD_DEFS = [
    {
      id: "strike",
      name: "ストライク",
      cost: 1,
      desc: "敵に6ダメージ",
      type: "attack",
      effect: (state, target) => dealDamage(state, state.player, target, 6),
    },
    {
      id: "strike_plus",
      name: "ストライク+",
      cost: 1,
      desc: "敵に8ダメージ",
      type: "attack",
      effect: (state, target) => dealDamage(state, state.player, target, 8),
    },
    {
      id: "defend",
      name: "防御",
      cost: 1,
      desc: "ブロック5獲得",
      type: "skill",
      effect: (state) => gainBlock(state.player, 5),
    },
    {
      id: "defend_plus",
      name: "防御+",
      cost: 1,
      desc: "ブロック8獲得",
      type: "skill",
      effect: (state) => gainBlock(state.player, 8),
    },
    {
      id: "bash",
      name: "バッシュ",
      cost: 2,
      desc: "8ダメージ。敵に脆弱2",
      type: "attack",
      effect: (state, target) => {
        dealDamage(state, state.player, target, 8);
        applyStatus(target, "Vulnerable", 2);
      },
    },
    {
      id: "trip",
      name: "転倒",
      cost: 1,
      desc: "敵に弱体2",
      type: "skill",
      effect: (state, target) => applyStatus(target, "Weak", 2),
    },
    {
      id: "enrage",
      name: "集中",
      cost: 1,
      desc: "自分に筋力2(2ターン)",
      type: "skill",
      effect: (state) => applyStatus(state.player, "Strength", 2, 2),
    },
    {
      id: "heavy",
      name: "ヘビーブロー",
      cost: 2,
      desc: "14ダメージ",
      type: "attack",
      effect: (state, target) => dealDamage(state, state.player, target, 14),
    },
    {
      id: "quickslash",
      name: "クイックスラッシュ",
      cost: 1,
      desc: "5ダメージ。カード1枚ドロー",
      type: "attack",
      effect: (state, target) => {
        dealDamage(state, state.player, target, 5);
        drawCards(state, 1);
      },
    },
    {
      id: "guard",
      name: "ガード",
      cost: 2,
      desc: "ブロック12獲得",
      type: "skill",
      effect: (state) => gainBlock(state.player, 12),
    },
    {
      id: "charge",
      name: "チャージ",
      cost: 0,
      desc: "ブロック3獲得",
      type: "skill",
      effect: (state) => gainBlock(state.player, 3),
    },
    {
      id: "shout",
      name: "雄叫び",
      cost: 1,
      desc: "カード2枚ドロー",
      type: "skill",
      effect: (state) => drawCards(state, 2),
    },
    {
      id: "sunder",
      name: "崩し",
      cost: 1,
      desc: "7ダメージ。脆弱1",
      type: "attack",
      effect: (state, target) => {
        dealDamage(state, state.player, target, 7);
        applyStatus(target, "Vulnerable", 1);
      },
    },
    {
      id: "sap",
      name: "足払い",
      cost: 1,
      desc: "3ダメージ。弱体1",
      type: "attack",
      effect: (state, target) => {
        dealDamage(state, state.player, target, 3);
        applyStatus(target, "Weak", 1);
      },
    },
    {
      id: "focus",
      name: "集中強化",
      cost: 2,
      desc: "筋力4(1ターン)",
      type: "skill",
      effect: (state) => applyStatus(state.player, "Strength", 4, 1),
    },
  ];

  const STARTER_DECK = [
    "strike",
    "strike",
    "strike",
    "strike",
    "defend",
    "defend",
    "defend",
    "bash",
    "trip",
    "quickslash",
    "enrage",
    "guard",
    "sunder",
    "sap",
    "charge",
  ];

  const ENEMIES = [
    {
      id: "slime",
      name: "スライム",
      maxHp: 40,
      pattern: [
        { type: "attack", value: 6, text: "体当たり(6)" },
        { type: "defend", value: 6, text: "粘液防御(ブロック6)" },
        { type: "attack", value: 9, text: "跳ねつけ(9)" },
      ],
    },
    {
      id: "rogue",
      name: "ローグ",
      maxHp: 46,
      pattern: [
        { type: "attack", value: 7, text: "斬りつけ(7)" },
        { type: "debuff", status: "Weak", turns: 2, text: "脅迫(弱体2)" },
        { type: "attack", value: 11, text: "急所突き(11)" },
      ],
    },
    {
      id: "cultist",
      name: "信徒",
      maxHp: 52,
      pattern: [
        { type: "buff", status: "Strength", amount: 2, turns: 2, text: "儀式(筋力2)" },
        { type: "attack", value: 8, text: "呪い(8)" },
        { type: "attack", value: 13, text: "狂信(13)" },
      ],
    },
  ];

  const state = {
    rng: () => Math.random(),
    seed: "",
    turn: 1,
    phase: "player",
    log: [],
    deck: [],
    drawPile: [],
    discardPile: [],
    hand: [],
    enemy: null,
    player: null,
  };

  function mulberry32(seed) {
    let t = seed >>> 0;
    return () => {
      t += 0x6d2b79f5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function shuffle(array) {
    for (let i = array.length - 1; i > 0; i -= 1) {
      const j = Math.floor(state.rng() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  function log(message) {
    state.log.unshift(message);
    if (state.log.length > 6) state.log.pop();
  }

  function createCharacter(name, maxHp) {
    return {
      name,
      maxHp,
      hp: maxHp,
      block: 0,
      energy: 3,
      statuses: {
        Weak: { amount: 0, turns: 0 },
        Vulnerable: { amount: 0, turns: 0 },
        Strength: { amount: 0, turns: 0 },
      },
    };
  }

  function applyStatus(target, status, amount, turns = amount) {
    const entry = target.statuses[status];
    entry.amount += amount;
    entry.turns = Math.max(entry.turns, turns);
    log(`${target.name}に${status} ${amount}`);
  }

  function gainBlock(target, amount) {
    target.block += amount;
    log(`${target.name}がブロック${amount}`);
  }

  function dealDamage(stateRef, attacker, defender, base) {
    let damage = base + attacker.statuses.Strength.amount;
    if (attacker.statuses.Weak.turns > 0) {
      damage = Math.floor(damage * 0.75);
    }
    if (defender.statuses.Vulnerable.turns > 0) {
      damage = Math.floor(damage * 1.5);
    }
    damage = Math.max(0, damage);
    const blocked = Math.min(defender.block, damage);
    defender.block -= blocked;
    const dealt = damage - blocked;
    defender.hp = Math.max(0, defender.hp - dealt);
    log(`${attacker.name}が${defender.name}へ${dealt}ダメージ`);
  }

  function drawCards(stateRef, count) {
    for (let i = 0; i < count; i += 1) {
      if (stateRef.drawPile.length === 0) {
        if (stateRef.discardPile.length === 0) break;
        stateRef.drawPile = shuffle(stateRef.discardPile.splice(0));
      }
      const card = stateRef.drawPile.pop();
      stateRef.hand.push(card);
    }
  }

  function resetEnergy() {
    state.player.energy = 3;
  }

  function endTurn() {
    if (state.phase !== "player") return;
    state.phase = "enemy";
    state.discardPile.push(...state.hand);
    state.hand = [];
    tickStatuses(state.player);
    enemyTurn();
  }

  function tickStatuses(actor) {
    Object.keys(actor.statuses).forEach((key) => {
      const status = actor.statuses[key];
      if (status.turns > 0) {
        status.turns -= 1;
        if (status.turns === 0) status.amount = 0;
      }
    });
  }

  function enemyTurn() {
    const enemy = state.enemy;
    const action = enemy.pattern[enemy.patternIndex];
    enemy.patternIndex = (enemy.patternIndex + 1) % enemy.pattern.length;

    if (action.type === "attack") {
      dealDamage(state, enemy, state.player, action.value);
    }
    if (action.type === "defend") {
      gainBlock(enemy, action.value);
    }
    if (action.type === "debuff") {
      applyStatus(state.player, action.status, 1, action.turns);
    }
    if (action.type === "buff") {
      applyStatus(enemy, action.status, action.amount, action.turns);
    }

    tickStatuses(enemy);
    state.turn += 1;
    state.phase = "player";
    resetEnergy();
    drawCards(state, 5);
  }

  function canPlay(card) {
    return state.phase === "player" && state.player.energy >= card.cost;
  }

  function playCard(card, index) {
    if (!canPlay(card)) return;
    state.player.energy -= card.cost;
    card.effect(state, state.enemy);
    state.discardPile.push(card);
    state.hand.splice(index, 1);
  }

  function createDeck() {
    return STARTER_DECK.map((id) => {
      const def = CARD_DEFS.find((card) => card.id === id);
      return {
        ...def,
      };
    });
  }

  function init(seed) {
    state.seed = seed;
    state.rng = mulberry32(hashSeed(seed));
    state.turn = 1;
    state.phase = "player";
    state.log = [];
    state.deck = createDeck();
    state.drawPile = shuffle(state.deck.slice());
    state.discardPile = [];
    state.hand = [];
    state.player = createCharacter("プレイヤー", 70);
    const enemyTemplate = ENEMIES[Math.floor(state.rng() * ENEMIES.length)];
    state.enemy = {
      ...createCharacter(enemyTemplate.name, enemyTemplate.maxHp),
      pattern: enemyTemplate.pattern,
      patternIndex: 0,
    };
    resetEnergy();
    drawCards(state, 5);
    log(`${state.enemy.name}が出現!`);
  }

  const cardRects = [];
  const endTurnRect = { x: 980, y: 500, w: 180, h: 60 };

  function drawPanel(x, y, w, h, color = COLORS.panel) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function drawText(text, x, y, size = 16, color = COLORS.text, align = "left") {
    ctx.fillStyle = color;
    ctx.font = `${size}px "Segoe UI", sans-serif`;
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
  }

  function drawStatusList(actor, x, y) {
    let offset = 0;
    Object.keys(actor.statuses).forEach((key) => {
      const status = actor.statuses[key];
      if (status.turns > 0) {
        const meta = STATUS_META[key];
        drawText(`${key}:${status.amount}(${status.turns})`, x, y + offset, 14, meta.color);
        offset += 18;
      }
    });
  }

  function render() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    drawPanel(30, 30, 520, 200);
    drawText(state.enemy.name, 50, 60, 20);
    drawText(`HP: ${state.enemy.hp}/${state.enemy.maxHp}`, 50, 90, 16, COLORS.red);
    drawText(`ブロック: ${state.enemy.block}`, 50, 115, 14, COLORS.blue);
    drawStatusList(state.enemy, 50, 140);
    const nextAction = state.enemy.pattern[state.enemy.patternIndex];
    drawText("次の行動:", 300, 90, 14, COLORS.muted);
    drawText(nextAction.text, 300, 112, 16, COLORS.yellow);

    drawPanel(30, 260, 520, 200);
    drawText(state.player.name, 50, 290, 20);
    drawText(`HP: ${state.player.hp}/${state.player.maxHp}`, 50, 320, 16, COLORS.green);
    drawText(`ブロック: ${state.player.block}`, 50, 345, 14, COLORS.blue);
    drawStatusList(state.player, 50, 370);
    drawText(`エナジー: ${state.player.energy}`, 300, 320, 16, COLORS.yellow);

    drawPanel(30, 500, 880, 180);
    drawText(`山札: ${state.drawPile.length}`, 50, 530, 14, COLORS.muted);
    drawText(`捨て札: ${state.discardPile.length}`, 150, 530, 14, COLORS.muted);

    cardRects.length = 0;
    const cardWidth = 150;
    const cardHeight = 140;
    const startX = 50;
    const gap = 10;
    state.hand.forEach((card, index) => {
      const x = startX + index * (cardWidth + gap);
      const y = 560;
      drawPanel(x, y, cardWidth, cardHeight, canPlay(card) ? "#2b2b2b" : "#1c1c1c");
      drawText(card.name, x + 10, y + 22, 14);
      drawText(`Cost: ${card.cost}`, x + 10, y + 42, 12, COLORS.muted);
      drawText(card.desc, x + 10, y + 70, 12, COLORS.text);
      cardRects.push({ x, y, w: cardWidth, h: cardHeight });
    });

    drawPanel(endTurnRect.x, endTurnRect.y, endTurnRect.w, endTurnRect.h, "#3a3a3a");
    drawText("ターン終了", endTurnRect.x + endTurnRect.w / 2, endTurnRect.y + 38, 18, COLORS.text, "center");

    drawPanel(600, 30, 560, 200);
    drawText("ログ", 620, 60, 18);
    state.log.forEach((entry, idx) => {
      drawText(entry, 620, 90 + idx * 20, 14, COLORS.muted);
    });

    turnInfo.textContent = `Turn ${state.turn} / ${state.phase === "player" ? "プレイヤー" : "敵"}`;
    requestAnimationFrame(render);
  }

  function handleClick(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    if (x >= endTurnRect.x && x <= endTurnRect.x + endTurnRect.w && y >= endTurnRect.y && y <= endTurnRect.y + endTurnRect.h) {
      endTurn();
      return;
    }

    for (let i = 0; i < cardRects.length; i += 1) {
      const rectCard = cardRects[i];
      if (
        x >= rectCard.x &&
        x <= rectCard.x + rectCard.w &&
        y >= rectCard.y &&
        y <= rectCard.y + rectCard.h
      ) {
        playCard(state.hand[i], i);
        return;
      }
    }
  }

  function defaultSeed() {
    const params = new URLSearchParams(window.location.search);
    const seedParam = params.get("seed");
    return seedParam || `${Date.now()}`;
  }

  canvas.addEventListener("click", handleClick);
  newRunButton.addEventListener("click", () => {
    const seed = seedInput.value.trim() || `${Date.now()}`;
    init(seed);
  });

  const initialSeed = defaultSeed();
  seedInput.value = initialSeed;
  init(initialSeed);
  requestAnimationFrame(render);
})();
