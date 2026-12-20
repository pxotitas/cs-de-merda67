import { createClient } from 'npm:@supabase/supabase-js@2';

/** Cria a conta. É a única porta de cadastro: o banco recusa usuário que não passou por aqui. */
const ORIGINS = [
  /^https:\/\/goat-fps(-[a-z0-9-]+-pxotitas)?\.vercel\.app$/,
  // Endereços antigos: saem daqui junto com os domínios, senão quem pegar o nome herda a porta.
  /^https:\/\/(shitty-(fps|cs)|cs-de-merda67)\.vercel\.app$/,
  /^https:\/\/cs-do-claude(-[a-z0-9-]+-pxotitas)?\.vercel\.app$/,
  /^http:\/\/(localhost|127\.0\.0\.1):\d+$/,
];
const NAME = /^[A-Za-z0-9_]{3,16}$/;
const MIN_PASSWORD = 8;
/** Limite do bcrypt, em bytes. */
const MAX_PASSWORD = 72;
const MAX_BODY = 1024;
const COMMON = new Set([
  '12345678', '123456789', '1234567890', '87654321', '11111111', '00000000', 'password', 'password1', 'qwertyui',
  'qwerty123', 'senha123', 'senha1234', 'senhasenha', 'abcd1234', 'abc12345', 'iloveyou', 'flamengo', 'corinthians',
  'palmeiras', 'brasil123', 'minecraft', 'counterstrike', 'shittyfps', 'goatgoat',
]);

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function hash(text: string): Promise<string> {
  const salted = new TextEncoder().encode(Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') + text);
  const digest = await crypto.subtle.digest('SHA-256', salted);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Devolve o problema da senha, ou null se ela serve. */
function passwordProblem(password: string, name: string): string | null {
  const lower = password.toLowerCase();
  if (password.length < MIN_PASSWORD) return `a senha precisa de pelo menos ${MIN_PASSWORD} caracteres.`;
  if (new TextEncoder().encode(password).length > MAX_PASSWORD) return 'a senha é longa demais.';
  if (lower.includes(name.toLowerCase())) return 'a senha não pode ter o seu nome.';
  if (COMMON.has(lower) || new Set(password).size < 4) return 'essa senha é fácil demais de adivinhar.';
  return null;
}

Deno.serve(async (request) => {
  const origin = request.headers.get('origin') ?? '';
  const allowed = ORIGINS.some((pattern) => pattern.test(origin));
  const headers = {
    'access-control-allow-origin': allowed ? origin : 'null',
    'access-control-allow-headers': 'content-type, apikey, authorization, x-client-info',
    'access-control-allow-methods': 'POST',
    'content-type': 'application/json',
    vary: 'origin',
  };
  const answer = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), { status, headers });

  if (request.method === 'OPTIONS') return new Response(null, { status: allowed ? 204 : 403, headers });
  if (request.method !== 'POST' || !allowed) return answer(403, { error: 'pedido recusado.' });

  const text = await request.text();
  if (text.length > MAX_BODY) return answer(413, { error: 'pedido grande demais.' });
  let body: { name?: unknown; password?: unknown } | null = null;
  try {
    body = JSON.parse(text);
  } catch {
    // Segue pro erro de formato logo abaixo.
  }
  const { name, password } = body ?? {};
  if (typeof name !== 'string' || typeof password !== 'string') return answer(400, { error: 'faltou nome ou senha.' });
  if (!NAME.test(name)) return answer(400, { error: 'o nome vai de 3 a 16 letras, números ou _.' });
  const problem = passwordProblem(password, name);
  if (problem) return answer(400, { error: problem });

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'sem-ip';
  const { error: limited } = await admin.rpc('count_signup', { ip_hash: await hash(ip) });
  if (limited) return answer(429, { error: 'muitas contas criadas daí. espera um pouco.' });

  // Parte do login de quem já tem conta: não muda com o nome do jogo.
  const email = `${name.toLowerCase()}@shitty-fps.invalid`;
  const { error: unexpected } = await admin.rpc('expect_signup', { user_email: email });
  if (unexpected) {
    console.error('expect_signup', unexpected.code, unexpected.message);
    return answer(500, { error: 'não deu pra criar a conta agora.' });
  }
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) {
    if (error?.code === 'email_exists') return answer(409, { error: 'esse nome já tem dono.' });
    console.error('createUser', error?.code, error?.message);
    return answer(500, { error: 'não deu pra criar a conta agora.' });
  }
  const { error: refused } = await admin.rpc('create_profile', { user_id: data.user.id, user_name: name });
  if (refused) {
    await admin.auth.admin.deleteUser(data.user.id);
    console.error('create_profile', refused.code);
    return answer(409, { error: 'esse nome já tem dono.' });
  }
  return answer(201, { ok: true });
});
