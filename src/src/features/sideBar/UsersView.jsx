import { useNavigate } from "react-router-dom";
import { RiGroupLine } from "react-icons/ri";
import UserList from "./UserList";

function UsersView() {
  const navigate = useNavigate();

  return (
    <div className="grid h-full grid-rows-[auto_1fr]">
      <div className="flex items-center justify-between border-b border-t border-LightShade/20 p-2">
        <h2 className="text-lg">Chats</h2>

        <button
          type="button"
          onClick={() => navigate("/chat/new-group")}
          aria-label="Buat grup baru"
          className="flex items-center gap-1 rounded-full px-3 py-1 text-sm text-textAccent hover:bg-LightShade/20 dark:text-textAccent-dark"
        >
          <RiGroupLine className="text-lg" />
          Grup baru
        </button>
      </div>

      <div tabIndex={-1} className="h-full overflow-auto p-2">
        <UserList />
      </div>
    </div>
  );
}

export default UsersView;
