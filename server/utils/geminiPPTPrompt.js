/**
 * Builds the Gemini prompt that returns a strict JSON structure for PPT generation.
 */

export function buildGeminiPPTPrompt(userPrompt, slideCount = 8, theme = "modern") {
  return `You are an expert presentation designer. Create a professional PowerPoint presentation structure based on the user's request.

User Request: "${userPrompt}"
Slide Count: ${slideCount}
Theme: ${theme}

Return ONLY a valid JSON object (no markdown, no code blocks, no extra text) in exactly this format:

{
  "presentation_title": "Short compelling title",
  "subtitle": "Brief subtitle or tagline",
  "total_slides": ${slideCount},
  "theme_color": "#2563eb",
  "slides": [
    {
      "slide_number": 1,
      "layout": "title",
      "title": "Main Presentation Title",
      "subtitle": "Subtitle or presenter name",
      "background_image_keyword": "2-3 word Unsplash search term",
      "emoji": "🚀"
    },
    {
      "slide_number": 2,
      "layout": "title-content",
      "title": "Slide Title",
      "content": [
        "First bullet point (concise, max 10 words)",
        "Second bullet point",
        "Third bullet point",
        "Fourth bullet point",
        "Fifth bullet point"
      ],
      "background_image_keyword": "2-3 word Unsplash search term",
      "emoji": "💡"
    },
    {
      "slide_number": 3,
      "layout": "two-column",
      "title": "Comparison or Two-Aspect Slide Title",
      "left_column": {
        "heading": "Left Side Heading",
        "points": ["Point 1", "Point 2", "Point 3"]
      },
      "right_column": {
        "heading": "Right Side Heading",
        "points": ["Point 1", "Point 2", "Point 3"]
      },
      "background_image_keyword": "2-3 word Unsplash search term",
      "emoji": "⚖️"
    }
  ]
}

RULES:
1. First slide MUST be layout "title"
2. Last slide MUST be layout "conclusion" with fields: title, content (array with 1-2 items like "Thank You" / "Questions?"), background_image_keyword, emoji
3. Middle slides alternate between "title-content" and "two-column" layouts
4. Use exactly ${slideCount} slides
5. background_image_keyword must be 2-3 words suitable for Unsplash image search (e.g., "artificial intelligence", "healthcare technology", "ocean sunset")
6. emoji must be a single relevant Unicode emoji character
7. Content bullet points must be concise (under 12 words each)
8. theme_color should be a hex color appropriate for the topic (professional colors only)
9. Return ONLY the JSON. No extra text whatsoever.

Generate ${slideCount} slides now:`;
}
