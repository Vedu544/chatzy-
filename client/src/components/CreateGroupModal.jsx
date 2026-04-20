import { useState, useRef } from "react";
import { X, Users, ImageIcon, Loader } from "lucide-react";
import { groupStore } from "../store/groupStore.js";
import { chatStore } from "../store/chatStore.js";

export default function CreateGroupModal({ onClose }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const imageRef = useRef(null);

  const { createGroup } = groupStore();
  const { users } = chatStore();

  const chatBotId = "67a5af796174659ba813c735";
  // Filter out chatbot from member selection
  const selectableUsers = users.filter((u) => u._id !== chatBotId);

  const toggleMember = (userId) => {
    setSelectedMembers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (selectedMembers.length < 1) return;

    setIsCreating(true);
    const formData = new FormData();
    formData.append("name", name.trim());
    formData.append("description", description.trim());
    formData.append("members", JSON.stringify(selectedMembers));
    if (imageFile) formData.append("groupImage", imageFile);

    const result = await createGroup(formData);
    setIsCreating(false);
    if (result) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-base-100 rounded-2xl shadow-2xl w-full max-w-md mx-4 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-base-300">
          <div className="flex items-center gap-2">
            <Users className="size-5 text-primary" />
            <h2 className="text-lg font-semibold">Create New Group</h2>
          </div>
          <button
            onClick={onClose}
            className="btn btn-ghost btn-sm btn-circle"
            type="button"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-5 flex flex-col gap-4 flex-1 overflow-y-auto">
            {/* Group Image */}
            <div className="flex flex-col items-center gap-2">
              <div
                className="relative size-20 rounded-full bg-base-300 flex items-center justify-center cursor-pointer overflow-hidden border-2 border-dashed border-base-content/20 hover:border-primary transition-colors"
                onClick={() => imageRef.current?.click()}
              >
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="group"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImageIcon className="size-8 text-base-content/40" />
                )}
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                ref={imageRef}
                onChange={handleImageChange}
              />
              <p className="text-xs text-base-content/50">
                Click to upload group photo (optional)
              </p>
            </div>

            {/* Group Name */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-medium">
                  Group Name <span className="text-error">*</span>
                </span>
              </label>
              <input
                type="text"
                placeholder="Enter group name..."
                className="input input-bordered w-full"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={50}
              />
            </div>

            {/* Description */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-medium">
                  Description{" "}
                  <span className="text-base-content/40">(optional)</span>
                </span>
              </label>
              <input
                type="text"
                placeholder="What's this group about?"
                className="input input-bordered w-full"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={100}
              />
            </div>

            {/* Member Selection */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-medium">
                  Add Members <span className="text-error">*</span>
                </span>
                <span className="label-text-alt text-primary">
                  {selectedMembers.length} selected
                </span>
              </label>
              <div className="border border-base-300 rounded-xl overflow-hidden">
                <div className="max-h-52 overflow-y-auto divide-y divide-base-200">
                  {selectableUsers.map((user) => {
                    const isChecked = selectedMembers.includes(user._id);
                    return (
                      <label
                        key={user._id}
                        className={`flex items-center gap-3 p-3 cursor-pointer hover:bg-base-200 transition-colors ${
                          isChecked ? "bg-primary/10" : ""
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="checkbox checkbox-primary checkbox-sm"
                          checked={isChecked}
                          onChange={() => toggleMember(user._id)}
                        />
                        <img
                          src={user.profilePic || "/avatar.png"}
                          alt={user.username}
                          className="size-8 rounded-full object-cover"
                        />
                        <span className="font-medium text-sm">
                          {user.username}
                        </span>
                      </label>
                    );
                  })}
                  {selectableUsers.length === 0 && (
                    <div className="p-4 text-center text-base-content/50 text-sm">
                      No users available
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-5 border-t border-base-300 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-ghost flex-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary flex-1"
              disabled={
                !name.trim() || selectedMembers.length < 1 || isCreating
              }
            >
              {isCreating ? (
                <>
                  <Loader className="size-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Users className="size-4" />
                  Create Group
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
