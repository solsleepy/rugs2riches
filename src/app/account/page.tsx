import { redirect } from "next/navigation";

// The store's Shopify-hosted customer account portal manages authentication,
// addresses and orders. No customer credentials are handled by this storefront.
export default function AccountPage() {
  redirect("https://shopify.com/104258961792/account");
}
