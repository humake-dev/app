import {getDatabase} from './database';

export const initializeTrainerTable = async () => {
  const db = await getDatabase();

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS trainers (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      picture_url TEXT,
      branch_id INTEGER,
      created_at TEXT
    )
  `);
};

// SQLite 트레이너 목록 조회
export const getTrainers = async () => {
  const db = await getDatabase();

  await initializeTrainerTable();

  const [result] = await db.executeSql(`
    SELECT id, name, picture_url, branch_id, created_at
    FROM trainers
    ORDER BY created_at DESC, id DESC
  `);

  const items: any[] = [];

  for (let i = 0; i < result.rows.length; i++) {
    const item: any = result.rows.item(i);
    // picture url 을 필드명에 맞게 변환
    item.picture_url = item.picture_url || null;
    items.push(item);
  }

  return items;
};

// 서버 트레이너 목록으로 SQLite 갱신
export const saveTrainers = async (trainers: any[]) => {
  const db = await getDatabase();

  await initializeTrainerTable();

  return new Promise<void>((resolve, reject) => {
    db.transaction(
      (tx) => {
        trainers.forEach((item) => {
          tx.executeSql(
            `INSERT INTO trainers
              (id, name, picture_url, branch_id, created_at)
             VALUES (?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
              name = excluded.name,
              picture_url = excluded.picture_url,
              branch_id = excluded.branch_id,
              created_at = excluded.created_at`,
            [
              item.id,
              item.name ?? '',
              item.picture?.picture_url ?? null,
              item.branch_id ?? 0,
              new Date().toISOString(),
            ]
          );
        });
      },
      (error) => reject(error),
      () => resolve()
    );
  });
};

// 트레이너 상세 조회
export const getTrainerById = async (id: number) => {
  const db = await getDatabase();
  
  await initializeTrainerTable();
  
  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          `SELECT id, name, picture_url, branch_id, created_at FROM trainers WHERE id = ?`,
          [id],
          (_, result) => {
            const item: any = result.rows.item(0);
            resolve(item);
          },
          (_, error) => reject(error)
        );
      },
      (error) => reject(error)
    );
  });
};

// 트레이너 상세 저장
export const saveTrainerDetail = async (trainer: any) => {
  const db = await getDatabase();
  
  await initializeTrainerTable();
  
  return new Promise<void>((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          `INSERT INTO trainers
            (id, name, picture_url, branch_id, created_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
            name = excluded.name,
            picture_url = excluded.picture_url,
            branch_id = excluded.branch_id,
            created_at = excluded.created_at`,
          [
            trainer.id,
            trainer.name ?? '',
            trainer.picture?.picture_url ?? null,
            trainer.branch_id ?? 0,
            new Date().toISOString(),
          ]
        );
      },
      (error) => reject(error),
      () => resolve()
    );
  });
};
