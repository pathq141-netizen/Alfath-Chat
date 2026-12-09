import { USERNAME_REGEX } from "../../config";

/**
 * Mengubah teks seperti "@budi, ani  citra" menjadi daftar username.
 * - membuang "@" di depan, huruf kecil semua, tanpa duplikat
 * - `invalid` berisi kata yang bukan username valid
 */
export function parseUsernames(text) {
  const tokens = String(text ?? "")
    .split(/[\s,;]+/)
    .map((t) => t.replace(/^@+/, "").trim().toLowerCase())
    .filter(Boolean);

  const usernames = [];
  const invalid = [];

  for (const token of new Set(tokens)) {
    if (USERNAME_REGEX.test(token)) usernames.push(token);
    else invalid.push(token);
  }

  return { usernames, invalid };
}

function time(value) {
  return new Date(value).getTime();
}

/** Tambah pesan, atau ganti kalau id-nya sudah ada (optimistic -> pesan server). */
export function upsertMessage(list = [], message) {
  if (!message?.id) return list;

  const index = list.findIndex((m) => m.id === message.id);
  if (index === -1) return [...list, message];

  const copy = list.slice();
  copy[index] = message;
  return copy;
}

/** Gabungkan dua daftar pesan tanpa duplikat, urut dari yang paling lama. */
export function mergeMessages(a = [], b = []) {
  const byId = new Map();
  for (const m of a) byId.set(m.id, m);
  for (const m of b) byId.set(m.id, m);

  return [...byId.values()].sort(
    (x, y) => time(x.created_at) - time(y.created_at),
  );
}

/** Waktu pesan terakhir grup, dipakai untuk mengurutkan sidebar. */
export function groupActivityTime(group) {
  return time(group?.last_message?.created_at ?? group?.created_at ?? 0);
}
