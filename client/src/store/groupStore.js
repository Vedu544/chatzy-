import { create } from "zustand";
import { axiosInstance } from "../configs/axios.js";
import { toast } from "react-toastify";
import { authStore } from "./authStore.js";

export const groupStore = create((set, get) => ({
  groups: [],
  selectedGroup: null,
  groupMessages: [],
  isGroupsLoading: false,
  isGroupChatLoading: false,
  isSendingGroupMessage: false,

  // ─── Fetch all groups for current user ───────────────────────────
  getUserGroups: async () => {
    set({ isGroupsLoading: true });
    try {
      const res = await axiosInstance.get("/groups");
      set({ groups: res.data });
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to load groups");
    } finally {
      set({ isGroupsLoading: false });
    }
  },

  // ─── Select / deselect a group ────────────────────────────────────
  setSelectedGroup: (group) => {
    set({ selectedGroup: group, groupMessages: [] });
  },

  // ─── Fetch messages for a group ───────────────────────────────────
  getGroupMessages: async (groupId) => {
    set({ isGroupChatLoading: true });
    try {
      const res = await axiosInstance.get(`/groups/${groupId}/messages`);
      set({ groupMessages: res.data });
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to load messages");
    } finally {
      set({ isGroupChatLoading: false });
    }
  },

  // ─── Send a message to a group ────────────────────────────────────
  sendGroupMessage: async (formData) => {
    set({ isSendingGroupMessage: true });
    const { selectedGroup, groupMessages } = get();
    try {
      const res = await axiosInstance.post(
        `/groups/${selectedGroup._id}/send-message`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      set({ groupMessages: [...groupMessages, res.data] });
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to send message");
    } finally {
      set({ isSendingGroupMessage: false });
    }
  },

  // ─── Create a new group ───────────────────────────────────────────
  createGroup: async (formData) => {
    try {
      const res = await axiosInstance.post("/groups/create", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      set({ groups: [res.data, ...get().groups] });
      toast.success("Group created!");
      return res.data;
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to create group");
      return null;
    }
  },

  // ─── Update group details ─────────────────────────────────────────
  updateGroup: async (groupId, formData) => {
    try {
      const res = await axiosInstance.put(
        `/groups/${groupId}/update`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      const updated = res.data;
      set({
        groups: get().groups.map((g) => (g._id === groupId ? updated : g)),
        selectedGroup:
          get().selectedGroup?._id === groupId ? updated : get().selectedGroup,
      });
      toast.success("Group updated!");
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to update group");
    }
  },

  // ─── Add members ──────────────────────────────────────────────────
  addMembers: async (groupId, memberIds) => {
    try {
      const res = await axiosInstance.put(`/groups/${groupId}/add-members`, {
        memberIds,
      });
      const updated = res.data;
      set({
        groups: get().groups.map((g) => (g._id === groupId ? updated : g)),
        selectedGroup:
          get().selectedGroup?._id === groupId ? updated : get().selectedGroup,
      });
      toast.success("Members added!");
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to add members");
    }
  },

  // ─── Remove a member ──────────────────────────────────────────────
  removeMember: async (groupId, memberId) => {
    try {
      const res = await axiosInstance.put(`/groups/${groupId}/remove-member`, {
        memberId,
      });
      const updated = res.data;
      set({
        groups: get().groups.map((g) => (g._id === groupId ? updated : g)),
        selectedGroup:
          get().selectedGroup?._id === groupId ? updated : get().selectedGroup,
      });
      toast.success("Member removed!");
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to remove member");
    }
  },

  // ─── Leave a group ────────────────────────────────────────────────
  leaveGroup: async (groupId) => {
    try {
      await axiosInstance.delete(`/groups/${groupId}/leave`);
      set({
        groups: get().groups.filter((g) => g._id !== groupId),
        selectedGroup:
          get().selectedGroup?._id === groupId ? null : get().selectedGroup,
        groupMessages:
          get().selectedGroup?._id === groupId ? [] : get().groupMessages,
      });
      toast.success("Left group");
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to leave group");
    }
  },

  // ─── Delete a group (admin only) ──────────────────────────────────
  deleteGroup: async (groupId) => {
    try {
      await axiosInstance.delete(`/groups/${groupId}`);
      set({
        groups: get().groups.filter((g) => g._id !== groupId),
        selectedGroup:
          get().selectedGroup?._id === groupId ? null : get().selectedGroup,
        groupMessages:
          get().selectedGroup?._id === groupId ? [] : get().groupMessages,
      });
      toast.success("Group deleted");
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to delete group");
    }
  },

  // ─── Socket listeners ─────────────────────────────────────────────
  listenGroupEvents: () => {
    const socket = authStore.getState().socket;
    if (!socket) return;

    socket.on("groupCreated", (group) => {
      const exists = get().groups.some((g) => g._id === group._id);
      if (!exists) {
        set({ groups: [group, ...get().groups] });
      }
    });

    socket.on("newGroupMessage", (message) => {
      const { selectedGroup, groupMessages } = get();
      if (selectedGroup && message.groupId === selectedGroup._id) {
        set({ groupMessages: [...groupMessages, message] });
      }
      // Bubble the group to top of list
      set({
        groups: get().groups.map((g) =>
          g._id === message.groupId
            ? { ...g, updatedAt: new Date().toISOString() }
            : g
        ),
      });
    });

    socket.on("membersAdded", ({ groupId, group }) => {
      set({
        groups: get().groups.map((g) => (g._id === groupId ? group : g)),
        selectedGroup:
          get().selectedGroup?._id === groupId ? group : get().selectedGroup,
      });
    });

    socket.on("memberRemoved", ({ groupId, memberId, group }) => {
      const currentUserId = authStore.getState().user?._id;
      if (memberId === currentUserId) {
        // I was removed
        set({
          groups: get().groups.filter((g) => g._id !== groupId),
          selectedGroup:
            get().selectedGroup?._id === groupId ? null : get().selectedGroup,
          groupMessages:
            get().selectedGroup?._id === groupId ? [] : get().groupMessages,
        });
        toast.info("You were removed from a group");
      } else {
        set({
          groups: get().groups.map((g) => (g._id === groupId ? group : g)),
          selectedGroup:
            get().selectedGroup?._id === groupId ? group : get().selectedGroup,
        });
      }
    });

    socket.on("memberLeft", ({ groupId, group }) => {
      set({
        groups: get().groups.map((g) => (g._id === groupId ? group : g)),
        selectedGroup:
          get().selectedGroup?._id === groupId ? group : get().selectedGroup,
      });
    });

    socket.on("groupUpdated", (group) => {
      set({
        groups: get().groups.map((g) => (g._id === group._id ? group : g)),
        selectedGroup:
          get().selectedGroup?._id === group._id
            ? group
            : get().selectedGroup,
      });
    });

    socket.on("groupDeleted", ({ groupId }) => {
      set({
        groups: get().groups.filter((g) => g._id !== groupId),
        selectedGroup:
          get().selectedGroup?._id === groupId ? null : get().selectedGroup,
        groupMessages:
          get().selectedGroup?._id === groupId ? [] : get().groupMessages,
      });
      toast.info("A group you were in was deleted");
    });
  },

  stopListenGroupEvents: () => {
    const socket = authStore.getState().socket;
    if (!socket) return;
    socket.off("groupCreated");
    socket.off("newGroupMessage");
    socket.off("membersAdded");
    socket.off("memberRemoved");
    socket.off("memberLeft");
    socket.off("groupUpdated");
    socket.off("groupDeleted");
  },
}));
