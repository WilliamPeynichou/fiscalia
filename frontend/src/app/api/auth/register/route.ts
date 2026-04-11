import bcrypt from "bcryptjs";
import { Pool } from "pg";
import {
  isValidEmail,
  isValidPassword,
  normalizeEmail,
} from "@/lib/auth-validation";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);

  const email =
    typeof body?.email === "string" ? normalizeEmail(body.email) : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!isValidEmail(email)) {
    return Response.json({ error: "Adresse email invalide." }, { status: 400 });
  }

  if (!isValidPassword(password)) {
    return Response.json(
      {
        error:
          "Le mot de passe doit contenir au moins 8 caracteres, 1 lettre et 1 chiffre.",
      },
      { status: 400 }
    );
  }

  const existing = await pool.query(
    "SELECT id FROM users WHERE email = $1 LIMIT 1",
    [email]
  );
  if (existing.rows.length > 0) {
    return Response.json(
      { error: "Un compte existe déjà avec cet email." },
      { status: 409 }
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await pool.query(
    "INSERT INTO users (email, password_hash) VALUES ($1, $2)",
    [email, passwordHash]
  );

  return Response.json({ success: true }, { status: 201 });
}
