"use client";

import { useCallback, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import AdminBannersPanel from "@/components/features/admin/AdminBannersPanel";
import AdminBrandingPanel from "@/components/features/admin/AdminBrandingPanel";
import AdminFaqPanel from "@/components/features/admin/AdminFaqPanel";
import AdminOrdersPanel from "@/components/features/admin/AdminOrdersPanel";
import AdminProductsPanel from "@/components/features/admin/AdminProductsPanel";
import AdminPromoCodesPanel from "@/components/features/admin/AdminPromoCodesPanel";
import AdminToast, { type AdminToastMessage } from "@/components/features/admin/AdminToast";
import PendingLabel from "@/components/features/admin/PendingLabel";
import { createClient } from "@/lib/supabase/client";
import type {
  AdminBanner,
  AdminBranding,
  AdminFeedback,
  AdminFaqItem,
  AdminOrder,
  AdminProduct,
  AdminPromoCode,
} from "@/types/admin";

interface AdminOrdersClientProps {
  initialOrders: AdminOrder[];
  initialProducts: AdminProduct[];
  initialBanners: AdminBanner[];
  initialPromoCodes: AdminPromoCode[];
  initialFaqItems: AdminFaqItem[];
  initialBranding: AdminBranding;
}

type AdminTab = "ORDERS" | "PRODUCTS" | "BANNERS" | "PROMO_CODES" | "FAQ" | "BRANDING";

const TABS: Array<{ id: AdminTab; label: string }> = [
  { id: "ORDERS", label: "Orders" },
  { id: "PRODUCTS", label: "Products" },
  { id: "BANNERS", label: "Banners" },
  { id: "PROMO_CODES", label: "Promo Codes" },
  { id: "FAQ", label: "FAQ" },
  { id: "BRANDING", label: "Branding" },
];

/**
 * Top-level admin dashboard shell: page header (refresh/logout) + a
 * page-level tab switcher, delegating each tab's content to its own
 * panel (components/features/admin/). Previously a single ~600-line
 * file holding orders, product create/edit, and now (Phase 3) discounts
 * and banners too - split for the same reason ProductPlaceholder was
 * flagged as worth extracting: one file was accumulating every admin
 * concern regardless of whether they're related.
 */
export default function AdminOrdersClient({
  initialOrders,
  initialProducts,
  initialBanners,
  initialPromoCodes,
  initialFaqItems,
  initialBranding,
}: AdminOrdersClientProps) {
  const router = useRouter();
  const supabase = createClient();
  const [activeTab, setActiveTab] = useState<AdminTab>("ORDERS");
  const [feedback, setFeedback] = useState<AdminToastMessage | null>(null);
  const feedbackIdRef = useRef(0);
  const [isRefreshing, startRefresh] = useTransition();

  const handleFeedback = useCallback((next: AdminFeedback) => {
    feedbackIdRef.current += 1;
    setFeedback({ ...next, id: feedbackIdRef.current });
  }, []);
  const dismissFeedback = useCallback(() => setFeedback(null), []);

  function switchTab(tab: AdminTab) {
    setActiveTab(tab);
    setFeedback(null);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <main className="responsive-shell px-4 py-10 tablet:px-6 desktop:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-5xl uppercase text-cookie-brown-dark">Admin Dashboard</h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => startRefresh(() => router.refresh())}
            disabled={isRefreshing}
            aria-busy={isRefreshing}
            className="tap-target rounded-md border-2 border-cookie-brown px-4 font-semibold text-cookie-brown-dark disabled:cursor-wait"
          >
            <PendingLabel pending={isRefreshing} idle="Refresh" busy="Refreshing…" />
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="tap-target rounded-md border-[3px] border-cookie-brown bg-power-red px-4 font-semibold text-flour-white"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => switchTab(tab.id)}
            className={`tap-target rounded-md border-2 border-cookie-brown px-4 text-sm font-semibold ${
              activeTab === tab.id
                ? "bg-cookie-brown-dark text-flour-white"
                : "bg-flour-white text-cookie-brown-dark"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "ORDERS" ? (
        <AdminOrdersPanel initialOrders={initialOrders} onFeedback={handleFeedback} />
      ) : null}
      {activeTab === "PRODUCTS" ? (
        <AdminProductsPanel initialProducts={initialProducts} onFeedback={handleFeedback} />
      ) : null}
      {activeTab === "BANNERS" ? (
        <AdminBannersPanel initialBanners={initialBanners} onFeedback={handleFeedback} />
      ) : null}
      {activeTab === "PROMO_CODES" ? (
        <AdminPromoCodesPanel initialPromoCodes={initialPromoCodes} onFeedback={handleFeedback} />
      ) : null}
      {activeTab === "FAQ" ? (
        <AdminFaqPanel initialFaqItems={initialFaqItems} onFeedback={handleFeedback} />
      ) : null}
      {activeTab === "BRANDING" ? (
        <AdminBrandingPanel initialBranding={initialBranding} onFeedback={handleFeedback} />
      ) : null}

      <AdminToast feedback={feedback} onDismiss={dismissFeedback} />
    </main>
  );
}
