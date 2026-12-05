
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "../../../../lib/supabase/server";

export const runtime = "nodejs";

const BUCKET_NAME = "knowledge-files";
const SIGNED_URL_EXPIRY = 60 * 10;

function getMimeType(fileName: string, savedMimeType: string | null) {
  const extension = fileName.split(".").pop()?.toLowerCase();

  const mimeTypes: Record<string, string> = {
    pdf: "application/pdf",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    txt: "text/plain; charset=utf-8",
    md: "text/markdown; charset=utf-8",
    csv: "text/csv; charset=utf-8",
  };

  return mimeTypes[extension || ""] || savedMimeType || "application/octet-stream";
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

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

    let fileQuery = supabase
      .from("knowledge_files")
      .select("id, owner_id, storage_path, file_name, mime_type")
      .eq("id", fileId);

    if (!isAdmin) {
      fileQuery = fileQuery.eq("owner_id", user.id);
    }

    const { data: file, error: fileError } = await fileQuery.single();

    if (fileError || !file) {
      return NextResponse.json(
        { error: "File not found or access denied" },
        { status: 404 }
      );
    }

    const { data: signed, error: signError } = await supabase.storage
      .from(BUCKET_NAME)
      .createSignedUrl(file.storage_path, SIGNED_URL_EXPIRY, {
        download: false,
      });

    if (signError || !signed?.signedUrl) {
      console.error("Signed URL error:", signError?.message);
      return NextResponse.json(
        { error: "Failed to generate file URL" },
        { status: 500 }
      );
    }

    const extension = file.file_name.split(".").pop()?.toLowerCase();

    return NextResponse.json({
      success: true,
      url: signed.signedUrl,
      fileName: file.file_name,
      mimeType: getMimeType(file.file_name, file.mime_type),
      previewSupported: ["pdf", "txt", "md", "csv"].includes(extension || ""),
      downloadOnly: ["doc", "docx"].includes(extension || ""),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";

    console.error("File URL error:", message);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
