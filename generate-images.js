#!/usr/bin/env node
/**
 * Generate brand images for the landing page using Google Gemini API
 * (Nano Banana 2 — native image generation)
 *
 * Usage: node generate-images.js
 * Requires: GEMINI_API_KEY in .env file
 */

const { GoogleGenAI } = require('@google/genai');
const fs = require('fs');
const path = require('path');

// Load .env manually (no dotenv dependency needed)
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  envContent.split('\n').forEach(line => {
    const [key, ...vals] = line.split('=');
    if (key && vals.length) {
      process.env[key.trim()] = vals.join('=').trim();
    }
  });
}

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
  console.error('Error: GEMINI_API_KEY not found in .env');
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey: API_KEY });
const OUTPUT_DIR = path.join(__dirname, 'assets', 'generated');
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

// Brand context for all prompts
const BRAND_CONTEXT = `
Brand: "Do Pet ao Vet no Digital"
Industry: Digital marketing education for pet shops and veterinary clinics
Colors: Dark luxury theme — black (#0a0a0a), gold/amber (#d4a843), warm white (#eae5da)
Style: Premium, authoritative, strategic, futuristic
Mood: Professional yet warm, empowering, transformative
`;

// Image prompts based on the brand
const IMAGE_PROMPTS = [
  {
    name: 'hero-bg',
    prompt: `Create a stunning, dark luxury background image for a website hero section. ${BRAND_CONTEXT}
The image should feature: abstract golden light rays and particles emanating from the center on a deep black background, with subtle golden bokeh effects. Very elegant and premium feel, like a luxury brand launch. Dark atmospheric mood with gold accents. No text, no logos, no animals. Pure abstract luxury background. Aspect ratio 16:9, high resolution.`,
  },
  {
    name: 'strategy-illustration',
    prompt: `Create an artistic illustration of a golden chess king piece on a dark black background. ${BRAND_CONTEXT}
Style: Minimalist, elegant, with dramatic golden lighting from above creating a spotlight effect. The chess piece should look metallic and premium, with golden reflections. Subtle particle/dust effects in the golden light. Dark moody atmosphere. No text. Photorealistic quality. Aspect ratio 1:1.`,
  },
  {
    name: 'digital-growth',
    prompt: `Create a stunning abstract illustration representing digital growth and transformation. ${BRAND_CONTEXT}
The image should show: an abstract golden tree or plant growing from digital/geometric roots, with golden leaves transforming into data points or light particles. Dark black background. The concept represents a business growing through digital strategy. Premium, luxurious feel with gold and amber tones. No text, no logos. Aspect ratio 4:3.`,
  },
  {
    name: 'connection',
    prompt: `Create an artistic image of two golden hands reaching toward each other with golden energy/light between them, on a deep dark background. ${BRAND_CONTEXT}
Inspired by Michelangelo's Creation of Adam but in a modern, digital, luxury style. Golden light particles connecting the hands. Represents the connection between pet businesses and their digital transformation. Dramatic lighting, premium feel. No text. Aspect ratio 16:9.`,
  },
  {
    name: 'pet-silhouette',
    prompt: `Create an elegant golden silhouette of a dog and cat sitting side by side, looking upward toward golden light particles falling from above. ${BRAND_CONTEXT}
Dark black background, the animals are outlined in golden light with a premium, luxurious feel. Minimalist but impactful. The golden light represents digital transformation and growth. Warm amber and gold tones only. No text, no logos. Aspect ratio 1:1.`,
  },
];

async function generateImage(prompt, name) {
  console.log(`\n  Generating: ${name}...`);

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        responseModalities: ['Text', 'Image'],
      },
    });

    // Extract image from response
    if (response.candidates && response.candidates[0]) {
      const parts = response.candidates[0].content.parts;
      for (const part of parts) {
        if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
          const imageData = part.inlineData.data;
          const ext = part.inlineData.mimeType.includes('png') ? 'png' : 'jpg';
          const filePath = path.join(OUTPUT_DIR, `${name}.${ext}`);
          fs.writeFileSync(filePath, Buffer.from(imageData, 'base64'));
          console.log(`  ✅ Saved: assets/generated/${name}.${ext}`);
          return filePath;
        }
      }
    }

    console.log(`  ⚠️ No image in response for: ${name}`);
    return null;
  } catch (error) {
    console.error(`  ❌ Error generating ${name}:`, error.message);
    return null;
  }
}

async function main() {
  console.log('🎨 Generating brand images with Gemini (Nano Banana 2)');
  console.log(`📁 Output: ${OUTPUT_DIR}\n`);

  const results = [];

  for (const img of IMAGE_PROMPTS) {
    const result = await generateImage(img.prompt, img.name);
    results.push({ name: img.name, path: result });

    // Small delay between requests to avoid rate limiting
    await new Promise(r => setTimeout(r, 2000));
  }

  // Save manifest
  const manifest = {
    generated_at: new Date().toISOString(),
    model: 'gemini-2.5-flash-image',
    images: results.filter(r => r.path).map(r => ({
      name: r.name,
      path: r.path.replace(__dirname, '.').replace(/\\/g, '/'),
    })),
  };

  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'manifest.json'),
    JSON.stringify(manifest, null, 2)
  );

  console.log(`\n✅ Done! Generated ${results.filter(r => r.path).length}/${IMAGE_PROMPTS.length} images`);
  console.log(`📄 Manifest: assets/generated/manifest.json`);
}

main().catch(console.error);
