import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "../authentication/useUser";
import {
  getGroupById,
  getGroupMembers,
  removeChannel,
  subscribeGroupMembers,
} from "./apiGroups";

// Data satu grup + daftar anggotanya.
// Aman dipanggil di banyak komponen (react-query berbagi cache-nya).
export function useGroupInfo(groupId) {
  const { user } = useUser();

  const groupQuery = useQuery({
    queryKey: ["group", groupId],
    queryFn: () => getGroupById(groupId),
    enabled: !!groupId,
    retry: false,
  });

  const membersQuery = useQuery({
    queryKey: ["groupMembers", groupId],
    queryFn: () => getGroupMembers(groupId),
    enabled: !!groupId,
  });

  const members = membersQuery.data;

  // user_id -> profil, dipakai untuk menampilkan nama pengirim di tiap pesan
  const profilesById = useMemo(() => {
    const map = {};
    (members ?? []).forEach((m) => {
      if (m.profile) map[m.user_id] = m.profile;
    });
    return map;
  }, [members]);

  const isAdmin = !!members?.some(
    (m) => m.user_id === user?.id && m.role === "admin",
  );

  return {
    group: groupQuery.data,
    isLoadingGroup: groupQuery.isPending,
    groupError: groupQuery.error,
    members,
    isLoadingMembers: membersQuery.isPending,
    profilesById,
    isAdmin,
  };
}

// Realtime: ada anggota baru -> muat ulang daftar anggota.
// Panggil di SATU tempat saja (GroupView).
export function useGroupMembersRealtime(groupId) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!groupId) return;

    const channel = subscribeGroupMembers({
      groupId,
      onChange: () =>
        queryClient.invalidateQueries({ queryKey: ["groupMembers", groupId] }),
    });

    return () => removeChannel(channel);
  }, [groupId, queryClient]);
}
