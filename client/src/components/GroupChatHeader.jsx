import { X, Settings, Users } from "lucide-react";
import { groupStore } from "../store/groupStore.js";
import { authStore } from "../store/authStore.js";
import { useState } from "react";
import GroupSettingsModal from "./GroupSettingsModal.jsx";

export default function GroupChatHeader() {
  const { selectedGroup, setSelectedGroup } = groupStore();
  const { user } = authStore();
  const [showSettings, setShowSettings] = useState(false);

  const isAdmin = selectedGroup?.admin?._id === user?._id;

  return (
    <>
      <div className="p-2.5 border-b border-base-300">
        <div className="flex items-center justify-between">
          {/* Left: avatar + info */}
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-full overflow-hidden bg-base-300 flex items-center justify-center ring-1 ring-base-300">
              {selectedGroup?.groupImage ? (
                <img
                  src={selectedGroup.groupImage}
                  alt={selectedGroup.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Users className="size-5 text-base-content/50" />
              )}
            </div>
            <div>
              <h3 className="font-semibold text-sm leading-tight">
                {selectedGroup?.name}
              </h3>
              <p className="text-xs text-base-content/50 flex items-center gap-1">
                <Users className="size-3" />
                {selectedGroup?.members?.length} members
              </p>
            </div>
          </div>

          {/* Right: actions */}
          <div className="flex items-center gap-1">
            <button
              className="btn btn-ghost btn-sm btn-circle"
              onClick={() => setShowSettings(true)}
              title="Group Settings"
            >
              <Settings className="size-4" />
            </button>
            <button
              className="btn btn-ghost btn-sm btn-circle"
              onClick={() => setSelectedGroup(null)}
              title="Close"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {showSettings && (
        <GroupSettingsModal onClose={() => setShowSettings(false)} />
      )}
    </>
  );
}
