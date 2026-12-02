import { NextResponse, type NextRequest } from "next/server";

import { getCurrentUserFromRequest } from "@/lib/auth/session";
import {
  ImageUploadError,
  uploadImageToCloudinary,
} from "@/lib/cloudinary-image";

export async function POST(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request);
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  }

  if (user.role !== "admin") {
    return NextResponse.json(
      { error: "Administrator access required." },
      { status: 403 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Select a valid image file." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Select a valid image file." },
      { status: 400 },
    );
  }

  try {
    const imageUrl = await uploadImageToCloudinary(file, "kason-motors/hero");
    return NextResponse.json({ imageUrl }, { status: 201 });
  } catch (error) {
    if (!(error instanceof ImageUploadError) || error.status >= 500) {
      console.error("Failed to upload landing page hero image", error);
    }
    return NextResponse.json(
      {
        error:
          error instanceof ImageUploadError
            ? error.message
            : "Failed to upload hero image.",
      },
      { status: error instanceof ImageUploadError ? error.status : 500 },
    );
  }
}
