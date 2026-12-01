import { redirect } from "next/navigation";

export default function AdminPortalRootRedirect() {
  redirect("/admin/login");
}
