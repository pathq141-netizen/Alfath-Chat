import { useNavigate, useParams } from "react-router-dom";
import { useGroupInfo, useGroupMembersRealtime } from "./useGroupInfo";
import GroupTopBar from "./GroupTopBar";
import GroupMessages from "./GroupMessages";
import GroupMessageInputBar from "./GroupMessageInputBar";
import Loader from "../../components/Loader";
import ShortTextMessage from "../../components/ShortTextMessage";
import { useUi } from "../../contexts/UiContext";

const wrapperClass =
  "relative col-span-2 grid h-screen-safe w-full grid-cols-1 grid-rows-[auto_1fr_auto] overflow-hidden md:col-span-1";

function GroupView() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { openSidebar } = useUi();
  const { group, isLoadingGroup, groupError } = useGroupInfo(groupId);

  // Realtime anggota baru (hanya dipanggil di sini)
  useGroupMembersRealtime(groupId);

  if (isLoadingGroup)
    return (
      <div className="col-span-2 flex h-screen-safe items-center justify-center md:col-span-1">
        <Loader size="large" text="Loading" />
      </div>
    );

  if (groupError || !group)
    return (
      <div className="col-span-2 flex h-screen-safe flex-col items-center justify-center gap-4 p-4 text-center md:col-span-1">
        <ShortTextMessage>
          ⚠️ Grup tidak ditemukan, atau kamu bukan anggota grup ini.
        </ShortTextMessage>
        <button
          className="rounded-md bg-bgAccent px-4 py-2 font-bold text-textPrimary-dark dark:bg-bgAccent-dark"
          onClick={() => {
            navigate("/chat", { replace: true });
            openSidebar();
          }}
        >
          Kembali ke chat
        </button>
      </div>
    );

  return (
    <div className={wrapperClass}>
      <GroupTopBar group={group} />

      <GroupMessages key={`msgs-${groupId}`} groupId={groupId} />

      <GroupMessageInputBar key={`input-${groupId}`} groupId={groupId} />
    </div>
  );
}

export default GroupView;
