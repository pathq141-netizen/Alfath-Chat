import { useEffect, useRef } from "react";
import { useGroupMessages } from "./useGroupMessages";
import { useGroupInfo } from "./useGroupInfo";
import MessageItem from "../messageArea/MessageItem";
import Loader from "../../components/Loader";
import ShortTextMessage from "../../components/ShortTextMessage";

function GroupMessages({ groupId }) {
  const { messages, isLoading, error, hasMore, isLoadingMore, loadOlder } =
    useGroupMessages(groupId);
  const { profilesById } = useGroupInfo(groupId);

  const bottomRef = useRef(null);
  const isFirstScroll = useRef(true);

  // Scroll ke pesan paling bawah saat ada pesan baru (bukan saat memuat pesan lama)
  const lastId = messages?.[messages.length - 1]?.id;

  useEffect(() => {
    if (!lastId) return;

    bottomRef.current?.scrollIntoView({
      behavior: isFirstScroll.current ? "instant" : "smooth",
    });
    isFirstScroll.current = false;
  }, [lastId]);

  if (error) return <ShortTextMessage>⚠️ {error.message}</ShortTextMessage>;

  if (isLoading)
    return (
      <ShortTextMessage opacity={100}>
        <Loader size="medium" text="Loading messages" />
      </ShortTextMessage>
    );

  return (
    <div className="grid grid-cols-1 items-end overflow-y-auto">
      <div tabIndex={-1} className="mx-auto flex w-full max-w-3xl flex-col px-4">
        {hasMore && (
          <button
            type="button"
            onClick={loadOlder}
            disabled={isLoadingMore}
            className="mx-auto my-3 rounded-full border border-LightShade/30 px-4 py-1 text-sm opacity-80 hover:bg-LightShade/10 disabled:opacity-50"
          >
            {isLoadingMore ? <Loader size="small" /> : "Muat pesan sebelumnya"}
          </button>
        )}

        {!messages?.length && (
          <ShortTextMessage>Belum ada pesan. Sapa anggota grup!</ShortTextMessage>
        )}

        {messages?.map((message) => {
          const profile = profilesById[message.sender_id];

          return (
            <MessageItem
              key={message.id}
              message={message}
              senderName={profile?.fullname || profile?.username || "Anggota"}
            />
          );
        })}

        <span ref={bottomRef}></span>
      </div>
    </div>
  );
}

export default GroupMessages;
