import { GoogleGenAI } from "@google/genai";
import { v2 as cloudinary } from "cloudinary";
import streamifier from "streamifier";
import { config } from "dotenv";
import { buildGeminiPPTPrompt } from "../utils/geminiPPTPrompt.js";
import { fetchAllSlideImages } from "../utils/unsplashService.js";
import { createPresentationFromJSON } from "../utils/pptxGenerator.js";

config();

const VALID_THEMES = ["modern", "dark", "minimal", "classic"];

// ─── Cloudinary upload helper (same pattern as messageController) ─────────────
const uploadToCloudinary = (buffer, folder) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "raw",
        format: "pptx",
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
};

// ─── Parse Gemini JSON response (strip markdown fences if present) ─────────────
function parseGeminiJSON(rawText) {
  let text = rawText.trim();
  // Strip ```json ... ``` or ``` ... ``` fences
  text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return JSON.parse(text);
}

// ─── Format file size ─────────────────────────────────────────────────────────
function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ─── Main Controller ──────────────────────────────────────────────────────────
export const generatePPT = async (req, res) => {
  try {
    const { prompt, slideCount: rawSlideCount = 8, theme = "modern", includeImages = true } = req.body;

    // ── Validation ──
    if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
      return res.status(400).json({ error: "Prompt is required." });
    }
    if (prompt.trim().length > 600) {
      return res.status(400).json({ error: "Prompt must be under 600 characters." });
    }

    const slideCount = Math.min(15, Math.max(5, parseInt(rawSlideCount, 10) || 8));

    const resolvedTheme = VALID_THEMES.includes(theme) ? theme : "modern";

    // ── Step 1: Call Gemini ──
    let pptStructure;
    const genAI = new GoogleGenAI({ apiKey: process.env.CHATBOT_API_KEY });
    const geminiPrompt = buildGeminiPPTPrompt(prompt.trim(), slideCount, resolvedTheme);

    let geminiRaw;
    try {
      const result = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: geminiPrompt,
      });
      geminiRaw = result.text;
    } catch (err) {
      console.error("Gemini API error:", err.message);
      return res.status(502).json({ error: "AI service unavailable. Please try again." });
    }

    try {
      pptStructure = parseGeminiJSON(geminiRaw);
    } catch (err) {
      console.error("Failed to parse Gemini JSON:", err.message, "\nRaw:", geminiRaw?.slice(0, 300));
      return res.status(500).json({ error: "AI returned an invalid structure. Please try again." });
    }

    if (!pptStructure?.slides || !Array.isArray(pptStructure.slides) || pptStructure.slides.length === 0) {
      return res.status(500).json({ error: "AI returned an empty presentation. Please retry." });
    }

    // ── Step 2: Fetch Unsplash images (parallel, fault-tolerant) ──
    let images = [];
    if (includeImages !== false && includeImages !== "false") {
      images = await fetchAllSlideImages(pptStructure.slides);
    } else {
      images = pptStructure.slides.map(() => null);
    }

    // ── Step 3: Generate PPTX buffer ──
    let pptxBuffer;
    try {
      pptxBuffer = await createPresentationFromJSON(pptStructure, images, resolvedTheme);
    } catch (err) {
      console.error("PPTX generation error:", err.message);
      return res.status(500).json({ error: "Failed to build the presentation file." });
    }

    // ── Step 4: Upload to Cloudinary ──
    let downloadUrl;
    let fileName = `${(pptStructure.presentation_title || "Presentation").replace(/[^a-z0-9_\-\s]/gi, "").trim().replace(/\s+/g, "_")}.pptx`;

    try {
      const uploadResult = await uploadToCloudinary(pptxBuffer, "chatzy/presentations");
      downloadUrl = uploadResult.secure_url;
    } catch (err) {
      console.error("Cloudinary upload error:", err.message);
      // Fallback: send raw buffer as direct download
      res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.presentationml.presentation");
      return res.status(200).send(pptxBuffer);
    }

    // ── Step 5: Return metadata ──
    return res.status(200).json({
      success: true,
      title: pptStructure.presentation_title || "Presentation",
      subtitle: pptStructure.subtitle || "",
      slideCount: pptStructure.slides.length,
      theme: resolvedTheme,
      fileName,
      fileSize: formatFileSize(pptxBuffer.length),
      fileSizeBytes: pptxBuffer.length,
      downloadUrl,
      previewSlides: pptStructure.slides.slice(0, 3).map((s) => ({
        slide_number: s.slide_number,
        layout: s.layout,
        title: s.title,
        emoji: s.emoji,
      })),
    });
  } catch (err) {
    console.error("generatePPT unexpected error:", err);
    res.status(500).json({ error: "Internal server error. Please try again." });
  }
};
