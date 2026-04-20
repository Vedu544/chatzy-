import PptxGenJS from "pptxgenjs";

// ─── Theme Definitions ────────────────────────────────────────────────────────
const THEMES = {
  modern: {
    bg: "1E293B",
    accent: "3B82F6",
    titleColor: "F8FAFC",
    bodyColor: "CBD5E1",
    mutedColor: "64748B",
    overlayOpacity: 0.55,
    headerBg: "0F172A",
  },
  dark: {
    bg: "0A0A0A",
    accent: "A78BFA",
    titleColor: "FFFFFF",
    bodyColor: "D1D5DB",
    mutedColor: "6B7280",
    overlayOpacity: 0.65,
    headerBg: "111827",
  },
  minimal: {
    bg: "FFFFFF",
    accent: "111827",
    titleColor: "111827",
    bodyColor: "374151",
    mutedColor: "9CA3AF",
    overlayOpacity: 0.45,
    headerBg: "F9FAFB",
  },
  classic: {
    bg: "1E3A5F",
    accent: "F59E0B",
    titleColor: "FFFFFF",
    bodyColor: "DBEAFE",
    mutedColor: "93C5FD",
    overlayOpacity: 0.6,
    headerBg: "172554",
  },
};

// ─── Slide Dimensions (16:9 in inches) ───────────────────────────────────────
const W = 10; // slide width
const H = 5.625; // slide height

// ─── Helper: add background (image + overlay OR solid) ───────────────────────
function addBackground(slide, imageUrl, theme) {
  if (imageUrl) {
    try {
      slide.addImage({
        path: imageUrl,
        x: 0, y: 0, w: W, h: H,
        sizing: { type: "cover", w: W, h: H },
      });
      // Dark overlay
      slide.addShape("rect", {
        x: 0, y: 0, w: W, h: H,
        fill: { color: theme.bg, transparency: Math.round((1 - theme.overlayOpacity) * 100) },
        line: { color: theme.bg, width: 0 },
      });
    } catch {
      slide.background = { color: theme.bg };
    }
  } else {
    slide.background = { color: theme.bg };
  }
}

// ─── Helper: add footer strip ────────────────────────────────────────────────
function addFooter(slide, slideNumber, total, theme, title) {
  // Bottom bar
  slide.addShape("rect", {
    x: 0, y: H - 0.38, w: W, h: 0.38,
    fill: { color: theme.headerBg, transparency: 20 },
    line: { color: theme.accent, width: 1 },
  });
  // Slide number
  slide.addText(`${slideNumber} / ${total}`, {
    x: W - 1, y: H - 0.34, w: 0.9, h: 0.3,
    fontSize: 9,
    color: theme.mutedColor,
    align: "right",
    fontFace: "Calibri",
  });
  // Presentation title (truncated)
  const footerTitle = title.length > 40 ? title.slice(0, 37) + "…" : title;
  slide.addText(footerTitle, {
    x: 0.2, y: H - 0.34, w: 7, h: 0.3,
    fontSize: 9,
    color: theme.mutedColor,
    fontFace: "Calibri",
  });
}

// ─── Helper: accent bar under title ──────────────────────────────────────────
function addAccentBar(slide, theme, y = 1.1) {
  slide.addShape("rect", {
    x: 0.5, y, w: 1.2, h: 0.06,
    fill: { color: theme.accent },
    line: { color: theme.accent, width: 0 },
  });
}

// ─── Layout Renderers ─────────────────────────────────────────────────────────

function renderTitleSlide(slide, slideData, theme, total) {
  // Header strip
  slide.addShape("rect", {
    x: 0, y: 0, w: W, h: 0.08,
    fill: { color: theme.accent },
    line: { color: theme.accent, width: 0 },
  });

  // Emoji
  if (slideData.emoji) {
    slide.addText(slideData.emoji, {
      x: (W - 1.5) / 2, y: 1.0, w: 1.5, h: 1.2,
      fontSize: 52,
      align: "center",
    });
  }

  // Main title
  slide.addText(slideData.title, {
    x: 0.8, y: 2.3, w: W - 1.6, h: 1.4,
    fontSize: 40,
    bold: true,
    color: theme.titleColor,
    align: "center",
    fontFace: "Calibri",
    breakLine: false,
    shrinkText: true,
  });

  // Accent line
  slide.addShape("rect", {
    x: (W - 2) / 2, y: 3.75, w: 2, h: 0.06,
    fill: { color: theme.accent },
    line: { color: theme.accent, width: 0 },
  });

  // Subtitle
  if (slideData.subtitle) {
    slide.addText(slideData.subtitle, {
      x: 0.8, y: 3.9, w: W - 1.6, h: 0.7,
      fontSize: 20,
      color: theme.bodyColor,
      align: "center",
      fontFace: "Calibri",
      italic: true,
    });
  }

  addFooter(slide, 1, total, theme, slideData.title);
}

function renderContentSlide(slide, slideData, theme, slideNumber, total, presentationTitle) {
  // Header strip
  slide.addShape("rect", {
    x: 0, y: 0, w: W, h: 0.08,
    fill: { color: theme.accent },
    line: { color: theme.accent, width: 0 },
  });

  // Emoji badge
  if (slideData.emoji) {
    slide.addText(slideData.emoji, {
      x: 0.3, y: 0.15, w: 0.7, h: 0.7,
      fontSize: 28,
      align: "center",
    });
  }

  // Title
  slide.addText(slideData.title, {
    x: slideData.emoji ? 1.1 : 0.5,
    y: 0.18,
    w: W - 1.7,
    h: 0.78,
    fontSize: 26,
    bold: true,
    color: theme.titleColor,
    fontFace: "Calibri",
    shrinkText: true,
  });

  addAccentBar(slide, theme, 1.0);

  // Bullet points
  const bullets = (slideData.content || []).slice(0, 6);
  const bulletRows = bullets.map((b) => ({
    text: b,
    options: {
      bullet: { code: "25B6", color: theme.accent },
      color: theme.bodyColor,
      fontSize: 17,
      fontFace: "Calibri",
      paraSpaceAfter: 6,
    },
  }));

  slide.addText(bulletRows, {
    x: 0.5, y: 1.2, w: W - 1.0, h: H - 1.7,
    valign: "top",
    fontFace: "Calibri",
  });

  addFooter(slide, slideNumber, total, theme, presentationTitle);
}

function renderTwoColumnSlide(slide, slideData, theme, slideNumber, total, presentationTitle) {
  // Header
  slide.addShape("rect", {
    x: 0, y: 0, w: W, h: 0.08,
    fill: { color: theme.accent },
    line: { color: theme.accent, width: 0 },
  });

  if (slideData.emoji) {
    slide.addText(slideData.emoji, {
      x: 0.3, y: 0.15, w: 0.7, h: 0.7,
      fontSize: 28,
      align: "center",
    });
  }

  // Title
  slide.addText(slideData.title, {
    x: slideData.emoji ? 1.1 : 0.5, y: 0.18, w: W - 1.7, h: 0.78,
    fontSize: 24, bold: true,
    color: theme.titleColor, fontFace: "Calibri", shrinkText: true,
  });

  addAccentBar(slide, theme, 1.0);

  // Center divider
  slide.addShape("rect", {
    x: W / 2 - 0.025, y: 1.15, w: 0.05, h: H - 1.65,
    fill: { color: theme.accent, transparency: 40 },
    line: { color: theme.accent, width: 0 },
  });

  const colW = 4.4;
  const colY = 1.2;
  const colH = H - 1.7;

  // Left column
  const leftCol = slideData.left_column || {};
  slide.addText(leftCol.heading || "Left", {
    x: 0.3, y: colY, w: colW, h: 0.45,
    fontSize: 16, bold: true,
    color: theme.accent, fontFace: "Calibri",
  });
  const leftPoints = (leftCol.points || []).slice(0, 5).map((p) => ({
    text: p,
    options: {
      bullet: { code: "25CF", color: theme.accent },
      color: theme.bodyColor,
      fontSize: 15,
      fontFace: "Calibri",
      paraSpaceAfter: 5,
    },
  }));
  slide.addText(leftPoints, {
    x: 0.3, y: colY + 0.5, w: colW, h: colH - 0.5,
    valign: "top",
  });

  // Right column
  const rightCol = slideData.right_column || {};
  slide.addText(rightCol.heading || "Right", {
    x: W / 2 + 0.3, y: colY, w: colW, h: 0.45,
    fontSize: 16, bold: true,
    color: theme.accent, fontFace: "Calibri",
  });
  const rightPoints = (rightCol.points || []).slice(0, 5).map((p) => ({
    text: p,
    options: {
      bullet: { code: "25CF", color: theme.accent },
      color: theme.bodyColor,
      fontSize: 15,
      fontFace: "Calibri",
      paraSpaceAfter: 5,
    },
  }));
  slide.addText(rightPoints, {
    x: W / 2 + 0.3, y: colY + 0.5, w: colW, h: colH - 0.5,
    valign: "top",
  });

  addFooter(slide, slideNumber, total, theme, presentationTitle);
}

function renderConclusionSlide(slide, slideData, theme, total, presentationTitle) {
  // Header strip
  slide.addShape("rect", {
    x: 0, y: 0, w: W, h: 0.08,
    fill: { color: theme.accent },
    line: { color: theme.accent, width: 0 },
  });

  // Large emoji
  if (slideData.emoji) {
    slide.addText(slideData.emoji, {
      x: (W - 2) / 2, y: 0.7, w: 2, h: 1.5,
      fontSize: 60, align: "center",
    });
  }

  // Main title
  slide.addText(slideData.title || "Thank You", {
    x: 0.5, y: 2.1, w: W - 1, h: 1.2,
    fontSize: 44, bold: true,
    color: theme.titleColor, align: "center", fontFace: "Calibri",
  });

  slide.addShape("rect", {
    x: (W - 2) / 2, y: 3.35, w: 2, h: 0.07,
    fill: { color: theme.accent },
    line: { color: theme.accent, width: 0 },
  });

  // Sub-content
  const content = (slideData.content || ["Questions?"])[0];
  slide.addText(content, {
    x: 0.5, y: 3.5, w: W - 1, h: 0.7,
    fontSize: 22, color: theme.bodyColor,
    align: "center", fontFace: "Calibri", italic: true,
  });

  // Branding
  slide.addText("Generated by Chatzy AI", {
    x: 0.5, y: H - 0.8, w: W - 1, h: 0.35,
    fontSize: 11, color: theme.mutedColor,
    align: "center", fontFace: "Calibri",
  });

  addFooter(slide, total, total, theme, presentationTitle);
}

// ─── Main Export ──────────────────────────────────────────────────────────────

/**
 * Generate a PPTX buffer from a parsed Gemini JSON structure.
 * @param {object} pptStructure - Parsed JSON from Gemini
 * @param {Array}  images       - Array of { url, photographer } | null per slide
 * @param {string} themeName    - "modern" | "dark" | "minimal" | "classic"
 * @returns {Buffer}
 */
export async function createPresentationFromJSON(pptStructure, images, themeName = "modern") {
  const theme = THEMES[themeName] || THEMES.modern;
  const pptx = new PptxGenJS();

  // Metadata
  pptx.title = pptStructure.presentation_title || "Presentation";
  pptx.subject = pptStructure.subtitle || "";
  pptx.author = "Chatzy AI";
  pptx.layout = "LAYOUT_WIDE"; // 16:9

  const slides = pptStructure.slides || [];
  const total = slides.length;
  const presentationTitle = pptStructure.presentation_title || "Presentation";

  for (let i = 0; i < slides.length; i++) {
    const slideData = slides[i];
    const imageData = images[i] || null;
    const imageUrl = imageData?.url || null;
    const slide = pptx.addSlide();

    addBackground(slide, imageUrl, theme);

    const layout = slideData.layout || "title-content";

    switch (layout) {
      case "title":
        renderTitleSlide(slide, slideData, theme, total);
        break;
      case "two-column":
        renderTwoColumnSlide(slide, slideData, theme, slideData.slide_number, total, presentationTitle);
        break;
      case "conclusion":
        renderConclusionSlide(slide, slideData, theme, total, presentationTitle);
        break;
      default: // "title-content"
        renderContentSlide(slide, slideData, theme, slideData.slide_number, total, presentationTitle);
    }
  }

  // Return as Node.js Buffer
  const buffer = await pptx.write({ outputType: "nodebuffer" });
  return buffer;
}
