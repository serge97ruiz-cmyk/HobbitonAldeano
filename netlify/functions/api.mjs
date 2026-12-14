// Servidor de la web: guarda las respuestas en Netlify Blobs (incluido en
// Netlify, no hay que configurar nada). La web llama a /api/rpc/<función>.
import { getStore } from "@netlify/blobs";
import { randomUUID, scryptSync, timingSafeEqual } from "node:crypto";

// Clave del anfitrión, guardada cifrada (scrypt). Para cambiarla sin tocar
// código: en Netlify, Site configuration → Environment variables, crea
// HOST_PASSWORD con la clave nueva y vuelve a desplegar.
const HOST_SALT = "795287dd49a2d150ca431a25248be7fe";
const HOST_HASH = "b7f1513fe793863d23eab36fdfc8e1cf1244fd0d61d9b0a8d3e0d1fb99c866c1";
const MAX_RSVPS = 400;

export const config = { path: "/api/rpc/:fn" };

const ok = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const fail = (message, status = 400) => ok({ message }, status);

const str = (v, max) => {
  const s = String(v ?? "").trim().slice(0, max);
  return s || null;
};
function clean(a) {
  const attending = ["si", "no", "quizas"].includes(a.p_attending) ? a.p_attending : null;
  const name = str(a.p_name, 80);
  if (!name || !attending) return null;
  return {
    name,
    attending,
    people: attending === "no" ? 0 : Math.min(12, Math.max(1, Math.round(Number(a.p_people)) || 1)),
    allergies: str(a.p_allergies, 300),
    costume: str(a.p_character, 80),
    message: str(a.p_message, 1000),
  };
}
const isId = (v) => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

function checkPassword(p) {
  const given = String(p ?? "");
  if (process.env.HOST_PASSWORD) {
    const a = Buffer.from(given), b = Buffer.from(process.env.HOST_PASSWORD);
    return a.length === b.length && timingSafeEqual(a, b);
  }
  return timingSafeEqual(scryptSync(given, HOST_SALT, 32), Buffer.from(HOST_HASH, "hex"));
}

async function all(store) {
  const { blobs } = await store.list();
  const rows = await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })));
  return rows.filter(Boolean).sort((x, y) => x.created_at.localeCompare(y.created_at));
}
async function own(store, a) {
  if (!isId(a.p_id) || !isId(a.p_token)) return null;
  const row = await store.get(a.p_id, { type: "json" });
  return row && row.edit_token === a.p_token ? row : null;
}
const pub = ({ edit_token, ...r }) => r;

export default async (req, context) => {
  if (req.method !== "POST") return fail("Método no permitido", 405);
  let a = {};
  try { a = (await req.json()) || {}; } catch { return fail("Petición no válida"); }
  const store = getStore({ name: "rsvps", consistency: "strong" });
  const fn = context.params.fn;

  switch (fn) {
    case "rsvp_submit": {
      const data = clean(a);
      if (!data) return fail("datos_incompletos");
      const { blobs } = await store.list();
      if (blobs.length >= MAX_RSVPS) return fail("libro_lleno");
      const now = new Date().toISOString();
      const row = { id: randomUUID(), edit_token: randomUUID(), ...data, created_at: now, updated_at: now };
      await store.setJSON(row.id, row);
      return ok([{ rsvp_id: row.id, token: row.edit_token }]);
    }
    case "rsvp_get": {
      const row = await own(store, a);
      return ok(row ? [pub(row)] : []);
    }
    case "rsvp_update": {
      const row = await own(store, a);
      const data = clean(a);
      if (!row || !data) return ok(false);
      await store.setJSON(row.id, { ...row, ...data, updated_at: new Date().toISOString() });
      return ok(true);
    }
    case "rsvp_cancel": {
      const row = await own(store, a);
      if (!row) return ok(false);
      await store.delete(row.id);
      return ok(true);
    }
    case "company_list": {
      const rows = await all(store);
      return ok(rows.filter((r) => r.attending === "si").map(({ name, people, costume }) => ({ name, people, costume })));
    }
    case "host_list": {
      if (!checkPassword(a.p_password)) {
        await new Promise((r) => setTimeout(r, 1000)); // frena a quien intente adivinar
        return fail("clave_incorrecta", 401);
      }
      return ok((await all(store)).map(pub));
    }
    default:
      return fail("Función desconocida", 404);
  }
};
