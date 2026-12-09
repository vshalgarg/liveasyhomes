"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { ApiError } from "@/lib/api/client";
import {
  deleteProperty,
  listAdminProperties,
  updateProperty,
} from "@/lib/api/properties";
import { buildListingUpdatePayload } from "@/lib/propertyForm";

function statusLabel(property) {
  if (property.isActive === false) return "Inactive";
  if (property.soldOut) return "Sold out";
  return "Active";
}

export default function AdminListings() {
  const { ready, isAuthenticated, isAdmin, openAuth, logout, user } = useAuth();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const content = await listAdminProperties();
      setListings(content);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not load listings. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready && isAuthenticated && isAdmin) {
      load();
    } else if (ready) {
      setLoading(false);
    }
  }, [ready, isAuthenticated, isAdmin, load]);

  async function toggleActive(property) {
    setBusyId(property.id);
    setError("");
    try {
      const updated = await updateProperty(
        property.id,
        buildListingUpdatePayload(property, { isActive: property.isActive === false })
      );
      setListings((current) =>
        current.map((item) => (item.id === property.id ? { ...item, ...updated } : item))
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not update this listing."
      );
    } finally {
      setBusyId("");
    }
  }

  async function remove(property) {
    const confirmed = window.confirm(
      `Delete “${property.title}”? This cannot be undone.`
    );
    if (!confirmed) return;
    setBusyId(property.id);
    setError("");
    try {
      await deleteProperty(property.id);
      setListings((current) => current.filter((item) => item.id !== property.id));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not delete this listing."
      );
    } finally {
      setBusyId("");
    }
  }

  if (!ready) {
    return (
      <div className="rounded-3xl bg-white p-8 shadow-xl ring-1 ring-[#EFE7DF] text-sm text-gray-500">
        Checking admin access…
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="rounded-3xl bg-white p-8 shadow-xl ring-1 ring-[#EFE7DF]">
        <h2 className="text-2xl font-serif text-[#2B2118]">Admin login required</h2>
        <p className="mt-2 text-gray-600">
          Sign in with an administrator account to manage listings.
        </p>
        <button
          type="button"
          onClick={() => openAuth("login")}
          className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#2B1D13] px-6 text-sm font-medium text-white hover:bg-[#3a2a1e] transition"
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
          Signed in as {user?.email || "this account"}, but only admin users can
          manage listings.
        </p>
        <button
          type="button"
          onClick={() => logout()}
          className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#2B1D13] px-6 text-sm font-medium text-white hover:bg-[#3a2a1e] transition"
        >
          Switch account
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-gray-600">
          {loading ? "Loading listings…" : `${listings.length} listing${listings.length === 1 ? "" : "s"}`}
        </p>
        <Link
          href="/admin/properties/add"
          className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#2B1D13] px-6 text-sm font-medium text-white hover:bg-[#3a2a1e] transition"
        >
          Add listing
        </Link>
      </div>

      {error && (
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      {!loading && listings.length === 0 && (
        <div className="rounded-3xl bg-white p-8 shadow-xl ring-1 ring-[#EFE7DF] text-gray-600">
          No listings yet. Add the first one to publish it on the site.
        </div>
      )}

      <ul className="space-y-4">
        {listings.map((property) => {
          const busy = busyId === property.id;
          return (
            <li
              key={property.id}
              className="rounded-3xl bg-white p-5 shadow-xl ring-1 ring-[#EFE7DF] sm:p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-[0.16em] text-[#B08B6D]">
                    {statusLabel(property)}
                  </p>
                  <h2 className="mt-1 text-xl font-serif text-[#2B2118]">
                    {property.title}
                  </h2>
                  <p className="mt-1 text-sm text-gray-600">{property.location}</p>
                  <p className="mt-2 text-sm text-[#8A6A55]">{property.price}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/admin/properties/${encodeURIComponent(property.id)}/edit`}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#D7CEC7] px-4 text-sm font-medium text-[#2B2118] hover:bg-[#F8F5F1] transition"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => toggleActive(property)}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#D7CEC7] px-4 text-sm font-medium text-[#2B2118] hover:bg-[#F8F5F1] transition disabled:opacity-60"
                  >
                    {property.isActive === false ? "Make active" : "Make inactive"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => remove(property)}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#8B3A3A] px-4 text-sm font-medium text-white hover:bg-[#722f2f] transition disabled:opacity-60"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
