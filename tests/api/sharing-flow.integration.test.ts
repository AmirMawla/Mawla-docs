import { execSync } from "node:child_process";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

let activeSessionUserId: string | null = null;
vi.mock("@/auth", () => ({
  auth: async () =>
    activeSessionUserId ? { user: { id: activeSessionUserId } } : null,
}));

const TEST_DB_URL = process.env.DATABASE_URL_TEST?.trim();
const hasTestDb = Boolean(TEST_DB_URL);

if (!hasTestDb) {
  // Visible reminder when running without DATABASE_URL_TEST
  process.stdout.write(
    "[integration] Skipping sharing-flow.integration.test.ts: DATABASE_URL_TEST is not set.\n"
  );
}

describe.skipIf(!hasTestDb)("API integration: sharing & RBAC flow", () => {
  let amirId = "";
  let saraId = "";

  let docsRoute: typeof import("@/app/api/documents/route");
  let docByIdRoute: typeof import("@/app/api/documents/[id]/route");
  let sharesRoute: typeof import("@/app/api/documents/[id]/shares/route");
  let shareUserRoute: typeof import("@/app/api/documents/[id]/shares/[userId]/route");
  let commentsRoute: typeof import("@/app/api/documents/[id]/comments/route");
  let importRoute: typeof import("@/app/api/documents/import/route");
  let prismaClient: typeof import("@/lib/prisma").prisma;

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DB_URL;

    execSync("npx prisma db push", {
      env: { ...process.env, DATABASE_URL: TEST_DB_URL },
      stdio: "pipe",
    });

    const prismaMod = await import("@/lib/prisma");
    prismaClient = prismaMod.prisma;

    await prismaClient.documentPresence.deleteMany();
    await prismaClient.comment.deleteMany();
    await prismaClient.documentVersion.deleteMany();
    await prismaClient.documentShare.deleteMany();
    await prismaClient.document.deleteMany();
    await prismaClient.user.deleteMany();

    const amir = await prismaClient.user.create({
      data: {
        email: "amir@ajaia.ai",
        name: "Amir Abdelmawla",
        avatarColor: "#2563eb",
      },
    });
    const sara = await prismaClient.user.create({
      data: {
        email: "sara@ajaia.ai",
        name: "Sara Hassan",
        avatarColor: "#16a34a",
      },
    });
    amirId = amir.id;
    saraId = sara.id;

    docsRoute = await import("@/app/api/documents/route");
    docByIdRoute = await import("@/app/api/documents/[id]/route");
    sharesRoute = await import("@/app/api/documents/[id]/shares/route");
    shareUserRoute = await import(
      "@/app/api/documents/[id]/shares/[userId]/route"
    );
    commentsRoute = await import("@/app/api/documents/[id]/comments/route");
    importRoute = await import("@/app/api/documents/import/route");
  }, 60_000);

  afterAll(async () => {
    if (prismaClient) {
      await prismaClient.$disconnect();
    }
  });

  function jsonRequest(
    url: string,
    method: string,
    userId: string | null,
    body?: unknown
  ) {
    activeSessionUserId = userId;
    return new NextRequest(url, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  it("enforces full create -> share VIEWER -> upgrade EDITOR -> revoke lifecycle", async () => {
    const unauthRes = await docsRoute.GET(
      jsonRequest("http://localhost:3000/api/documents", "GET", null),
      { params: Promise.resolve({}) }
    );
    expect(unauthRes.status).toBe(401);

    // 1. Amir creates a doc
    const createRes = await docsRoute.POST(
      jsonRequest("http://localhost:3000/api/documents", "POST", amirId, {
        title: "Integration Spec",
        content: "<p>Initial body</p>",
      }),
      { params: Promise.resolve({}) }
    );
    expect(createRes.status).toBe(201);
    const createdJson = (await createRes.json()) as {
      document: { id: string };
    };
    const docId = createdJson.document.id;

    // 2. Sara has no access -> 403
    const deniedGet = await docByIdRoute.GET(
      jsonRequest(
        `http://localhost:3000/api/documents/${docId}`,
        "GET",
        saraId
      ),
      { params: Promise.resolve({ id: docId }) }
    );
    expect(deniedGet.status).toBe(403);

    // 3. Amir shares with Sara as VIEWER
    const shareViewerRes = await sharesRoute.POST(
      jsonRequest(
        `http://localhost:3000/api/documents/${docId}/shares`,
        "POST",
        amirId,
        { email: "sara@ajaia.ai", role: "VIEWER" }
      ),
      { params: Promise.resolve({ id: docId }) }
    );
    expect(shareViewerRes.status).toBe(200);

    // 4. Sara can GET (effectiveRole=VIEWER), PATCH -> 403, POST /comments -> 201
    const saraGetRes = await docByIdRoute.GET(
      jsonRequest(
        `http://localhost:3000/api/documents/${docId}`,
        "GET",
        saraId
      ),
      { params: Promise.resolve({ id: docId }) }
    );
    expect(saraGetRes.status).toBe(200);
    const saraGetJson = (await saraGetRes.json()) as {
      effectiveRole: string;
    };
    expect(saraGetJson.effectiveRole).toBe("VIEWER");

    const saraPatchDenied = await docByIdRoute.PATCH(
      jsonRequest(
        `http://localhost:3000/api/documents/${docId}`,
        "PATCH",
        saraId,
        { content: "<p>Viewer edit attempt</p>" }
      ),
      { params: Promise.resolve({ id: docId }) }
    );
    expect(saraPatchDenied.status).toBe(403);

    const saraCommentRes = await commentsRoute.POST(
      jsonRequest(
        `http://localhost:3000/api/documents/${docId}/comments`,
        "POST",
        saraId,
        { body: "Viewer feedback" }
      ),
      { params: Promise.resolve({ id: docId }) }
    );
    expect(saraCommentRes.status).toBe(201);

    // 5. Amir upgrades Sara to EDITOR -> PATCH succeeds, DELETE -> 403
    const upgradeRes = await sharesRoute.POST(
      jsonRequest(
        `http://localhost:3000/api/documents/${docId}/shares`,
        "POST",
        amirId,
        { email: "sara@ajaia.ai", role: "EDITOR" }
      ),
      { params: Promise.resolve({ id: docId }) }
    );
    expect(upgradeRes.status).toBe(200);

    const saraPatchOk = await docByIdRoute.PATCH(
      jsonRequest(
        `http://localhost:3000/api/documents/${docId}`,
        "PATCH",
        saraId,
        { content: "<p>Editor edit succeeded</p>" }
      ),
      { params: Promise.resolve({ id: docId }) }
    );
    expect(saraPatchOk.status).toBe(200);

    const saraDeleteDenied = await docByIdRoute.DELETE(
      jsonRequest(
        `http://localhost:3000/api/documents/${docId}`,
        "DELETE",
        saraId
      ),
      { params: Promise.resolve({ id: docId }) }
    );
    expect(saraDeleteDenied.status).toBe(403);

    // 6. Amir revokes Sara -> GET returns 403 again
    const revokeRes = await shareUserRoute.DELETE(
      jsonRequest(
        `http://localhost:3000/api/documents/${docId}/shares/${saraId}`,
        "DELETE",
        amirId
      ),
      { params: Promise.resolve({ id: docId, userId: saraId }) }
    );
    expect(revokeRes.status).toBe(200);

    const saraAfterRevoke = await docByIdRoute.GET(
      jsonRequest(
        `http://localhost:3000/api/documents/${docId}`,
        "GET",
        saraId
      ),
      { params: Promise.resolve({ id: docId }) }
    );
    expect(saraAfterRevoke.status).toBe(403);
  });

  it("imports .md files via multipart and rejects .pdf with 400", async () => {
    activeSessionUserId = amirId;
    const mdForm = new FormData();
    mdForm.append(
      "file",
      new File(["# Release Notes\n\nAll **systems** go."], "release.md", {
        type: "text/markdown",
      })
    );

    const mdRes = await importRoute.POST(
      new NextRequest("http://localhost:3000/api/documents/import", {
        method: "POST",
        body: mdForm,
      }),
      { params: Promise.resolve({}) }
    );
    expect(mdRes.status).toBe(201);
    const mdJson = (await mdRes.json()) as {
      document: { title: string };
    };
    expect(mdJson.document.title).toBe("Release Notes");

    activeSessionUserId = amirId;
    const pdfForm = new FormData();
    pdfForm.append(
      "file",
      new File(["%PDF-1.4"], "report.pdf", { type: "application/pdf" })
    );

    const pdfRes = await importRoute.POST(
      new NextRequest("http://localhost:3000/api/documents/import", {
        method: "POST",
        body: pdfForm,
      }),
      { params: Promise.resolve({}) }
    );
    expect(pdfRes.status).toBe(400);
    expect(await pdfRes.json()).toEqual({
      error: "Unsupported file type. Only .txt and .md files are supported.",
    });
  });
});
