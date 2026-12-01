import fs from "fs";
import path from "path";
import ts from "typescript";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const root = process.cwd();

function loadTsModule(relPath) {
  const absPath = path.resolve(root, relPath);
  const src = fs.readFileSync(absPath, "utf8");
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  const localRequire = (spec) => {
    if (spec.startsWith("./") || spec.startsWith("../")) {
      const target = path.resolve(path.dirname(absPath), spec);
      if (fs.existsSync(target + ".ts")) {
        return loadTsModule(path.relative(root, target + ".ts"));
      }
      if (fs.existsSync(target + ".tsx")) {
        return loadTsModule(path.relative(root, target + ".tsx"));
      }
    }
    if (spec.startsWith("@/")) {
      const target = path.resolve(root, "src", spec.slice(2));
      if (fs.existsSync(target + ".ts")) {
        return loadTsModule(path.relative(root, target + ".ts"));
      }
    }
    return require(spec);
  };
  const fn = new Function("exports", "require", "module", outputText);
  fn(mod.exports, localRequire, mod);
  return mod.exports;
}

const rolesMod = loadTsModule("src/portals/auth/roles.ts");
const permsMod = loadTsModule("src/portals/auth/permissions.ts");
const sessionMod = loadTsModule("src/portals/auth/sessionServer.ts");
const adapterMod = loadTsModule("src/portals/adapters/clientDataAdapter.ts");

const failures = [];

// 1. Access matrix check across all 6 roles and all 15 routes
const expectedRouteAccess = {
  "/admin/super": ["SUPER_ADMIN"],
  "/admin/super/rbac": ["SUPER_ADMIN"],
  "/admin/super/audit": ["SUPER_ADMIN"],
  "/admin/super/partners": ["SUPER_ADMIN"],
  "/admin/super/client-data": ["SUPER_ADMIN"],
  "/admin/moderation": ["MODERATOR", "SUPER_ADMIN"],
  "/admin/kyc": ["MODERATOR", "SUPER_ADMIN"],
  "/admin/sos": ["MODERATOR", "SUPER_ADMIN"],
  "/admin/taxonomy": ["TAXONOMY_MANAGER", "SUPER_ADMIN"],
  "/admin/finance": ["FINANCE_OPS", "SUPER_ADMIN"],
  "/partner/dashboard": ["PARTNER_OWNER"],
  "/partner/venue": ["PARTNER_OWNER"],
  "/partner/validator": ["PARTNER_OWNER", "PARTNER_STAFF"],
  "/partner/statements": ["PARTNER_OWNER"],
  "/partner/analytics": ["PARTNER_OWNER"],
};

for (const [route, allowed] of Object.entries(expectedRouteAccess)) {
  for (const role of rolesMod.ROLES) {
    const actual = permsMod.canAccessRoute(role, route);
    const expected = allowed.includes(role);
    if (actual !== expected) {
      failures.push(`Route ${route} for ${role}: expected ${expected}, got ${actual}`);
    }
  }
}

// 2. Super Admin must be strictly read-only on all write/decide permissions
const writePermissions = [
  "kyc:decide",
  "appeals:decide",
  "sos:respond",
  "escrow:freeze",
  "taxonomy:write",
  "taxonomy:publish",
  "finance:export",
  "refund:initiate",
  "venue:write",
  "voucher:redeem",
];
const superSession = {
  role: "SUPER_ADMIN",
  portal: "admin",
  userId: "adm_super_01",
  displayName: "Super Admin",
  exp: Date.now() + 60000,
};
for (const wp of writePermissions) {
  let threw = false;
  try {
    permsMod.assertCan(superSession, wp);
  } catch (err) {
    if (err instanceof permsMod.PermissionError) threw = true;
  }
  if (!threw) {
    failures.push(`SUPER_ADMIN unexpectedly allowed permission ${wp}`);
  }
}

// 3. Cross-role PermissionError verification
const crossChecks = [
  ["MODERATOR", "refund:initiate"],
  ["MODERATOR", "taxonomy:write"],
  ["FINANCE_OPS", "kyc:decide"],
  ["TAXONOMY_MANAGER", "escrow:freeze"],
  ["PARTNER_STAFF", "statements:read"],
  ["PARTNER_STAFF", "venue:write"],
  ["PARTNER_OWNER", "finance:read"],
];
for (const [role, perm] of crossChecks) {
  let threw = false;
  try {
    permsMod.assertCan(
      {
        role,
        portal: rolesMod.getPortalForRole(role),
        userId: "test",
        displayName: role,
        exp: Date.now() + 60000,
      },
      perm
    );
  } catch (err) {
    if (err instanceof permsMod.PermissionError) threw = true;
  }
  if (!threw) {
    failures.push(`${role} did not throw PermissionError for ${perm}`);
  }
}

// 4. Separate cookie verification (admin token rejected on partner, vice versa)
const adminToken = sessionMod.signPortalSession(superSession);
const partnerToken = sessionMod.signPortalSession({
  role: "PARTNER_OWNER",
  portal: "partner",
  userId: "prt_own_11",
  displayName: "Partner Owner",
  exp: Date.now() + 60000,
});
if (sessionMod.verifyPortalToken(adminToken, "partner") !== null) {
  failures.push("Admin token unexpectedly accepted on partner portal");
}
if (sessionMod.verifyPortalToken(partnerToken, "admin") !== null) {
  failures.push("Partner token unexpectedly accepted on admin portal");
}
if (!sessionMod.verifyPortalToken(adminToken, "admin")) {
  failures.push("Valid admin token rejected on admin portal");
}

// 5. Super Admin acting-as uses actingAs role for permission checks
const actingModSession = {
  ...superSession,
  originRole: "SUPER_ADMIN",
  actingAs: "MODERATOR",
};
if (!permsMod.can(actingModSession, "kyc:decide")) {
  failures.push("Acting-as MODERATOR failed kyc:decide check");
}
if (permsMod.can(actingModSession, "refund:initiate")) {
  failures.push("Acting-as MODERATOR unexpectedly passed refund:initiate");
}

// 6. Zero broken links check (all loginPath, homePath, and PORTAL_ROUTE_POLICIES map to real page.tsx files)
function urlToPageCandidates(urlPath) {
  const segs = urlPath.replace(/^\//, "").split("/");
  const direct = path.resolve(root, "src/app/(portal)", ...segs, "page.tsx");
  if (segs[0] === "admin" && segs[1] !== "login") {
    return [
      direct,
      path.resolve(
        root,
        "src/app/(portal)/admin/(protected)",
        ...segs.slice(1),
        "page.tsx"
      ),
    ];
  }
  if (segs[0] === "partner" && segs[1] !== "login") {
    return [
      direct,
      path.resolve(
        root,
        "src/app/(portal)/partner/(protected)",
        ...segs.slice(1),
        "page.tsx"
      ),
    ];
  }
  return [direct];
}

const linksToCheck = new Set([
  "/admin/login",
  "/partner/login",
  "/access-denied",
  ...Object.values(rolesMod.ROLE_META).flatMap((m) => [m.loginPath, m.homePath]),
  ...permsMod.PORTAL_ROUTE_POLICIES.map((p) => p.path),
]);

for (const link of linksToCheck) {
  const candidates = urlToPageCandidates(link);
  if (!candidates.some((p) => fs.existsSync(p))) {
    failures.push(`Broken portal route link: ${link}`);
  }
}

// 7. Adapter self-check
const selfCheck = adapterMod.runAdapterSelfCheck();
if (!selfCheck.ok) {
  failures.push(`Adapter self-check failed: ${JSON.stringify(selfCheck)}`);
}

if (failures.length > 0) {
  console.error("PORTAL VERIFICATION FAILED:\n" + failures.join("\n"));
  process.exit(1);
}

console.log(
  `PORTAL VERIFICATION PASSED: ${linksToCheck.size} routes mapped, 6x15 access matrix verified, cookie isolation verified, adapter self-check OK.`
);
