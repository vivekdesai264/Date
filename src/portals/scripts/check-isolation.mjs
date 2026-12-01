import fs from "fs";
import path from "path";

const PORTALS_DIR = path.resolve(process.cwd(), "src/portals");
const APP_PORTAL_DIR = path.resolve(process.cwd(), "src/app/(portal)");

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(full));
    } else if (/\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

const files = [...walk(PORTALS_DIR), ...walk(APP_PORTAL_DIR)];
const errors = [];

const forbiddenWriteRegex = /localStorage\.(setItem|removeItem|clear)\s*\(\s*([^,)]+)/g;
const forbiddenKycMediaRegex = /(selfie|faceImage|face_image|facePhoto|thumbnail|<img\b)/i;

for (const file of files) {
  if (file.endsWith("check-isolation.mjs")) continue;
  const rel = path.relative(process.cwd(), file);
  const content = fs.readFileSync(file, "utf8");

  // 1) Never write/remove non-d2portal: localStorage keys
  let match;
  while ((match = forbiddenWriteRegex.exec(content)) !== null) {
    const arg = match[2].trim();
    const isPortalPrefixed =
      arg.includes("d2portal:") || arg.includes("PORTAL_STORAGE_PREFIX");
    if (!isPortalPrefixed) {
      errors.push(`${rel}: forbidden client storage write (${match[0]})`);
    }
  }

  // 2) Zero face/selfie/thumbnail/img in KYC module or mock data
  if (
    rel.toLowerCase().includes("kyc") ||
    rel.includes("portalData.ts") ||
    rel.includes("clientSnapshots.ts")
  ) {
    if (forbiddenKycMediaRegex.test(content)) {
      errors.push(`${rel}: forbidden face/selfie/thumbnail/img reference detected`);
    }
  }
}

if (errors.length > 0) {
  console.error("ISOLATION CHECK FAILED:\n" + errors.join("\n"));
  process.exit(1);
}

console.log(`ISOLATION CHECK PASSED (${files.length} portal files scanned).`);
