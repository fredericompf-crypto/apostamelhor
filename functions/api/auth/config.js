// GET /api/auth/config — o que está ligado (Google e base de dados), para o site mostrar as opções certas
import { json, KVof, googleClient } from '../../../lib/auth.js';
export async function onRequestGet({ env }) { return json({ ok: true, google: googleClient(env), db: !!KVof(env) }); }
