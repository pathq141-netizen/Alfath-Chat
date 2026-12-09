import { HiOutlineUserCircle, HiOutlineUserGroup } from "react-icons/hi2";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useEnterKeyPress } from "../utils/useEnterKeyPress";

function UserItem({
  id,
  name,
  avatar,
  subtext,
  handler,
  shouldReplace = false,
  to, // tujuan navigasi; default `/chat/${id}` (chat 1-1)
  isGroup = false, // true untuk item grup
}) {
  const { userId: currentFriendId } = useParams();
  const { pathname } = useLocation();

  const target = to ?? `/chat/${id}`;
  const isActiveUser = isGroup ? pathname === target : currentFriendId === id;

  const navigate = useNavigate();

  function handleClick() {
    handler();
    navigate(target, { replace: shouldReplace });
  }

  const handleKeyDown = useEnterKeyPress(handleClick);

  return (
    <div
      className={`${
        isActiveUser
          ? "pointer-events-none bg-gradient-to-r text-textPrimary-dark sm:from-bgAccentDim sm:to-bgAccent dark:sm:from-bgAccentDim-dark dark:sm:to-bgAccent-dark"
          : "hover:bg-LightShade/20"
      } flex cursor-pointer select-none items-center gap-2 rounded-lg p-2 `}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
    >
      <span className="h-12 w-12  flex-shrink-0 overflow-hidden rounded-full">
        {isGroup ? (
          <span className="flex h-full w-full items-center justify-center bg-LightShade/20">
            <HiOutlineUserGroup size={28} opacity={0.7} />
          </span>
        ) : avatar ? (
          <img
            src={avatar}
            alt={name}
            className="pointer-events-none h-full w-full object-cover"
          />
        ) : (
          <HiOutlineUserCircle
            size={55}
            viewBox="2 2 24 24"
            opacity={0.5}
            strokeWidth="1"
          />
        )}
      </span>

      <span className="flex flex-col overflow-hidden ">
        <span className="truncate font-bold">{name}</span>

        <span className="truncate text-sm opacity-70">{subtext}</span>
      </span>
    </div>
  );
}

export default UserItem;
