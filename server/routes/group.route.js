import express from "express";
import { verifyjwt } from "../middlewares/checkAuth.js";
import { checkFileSize, upload } from "../configs/multer.js";
import {
  createGroup,
  getUserGroups,
  getGroupById,
  getGroupMessages,
  sendGroupMessage,
  addMembers,
  removeMember,
  leaveGroup,
  updateGroup,
  deleteGroup,
} from "../controllers/group.controller.js";

const router = express.Router();

// Create a new group
router.post(
  "/create",
  verifyjwt,
  upload.fields([{ name: "groupImage", maxCount: 1 }]),
  checkFileSize,
  createGroup
);

// Get all groups the current user is a member of
router.get("/", verifyjwt, getUserGroups);

// Get a single group by ID
router.get("/:id", verifyjwt, getGroupById);

// Get all messages in a group
router.get("/:id/messages", verifyjwt, getGroupMessages);

// Send a message to a group
router.post(
  "/:id/send-message",
  verifyjwt,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "document", maxCount: 1 },
  ]),
  checkFileSize,
  sendGroupMessage
);

// Add members to a group (admin only)
router.put("/:id/add-members", verifyjwt, addMembers);

// Remove a member from a group (admin only)
router.put("/:id/remove-member", verifyjwt, removeMember);

// Leave a group
router.delete("/:id/leave", verifyjwt, leaveGroup);

// Update group details (admin only)
router.put(
  "/:id/update",
  verifyjwt,
  upload.fields([{ name: "groupImage", maxCount: 1 }]),
  checkFileSize,
  updateGroup
);

// Delete a group (admin only)
router.delete("/:id", verifyjwt, deleteGroup);

export default router;
