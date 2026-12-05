import { NextRequest, NextResponse } from "next/server";
import { createClient } from "../../../../lib/supabase/server";

export const runtime = "nodejs";

const BUCKET_NAME = "knowledge-files";

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { fileId } = body;

    if (typeof fileId !== "string" || !fileId.trim()) {
      return NextResponse.json({ error: "fileId is required" }, { status: 400 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    const isAdmin = profile?.role === "ADMIN";

    const fileQuery = supabase
      .from("knowledge_files")
      .select("id, owner_id, storage_path, file_name, mime_type")
      .eq("id", fileId);

    const { data: file, error: fileError } = isAdmin
      ? await fileQuery.single()
      : await fileQuery.eq("owner_id", user.id).single();

    if (fileError || !file) {
      return NextResponse.json(
        { error: "File not found or access denied" },
        { status: 404 }
      );
    }

    const { data: storageFile, error: downloadError } = await supabase.storage
      .from(BUCKET_NAME)
      .download(file.storage_path);

    if (downloadError || !storageFile) {
      return NextResponse.json(
        { error: "Failed to download file" },
        { status: 500 }
      );
    }

    const arrayBuffer = await storageFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const isTextFile =
      file.mime_type?.startsWith("text/") ||
      /\.(txt|md|csv)$/i.test(file.file_name);

    if (isTextFile) {
      const text = buffer.toString("utf-8");
      return new NextResponse(text, {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Content-Disposition": `inline; filename="${encodeURIComponent(file.file_name)}"`,
        },
      });
    }

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": file.mime_type || "application/octet-stream",
        "Content-Disposition": `inline; filename="${encodeURIComponent(file.file_name)}"`,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("File content error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}