import { redirect } from "next/navigation";

/** Privacy lives on the Terms & Privacy page, its first half. */
export default function PrivacyPage() {
  redirect("/terms#privacy");
}
