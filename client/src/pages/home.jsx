import { chatStore } from "../store/chatStore.js";
import { groupStore } from "../store/groupStore.js";
import Sidebar from '../components/sidebar.jsx';
import NoChatSelected from '../components/noChatSelected.jsx';
import ChatContainer from "../components/chat-container.jsx";
import GroupChatContainer from "../components/GroupChatContainer.jsx";

export default function HomePage() {
  const { selectedUser } = chatStore();
  const { selectedGroup } = groupStore();

  const renderContent = () => {
    if (selectedGroup) return <GroupChatContainer />;
    if (selectedUser) return <ChatContainer />;
    return <NoChatSelected />;
  };

  return (
    <div className="h-screen bg-base-200">
      <div className="flex items-center justify-center pt-20 px-4">
        <div className="bg-base-100 rounded-lg shadow-xl w-full max-w-6xl h-[calc(100vh-8rem)]">
          <div className="flex h-full rounded-lg overflow-hidden">
            <Sidebar />
            {renderContent()}
          </div>
        </div>
      </div>
    </div>
  );
}
