import { useState } from "react";
import { HiOutlineUserCircle, HiOutlineUserGroup } from "react-icons/hi2";
import toast from "react-hot-toast";
import { useUi } from "../../contexts/UiContext";
import { useUser } from "../authentication/useUser";
import ToggleableContent from "../../components/ToggleableContent";
import IconButton from "../../components/IconButton";
import Loader from "../../components/Loader";
import { useGroupInfo } from "./useGroupInfo";
import { useAddGroupMembers } from "./useGroupMutations";
import { parseUsernames } from "./utils";

function GroupInfoSidebar({ group }) {
  const { closeFriendSidebar, isFriendsSidebarOpen } = useUi();
  const { user } = useUser();
  const { members, isLoadingMembers, isAdmin } = useGroupInfo(group.id);
  const { addMembers, isAdding } = useAddGroupMembers(group.id);
  const [usernameInput, setUsernameInput] = useState("");

  function handleCloseBar() {
    isFriendsSidebarOpen && closeFriendSidebar();
  }

  function handleAddMembers(e) {
    e.preventDefault();

    const { usernames, invalid } = parseUsernames(usernameInput);

    if (invalid.length) {
      toast.error(`Username tidak valid: ${invalid.join(", ")}`);
      return;
    }

    if (!usernames.length || isAdding) return;

    addMembers(
      { usernames },
      {
        onSuccess: () => setUsernameInput(""),
      },
    );
  }

  return (
    <ToggleableContent isOpen={isFriendsSidebarOpen} toggle={handleCloseBar}>
      <div
        className={`${
          isFriendsSidebarOpen
            ? "visible right-0 opacity-100"
            : "invisible -right-full opacity-0"
        } absolute top-0 z-30 grid h-screen-safe w-4/5 grid-rows-[auto_1fr] overflow-hidden bg-bgPrimary opacity-0 shadow-[-10px_0px_15px_-3px_rgba(0,0,0,0.1),-10px_0px_6px_-2px_rgba(0,0,0,0.05)] transition-all duration-500 ease-[cubic-bezier(.15,.72,.08,.99)] dark:bg-bgPrimary-dark sm:w-[21rem]`}
      >
        <div className="flex h-16 items-center justify-start gap-4 bg-LightShade/10 p-2">
          <IconButton onClick={handleCloseBar}>
            <IconButton.Close />
          </IconButton>
          <p className="select-none font-bold tracking-wider">Info grup</p>
        </div>

        <div className="h-full overflow-y-auto p-6">
          <div className="mx-auto mt-2 flex h-32 w-32 items-center justify-center rounded-full border-2 border-bgAccent bg-LightShade/10 dark:border-bgAccent-dark">
            <HiOutlineUserGroup className="h-16 w-16 opacity-50" />
          </div>

          <div className="mt-6">
            <p className="select-none text-sm font-bold tracking-wider text-textAccent opacity-80 dark:text-textAccent-dark">
              Nama grup
            </p>
            <p className="break-words text-base">{group.name}</p>
          </div>

          {group.description && (
            <div className="mt-4">
              <p className="select-none text-sm font-bold tracking-wider text-textAccent opacity-80 dark:text-textAccent-dark">
                Deskripsi
              </p>
              <p className="whitespace-pre-wrap break-words text-base">
                {group.description}
              </p>
            </div>
          )}

          {/* Tambah anggota lewat username (khusus admin) */}
          {isAdmin && (
            <form onSubmit={handleAddMembers} className="mt-6">
              <label
                htmlFor="addMembers"
                className="select-none text-sm font-bold tracking-wider text-textAccent opacity-80 dark:text-textAccent-dark"
              >
                Tambah anggota
              </label>

              <div className="mt-1 flex gap-2">
                <input
                  id="addMembers"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  type="text"
                  autoComplete="off"
                  placeholder="username, username"
                  disabled={isAdding}
                  className="min-w-0 flex-1 rounded-lg border-2 border-LightShade/50 bg-transparent px-3 py-2 focus:border-textAccentDim focus:outline-none focus:ring-0 dark:border-LightShade dark:focus:border-textAccentDim-dark"
                />

                <button
                  type="submit"
                  disabled={isAdding || !usernameInput.trim()}
                  className="flex min-w-[4.5rem] items-center justify-center rounded-lg bg-bgAccent px-3 font-bold text-textPrimary-dark disabled:pointer-events-none disabled:opacity-50 dark:bg-bgAccent-dark"
                >
                  {isAdding ? <Loader size="small" /> : "Tambah"}
                </button>
              </div>

              <p className="mt-1 text-xs opacity-60">
                Pisahkan dengan koma atau spasi untuk banyak username.
              </p>
            </form>
          )}

          <div className="mt-6">
            <p className="select-none text-sm font-bold tracking-wider text-textAccent opacity-80 dark:text-textAccent-dark">
              Anggota{members ? ` (${members.length})` : ""}
            </p>

            {isLoadingMembers && (
              <div className="mt-3">
                <Loader size="medium" />
              </div>
            )}

            <ul className="mt-2 flex flex-col gap-1">
              {members?.map((member) => {
                const profile = member.profile;
                const isMe = member.user_id === user?.id;

                return (
                  <li
                    key={member.user_id}
                    className="flex items-center gap-3 rounded-lg p-2 hover:bg-LightShade/10"
                  >
                    <span className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-full">
                      {profile?.avatar_url ? (
                        <img
                          src={profile.avatar_url}
                          alt={profile.fullname}
                          className="pointer-events-none h-full w-full object-cover"
                        />
                      ) : (
                        <HiOutlineUserCircle
                          size={40}
                          opacity={0.5}
                          strokeWidth="1"
                        />
                      )}
                    </span>

                    <span className="flex min-w-0 flex-col">
                      <span className="truncate">
                        {profile?.fullname || "Pengguna"}
                        {isMe && " (kamu)"}
                      </span>
                      <span className="truncate text-sm opacity-70">
                        @{profile?.username}
                      </span>
                    </span>

                    {member.role === "admin" && (
                      <span className="ml-auto flex-shrink-0 rounded-md border border-bgAccent px-2 py-0.5 text-xs text-textAccent dark:border-bgAccent-dark dark:text-textAccent-dark">
                        Admin
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </ToggleableContent>
  );
}

export default GroupInfoSidebar;
