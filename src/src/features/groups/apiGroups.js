import supabase from "../../services/supabase";
import { GROUP_MESSAGES_PER_PAGE } from "./constants";

////////////////
// GROUPS
////////////////

export async function getMyGroups() {
  // RLS hanya mengembalikan grup yang kita ikuti
  const { data, error } = await supabase.from("groups").select("*");

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getGroupById(groupId) {
  if (!groupId) return null;

  const { data, error } = await supabase
    .from("groups")
    .select("*")
    .eq("id", groupId)
    .maybeSingle();

  if (error) {
    // 22P02 = id bukan UUID yang valid
    if (error.code === "22P02") return null;
    throw new Error(error.message);
  }

  // null = grup tidak ada, atau kita bukan anggotanya (RLS)
  return data;
}

export async function getGroupMembers(groupId) {
  if (!groupId) return [];

  const { data: rows, error } = await supabase
    .from("group_members")
    .select("user_id, role, joined_at")
    .eq("group_id", groupId);

  if (error) throw new Error(error.message);
  if (!rows?.length) return [];

  const { data: users, error: usersError } = await supabase
    .from("users")
    .select("*")
    .in(
      "id",
      rows.map((row) => row.user_id),
    );

  if (usersError) throw new Error(usersError.message);

  const profiles = new Map((users ?? []).map((u) => [u.id, u]));

  return rows
    .map((row) => ({ ...row, profile: profiles.get(row.user_id) ?? null }))
    .sort((a, b) => {
      // admin di atas, sisanya urut nama
      if (a.role !== b.role) return a.role === "admin" ? -1 : 1;
      const nameA = a.profile?.fullname || a.profile?.username || "";
      const nameB = b.profile?.fullname || b.profile?.username || "";
      return nameA.localeCompare(nameB);
    });
}

export async function findUsersByUsernames(usernames) {
  if (!usernames?.length) return [];

  const { data, error } = await supabase
    .from("users")
    .select("id, fullname, username, avatar_url")
    .in("username", usernames);

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function createGroup({ name, description, usernames }) {
  const { data, error } = await supabase.rpc("create_group", {
    p_name: name,
    p_description: description ?? "",
    p_usernames: usernames ?? [],
  });

  if (error) throw new Error(error.message);
  return data; // { group_id, added, not_found }
}

export async function addGroupMembers({ groupId, usernames }) {
  const { data, error } = await supabase.rpc("add_group_members", {
    p_group_id: groupId,
    p_usernames: usernames,
  });

  if (error) throw new Error(error.message);
  return data; // { added, already_members, not_found }
}

////////////////
// MESSAGES
////////////////

export async function getGroupMessages({ groupId, before }) {
  if (!groupId) return [];

  let query = supabase
    .from("group_messages")
    .select("*")
    .eq("group_id", groupId)
    .order("created_at", { ascending: false })
    .limit(GROUP_MESSAGES_PER_PAGE);

  if (before) query = query.lt("created_at", new Date(before).toISOString());

  const { data, error } = await query;

  if (error) throw new Error(error.message);
  return (data ?? []).reverse();
}

export async function sendGroupMessage({ id, groupId, content }) {
  const { data, error } = await supabase
    .from("group_messages")
    .insert([{ id, group_id: groupId, content }])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

////////////////
// REALTIME
////////////////

export function removeChannel(channel) {
  if (channel) supabase.removeChannel(channel);
}

// Pesan baru di satu grup
export function subscribeGroupMessages({ groupId, onInsert }) {
  return supabase
    .channel(`group-messages:${groupId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "group_messages",
        filter: `group_id=eq.${groupId}`,
      },
      (payload) => onInsert(payload.new),
    )
    .subscribe();
}

// Anggota baru di satu grup
export function subscribeGroupMembers({ groupId, onChange }) {
  return supabase
    .channel(`group-members:${groupId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "group_members",
        filter: `group_id=eq.${groupId}`,
      },
      () => onChange(),
    )
    .subscribe();
}

// Daftar grup di sidebar: kita ditambahkan ke grup baru, atau preview pesan terakhir berubah
export function subscribeMyGroups({ myUserId, onJoined, onGroupUpdated }) {
  return supabase
    .channel(`my-groups:${myUserId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "group_members",
        filter: `user_id=eq.${myUserId}`,
      },
      () => onJoined(),
    )
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "groups" },
      (payload) => onGroupUpdated(payload.new),
    )
    .subscribe();
}
