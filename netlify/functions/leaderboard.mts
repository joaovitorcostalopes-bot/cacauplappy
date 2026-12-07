import type { Config, Context } from "@netlify/functions";
import { getDatabase } from "@netlify/database";

const db = getDatabase();
const ALLOWED_SKINS = new Set(["ilustrada", "borboletinha", "foto", "foto_borboleta"]);

interface LeaderboardRow {
  id: number;
  player_name: string;
  score: number;
  churus: number;
  skin: string;
  created_at: string;
}

function sanitizeName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[\u0000-\u001F\u007F<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 18);
}

async function fetchTopEntries(limit = 20): Promise<LeaderboardRow[]> {
  // Melhor pontuação por jogador (case-insensitive) para evitar spam de um único nome
  const rows = await db.sql`
    SELECT id, player_name, score, churus, skin, created_at
    FROM (
      SELECT DISTINCT ON (LOWER(player_name))
        id, player_name, score, churus, skin, created_at
      FROM leaderboard_scores
      ORDER BY LOWER(player_name), score DESC, churus DESC, created_at ASC
    ) AS best_per_player
    ORDER BY score DESC, churus DESC, created_at ASC
    LIMIT ${limit}
  `;
  return rows as LeaderboardRow[];
}

export default async (req: Request, _context: Context) => {
  try {
    if (req.method === "GET") {
      const entries = await fetchTopEntries(20);
      return Response.json(
        { mode: "online", entries },
        {
          status: 200,
          headers: { "Cache-Control": "no-store" }
        }
      );
    }

    if (req.method === "POST") {
      const body = await req.json().catch(() => null);
      if (!body || typeof body !== "object") {
        return Response.json({ error: "Payload inválido." }, { status: 400 });
      }

      const playerName = sanitizeName((body as Record<string, unknown>).playerName);
      const score = Number((body as Record<string, unknown>).score);
      const churus = Number((body as Record<string, unknown>).churus ?? 0);
      const rawSkin = String((body as Record<string, unknown>).skin ?? "ilustrada");
      const skin = ALLOWED_SKINS.has(rawSkin) ? rawSkin : "ilustrada";

      if (playerName.length < 2) {
        return Response.json(
          { error: "Digite um apelido com pelo menos 2 letras." },
          { status: 400 }
        );
      }

      if (!Number.isInteger(score) || score < 0 || score > 9999) {
        return Response.json({ error: "Pontuação inválida." }, { status: 400 });
      }

      if (!Number.isInteger(churus) || churus < 0 || churus > 9999) {
        return Response.json({ error: "Quantidade de Churus inválida." }, { status: 400 });
      }

      await db.sql`
        INSERT INTO leaderboard_scores (player_name, score, churus, skin)
        VALUES (${playerName}, ${score}, ${churus}, ${skin})
      `;

      const entries = await fetchTopEntries(20);
      const rankIndex = entries.findIndex(
        (e) => e.player_name.toLowerCase() === playerName.toLowerCase()
      );

      return Response.json(
        {
          mode: "online",
          rank: rankIndex >= 0 ? rankIndex + 1 : null,
          entries
        },
        {
          status: 201,
          headers: { "Cache-Control": "no-store" }
        }
      );
    }

    return Response.json({ error: "Method not allowed" }, { status: 405 });
  } catch (err) {
    console.error("Leaderboard API error:", err);
    return Response.json(
      { error: "Erro interno ao acessar o ranking." },
      { status: 500 }
    );
  }
};

export const config: Config = {
  path: "/api/leaderboard",
  method: ["GET", "POST"]
};
