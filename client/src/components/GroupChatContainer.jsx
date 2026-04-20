import { useEffect, useRef, useState } from "react";
import { groupStore } from "../store/groupStore.js";
import { authStore } from "../store/authStore.js";
import { formatMessageTime } from "../configs/utils.js";
import { X, FileText, ArrowUpRightFromSquare } from "lucide-react";
import ReactMarkdown from "react-markdown";
import GroupChatHeader from "./GroupChatHeader.jsx";
import { MessageInput } from "./messageInput.jsx";
import { MessageSkeleton } from "./skeletons/messageSkeleton.jsx";

export default function GroupChatContainer() {
  const [selectedImage, setSelectedImage] = useState(null);
  const {
    selectedGroup,
    groupMessages,
    isGroupChatLoading,
    getGroupMessages,
    listenGroupEvents,
    stopListenGroupEvents,
  } = groupStore();
  const { user } = authStore();
  const messageEndRef = useRef(null);

  useEffect(() => {
    if (selectedGroup?._id) {
      getGroupMessages(selectedGroup._id);
    }
    listenGroupEvents();
    return () => stopListenGroupEvents();
  }, [selectedGroup?._id, getGroupMessages, listenGroupEvents, stopListenGroupEvents]);

  useEffect(() => {
    if (messageEndRef.current && groupMessages)
      messageEndRef.current.scrollIntoView({ behavior: "smooth" });
  }, [groupMessages]);

  const handleDocumentClick = (e, url) => {
    e.preventDefault();
    e.stopPropagation();
    if (url) window.open(url, "_blank", "noopener,noreferrer");
  };

  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  if (isGroupChatLoading) {
    return (
      <div className="flex-1 flex flex-col overflow-auto">
        <GroupChatHeader />
        <MessageSkeleton />
        <MessageInput isGroup />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <GroupChatHeader />

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {groupMessages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <p className="text-base-content/40 text-sm">
              No messages yet. Say hello! 👋
            </p>
          </div>
        )}

        {groupMessages.map((message) => {
          const isMe = message?.senderId?._id === user._id || message?.senderId === user._id;
          const senderName = message?.senderId?.username || "Unknown";
          const senderPic = message?.senderId?.profilePic;

          return (
            <div
              key={message._id}
              className={`flex gap-2 ${isMe ? "justify-end" : "justify-start"}`}
              ref={messageEndRef}
            >
              {/* Avatar for others */}
              {!isMe && (
                <img
                  src={senderPic || "/avatar.png"}
                  alt={senderName}
                  className="size-7 rounded-full object-cover self-end flex-shrink-0"
                />
              )}

              <div className={`max-w-[75%] flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                {/* Sender name (others only) */}
                {!isMe && (
                  <p className="text-xs font-medium text-primary mb-1 ml-1">
                    {senderName}
                  </p>
                )}

                <div
                  className={`rounded-xl p-3 shadow-sm ${
                    isMe
                      ? "bg-primary text-primary-content"
                      : "bg-base-200"
                  }`}
                >
                  {/* Image */}
                  {message?.image && (
                    <img
                      src={message.image}
                      alt="Attachment"
                      className="sm:max-w-[200px] rounded-md mb-2 cursor-pointer"
                      onClick={() => setSelectedImage(message)}
                    />
                  )}

                  {/* Document */}
                  {message?.document && (
                    <div
                      className={`flex items-center gap-3 p-3 rounded-lg mb-2 cursor-pointer transition-colors ${
                        isMe
                          ? "bg-primary-content/10 hover:bg-primary-content/20"
                          : "bg-base-300 hover:bg-base-300/80"
                      }`}
                      onClick={(e) => handleDocumentClick(e, message.document.url)}
                    >
                      <FileText size={28} className="text-blue-500 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">
                          {message.document.name || "Document"}
                        </p>
                        <p className="text-xs opacity-70">
                          {formatFileSize(message.document.size)}
                        </p>
                      </div>
                      <ArrowUpRightFromSquare size={16} className="opacity-70 flex-shrink-0" />
                    </div>
                  )}

                  {/* Text */}
                  {message.text && (
                    <div className="text-sm prose prose-sm max-w-none">
                      <ReactMarkdown>{message.text}</ReactMarkdown>
                    </div>
                  )}

                  {/* Timestamp */}
                  <div className="flex items-center justify-end mt-1">
                    <p
                      className={`text-[10px] ${
                        isMe
                          ? "text-primary-content/70"
                          : "text-base-content/70"
                      }`}
                    >
                      {formatMessageTime(message?.createdAt)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Fullscreen image preview */}
      {selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50">
          <button
            className="absolute top-5 right-5 text-white text-3xl p-2 rounded-full bg-gray-700 hover:bg-red-600 transition"
            onClick={() => setSelectedImage(null)}
          >
            <X size={32} />
          </button>
          <img
            src={selectedImage.image}
            alt="Full Screen"
            className="max-w-full max-h-full rounded-lg shadow-lg"
          />
        </div>
      )}

      <MessageInput isGroup />
    </div>
  );
}
