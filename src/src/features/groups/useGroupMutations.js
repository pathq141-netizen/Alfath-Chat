import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useUser } from "../authentication/useUser";
import { addGroupMembers, createGroup } from "./apiGroups";

export function useCreateGroup() {
  const queryClient = useQueryClient();
  const { user } = useUser();

  const { mutate, isPending } = useMutation({
    mutationFn: createGroup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["groups", user?.id] });
    },
    onError: (error) => toast.error(error.message),
  });

  return { createGroup: mutate, isCreating: isPending };
}

export function useAddGroupMembers(groupId) {
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: ({ usernames }) => addGroupMembers({ groupId, usernames }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["groupMembers", groupId] });

      if (result?.added?.length)
        toast.success(`Ditambahkan: ${result.added.map((u) => `@${u}`).join(", ")}`);

      if (result?.already_members?.length)
        toast(
          `Sudah jadi anggota: ${result.already_members.map((u) => `@${u}`).join(", ")}`,
        );

      if (result?.not_found?.length)
        toast.error(
          `Username tidak ditemukan: ${result.not_found.map((u) => `@${u}`).join(", ")}`,
        );
    },
    onError: (error) => toast.error(error.message),
  });

  return { addMembers: mutate, isAdding: isPending };
}
