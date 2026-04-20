import { useState, useRef, useEffect } from "react";
import {
  X,
  Settings,
  Users,
  Crown,
  UserMinus,
  UserPlus,
  Trash2,
  LogOut,
  ImageIcon,
  Loader,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { groupStore } from "../store/groupStore.js";
import { authStore } from "../store/authStore.js";
import { chatStore } from "../store/chatStore.js";

export default function GroupSettingsModal({ onClose }) {
  const { selectedGroup, updateGroup, addMembers, removeMember, leaveGroup, deleteGroup } =
    groupStore();
  const { user } = authStore();
  const { users } = chatStore();

  const [tab, setTab] = useState("members"); // "members" | "edit"
  const [showAddMembers, setShowAddMembers] = useState(false);
  const [newMemberIds, setNewMemberIds] = useState([]);
  const [editName, setEditName] = useState(selectedGroup?.name || "");
  const [editDesc, setEditDesc] = useState(selectedGroup?.description || "");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const imageRef = useRef(null);

  const isAdmin = selectedGroup?.admin?._id === user?._id;
  const chatBotId = "67a5af796174659ba813c735";

  const currentMemberIds = selectedGroup?.members?.map((m) => m._id) || [];
  const addableUsers = users.filter(
    (u) => u._id !== chatBotId && !currentMemberIds.includes(u._id)
  );

  const toggleNewMember = (id) => {
    setNewMemberIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSaveEdit = async () => {
    setIsSaving(true);
    const formData = new FormData();
    formData.append("name", editName.trim());
    formData.append("description", editDesc.trim());
    if (imageFile) formData.append("groupImage", imageFile);
    await updateGroup(selectedGroup._id, formData);
    setIsSaving(false);
  };

  const handleAddMembers = async () => {
    if (newMemberIds.length === 0) return;
    await addMembers(selectedGroup._id, newMemberIds);
    setNewMemberIds([]);
    setShowAddMembers(false);
  };

  const handleRemoveMember = async (memberId) => {
    await removeMember(selectedGroup._id, memberId);
  };

  const handleLeave = async () => {
    await leaveGroup(selectedGroup._id);
    onClose();
  };

  const handleDelete = async () => {
    await deleteGroup(selectedGroup._id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-base-100 rounded-2xl shadow-2xl w-full max-w-md mx-4 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-base-300">
          <div className="flex items-center gap-2">
            <Settings className="size-5 text-primary" />
            <h2 className="text-lg font-semibold">Group Settings</h2>
          </div>
          <button onClick={onClose} className="btn btn-ghost btn-sm btn-circle">
            <X className="size-4" />
          </button>
        </div>

        {/* Group Avatar + Name */}
        <div className="flex flex-col items-center gap-2 pt-5 px-5">
          <div className="size-16 rounded-full overflow-hidden bg-base-300 flex items-center justify-center ring-2 ring-primary/30">
            {selectedGroup?.groupImage ? (
              <img
                src={selectedGroup.groupImage}
                alt="group"
                className="w-full h-full object-cover"
              />
            ) : (
              <Users className="size-8 text-base-content/40" />
            )}
          </div>
          <div className="text-center">
            <p className="font-semibold text-base">{selectedGroup?.name}</p>
            {selectedGroup?.description && (
              <p className="text-sm text-base-content/50">
                {selectedGroup.description}
              </p>
            )}
            <p className="text-xs text-base-content/40 mt-1">
              {selectedGroup?.members?.length} members
            </p>
          </div>
        </div>

        {/* Tabs */}
        {isAdmin && (
          <div className="flex gap-1 px-5 pt-4">
            <button
              className={`flex-1 btn btn-sm ${
                tab === "members" ? "btn-primary" : "btn-ghost"
              }`}
              onClick={() => setTab("members")}
            >
              <Users className="size-4" /> Members
            </button>
            <button
              className={`flex-1 btn btn-sm ${
                tab === "edit" ? "btn-primary" : "btn-ghost"
              }`}
              onClick={() => setTab("edit")}
            >
              <Settings className="size-4" /> Edit Group
            </button>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 min-h-0">
          {/* ── Members Tab ── */}
          {tab === "members" && (
            <div className="flex flex-col gap-3">
              {selectedGroup?.members?.map((member) => {
                const isGroupAdmin =
                  member._id === selectedGroup?.admin?._id;
                const isMe = member._id === user?._id;
                return (
                  <div
                    key={member._id}
                    className="flex items-center gap-3 p-2 rounded-xl hover:bg-base-200 transition-colors"
                  >
                    <img
                      src={member.profilePic || "/avatar.png"}
                      alt={member.username}
                      className="size-10 rounded-full object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">
                        {member.username}
                        {isMe && (
                          <span className="text-xs text-base-content/40 ml-1">
                            (you)
                          </span>
                        )}
                      </p>
                      {isGroupAdmin && (
                        <p className="text-xs text-warning flex items-center gap-1">
                          <Crown className="size-3" /> Admin
                        </p>
                      )}
                    </div>
                    {isAdmin && !isMe && !isGroupAdmin && (
                      <button
                        className="btn btn-ghost btn-xs text-error hover:bg-error/10"
                        onClick={() => handleRemoveMember(member._id)}
                        title="Remove member"
                      >
                        <UserMinus className="size-4" />
                      </button>
                    )}
                  </div>
                );
              })}

              {/* Add Members (admin only) */}
              {isAdmin && (
                <div className="mt-2">
                  <button
                    className="btn btn-outline btn-sm w-full gap-2"
                    onClick={() => setShowAddMembers((v) => !v)}
                  >
                    <UserPlus className="size-4" />
                    Add Members
                    {showAddMembers ? (
                      <ChevronUp className="size-4" />
                    ) : (
                      <ChevronDown className="size-4" />
                    )}
                  </button>
                  {showAddMembers && (
                    <div className="mt-2 border border-base-300 rounded-xl overflow-hidden">
                      <div className="max-h-40 overflow-y-auto divide-y divide-base-200">
                        {addableUsers.length === 0 ? (
                          <p className="text-center text-sm text-base-content/40 p-4">
                            No users to add
                          </p>
                        ) : (
                          addableUsers.map((u) => (
                            <label
                              key={u._id}
                              className={`flex items-center gap-3 p-3 cursor-pointer hover:bg-base-200 transition-colors ${
                                newMemberIds.includes(u._id)
                                  ? "bg-primary/10"
                                  : ""
                              }`}
                            >
                              <input
                                type="checkbox"
                                className="checkbox checkbox-primary checkbox-sm"
                                checked={newMemberIds.includes(u._id)}
                                onChange={() => toggleNewMember(u._id)}
                              />
                              <img
                                src={u.profilePic || "/avatar.png"}
                                alt={u.username}
                                className="size-7 rounded-full object-cover"
                              />
                              <span className="text-sm font-medium">
                                {u.username}
                              </span>
                            </label>
                          ))
                        )}
                      </div>
                      {newMemberIds.length > 0 && (
                        <div className="p-2 bg-base-200 border-t border-base-300">
                          <button
                            className="btn btn-primary btn-sm w-full"
                            onClick={handleAddMembers}
                          >
                            Add {newMemberIds.length} member
                            {newMemberIds.length > 1 ? "s" : ""}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── Edit Tab (admin only) ── */}
          {tab === "edit" && isAdmin && (
            <div className="flex flex-col gap-4">
              {/* Image */}
              <div className="flex flex-col items-center gap-2">
                <div
                  className="relative size-20 rounded-full overflow-hidden bg-base-300 cursor-pointer border-2 border-dashed border-base-content/20 hover:border-primary transition-colors"
                  onClick={() => imageRef.current?.click()}
                >
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="preview"
                      className="w-full h-full object-cover"
                    />
                  ) : selectedGroup?.groupImage ? (
                    <img
                      src={selectedGroup.groupImage}
                      alt="group"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="size-8 text-base-content/40 m-auto mt-6" />
                  )}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  ref={imageRef}
                  onChange={handleImageChange}
                />
                <p className="text-xs text-base-content/40">
                  Click to change group photo
                </p>
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-medium">Group Name</span>
                </label>
                <input
                  type="text"
                  className="input input-bordered w-full"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  maxLength={50}
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-medium">Description</span>
                </label>
                <input
                  type="text"
                  className="input input-bordered w-full"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  maxLength={100}
                />
              </div>

              <button
                className="btn btn-primary w-full"
                onClick={handleSaveEdit}
                disabled={!editName.trim() || isSaving}
              >
                {isSaving ? (
                  <Loader className="size-4 animate-spin" />
                ) : (
                  "Save Changes"
                )}
              </button>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-5 border-t border-base-300 flex flex-col gap-2">
          {/* Leave Group */}
          {!confirmLeave ? (
            <button
              className="btn btn-outline btn-warning w-full gap-2"
              onClick={() => setConfirmLeave(true)}
            >
              <LogOut className="size-4" /> Leave Group
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                className="btn btn-ghost flex-1"
                onClick={() => setConfirmLeave(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-warning flex-1"
                onClick={handleLeave}
              >
                Confirm Leave
              </button>
            </div>
          )}

          {/* Delete Group (admin only) */}
          {isAdmin && !confirmDelete && (
            <button
              className="btn btn-outline btn-error w-full gap-2"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="size-4" /> Delete Group
            </button>
          )}
          {isAdmin && confirmDelete && (
            <div className="flex gap-2">
              <button
                className="btn btn-ghost flex-1"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-error flex-1"
                onClick={handleDelete}
              >
                Confirm Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
