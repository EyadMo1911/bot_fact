
import { Suspense } from "react";
import UpdatePasswordClient from "./UpdatePasswordClient";

export default function UpdatePasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7FAF7]" />}>
      <UpdatePasswordClient />
    </Suspense>
  );
}
