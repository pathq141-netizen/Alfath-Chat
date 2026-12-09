import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { RiCloseLine } from "react-icons/ri";
import { HiOutlineUserCircle } from "react-icons/hi2";
import { useUi } from "../../contexts/UiContext";
import { useUser } from "../authentication/useUser";
import IconButton from "../../components/IconButton";
import FormContainer from "../../components/FormContainer";
import Heading from "../../components/Heading";
import InputBox from "../../components/InputBox";
import SubmitBtn from "../../components/SubmitBtn";
import Loader from "../../components/Loader";
import { findUsersByUsernames } from "./apiGroups";
import { useCreateGroup } from "./useGroupMutations";
import { parseUsernames } from "./utils";
import {
  MAX_GROUP_DESCRIPTION_LENGTH,
  MAX_GROUP_NAME_LENGTH,
} from "./constants";

function CreateGroupView() {
  const navigate = useNavigate();
  const { openSidebar } = useUi();
  const { user } = useUser();
  const myUsername = user?.user_metadata?.username;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [usernameInput, setUsernameInput] = useState("");
  const [members, setMembers] = useState([]); // [{ id, username, fullname, avatar_url }]
  const [isChecking, setIsChecking] = useState(false);

  const { createGroup, isCreating } = useCreateGroup();

  function handleGoBack() {
    navigate("/chat", { replace: true });
    openSidebar();
  }

  // Cek username ke database lalu masukkan ke daftar anggota
  async function handleAddMember() {
    const { usernames, invalid } = parseUsernames(usernameInput);

    if (invalid.length) {
      toast.error(`Username tidak valid: ${invalid.join(", ")}`);
      return;
    }

    // Abaikan diri sendiri (pembuat otomatis jadi admin) dan yang sudah ditambahkan
    const toCheck = usernames.filter(
      (u) => u !== myUsername && !members.some((m) => m.username === u),
    );

    if (!toCheck.length) {
      setUsernameInput("");
      return;
    }

    setIsChecking(true);
    try {
      const found = await findUsersByUsernames(toCheck);
      const foundNames = found.map((f) => f.username);
      const notFound = toCheck.filter((u) => !foundNames.includes(u));

      if (found.length) setMembers((prev) => [...prev, ...found]);

      if (notFound.length)
        toast.error(
          `Username tidak ditemukan: ${notFound.map((u) => `@${u}`).join(", ")}`,
        );

      // Yang tidak ketemu tetap di kolom input supaya bisa dibetulkan
      setUsernameInput(notFound.join(", "));
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsChecking(false);
    }
  }

  function handleRemoveMember(id) {
    setMembers((prev) => prev.filter((m) => m.id !== id));
  }

  function handleUsernameKeyDown(e) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault(); // jangan submit form
      handleAddMember();
    }
  }

  function handleSubmit(e) {
    e.preventDefault();

    const cleanName = name.trim();
    if (!cleanName || isCreating || isChecking) return;

    createGroup(
      {
        name: cleanName,
        description: description.trim(),
        usernames: members.map((m) => m.username),
      },
      {
        onSuccess: (result) => {
          if (result?.not_found?.length)
            toast.error(
              `Username tidak ditemukan: ${result.not_found.map((u) => `@${u}`).join(", ")}`,
            );

          toast.success("Grup berhasil dibuat!");
          navigate(`/chat/group/${result.group_id}`, { replace: true });
        },
      },
    );
  }

  return (
    <div className="relative col-span-2 grid h-screen-safe w-full grid-cols-1 grid-rows-[auto_1fr] overflow-hidden md:col-span-1">
      <div className="z-10 flex min-h-20 select-none items-center gap-2 rounded-b-xl border-b border-l border-r border-transparent bg-bgPrimary p-2 shadow-lg dark:border-LightShade/20 dark:bg-bgPrimary-dark">
        <IconButton addClass="md:hidden" onClick={handleGoBack}>
          <IconButton.Back />
        </IconButton>

        <p className="text-lg font-bold">Grup baru</p>
      </div>

      <div className="overflow-y-auto">
        <FormContainer onSubmit={handleSubmit}>
          <Heading>Buat grup</Heading>

          <InputBox
            value={name}
            onChange={(value) => setName(value.slice(0, MAX_GROUP_NAME_LENGTH))}
            htmlFor="groupName"
            placeholder="Nama grup"
            type="text"
            disabled={isCreating}
          />

          <div className="mb-6 w-full">
            <label
              htmlFor="groupDescription"
              className="mb-1 ml-1 block text-sm opacity-70"
            >
              Deskripsi (opsional)
            </label>
            <textarea
              id="groupDescription"
              value={description}
              onChange={(e) =>
                setDescription(
                  e.target.value.slice(0, MAX_GROUP_DESCRIPTION_LENGTH),
                )
              }
              rows={3}
              disabled={isCreating}
              className="block w-full resize-none rounded-lg border-2 border-LightShade/50 bg-transparent px-4 py-2 focus:border-textAccentDim focus:outline-none focus:ring-0 dark:border-LightShade dark:focus:border-textAccentDim-dark"
            />
            <p className="mr-1 mt-1 text-right text-xs opacity-60">
              {description.length}/{MAX_GROUP_DESCRIPTION_LENGTH}
            </p>
          </div>

          <div className="mb-6 w-full">
            <label
              htmlFor="groupMembers"
              className="mb-1 ml-1 block text-sm opacity-70"
            >
              Tambah anggota lewat username
            </label>

            <div className="flex gap-2">
              <input
                id="groupMembers"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                onKeyDown={handleUsernameKeyDown}
                type="text"
                autoComplete="off"
                placeholder="contoh: budi, ani"
                disabled={isCreating}
                className="min-w-0 flex-1 rounded-lg border-2 border-LightShade/50 bg-transparent px-3 py-2 focus:border-textAccentDim focus:outline-none focus:ring-0 dark:border-LightShade dark:focus:border-textAccentDim-dark"
              />

              <button
                type="button"
                onClick={handleAddMember}
                disabled={isChecking || isCreating || !usernameInput.trim()}
                className="flex min-w-[4.5rem] items-center justify-center rounded-lg bg-bgAccent px-3 font-bold text-textPrimary-dark disabled:pointer-events-none disabled:opacity-50 dark:bg-bgAccent-dark"
              >
                {isChecking ? <Loader size="small" /> : "Tambah"}
              </button>
            </div>

            {members.length > 0 && (
              <ul className="mt-3 flex flex-col gap-1">
                {members.map((member) => (
                  <li
                    key={member.id}
                    className="flex items-center gap-3 rounded-lg border border-LightShade/20 p-2"
                  >
                    <span className="h-9 w-9 flex-shrink-0 overflow-hidden rounded-full">
                      {member.avatar_url ? (
                        <img
                          src={member.avatar_url}
                          alt={member.fullname}
                          className="pointer-events-none h-full w-full object-cover"
                        />
                      ) : (
                        <HiOutlineUserCircle
                          size={36}
                          opacity={0.5}
                          strokeWidth="1"
                        />
                      )}
                    </span>

                    <span className="flex min-w-0 flex-col">
                      <span className="truncate">{member.fullname}</span>
                      <span className="truncate text-sm opacity-70">
                        @{member.username}
                      </span>
                    </span>

                    <button
                      type="button"
                      aria-label={`Hapus @${member.username}`}
                      onClick={() => handleRemoveMember(member.id)}
                      disabled={isCreating}
                      className="ml-auto flex-shrink-0 rounded-full p-1 text-xl hover:bg-LightShade/20"
                    >
                      <RiCloseLine />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <p className="mt-2 text-xs opacity-60">
              Kamu otomatis jadi admin grup. Anggota lain juga bisa ditambah
              nanti dari info grup.
            </p>
          </div>

          <SubmitBtn disabled={!name.trim() || isCreating || isChecking}>
            {isCreating ? <Loader size="small" /> : "Buat grup"}
          </SubmitBtn>

          <button
            type="button"
            onClick={handleGoBack}
            className="mx-auto text-sm opacity-70 hover:opacity-100"
          >
            Batal
          </button>
        </FormContainer>
      </div>
    </div>
  );
}

export default CreateGroupView;
