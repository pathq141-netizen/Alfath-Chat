import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { sendGroupMessage } from "./apiGroups";
import { upsertMessage } from "./utils";

export function useSendGroupMessage(groupId) {
  const queryClient = useQueryClient();
  const queryKey = ["groupMessages", groupId];

  const { mutate: sendNewMessage, isPending: isSending } = useMutation({
    mutationFn: ({ id, content }) => sendGroupMessage({ id, groupId, content }),

    // Tampilkan pesan langsung (optimistic), sama seperti chat 1-1
    onMutate: async (newMessage) => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, (old = []) =>
        upsertMessage(old, newMessage),
      );
    },

    // Ganti pesan sementara dengan pesan asli dari server
    onSuccess: (serverMessage) => {
      queryClient.setQueryData(queryKey, (old = []) =>
        upsertMessage(old, serverMessage),
      );
    },

    // Gagal kirim -> hapus pesan sementara
    onError: (error, newMessage) => {
      toast.error(error.message);
      queryClient.setQueryData(queryKey, (old = []) =>
        old.filter((m) => m.id !== newMessage.id),
      );
    },
  });

  return { isSending, sendNewMessage };
}
