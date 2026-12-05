// GET /api/auth/config — o que está ligado (Google e base de dados), para o site mostrar as opções certas
import { json, KVof } from '../../../lib/auth.js';
export async function onRequestGet({ env }) { return json({ ok: true, google: env.GOOGLE_CLIENT_ID || null, db: !!KVof(env) }); }
