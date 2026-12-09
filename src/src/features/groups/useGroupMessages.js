import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  getGroupMessages,
  removeChannel,
  subscribeGroupMessages,
} from "./apiGroups";
import { GROUP_MESSAGES_PER_PAGE } from "./constants";
import { mergeMessages, upsertMessage } from "./utils";

// Pesan satu grup: muat awal + realtime + "muat pesan sebelumnya".
// Panggil di SATU tempat saja (GroupMessages).
export function useGroupMessages(groupId) {
  const queryClient = useQueryClient();
  const queryKey = ["groupMessages", groupId];

  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const {
    data: messages,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["groupMessages", groupId],
    queryFn: async () => {
      const latest = await getGroupMessages({ groupId });
      const existing = queryClient.getQueryData(["groupMessages", groupId]);

      // Pertama kali dimuat: tahu apakah masih ada pesan yang lebih lama
      if (!existing?.length) setHasMore(latest.length >= GROUP_MESSAGES_PER_PAGE);

      // Refetch (mis. setelah balik ke tab): gabungkan, jangan buang
      // pesan lama yang sudah dimuat
      return mergeMessages(existing, latest);
    },
    enabled: !!groupId,
  });

  // Realtime: pesan baru dari anggota lain (dan konfirmasi pesan kita sendiri)
  useEffect(() => {
    if (!groupId) return;

    const channel = subscribeGroupMessages({
      groupId,
      onInsert: (message) =>
        queryClient.setQueryData(["groupMessages", groupId], (old = []) =>
          upsertMessage(old, message),
        ),
    });

    return () => removeChannel(channel);
  }, [groupId, queryClient]);

  async function loadOlder() {
    const oldest = messages?.[0];
    if (!oldest || isLoadingMore) return;

    setIsLoadingMore(true);
    try {
      const older = await getGroupMessages({
        groupId,
        before: oldest.created_at,
      });
      setHasMore(older.length >= GROUP_MESSAGES_PER_PAGE);
      queryClient.setQueryData(queryKey, (old = []) =>
        mergeMessages(old, older),
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIsLoadingMore(false);
    }
  }

  return { messages, isLoading, error, hasMore, isLoadingMore, loadOlder };
}
