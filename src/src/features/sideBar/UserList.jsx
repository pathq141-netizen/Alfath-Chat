import { useMemo } from "react";
import ShortTextMessage from "../../components/ShortTextMessage";
import { useConversations } from "./useConversations";
import { useUi } from "../../contexts/UiContext";
import Loader from "../../components/Loader";
import UserItem from "../../components/UserItem";
import { useGroups } from "../groups/useGroups";
import { groupActivityTime } from "../groups/utils";

const CHAT_IMAGE_PREFIX = "__ALFATHCHAT_IMAGE__:";

function toTime(value) {
  return new Date(value ?? 0).getTime();
}

function UserList() {
  const { conversations, isPending, error } = useConversations();

  // Error grup sengaja diabaikan: kalau tabel grup belum dibuat / gagal dimuat,
  // daftar chat 1-1 tetap tampil seperti biasa.
  const { groups } = useGroups();

  const { closeSidebar } = useUi();

  // Chat 1-1 dan grup digabung, diurutkan dari aktivitas terbaru
  const items = useMemo(() => {
    const chatItems = (conversations ?? []).map((conv) => ({
      type: "chat",
      conv,
      time: toTime(conv?.last_message?.created_at ?? conv?.created_at),
    }));

    const groupItems = (groups ?? []).map((group) => ({
      type: "group",
      group,
      time: groupActivityTime(group),
    }));

    return [...chatItems, ...groupItems].sort((a, b) => b.time - a.time);
  }, [conversations, groups]);

  if (isPending)
    return (
      <ShortTextMessage opacity={100}>
        <Loader size="medium" text="Loading chats" />
      </ShortTextMessage>
    );

  if (error) return <ShortTextMessage>⚠️ {error.message}</ShortTextMessage>;

  if (!items.length)
    return (
      <ShortTextMessage>
        No chats yet. Start a new conversation!
      </ShortTextMessage>
    );

  return items.map((item) => {
    if (item.type === "group") {
      const { group } = item;
      const content = group.last_message?.content ?? "";
      const preview = content.startsWith(CHAT_IMAGE_PREFIX)
        ? "📷 Foto"
        : content;

      return (
        <UserItem
          key={`group-${group.id}`}
          id={group.id}
          to={`/chat/group/${group.id}`}
          isGroup
          name={group.name}
          subtext={preview || "Grup baru"}
          handler={closeSidebar}
        />
      );
    }

    const { conv } = item;
    const id = conv?.friendInfo?.id;

    if (!id) return null;

    const avatar_url = conv?.friendInfo?.avatar_url;
    const fullname = conv?.friendInfo?.fullname;
    const lastMessage = conv?.last_message?.content;

    return (
      <UserItem
        key={id}
        id={id}
        avatar={avatar_url}
        name={fullname}
        subtext={lastMessage}
        handler={closeSidebar}
      />
    );
  });
}

export default UserList;
