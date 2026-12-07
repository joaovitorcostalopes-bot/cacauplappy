// Cliente de Ranking (Online via Netlify Functions + Fallback Local)
(function () {
  const KEY_LOCAL_BOARD = 'flappy_cacau_local_leaderboard_v1';
  const KEY_PLAYER_NAME = 'flappy_cacau_player_name_v1';
  const API_URL = '/api/leaderboard';

  function safeGet(key, fallback = '') {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (_) {
      return fallback;
    }
  }

  function safeSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (_) {}
  }

  function sanitizeName(raw) {
    return String(raw || '')
      .replace(/[\u0000-\u001F\u007F<>]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 18);
  }

  function getSavedPlayerName() {
    return safeGet(KEY_PLAYER_NAME, '');
  }

  function savePlayerName(name) {
    const clean = sanitizeName(name);
    if (clean) safeSet(KEY_PLAYER_NAME, clean);
    return clean;
  }

  function readLocalEntries() {
    try {
      const parsed = JSON.parse(safeGet(KEY_LOCAL_BOARD, '[]'));
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeLocalEntries(entries) {
    safeSet(KEY_LOCAL_BOARD, JSON.stringify(entries.slice(0, 20)));
  }

  function upsertLocalScore({ playerName, score, churus, skin }) {
    const entries = readLocalEntries();
    const lower = playerName.toLowerCase();
    const existingIdx = entries.findIndex(
      (e) => String(e.player_name || '').toLowerCase() === lower
    );

    const newEntry = {
      player_name: playerName,
      score,
      churus,
      skin,
      created_at: new Date().toISOString()
    };

    if (existingIdx >= 0) {
      const prev = entries[existingIdx];
      if (score > prev.score || (score === prev.score && churus > prev.churus)) {
        entries[existingIdx] = newEntry;
      }
    } else {
      entries.push(newEntry);
    }

    entries.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.churus !== a.churus) return b.churus - a.churus;
      return String(a.created_at).localeCompare(String(b.created_at));
    });

    const top = entries.slice(0, 20);
    writeLocalEntries(top);

    const rankIdx = top.findIndex(
      (e) => String(e.player_name || '').toLowerCase() === lower
    );
    return {
      mode: 'local',
      rank: rankIdx >= 0 ? rankIdx + 1 : null,
      entries: top
    };
  }

  async function fetchLeaderboard() {
    // Se aberto direto via file://, usa direto o modo local
    if (window.location.protocol === 'file:') {
      return { mode: 'local', entries: readLocalEntries() };
    }

    try {
      const res = await fetch(API_URL, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data || !Array.isArray(data.entries)) throw new Error('Invalid payload');
      return { mode: 'online', entries: data.entries };
    } catch (_) {
      return { mode: 'local', entries: readLocalEntries() };
    }
  }

  async function submitScore({ playerName, score, churus, skin }) {
    const cleanName = sanitizeName(playerName);
    if (cleanName.length < 2) {
      throw new Error('Digite um apelido com pelo menos 2 letras.');
    }
    savePlayerName(cleanName);

    if (window.location.protocol === 'file:') {
      return upsertLocalScore({ playerName: cleanName, score, churus, skin });
    }

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ playerName: cleanName, score, churus, skin })
      });
      const data = await res.json().catch(() => null);
      if (res.status === 400 && data && data.error) {
        throw new Error(data.error);
      }
      if (!res.ok || !data || !Array.isArray(data.entries)) {
        throw new Error('API unavailable');
      }
      return {
        mode: 'online',
        rank: data.rank ?? null,
        entries: data.entries
      };
    } catch (err) {
      if (err && err.message && err.message.startsWith('Digite um apelido')) {
        throw err;
      }
      return upsertLocalScore({ playerName: cleanName, score, churus, skin });
    }
  }

  window.CacauLeaderboard = {
    getSavedPlayerName,
    savePlayerName,
    fetchLeaderboard,
    submitScore
  };
})();
