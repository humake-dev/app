import { getDatabase } from './database';

/**
 * react-query 영구 저장소 (SQLite key-value)
 *
 * - 쿼리별 캐시: experimental_createQueryPersister 가 key 하나에 쿼리 하나씩 저장
 *   (한 행에 전체를 넣으면 Android CursorWindow 2MB 제한에 걸릴 수 있어서 분리)
 * - 오프라인 대기 중인 저장 요청(mutation)도 여기에 저장
 */
let initialized = false;

const ensureTable = async () => {
  const db = await getDatabase();

  if (!initialized) {
    await db.executeSql(`
      CREATE TABLE IF NOT EXISTS api_cache (
        key TEXT PRIMARY KEY,
        data TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `);
    initialized = true;
  }

  return db;
};

export const sqliteStorage = {
  getItem: async (key: string): Promise<string | null> => {
    const db = await ensureTable();
    const [result] = await db.executeSql(
      'SELECT data FROM api_cache WHERE key = ? LIMIT 1',
      [key],
    );
    return result.rows.length > 0 ? result.rows.item(0).data : null;
  },

  setItem: async (key: string, value: string): Promise<void> => {
    const db = await ensureTable();
    await db.executeSql(
      `INSERT INTO api_cache (key, data, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET
         data = excluded.data,
         updated_at = excluded.updated_at`,
      [key, value, new Date().toISOString()],
    );
  },

  removeItem: async (key: string): Promise<void> => {
    const db = await ensureTable();
    await db.executeSql('DELETE FROM api_cache WHERE key = ?', [key]);
  },

  entries: async (): Promise<Array<[string, string]>> => {
    const db = await ensureTable();
    const [result] = await db.executeSql('SELECT key, data FROM api_cache');
    const items: Array<[string, string]> = [];
    for (let i = 0; i < result.rows.length; i++) {
      const row = result.rows.item(i);
      items.push([row.key, row.data]);
    }
    return items;
  },

  clear: async (): Promise<void> => {
    const db = await ensureTable();
    await db.executeSql('DELETE FROM api_cache');
  },
};

/**
 * react-query 이전에 쓰던 전용 테이블 정리 (알림/공지/강사)
 */
export const dropLegacyTables = async () => {
  const db = await getDatabase();
  for (const table of ['messages', 'notices', 'trainers']) {
    try {
      await db.executeSql(`DROP TABLE IF EXISTS ${table}`);
    } catch (error) {
      console.error(`Drop legacy table ${table} error:`, error);
    }
  }
};
