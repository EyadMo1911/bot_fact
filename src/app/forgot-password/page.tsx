
import { Suspense } from "react";
import ForgotPasswordClient from "./ForgotPasswordClient";

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F8F5]" />}>
      <ForgotPasswordClient />
    </Suspense>
  );
}
