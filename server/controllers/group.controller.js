import Group from "../models/group.js";
import Message from "../models/message.js";
import { io } from "../configs/socket.js";
import { v2 as cloudinary } from "cloudinary";
import streamifier from "streamifier";

const uploadToCloudinary = (buffer, folder, resourceType = "auto") => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: folder,
        resource_type: resourceType,
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
};

// POST /api/groups/create
export const createGroup = async (req, res) => {
  try {
    const { name, description, members } = req.body;
    const adminId = req.user._id;

    if (!name || name.trim() === "") {
      return res.status(400).json({ message: "Group name is required" });
    }

    // Parse members if sent as JSON string
    let parsedMembers = members;
    if (typeof members === "string") {
      try {
        parsedMembers = JSON.parse(members);
      } catch {
        parsedMembers = [];
      }
    }

    if (!parsedMembers || parsedMembers.length < 1) {
      return res
        .status(400)
        .json({ message: "At least one other member is required" });
    }

    // Ensure creator is included in members
    const allMembers = [...new Set([adminId.toString(), ...parsedMembers])];

    let groupImageUrl = "";
    if (req.files && req.files.groupImage) {
      const imageFile = req.files.groupImage[0];
      const result = await uploadToCloudinary(
        imageFile.buffer,
        "chatzy/groups/images",
        "image"
      );
      groupImageUrl = result.secure_url;
    }

    const group = await Group.create({
      name: name.trim(),
      description: description?.trim() || "",
      groupImage: groupImageUrl,
      admin: adminId,
      members: allMembers,
    });

    const populatedGroup = await Group.findById(group._id)
      .populate("admin", "-password")
      .populate("members", "-password");

    // Notify all members via socket
    allMembers.forEach((memberId) => {
      io.to(`user_${memberId}`).emit("groupCreated", populatedGroup);
    });

    // Join all currently connected members to the group room
    io.to(`user_${adminId}`).socketsJoin(`group_${group._id}`);
    parsedMembers.forEach((memberId) => {
      io.to(`user_${memberId}`).socketsJoin(`group_${group._id}`);
    });

    res.status(201).json(populatedGroup);
  } catch (error) {
    console.error("createGroup error:", error.message);
    res.status(500).json({ message: "Failed to create group" });
  }
};

// GET /api/groups
export const getUserGroups = async (req, res) => {
  try {
    const userId = req.user._id;
    const groups = await Group.find({ members: userId })
      .populate("admin", "-password")
      .populate("members", "-password")
      .sort({ updatedAt: -1 });

    res.status(200).json(groups);
  } catch (error) {
    console.error("getUserGroups error:", error.message);
    res.status(500).json({ message: "Failed to fetch groups" });
  }
};

// GET /api/groups/:id
export const getGroupById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const group = await Group.findById(id)
      .populate("admin", "-password")
      .populate("members", "-password");

    if (!group) return res.status(404).json({ message: "Group not found" });

    const isMember = group.members.some(
      (m) => m._id.toString() === userId.toString()
    );
    if (!isMember)
      return res.status(403).json({ message: "Access denied" });

    res.status(200).json(group);
  } catch (error) {
    console.error("getGroupById error:", error.message);
    res.status(500).json({ message: "Failed to fetch group" });
  }
};

// GET /api/groups/:id/messages
export const getGroupMessages = async (req, res) => {
  try {
    const { id: groupId } = req.params;
    const userId = req.user._id;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ message: "Group not found" });

    const isMember = group.members.some(
      (m) => m.toString() === userId.toString()
    );
    if (!isMember)
      return res.status(403).json({ message: "Access denied" });

    const messages = await Message.find({ groupId })
      .populate("senderId", "username profilePic")
      .sort({ createdAt: 1 });

    res.status(200).json(messages);
  } catch (error) {
    console.error("getGroupMessages error:", error.message);
    res.status(500).json({ message: "Failed to fetch group messages" });
  }
};

// POST /api/groups/:id/send-message
export const sendGroupMessage = async (req, res) => {
  try {
    const { id: groupId } = req.params;
    const { text } = req.body;
    const senderId = req.user._id;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ message: "Group not found" });

    const isMember = group.members.some(
      (m) => m.toString() === senderId.toString()
    );
    if (!isMember)
      return res.status(403).json({ message: "Access denied" });

    let imageUrl;
    let documentData;

    if (req.files && req.files.image) {
      const imageFile = req.files.image[0];
      const result = await uploadToCloudinary(
        imageFile.buffer,
        "chatzy/messages/images",
        "image"
      );
      imageUrl = result.secure_url;
    }

    if (req.files && req.files.document) {
      const docFile = req.files.document[0];
      const result = await uploadToCloudinary(
        docFile.buffer,
        "chatzy/messages/documents"
      );
      documentData = {
        url: result.secure_url,
        name: docFile.originalname,
        size: docFile.size,
        type: docFile.mimetype,
      };
    }

    const message = await Message.create({
      senderId,
      groupId,
      text,
      image: imageUrl,
      document: documentData,
    });

    const populatedMessage = await Message.findById(message._id).populate(
      "senderId",
      "username profilePic"
    );

    // Emit to the group room (all members)
    io.to(`group_${groupId}`).emit("newGroupMessage", populatedMessage);

    // Update group's updatedAt to bubble it to top of list
    await Group.findByIdAndUpdate(groupId, { updatedAt: new Date() });

    res.status(201).json(populatedMessage);
  } catch (error) {
    console.error("sendGroupMessage error:", error.message);
    res.status(500).json({ message: "Failed to send group message" });
  }
};

// PUT /api/groups/:id/add-members
export const addMembers = async (req, res) => {
  try {
    const { id: groupId } = req.params;
    const { memberIds } = req.body;
    const userId = req.user._id;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ message: "Group not found" });

    if (group.admin.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Only admin can add members" });
    }

    const existingIds = group.members.map((m) => m.toString());
    const newIds = memberIds.filter((id) => !existingIds.includes(id));

    group.members.push(...newIds);
    await group.save();

    const updatedGroup = await Group.findById(groupId)
      .populate("admin", "-password")
      .populate("members", "-password");

    // Add new members to socket room
    newIds.forEach((memberId) => {
      io.to(`user_${memberId}`).socketsJoin(`group_${groupId}`);
      io.to(`user_${memberId}`).emit("groupCreated", updatedGroup);
    });

    io.to(`group_${groupId}`).emit("membersAdded", {
      groupId,
      group: updatedGroup,
    });

    res.status(200).json(updatedGroup);
  } catch (error) {
    console.error("addMembers error:", error.message);
    res.status(500).json({ message: "Failed to add members" });
  }
};

// PUT /api/groups/:id/remove-member
export const removeMember = async (req, res) => {
  try {
    const { id: groupId } = req.params;
    const { memberId } = req.body;
    const userId = req.user._id;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ message: "Group not found" });

    if (group.admin.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Only admin can remove members" });
    }

    if (memberId === userId.toString()) {
      return res
        .status(400)
        .json({ message: "Admin cannot remove themselves. Use leave group." });
    }

    group.members = group.members.filter((m) => m.toString() !== memberId);
    await group.save();

    const updatedGroup = await Group.findById(groupId)
      .populate("admin", "-password")
      .populate("members", "-password");

    // Remove from socket room
    io.to(`user_${memberId}`).socketsLeave(`group_${groupId}`);

    io.to(`group_${groupId}`).emit("memberRemoved", {
      groupId,
      memberId,
      group: updatedGroup,
    });

    // Notify removed member separately
    io.to(`user_${memberId}`).emit("memberRemoved", {
      groupId,
      memberId,
      group: updatedGroup,
    });

    res.status(200).json(updatedGroup);
  } catch (error) {
    console.error("removeMember error:", error.message);
    res.status(500).json({ message: "Failed to remove member" });
  }
};

// DELETE /api/groups/:id/leave
export const leaveGroup = async (req, res) => {
  try {
    const { id: groupId } = req.params;
    const userId = req.user._id;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ message: "Group not found" });

    const isMember = group.members.some((m) => m.toString() === userId.toString());
    if (!isMember) return res.status(403).json({ message: "Not a member" });

    const isAdmin = group.admin.toString() === userId.toString();

    group.members = group.members.filter((m) => m.toString() !== userId.toString());

    if (group.members.length === 0) {
      // Last member left — delete group and messages
      await Message.deleteMany({ groupId });
      await Group.findByIdAndDelete(groupId);

      io.to(`user_${userId}`).emit("groupDeleted", { groupId });
      return res.status(200).json({ message: "Group deleted (you were the last member)" });
    }

    if (isAdmin) {
      // Assign new admin (first remaining member)
      group.admin = group.members[0];
    }

    await group.save();

    const updatedGroup = await Group.findById(groupId)
      .populate("admin", "-password")
      .populate("members", "-password");

    // Leave the socket room
    io.to(`user_${userId}`).socketsLeave(`group_${groupId}`);

    io.to(`group_${groupId}`).emit("memberLeft", {
      groupId,
      userId: userId.toString(),
      group: updatedGroup,
    });

    io.to(`user_${userId}`).emit("memberLeft", {
      groupId,
      userId: userId.toString(),
      group: updatedGroup,
    });

    res.status(200).json({ message: "Left group successfully" });
  } catch (error) {
    console.error("leaveGroup error:", error.message);
    res.status(500).json({ message: "Failed to leave group" });
  }
};

// PUT /api/groups/:id/update
export const updateGroup = async (req, res) => {
  try {
    const { id: groupId } = req.params;
    const { name, description } = req.body;
    const userId = req.user._id;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ message: "Group not found" });

    if (group.admin.toString() !== userId.toString()) {
      return res
        .status(403)
        .json({ message: "Only admin can update group details" });
    }

    if (name) group.name = name.trim();
    if (description !== undefined) group.description = description.trim();

    if (req.files && req.files.groupImage) {
      const imageFile = req.files.groupImage[0];
      const result = await uploadToCloudinary(
        imageFile.buffer,
        "chatzy/groups/images",
        "image"
      );
      group.groupImage = result.secure_url;
    }

    await group.save();

    const updatedGroup = await Group.findById(groupId)
      .populate("admin", "-password")
      .populate("members", "-password");

    io.to(`group_${groupId}`).emit("groupUpdated", updatedGroup);

    res.status(200).json(updatedGroup);
  } catch (error) {
    console.error("updateGroup error:", error.message);
    res.status(500).json({ message: "Failed to update group" });
  }
};

// DELETE /api/groups/:id
export const deleteGroup = async (req, res) => {
  try {
    const { id: groupId } = req.params;
    const userId = req.user._id;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ message: "Group not found" });

    if (group.admin.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Only admin can delete group" });
    }

    const memberIds = group.members.map((m) => m.toString());

    await Message.deleteMany({ groupId });
    await Group.findByIdAndDelete(groupId);

    io.to(`group_${groupId}`).emit("groupDeleted", { groupId });

    // Remove all from socket room
    memberIds.forEach((memberId) => {
      io.to(`user_${memberId}`).socketsLeave(`group_${groupId}`);
    });

    res.status(200).json({ message: "Group deleted successfully" });
  } catch (error) {
    console.error("deleteGroup error:", error.message);
    res.status(500).json({ message: "Failed to delete group" });
  }
};
