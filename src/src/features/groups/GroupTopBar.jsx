import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { HiOutlineUserGroup } from "react-icons/hi2";
import { useUi } from "../../contexts/UiContext";
import { useEnterKeyPress } from "../../utils/useEnterKeyPress";
import { APP_NAME } from "../../config";
import IconButton from "../../components/IconButton";
import GroupInfoSidebar from "./GroupInfoSidebar";
import { useGroupInfo } from "./useGroupInfo";

function GroupTopBar({ group }) {
  const navigate = useNavigate();
  const { openFriendSidebar, openSidebar } = useUi();
  const { members } = useGroupInfo(group.id);

  const memberCount = members?.length;

  useEffect(() => {
    document.title = group?.name || APP_NAME;
  }, [group?.name]);

  function handleGoBack() {
    if (window.matchMedia("(max-width: 640px)").matches) {
      navigate("/chat", { replace: true });
      document.title = APP_NAME;
    } else {
      openSidebar();
    }
  }

  const handleKeyDown = useEnterKeyPress(openFriendSidebar);

  return (
    <>
      <div className="z-10 flex min-h-20 select-none items-center gap-2 rounded-b-xl border-b border-l border-r border-transparent bg-bgPrimary p-2 shadow-lg dark:border-LightShade/20 dark:bg-bgPrimary-dark">
        <IconButton addClass="md:hidden" onClick={handleGoBack}>
          <IconButton.Back />
        </IconButton>

        <div
          className="mr-auto grid cursor-pointer grid-cols-[2.5rem_1fr] gap-4 truncate rounded-lg border border-LightShade/20 bg-LightShade/5 p-2 hover:bg-LightShade/20"
          onClick={openFriendSidebar}
          onKeyDown={handleKeyDown}
          role="button"
          tabIndex={0}
        >
          <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-LightShade/20">
            <HiOutlineUserGroup size={28} opacity={0.7} />
          </div>

          <div className="truncate text-left">
            <p className="truncate">{group.name}</p>
            <p className="truncate text-sm opacity-70">
              {memberCount ? `${memberCount} anggota` : "Grup"}
            </p>
          </div>
        </div>
      </div>

      {/* Panel kanan (info grup, anggota, tambah anggota) */}
      <GroupInfoSidebar group={group} />
    </>
  );
}

export default GroupTopBar;
