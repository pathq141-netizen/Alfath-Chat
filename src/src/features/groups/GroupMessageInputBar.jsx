import { useRef, useState } from "react";
import { RiSendPlaneFill, RiImageAddLine } from "react-icons/ri";
import { v4 as uuid } from "uuid";
import { useUser } from "../authentication/useUser";
import { uploadChatImage } from "../messageArea/apiMessage";
import { useSendGroupMessage } from "./useSendGroupMessage";
import { GROUP_IMAGE_FOLDER_PREFIX } from "./constants";
import Loader from "../../components/Loader";

// Sama dengan CHAT_IMAGE_PREFIX di MessageInputBar / MessageItem
const CHAT_IMAGE_PREFIX = "__ALFATHCHAT_IMAGE__:";

function GroupMessageInputBar({ groupId }) {
  const [newMessage, setNewMessage] = useState("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const { isSending, sendNewMessage } = useSendGroupMessage(groupId);
  const { user } = useUser();
  const myUserId = user?.id;

  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  function handleSendNewMessage(e) {
    e.preventDefault();

    inputRef.current?.focus();

    if (!newMessage.trim() || isSending || isUploadingImage) return;

    const messageToSend = newMessage;
    setNewMessage("");

    sendNewMessage(
      {
        id: uuid(),
        group_id: groupId,
        content: messageToSend,
        sender_id: myUserId,
        created_at: new Date(),
        optimistic: true,
      },
      {
        // pesan gagal terkirim -> kembalikan teksnya ke kolom input
        onError: () => setNewMessage(messageToSend),
      },
    );
  }

  async function handleImageSelected(e) {
    const file = e.target.files?.[0];

    // Supaya foto yang sama bisa dipilih lagi nanti
    e.target.value = "";

    if (!file) return;

    if (!myUserId) {
      alert("Kamu harus login dulu untuk mengirim foto.");
      return;
    }

    if (isUploadingImage || isSending) return;

    setIsUploadingImage(true);

    try {
      const imageUrl = await uploadChatImage({
        file,
        userId: myUserId,
        conversationId: `${GROUP_IMAGE_FOLDER_PREFIX}${groupId}`,
      });

      sendNewMessage(
        {
          id: uuid(),
          group_id: groupId,
          content: `${CHAT_IMAGE_PREFIX}${imageUrl}`,
          sender_id: myUserId,
          created_at: new Date(),
          optimistic: true,
        },
        {
          onError: () =>
            alert(
              "Foto berhasil diunggah, tetapi pesan gagal dikirim. Coba lagi.",
            ),
        },
      );
    } catch (error) {
      alert(error.message || "Gagal mengunggah foto.");
    } finally {
      setIsUploadingImage(false);
    }
  }

  const isBusy = isSending || isUploadingImage;

  return (
    <div className="px-4 py-2">
      <form
        onSubmit={handleSendNewMessage}
        className="mx-auto grid max-w-3xl grid-cols-[auto_1fr_auto] items-center overflow-hidden rounded-full border border-transparent bg-bgPrimary shadow-lg dark:border-LightShade/20 dark:bg-LightShade/20"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={handleImageSelected}
          disabled={isBusy}
        />

        <button
          type="button"
          aria-label="Pilih foto"
          title="Kirim foto"
          className="m-1 flex h-10 w-10 items-center justify-center rounded-full text-2xl text-bgAccent hover:bg-bgAccent/10 active:scale-95 disabled:opacity-50"
          disabled={isBusy}
          onClick={() => fileInputRef.current?.click()}
        >
          {isUploadingImage ? <Loader size="small" /> : <RiImageAddLine />}
        </button>

        <label htmlFor="inputGroupMessage" className="sr-only">
          Pesan
        </label>

        <input
          disabled={isUploadingImage}
          className="h-12 w-full min-w-0 bg-transparent pl-2 pr-2 outline-none"
          ref={inputRef}
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          type="text"
          placeholder="Message"
          id="inputGroupMessage"
          autoComplete="off"
        />

        <button
          className="m-1 flex h-10 w-10 items-center justify-center rounded-full bg-bgAccent text-2xl text-textPrimary-dark hover:bg-bgAccentDim active:scale-95 disabled:opacity-70 dark:bg-bgAccent-dark dark:hover:bg-bgAccentDim-dark"
          disabled={isBusy || !newMessage.trim()}
          type="submit"
          aria-label="Kirim pesan"
        >
          {isSending ? <Loader size="small" /> : <RiSendPlaneFill />}
        </button>
      </form>
    </div>
  );
}

export default GroupMessageInputBar;
