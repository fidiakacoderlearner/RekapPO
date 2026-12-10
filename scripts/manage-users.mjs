import { Pool } from "@neondatabase/serverless";

// Lihat daftar user:
// node --env-file=.env.local scripts/manage-users.mjs list

// Hapus user (ganti <email>):
// node --env-file=.env.local scripts/manage-users.mjs delete <email>

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("DATABASE_URL is not set. Run with --env-file=.env.local.");
  process.exit(1);
}

const pool = new Pool({ connectionString });

const [command, arg] = process.argv.slice(2);

async function listUsers() {
  const { rows } = await pool.query(
    'SELECT id, name, email, email_verified, created_at FROM "user" ORDER BY created_at DESC',
  );

  if (rows.length === 0) {
    console.log("Tidak ada user terdaftar.");
    return;
  }

  console.table(rows);
}

async function deleteUser(email) {
  if (!email) {
    console.error("Usage: node --env-file=.env.local scripts/manage-users.mjs delete <email>");
    process.exit(1);
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows } = await client.query(
      'SELECT id, email FROM "user" WHERE email = $1',
      [email],
    );

    if (rows.length === 0) {
      await client.query("ROLLBACK");
      console.log(`User dengan email ${email} tidak ditemukan.`);
      return;
    }

    const userId = rows[0].id;

    await client.query('DELETE FROM "session" WHERE user_id = $1', [userId]);
    await client.query('DELETE FROM "account" WHERE user_id = $1', [userId]);
    await client.query('DELETE FROM "verification" WHERE identifier = $1', [email]);
    await client.query('DELETE FROM "user" WHERE id = $1', [userId]);

    await client.query("COMMIT");
    console.log(`User ${email} berhasil dihapus.`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

try {
  if (command === "list") {
    await listUsers();
  } else if (command === "delete") {
    await deleteUser(arg);
  } else {
    console.log("Usage:");
    console.log("  node --env-file=.env.local scripts/manage-users.mjs list");
    console.log("  node --env-file=.env.local scripts/manage-users.mjs delete <email>");
    process.exitCode = 1;
  }
} finally {
  await pool.end();
}

