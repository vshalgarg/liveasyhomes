"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AddPropertyForm from "@/components/listings/AddPropertyForm";
import { useAuth } from "@/components/auth/AuthProvider";
import { ApiError } from "@/lib/api/client";
import { getProperty } from "@/lib/api/properties";
import { propertyToFormValues } from "@/lib/propertyForm";

export default function AdminEditPropertyGate({ propertyId }) {
  const { ready, isAuthenticated, isAdmin, openAuth, logout, user } = useAuth();
  const [initialValues, setInitialValues] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready || !isAuthenticated || !isAdmin || !propertyId) return undefined;
    let cancelled = false;

    async function load() {
      try {
        const property = await getProperty(propertyId, { auth: true });
        if (!cancelled) setInitialValues(propertyToFormValues(property));
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Could not load this listing."
          );
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [ready, isAuthenticated, isAdmin, propertyId]);

  if (!ready || (isAuthenticated && isAdmin && !initialValues && !error)) {
    return (
      <div className="rounded-3xl bg-white p-8 shadow-xl ring-1 ring-[#EFE7DF] text-sm text-gray-500">
        Loading listing…
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="rounded-3xl bg-white p-8 shadow-xl ring-1 ring-[#EFE7DF]">
        <h2 className="text-2xl font-serif text-[#2B2118]">Admin login required</h2>
        <button
          type="button"
          onClick={() => openAuth("login")}
          className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#2B1D13] px-6 text-sm font-medium text-white"
        >
          Log in as admin
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="rounded-3xl bg-white p-8 shadow-xl ring-1 ring-[#EFE7DF]">
        <h2 className="text-2xl font-serif text-[#2B2118]">Access denied</h2>
        <p className="mt-2 text-gray-600">
          Signed in as {user?.email || "this account"}. Only admin users can edit listings.
        </p>
        <button
          type="button"
          onClick={() => logout()}
          className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#2B1D13] px-6 text-sm font-medium text-white"
        >
          Switch account
        </button>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-3xl bg-white p-8 shadow-xl ring-1 ring-[#EFE7DF]">
        <p className="text-red-700">{error}</p>
        <Link
          href="/admin/properties"
          className="mt-6 inline-flex min-h-[48px] items-center text-sm font-medium text-[#8A6A55]"
        >
          Back to listings
        </Link>
      </div>
    );
  }

  return (
    <AddPropertyForm
      requireAuth
      requireAdmin
      mode="edit"
      propertyId={propertyId}
      initialValues={initialValues}
    />
  );
}
