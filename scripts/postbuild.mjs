#!/usr/bin/env node
/**
 * Post-build script for 808 AI Group
 * 
 * Creates subdirectory-based routing for static hosting:
 *   dist/public/ai-receptionist/index.html
 *   dist/public/ai-automation/index.html
 *   ... etc.
 * 
 * The root dist/public/index.html is the Vite-generated SPA shell (React app).
 * The React app handles ALL routes including the homepage via React Router.
 * GEO pages are rendered by GeoPage.tsx using data from geo-pages/*.ts
 * The geo-pages-source/*.html files are used as FALLBACK static pages for
 * subdirectory routing (so /ai-receptionist/index.html works as a static file).
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPublic = path.resolve(__dirname, '..', 'dist', 'public');
const geoSourceDir = path.resolve(__dirname, '..', 'geo-pages-source');

// Map of route slug -> source HTML file path (relative to project root)
const geoPages = {
  'ai-receptionist': path.join(geoSourceDir, 'ai-receptionist.html'),
  'ai-automation': path.join(geoSourceDir, 'ai-automation.html'),
  'geo-ai-ranking': path.join(geoSourceDir, 'geo-ai-ranking.html'),
  'app-development': path.join(geoSourceDir, 'app-development.html'),
  'funnel-website-design': path.join(geoSourceDir, 'funnel-website-design.html'),
  'lead-generation': path.join(geoSourceDir, 'lead-generation.html'),
  'seo-local-search': path.join(geoSourceDir, 'seo-local-search.html'),
  'youtube-content-strategy': path.join(geoSourceDir, 'youtube-content-strategy.html'),
  'hawaii-ai-faq': path.join(geoSourceDir, 'hawaii-ai-faq.html'),
  'ai-for-hawaii-restaurants': path.join(geoSourceDir, 'ai-for-hawaii-restaurants.html'),
  'ai-for-hawaii-law-firms': path.join(geoSourceDir, 'ai-for-hawaii-law-firms.html'),
  'ai-for-hawaii-contractors': path.join(geoSourceDir, 'ai-for-hawaii-contractors.html'),
  'ai-for-hawaii-real-estate': path.join(geoSourceDir, 'ai-for-hawaii-real-estate.html'),
  'ai-for-hawaii-tourism': path.join(geoSourceDir, 'ai-for-hawaii-tourism.html'),
  'ai-receptionist-challenge': path.join(geoSourceDir, 'ai-receptionist-challenge.html'),
};

console.log('📦 Post-build: Creating subdirectory index.html files for GEO pages...\n');
// Step 1: Keep the Vite-generated index.html as the root (it has the correct React bundle)
// The React app handles all routes including the homepage via React Router.
// DO NOT overwrite with home.html - that has old bundle references.
console.log('✅ Root index.html: Using Vite-generated SPA shell (React app with all routes)');
// Verify the root index.html exists
const rootIndexPath = path.join(distPublic, 'index.html');
if (!fs.existsSync(rootIndexPath)) {
  console.error('❌ dist/public/index.html not found - Vite build may have failed');
  process.exit(1);
}

// Step 2: Create subdirectory for each GEO page with its own index.html
let successCount = 0;
let errorCount = 0;

for (const [slug, sourcePath] of Object.entries(geoPages)) {
  try {
    if (!fs.existsSync(sourcePath)) {
      console.error(`❌ Source not found: ${sourcePath}`);
      errorCount++;
      continue;
    }

    const subDir = path.join(distPublic, slug);
    fs.mkdirSync(subDir, { recursive: true });

    const destPath = path.join(subDir, 'index.html');
    fs.copyFileSync(sourcePath, destPath);
    // Keep the CSS-only color-accent preview stylesheet on fallback GEO pages.
    const destHtml = fs.readFileSync(destPath, 'utf8');
    if (!destHtml.includes('color-accent.css')) {
      const link = '<link rel="stylesheet" href="/assets/color-accent.css">\n';
      const bodyIdx = destHtml.lastIndexOf('</body>');
      const patched = bodyIdx === -1 ? destHtml + link : destHtml.slice(0, bodyIdx) + link + destHtml.slice(bodyIdx);
      fs.writeFileSync(destPath, patched);
    }

    const sizeKB = Math.round(fs.statSync(destPath).size / 1024);
    console.log(`✅ /${slug}/index.html (${sizeKB} KB)`);
    successCount++;
  } catch (err) {
    console.error(`❌ Error creating ${slug}: ${err.message}`);
    errorCount++;
  }
}

console.log(`\n📊 Results: ${successCount} pages created, ${errorCount} errors`);

// Step 3: Verify final structure
console.log('\n📁 Final dist/public structure:');
const files = [];
function walk(dir, prefix = '') {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === '__manus__') continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath, prefix + entry.name + '/');
    } else if (entry.name === 'index.html') {
      files.push(prefix + entry.name);
    }
  }
}
walk(distPublic);
files.sort();
for (const f of files) {
  console.log(`  ${f}`);
}

console.log(`\n✨ Post-build complete! ${files.length} HTML pages ready for static hosting.`);
