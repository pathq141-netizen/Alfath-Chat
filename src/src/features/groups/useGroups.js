import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "../authentication/useUser";
import { getMyGroups, removeChannel, subscribeMyGroups } from "./apiGroups";

// Daftar grup untuk sidebar + update realtime.
// Panggil hook ini di SATU tempat saja (UserList) supaya channel realtime tidak ganda.
export function useGroups() {
  const queryClient = useQueryClient();
  const { user } = useUser();
  const myUserId = user?.id;

  const { data, isPending, error } = useQuery({
    queryKey: ["groups", myUserId],
    queryFn: getMyGroups,
    enabled: !!myUserId,
    retry: false,
  });

  useEffect(() => {
    if (!myUserId) return;

    const channel = subscribeMyGroups({
      myUserId,

      // Kita baru ditambahkan ke sebuah grup -> ambil ulang daftarnya
      onJoined: () =>
        queryClient.invalidateQueries({ queryKey: ["groups", myUserId] }),

      // Pesan terakhir grup berubah -> perbarui preview di sidebar
      onGroupUpdated: (updated) => {
        let found = false;

        queryClient.setQueryData(["groups", myUserId], (prev) => {
          if (!prev) return prev;
          return prev.map((group) => {
            if (group.id !== updated.id) return group;
            found = true;
            return { ...group, ...updated };
          });
        });

        // Grup yang belum ada di cache -> ambil ulang
        if (!found)
          queryClient.invalidateQueries({ queryKey: ["groups", myUserId] });
      },
    });

    return () => removeChannel(channel);
  }, [myUserId, queryClient]);

  return { groups: data, isPending, error };
}
