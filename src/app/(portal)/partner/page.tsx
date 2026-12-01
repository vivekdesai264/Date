import { redirect } from "next/navigation";

export default function PartnerPortalRootRedirect() {
  redirect("/partner/login");
}
