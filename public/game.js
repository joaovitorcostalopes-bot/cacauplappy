// Motor principal do jogo Flappy Cacau
(function () {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const stageWrapper = document.getElementById('stage-wrapper');

  // Dimensões lógicas fixas para física consistente em qualquer monitor
  const W = 920;
  const H = 560;
  const GROUND_Y = 504;

  // Física calibrada para jogabilidade prazerosa e justa no computador
  const GRAVITY = 1420;
  const FLAP_VELOCITY = -435;
  const MAX_FALL_SPEED = 560;
  const CACAU_X = 240;
  const CACAU_HIT_RADIUS = 17.5; // Área justa (menor que o pelo fofo!)

  const FEVER_THRESHOLD = 5;
  const FEVER_DURATION = 6.5; // segundos

  // Storage keys
  const KEY_BEST = 'flappy_cacau_best_v1';
  const KEY_CHURUS = 'flappy_cacau_total_churus_v1';
  const KEY_SKIN = 'flappy_cacau_skin_v1';

  // Carrega fotos reais da Cacau
  const photos = {
    classic: new Image(),
    butterfly: new Image()
  };
  photos.classic.src = 'assets/cacau_photo.png';
  photos.butterfly.src = 'assets/cacau_butterfly_photo.png';

  const sound = new window.SoundEngine();

  // Elementos UI
  const overlayMenu = document.getElementById('overlay-menu');
  const overlayPause = document.getElementById('overlay-pause');
  const overlayGameOver = document.getElementById('overlay-gameover');
  const overlayLeaderboard = document.getElementById('overlay-leaderboard');

  const hudBest = document.getElementById('hud-best');
  const hudTotalChurus = document.getElementById('hud-total-churus');

  const btnStart = document.getElementById('btn-start');
  const btnMenuLeaderboard = document.getElementById('btn-menu-leaderboard');
  const btnResume = document.getElementById('btn-resume');
  const btnPauseMenu = document.getElementById('btn-pause-menu');
  const btnRestart = document.getElementById('btn-restart');
  const btnGoLeaderboard = document.getElementById('btn-go-leaderboard');
  const btnChangeSkin = document.getElementById('btn-change-skin');
  const btnLeaderboard = document.getElementById('btn-leaderboard');
  const btnLbRefresh = document.getElementById('btn-lb-refresh');
  const btnLbClose = document.getElementById('btn-lb-close');
  const btnSfx = document.getElementById('btn-sfx');
  const btnMusic = document.getElementById('btn-music');
  const btnPause = document.getElementById('btn-pause');
  const btnFullscreen = document.getElementById('btn-fullscreen');

  const lbSubmitForm = document.getElementById('lb-submit-form');
  const lbNameInput = document.getElementById('lb-name-input');
  const btnSubmitScore = document.getElementById('btn-submit-score');
  const lbSubmitStatus = document.getElementById('lb-submit-status');
  const lbList = document.getElementById('lb-list');
  const lbModeBadge = document.getElementById('lb-mode-badge');

  const skinCards = Array.from(document.querySelectorAll('.skin-card'));
  const goScore = document.getElementById('go-score');
  const goBest = document.getElementById('go-best');
  const goChurus = document.getElementById('go-churus');
  const goMedal = document.getElementById('go-medal');
  const goQuote = document.getElementById('gameover-quote');
  const goTitle = document.getElementById('gameover-title');
  const goAvatar = document.getElementById('gameover-avatar');
  const newRecordBadge = document.getElementById('new-record-badge');

  // Frases engraçadinhas da Cacau no Game Over
  const CACAU_QUOTES_LOW = [
    '"Ei! Isso aí não era um sachê de Churu..."',
    '"Bateu só no pelinho, humano, dá outra chance!"',
    '"A Cacau parou para julgar esse arranhador."',
    '"Miau! Faltou um Churu antes da decolagem!"'
  ];
  const CACAU_QUOTES_MID = [
    '"Mandou bem! Agora abre um Churu de frango pra mim!"',
    '"Quase lá! Meus bigodinhos sentiram cheiro de petisco!"',
    '"Voo digno de uma rainha persa fofinha!"',
    '"Pausa dramática para lamber a patinha..."'
  ];
  const CACAU_QUOTES_HIGH = [
    '"LENDÁRIA! A Cacau merece uma caixa inteira de Churu!"',
    '"Ninguém segura a persa mais veloz da casa!"',
    '"Com esses olhões âmbar, nenhum arranhador me para!"',
    '"Miau Supremo! Pode trazer o Churu de salmão e atum!"'
  ];

  // Storage seguro (funciona também ao abrir index.html direto via file://)
  function safeGet(key, fallback) {
    try {
      const val = localStorage.getItem(key);
      return val === null ? fallback : val;
    } catch (_) {
      return fallback;
    }
  }

  // Estado persistente
  let bestScore = parseInt(safeGet(KEY_BEST, '0'), 10) || 0;
  let totalChurus = parseInt(safeGet(KEY_CHURUS, '0'), 10) || 0;
  let currentSkin = safeGet(KEY_SKIN, 'ilustrada');
  if (!['ilustrada', 'borboletinha', 'foto', 'foto_borboleta'].includes(currentSkin)) {
    currentSkin = 'ilustrada';
  }

  // Estado da partida
  const state = {
    mode: 'MENU', // MENU | READY | PLAYING | PAUSED | GAMEOVER
    time: 0,
    scroll: 0,
    score: 0,
    runChurus: 0,
    churuMeter: 0,
    feverTimer: 0,
    hasShield: false,
    invulnTimer: 0,
    shakeTimer: 0,
    flashTimer: 0,
    obsCounter: 0,
    spawnTimer: 0,
    obstacles: [],
    churus: [],
    particles: [],
    floatingTexts: [],
    cacau: {
      x: CACAU_X,
      y: 255,
      vy: 0,
      rotation: 0,
      flapTimer: 0,
      happyTimer: 0,
      hurt: false
    }
  };

  // Configuração HiDPI do canvas
  function setupCanvasDPI() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  setupCanvasDPI();
  window.addEventListener('resize', setupCanvasDPI);

  // Desenha mini previews animados das skins ilustradas nos cartões do menu
  function renderSkinPreviews(t) {
    document.querySelectorAll('canvas.skin-preview').forEach((pv) => {
      const pctx = pv.getContext('2d');
      const skinId = pv.dataset.preview;
      pctx.clearRect(0, 0, pv.width, pv.height);
      window.CacauArt.drawCacau(pctx, {
        x: 42,
        y: 34 + Math.sin(t * 4) * 2,
        rotation: 0,
        scale: 0.9,
        skin: skinId,
        time: t,
        flapTimer: 0,
        velocityY: 0,
        photos
      });
    });
  }

  function updatePersistentHUD() {
    hudBest.textContent = String(bestScore);
    hudTotalChurus.textContent = String(totalChurus);
  }

  function selectSkin(skinId) {
    currentSkin = skinId;
    try {
      localStorage.setItem(KEY_SKIN, skinId);
    } catch (_) {}
    skinCards.forEach((card) => {
      const isSelected = card.dataset.skin === skinId;
      card.classList.toggle('active', isSelected);
      card.setAttribute('aria-checked', isSelected ? 'true' : 'false');
    });
  }

  let leaderboardReturnOverlay = 'MENU';
  let scoreSubmittedThisRun = false;

  function showOverlay(name) {
    overlayMenu.classList.toggle('visible', name === 'MENU');
    overlayPause.classList.toggle('visible', name === 'PAUSED');
    overlayGameOver.classList.toggle('visible', name === 'GAMEOVER');
    overlayLeaderboard.classList.toggle('visible', name === 'LEADERBOARD');
  }

  const SKIN_ICONS = {
    ilustrada: '🐱',
    borboletinha: '🦋',
    foto: '📸',
    foto_borboleta: '✨'
  };

  function renderLeaderboardEntries(result) {
    const mode = result.mode === 'online' ? 'online' : 'local';
    lbModeBadge.className = `lb-mode-badge ${mode}`;
    lbModeBadge.textContent = mode === 'online' ? '🌐 Online' : '💻 Local';

    const savedName = (window.CacauLeaderboard?.getSavedPlayerName() || '').toLowerCase();
    lbList.innerHTML = '';

    if (!result.entries || result.entries.length === 0) {
      const li = document.createElement('li');
      li.className = 'lb-empty';
      li.textContent = 'Nenhuma pontuação ainda! Seja o primeiro a voar com a Cacau! 🐾';
      lbList.appendChild(li);
      return;
    }

    result.entries.forEach((entry, idx) => {
      const rank = idx + 1;
      const li = document.createElement('li');
      const isMe = savedName && String(entry.player_name || '').toLowerCase() === savedName;
      li.className = `lb-row${rank <= 3 ? ` top-${rank}` : ''}${isMe ? ' is-me' : ''}`;

      const rankEl = document.createElement('span');
      rankEl.className = 'lb-rank';
      rankEl.textContent = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;

      const playerEl = document.createElement('span');
      playerEl.className = 'lb-player';
      const iconEl = document.createElement('span');
      iconEl.className = 'lb-skin-icon';
      iconEl.textContent = SKIN_ICONS[entry.skin] || '🐾';
      const nameText = document.createTextNode(String(entry.player_name || 'Anônimo'));
      playerEl.appendChild(iconEl);
      playerEl.appendChild(nameText);

      const churuEl = document.createElement('span');
      churuEl.className = 'lb-churus';
      churuEl.textContent = `🧡 ${entry.churus ?? 0}`;

      const scoreEl = document.createElement('span');
      scoreEl.className = 'lb-score';
      scoreEl.textContent = `${entry.score ?? 0} pts`;

      li.appendChild(rankEl);
      li.appendChild(playerEl);
      li.appendChild(churuEl);
      li.appendChild(scoreEl);
      lbList.appendChild(li);
    });
  }

  async function openLeaderboard() {
    if (state.mode === 'PLAYING') {
      state.mode = 'PAUSED';
      sound.pauseMusic();
      leaderboardReturnOverlay = 'PAUSED';
    } else if (state.mode === 'GAMEOVER') {
      leaderboardReturnOverlay = 'GAMEOVER';
    } else if (state.mode === 'PAUSED') {
      leaderboardReturnOverlay = 'PAUSED';
    } else {
      leaderboardReturnOverlay = 'MENU';
    }

    showOverlay('LEADERBOARD');
    lbList.innerHTML = '<li class="lb-empty">Carregando ranking... 🐾</li>';
    if (window.CacauLeaderboard) {
      const res = await window.CacauLeaderboard.fetchLeaderboard();
      renderLeaderboardEntries(res);
    }
  }

  function closeLeaderboard() {
    showOverlay(leaderboardReturnOverlay);
  }

  function resetRun() {
    state.score = 0;
    state.runChurus = 0;
    state.churuMeter = 0;
    state.feverTimer = 0;
    state.hasShield = false;
    state.invulnTimer = 0;
    state.shakeTimer = 0;
    state.flashTimer = 0;
    state.obsCounter = 0;
    state.spawnTimer = 0.65;
    state.obstacles = [];
    state.churus = [];
    state.particles = [];
    state.floatingTexts = [];
    state.cacau = {
      x: CACAU_X,
      y: 255,
      vy: 0,
      rotation: 0,
      flapTimer: 0,
      happyTimer: 0,
      hurt: false
    };
  }

  function startReadyState() {
    resetRun();
    state.mode = 'READY';
    showOverlay(null);
    sound.ensureContext();
    sound.startMusic();
  }

  function returnToMenu() {
    resetRun();
    state.mode = 'MENU';
    sound.pauseMusic();
    showOverlay('MENU');
  }

  function togglePause() {
    if (state.mode === 'PLAYING') {
      state.mode = 'PAUSED';
      sound.pauseMusic();
      showOverlay('PAUSED');
    } else if (state.mode === 'PAUSED') {
      state.mode = 'PLAYING';
      sound.startMusic();
      showOverlay(null);
    }
  }

  function flap() {
    if (state.mode === 'READY') {
      state.mode = 'PLAYING';
    }
    if (state.mode !== 'PLAYING') return;

    state.cacau.vy = FLAP_VELOCITY;
    state.cacau.flapTimer = 1.0;
    sound.playFlap();

    // Tufinhos fofos ao voar!
    const puffColors = currentSkin === 'borboletinha' || currentSkin === 'foto_borboleta'
      ? ['#fff7d6', '#b8f7cc', '#ffe169']
      : ['#fff6e5', '#f3d9b5', '#d5b28e'];

    for (let i = 0; i < 6; i++) {
      state.particles.push({
        x: state.cacau.x - 12 + (Math.random() - 0.5) * 14,
        y: state.cacau.y + 8 + (Math.random() - 0.5) * 10,
        vx: -80 - Math.random() * 90,
        vy: 30 + (Math.random() - 0.5) * 70,
        r: 3 + Math.random() * 4.5,
        life: 0.42 + Math.random() * 0.25,
        maxLife: 0.65,
        color: puffColors[i % puffColors.length],
        kind: 'puff'
      });
    }
  }

  function spawnObstacleAndChuru() {
    state.obsCounter++;
    const difficulty = Math.min(1, state.score / 45);
    const gapHeight = Math.round(172 - difficulty * 32); // 172px -> 140px
    const minTop = 68;
    const maxTop = GROUND_Y - gapHeight - 74;
    const gapTop = Math.round(minTop + Math.random() * (maxTop - minTop));
    const width = 76;
    const pomColors = ['#ff8fa3', '#ffd166', '#80ed99', '#90dbf4'];

    const obs = {
      id: state.obsCounter,
      x: W + 30,
      width,
      gapTop,
      gapBottom: gapTop + gapHeight,
      passed: false,
      pomColor: pomColors[state.obsCounter % pomColors.length]
    };
    state.obstacles.push(obs);

    // Churu delicioso! Aparece quase sempre em posições divertidas (no vão ou entre arranhadores)
    const shouldSpawnChuru = state.obsCounter === 1 || Math.random() < 0.78;
    if (shouldSpawnChuru) {
      const isGolden = state.obsCounter > 2 && Math.random() < 0.16;
      const regularFlavors = ['frango', 'atum', 'salmao'];
      const flavor = isGolden
        ? 'dourado'
        : regularFlavors[Math.floor(Math.random() * regularFlavors.length)];

      // Metade dentro do vão (um pouquinho deslocado), metade no espaço entre postes
      const insideGap = Math.random() < 0.52;
      const cx = insideGap ? obs.x + width / 2 : obs.x - 130;
      const cy = insideGap
        ? gapTop + gapHeight * (0.3 + Math.random() * 0.4)
        : 120 + Math.random() * (GROUND_Y - 240);

      state.churus.push({
        x: cx,
        y: cy,
        flavor,
        phase: Math.random() * Math.PI * 2,
        collected: false
      });
    }
  }

  function addFloatingText(x, y, text, color = '#fff7d6', size = 20) {
    state.floatingTexts.push({
      x,
      y,
      text,
      color,
      size,
      life: 0.95,
      maxLife: 0.95
    });
  }

  function spawnBurst(x, y, colors, count = 14, kind = 'star') {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 70 + Math.random() * 170;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 30,
        r: 3.5 + Math.random() * 4.5,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        color: colors[i % colors.length],
        kind
      });
    }
  }

  function collectChuru(item) {
    item.collected = true;
    const flavor = window.CacauArt.CHURU_FLAVORS[item.flavor];
    const isGolden = item.flavor === 'dourado';
    const mult = state.feverTimer > 0 ? 2 : 1;
    const pts = flavor.points * mult;

    state.score += pts;
    state.runChurus += 1;
    totalChurus += 1;
    try {
      localStorage.setItem(KEY_CHURUS, String(totalChurus));
    } catch (_) {}
    updatePersistentHUD();

    state.cacau.happyTimer = 0.75;
    sound.playChuru(isGolden);

    spawnBurst(
      item.x,
      item.y,
      isGolden ? ['#ffe45e', '#ffffff', '#ff9f1c'] : ['#ff7b54', '#ffe169', '#ff9ebb'],
      isGolden ? 20 : 12,
      'star'
    );

    addFloatingText(
      item.x,
      item.y - 14,
      isGolden ? `+${pts} CHURU DOURADO! ✨` : `+${pts} NHAM! 🧡`,
      isGolden ? '#ffe45e' : '#fff5d6',
      isGolden ? 21 : 18
    );

    // Atualiza barra da Febre do Churu
    if (state.feverTimer <= 0) {
      state.churuMeter += flavor.feverCharge;
      if (state.churuMeter >= FEVER_THRESHOLD) {
        state.churuMeter = 0;
        state.feverTimer = FEVER_DURATION;
        state.hasShield = true;
        sound.playFeverStart();
        spawnBurst(state.cacau.x, state.cacau.y, ['#ffe45e', '#ff8e3c', '#ff5983', '#ffffff'], 24, 'star');
        addFloatingText(W / 2, 130, '🔥 FEBRE DO CHURU! ESCUDO + 2x PONTOS! 🔥', '#ffe45e', 24);
      }
    } else {
      // Estende um pouco a febre!
      state.feverTimer = Math.min(FEVER_DURATION, state.feverTimer + 1.2);
      state.hasShield = true;
    }
  }

  function circleIntersectsRect(cx, cy, cr, rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < cr * cr;
  }

  function triggerShieldRescue(obs) {
    state.hasShield = false;
    state.invulnTimer = 1.25;
    state.shakeTimer = 0.22;
    sound.playShieldBreak();

    // Centraliza suavemente a Cacau na direção do vão
    if (obs) {
      const gapCenter = (obs.gapTop + obs.gapBottom) / 2;
      state.cacau.vy = state.cacau.y > gapCenter ? -340 : 120;
    } else {
      state.cacau.vy = -380;
    }

    spawnBurst(state.cacau.x, state.cacau.y, ['#fff3c4', '#ffd166', '#d8b48a', '#ffffff'], 22, 'puff');
    addFloatingText(state.cacau.x, state.cacau.y - 26, '🛡️ Escudo de Pelinho salvou!', '#ffe45e', 19);
  }

  function triggerGameOver() {
    if (state.mode === 'GAMEOVER') return;
    state.mode = 'GAMEOVER';
    state.cacau.hurt = true;
    state.shakeTimer = 0.28;
    state.flashTimer = 0.24;
    sound.playHit();
    sound.pauseMusic();

    spawnBurst(state.cacau.x, state.cacau.y, ['#fff6e5', '#c89b6e', '#5a463d'], 16, 'puff');

    const isNewRecord = state.score > bestScore;
    if (isNewRecord) {
      bestScore = state.score;
      try {
        localStorage.setItem(KEY_BEST, String(bestScore));
      } catch (_) {}
      updatePersistentHUD();
    }

    // Medalha
    let medal = '🐾';
    if (state.score >= 50) medal = '👑 Supremo';
    else if (state.score >= 30) medal = '🥇 Ouro';
    else if (state.score >= 15) medal = '🥈 Prata';
    else if (state.score >= 5) medal = '🥉 Bronze';

    // Frase fofa
    const pool = state.score >= 25
      ? CACAU_QUOTES_HIGH
      : state.score >= 10
        ? CACAU_QUOTES_MID
        : CACAU_QUOTES_LOW;
    const quote = pool[Math.floor(Math.random() * pool.length)];

    goScore.textContent = String(state.score);
    goBest.textContent = String(bestScore);
    goChurus.textContent = String(state.runChurus);
    goMedal.textContent = medal;
    goQuote.textContent = quote;
    goTitle.textContent = isNewRecord ? 'Arrasou, Cacau!' : 'Miau! Fim da Rodada';
    goAvatar.src = (currentSkin === 'borboletinha' || currentSkin === 'foto_borboleta')
      ? 'assets/cacau_butterfly_photo.png'
      : 'assets/cacau_photo.png';
    newRecordBadge.classList.toggle('hidden', !isNewRecord);

    // Prepara formulário de envio para o ranking
    scoreSubmittedThisRun = false;
    lbSubmitStatus.textContent = '';
    lbSubmitStatus.classList.remove('error');
    btnSubmitScore.disabled = false;
    btnSubmitScore.textContent = '🚀 Salvar no Ranking';
    if (window.CacauLeaderboard) {
      const saved = window.CacauLeaderboard.getSavedPlayerName();
      if (saved && !lbNameInput.value) lbNameInput.value = saved;
    }

    setTimeout(() => {
      if (state.mode === 'GAMEOVER') {
        showOverlay('GAMEOVER');
      }
    }, 380);
  }

  function update(dt) {
    state.time += dt;

    if (state.mode === 'MENU') {
      state.scroll += 85 * dt;
      state.cacau.y = 250 + Math.sin(state.time * 3.2) * 14;
      state.cacau.rotation = Math.sin(state.time * 3.2) * 0.06;
      renderSkinPreviews(state.time);
      return;
    }

    if (state.mode === 'PAUSED') {
      return;
    }

    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.flashTimer > 0) state.flashTimer = Math.max(0, state.flashTimer - dt);

    // Atualiza partículas e textos flutuantes mesmo no GAMEOVER
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'star') p.vy += 180 * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= 48 * dt;
      ft.life -= dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    if (state.mode === 'READY') {
      state.scroll += 130 * dt;
      state.cacau.y = 255 + Math.sin(state.time * 4.5) * 10;
      state.cacau.rotation = Math.sin(state.time * 4.5) * 0.05;
      return;
    }

    if (state.mode === 'GAMEOVER') {
      // Cacau cai suavemente até o tapete fofo
      if (state.cacau.y < GROUND_Y - 20) {
        state.cacau.vy = Math.min(MAX_FALL_SPEED, state.cacau.vy + GRAVITY * dt);
        state.cacau.y = Math.min(GROUND_Y - 20, state.cacau.y + state.cacau.vy * dt);
        state.cacau.rotation = Math.min(1.1, state.cacau.rotation + 4 * dt);
      }
      return;
    }

    // --- PLAYING ---
    const difficulty = Math.min(1, state.score / 50);
    const speed = 228 + difficulty * 85; // 228 -> 313 px/s
    state.scroll += speed * dt;

    if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
    if (state.cacau.flapTimer > 0) state.cacau.flapTimer = Math.max(0, state.cacau.flapTimer - dt * 4.2);
    if (state.cacau.happyTimer > 0) state.cacau.happyTimer = Math.max(0, state.cacau.happyTimer - dt);

    if (state.feverTimer > 0) {
      state.feverTimer = Math.max(0, state.feverTimer - dt);
      if (Math.random() < 0.45) {
        state.particles.push({
          x: state.cacau.x - 16 + (Math.random() - 0.5) * 12,
          y: state.cacau.y + (Math.random() - 0.5) * 20,
          vx: -110 - Math.random() * 60,
          vy: (Math.random() - 0.5) * 40,
          r: 3 + Math.random() * 3,
          life: 0.45,
          maxLife: 0.45,
          color: Math.random() < 0.5 ? '#ffe45e' : '#ff8e3c',
          kind: 'star'
        });
      }
      if (state.feverTimer === 0) {
        state.hasShield = false;
      }
    } else if ((currentSkin === 'borboletinha' || currentSkin === 'foto_borboleta') && Math.random() < 0.14) {
      state.particles.push({
        x: state.cacau.x - 16,
        y: state.cacau.y + (Math.random() - 0.5) * 16,
        vx: -80,
        vy: -10 + (Math.random() - 0.5) * 20,
        r: 2.8,
        life: 0.45,
        maxLife: 0.45,
        color: Math.random() < 0.5 ? '#ffe156' : '#6cf5a4',
        kind: 'star'
      });
    }

    // Física da Cacau
    state.cacau.vy = Math.min(MAX_FALL_SPEED, state.cacau.vy + GRAVITY * dt);
    state.cacau.y += state.cacau.vy * dt;

    // Inclinação suave
    const targetRot = state.cacau.vy < 0
      ? -0.34
      : Math.min(0.75, (state.cacau.vy / MAX_FALL_SPEED) * 0.85);
    state.cacau.rotation += (targetRot - state.cacau.rotation) * Math.min(1, dt * 11);

    // Teto suave (não mata, só segura)
    if (state.cacau.y < 24) {
      state.cacau.y = 24;
      if (state.cacau.vy < 0) state.cacau.vy = 0;
    }

    // Chão
    if (state.cacau.y + CACAU_HIT_RADIUS >= GROUND_Y) {
      if (state.hasShield) {
        state.cacau.y = GROUND_Y - CACAU_HIT_RADIUS - 4;
        triggerShieldRescue(null);
      } else {
        state.cacau.y = GROUND_Y - CACAU_HIT_RADIUS;
        triggerGameOver();
        return;
      }
    }

    // Spawner de arranhadores
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacleAndChuru();
      const spacingPx = 305 - difficulty * 28;
      state.spawnTimer = spacingPx / speed;
    }

    // Atualiza obstáculos e colisões
    for (let i = state.obstacles.length - 1; i >= 0; i--) {
      const obs = state.obstacles[i];
      obs.x -= speed * dt;

      // Pontuação ao passar pelo centro do arranhador
      if (!obs.passed && obs.x + obs.width / 2 < state.cacau.x) {
        obs.passed = true;
        const pts = state.feverTimer > 0 ? 2 : 1;
        state.score += pts;
        sound.playScore();
        if (state.feverTimer > 0) {
          addFloatingText(state.cacau.x + 12, state.cacau.y - 26, '+2', '#ffe45e', 17);
        }
      }

      // Checa colisão se não estiver invulnerável
      if (state.invulnTimer <= 0) {
        const hitTop = circleIntersectsRect(
          state.cacau.x, state.cacau.y, CACAU_HIT_RADIUS,
          obs.x - 4, 0, obs.width + 8, obs.gapTop
        );
        const hitBot = circleIntersectsRect(
          state.cacau.x, state.cacau.y, CACAU_HIT_RADIUS,
          obs.x - 4, obs.gapBottom, obs.width + 8, GROUND_Y - obs.gapBottom
        );

        if (hitTop || hitBot) {
          if (state.hasShield) {
            triggerShieldRescue(obs);
          } else {
            triggerGameOver();
            return;
          }
        }
      }

      if (obs.x + obs.width < -50) {
        state.obstacles.splice(i, 1);
      }
    }

    // Atualiza coletáveis de Churu
    for (let i = state.churus.length - 1; i >= 0; i--) {
      const ch = state.churus[i];
      ch.x -= speed * dt;

      if (!ch.collected) {
        const dx = state.cacau.x - ch.x;
        const dy = state.cacau.y - ch.y;
        const pickupDist = CACAU_HIT_RADIUS + 23;
        if (dx * dx + dy * dy <= pickupDist * pickupDist) {
          collectChuru(ch);
        }
      }

      if (ch.collected || ch.x < -50) {
        state.churus.splice(i, 1);
      }
    }
  }

  function render() {
    ctx.save();

    // Tremidinha sutil em impacto
    if (state.shakeTimer > 0) {
      const mag = state.shakeTimer * 24;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // Fundo + paralaxe
    window.CacauArt.drawBackground(ctx, W, H, GROUND_Y, state.scroll, state.time, state.score);

    // Obstáculos (Arranhadores)
    for (const obs of state.obstacles) {
      window.CacauArt.drawScratchingPost(ctx, obs, GROUND_Y, state.time);
    }

    // Churus
    for (const ch of state.churus) {
      if (!ch.collected) {
        window.CacauArt.drawChuru(ctx, ch, state.time);
      }
    }

    // Chão
    window.CacauArt.drawGround(ctx, W, H, GROUND_Y, state.scroll);

    // Partículas
    for (const p of state.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'star') {
        window.CacauArt.drawSparkle(ctx, p.x, p.y, p.r, p.color);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Cacau!
    window.CacauArt.drawCacau(ctx, {
      x: state.cacau.x,
      y: state.cacau.y,
      rotation: state.cacau.rotation,
      scale: 1.08,
      skin: currentSkin,
      time: state.time,
      flapTimer: state.cacau.flapTimer,
      velocityY: state.cacau.vy,
      happyTimer: state.cacau.happyTimer,
      hurt: state.cacau.hurt,
      feverActive: state.feverTimer > 0,
      hasShield: state.hasShield,
      invulnTimer: state.invulnTimer,
      photos
    });

    // Textos flutuantes ("+2 NHAM! 🧡")
    for (const ft of state.floatingTexts) {
      const alpha = Math.min(1, ft.life / (ft.maxLife * 0.45));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${ft.size}px Fredoka, Nunito, sans-serif`;
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#3c1e10';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // HUD em jogo
    if (state.mode !== 'MENU') {
      window.CacauArt.drawInGameHUD(ctx, W, {
        score: state.score,
        churuMeter: state.churuMeter,
        feverThreshold: FEVER_THRESHOLD,
        feverTimer: state.feverTimer,
        feverDuration: FEVER_DURATION,
        hasShield: state.hasShield,
        mode: state.mode,
        time: state.time
      });
    }

    // Flash suave no impacto
    if (state.flashTimer > 0) {
      ctx.fillStyle = `rgba(255, 248, 232, ${(state.flashTimer * 2.2).toFixed(2)})`;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();
  }

  // Loop principal com delta time seguro
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.04, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Eventos de UI e Controles
  skinCards.forEach((card) => {
    card.addEventListener('click', () => {
      selectSkin(card.dataset.skin);
      sound.ensureContext();
      sound.playScore();
    });
  });

  btnStart.addEventListener('click', () => {
    startReadyState();
  });

  btnMenuLeaderboard.addEventListener('click', () => {
    openLeaderboard();
  });

  btnLeaderboard.addEventListener('click', () => {
    openLeaderboard();
  });

  btnGoLeaderboard.addEventListener('click', () => {
    openLeaderboard();
  });

  btnLbRefresh.addEventListener('click', async () => {
    lbList.innerHTML = '<li class="lb-empty">Atualizando ranking... 🐾</li>';
    if (window.CacauLeaderboard) {
      const res = await window.CacauLeaderboard.fetchLeaderboard();
      renderLeaderboardEntries(res);
    }
  });

  btnLbClose.addEventListener('click', () => {
    closeLeaderboard();
  });

  lbSubmitForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (scoreSubmittedThisRun || !window.CacauLeaderboard) return;

    const name = lbNameInput.value.trim();
    if (name.length < 2) {
      lbSubmitStatus.classList.add('error');
      lbSubmitStatus.textContent = 'Digite um apelido com pelo menos 2 letras!';
      lbNameInput.focus();
      return;
    }

    btnSubmitScore.disabled = true;
    btnSubmitScore.textContent = 'Salvando...';
    lbSubmitStatus.classList.remove('error');
    lbSubmitStatus.textContent = '';

    try {
      const res = await window.CacauLeaderboard.submitScore({
        playerName: name,
        score: state.score,
        churus: state.runChurus,
        skin: currentSkin
      });
      scoreSubmittedThisRun = true;
      btnSubmitScore.textContent = '✅ Salvo!';
      sound.playScore();
      const modeTxt = res.mode === 'online' ? 'no Ranking Online' : 'no Ranking Local';
      lbSubmitStatus.textContent = res.rank
        ? `🎉 Você está em #${res.rank} ${modeTxt}!`
        : `🎉 Pontuação salva ${modeTxt}!`;
      renderLeaderboardEntries(res);
    } catch (err) {
      btnSubmitScore.disabled = false;
      btnSubmitScore.textContent = '🚀 Salvar no Ranking';
      lbSubmitStatus.classList.add('error');
      lbSubmitStatus.textContent = err?.message || 'Não foi possível salvar agora.';
    }
  });

  btnResume.addEventListener('click', () => {
    togglePause();
  });

  btnPauseMenu.addEventListener('click', () => {
    returnToMenu();
  });

  btnRestart.addEventListener('click', () => {
    startReadyState();
  });

  btnChangeSkin.addEventListener('click', () => {
    returnToMenu();
  });

  btnSfx.addEventListener('click', () => {
    const on = sound.toggleSfx();
    btnSfx.classList.toggle('muted', !on);
    btnSfx.innerHTML = on ? '🔊 <span>Sons</span>' : '🔇 <span>Mudo</span>';
  });

  btnMusic.addEventListener('click', () => {
    const on = sound.toggleMusic();
    btnMusic.classList.toggle('muted', !on);
    btnMusic.innerHTML = on ? '🎵 <span>Música</span>' : '🎵 <span>Off</span>';
  });

  btnPause.addEventListener('click', () => {
    togglePause();
  });

  btnFullscreen.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      stageWrapper.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (state.mode === 'READY' || state.mode === 'PLAYING') {
      flap();
    }
  });

  window.addEventListener('keydown', (e) => {
    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
      return;
    }

    const code = e.code;

    if (overlayLeaderboard.classList.contains('visible')) {
      if (code === 'Escape') {
        e.preventDefault();
        closeLeaderboard();
      }
      return;
    }

    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      e.preventDefault();
      if (e.repeat) return;
      if (state.mode === 'MENU') {
        startReadyState();
      } else if (state.mode === 'READY' || state.mode === 'PLAYING') {
        flap();
      } else if (state.mode === 'GAMEOVER' && overlayGameOver.classList.contains('visible')) {
        startReadyState();
      }
      return;
    }

    if (code === 'KeyP' || code === 'Escape') {
      if (state.mode === 'PLAYING' || state.mode === 'PAUSED') {
        e.preventDefault();
        togglePause();
      }
      return;
    }

    if (code === 'KeyR') {
      if (state.mode === 'GAMEOVER' || state.mode === 'PLAYING' || state.mode === 'PAUSED') {
        e.preventDefault();
        startReadyState();
      }
      return;
    }

    if (code === 'KeyM') {
      e.preventDefault();
      btnSfx.click();
      return;
    }

    if (code === 'KeyF') {
      e.preventDefault();
      btnFullscreen.click();
    }
  });

  // Inicialização
  selectSkin(currentSkin);
  updatePersistentHUD();
  showOverlay('MENU');
  requestAnimationFrame(loop);
})();
