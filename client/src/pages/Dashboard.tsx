import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  Link2,
  LogOut,
  Copy,
  ExternalLink,
  Trash2,
  Pencil,
  X,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";

import api from "../services/api";
import type { User } from "../types/auth.types";
import type { Url } from "../types/url.types";

interface DashboardProps {
  user: User;
  onLogout: () => void;
}

interface ApiErrorResponse {
  response?: { data?: { message?: string | string[] } };
}

function getErrorMessage(error: unknown): string {
  const message = (error as ApiErrorResponse).response?.data?.message;
  if (Array.isArray(message)) return message.join(", ");
  return message || "Something went wrong. Please try again.";
}

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

// Returns an error message, or an empty string if the URL is valid.
function validateUrl(value: string): string {
  const url = value.trim();
  if (!url) return "Enter a URL.";
  if (url.length > 2048) return "URL must be 2048 characters or fewer.";
  if (/\s/.test(url)) return "URL can't contain spaces.";
  if (!/^https?:\/\//i.test(url))
    return "URL must start with http:// or https://";

  try {
    const { hostname } = new URL(url);
    const isIpv6 = hostname.startsWith("[");
    const parts = hostname.replace(/\.$/, "").split(".");
    const hasDomain = parts.length > 1 && parts.every(Boolean);
    if (!isIpv6 && !hasDomain) {
      return "Enter a full domain, such as example.com";
    }
  } catch {
    return "This isn't a valid URL.";
  }
  return "";
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500";
const iconButton = `p-2 rounded-full text-slate-500 hover:bg-violet-100 hover:text-violet-700 disabled:opacity-40 disabled:cursor-not-allowed ${focusRing}`;

function Dashboard({ user, onLogout }: DashboardProps) {
  const [urls, setUrls] = useState<Url[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [originalUrl, setOriginalUrl] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  });
  const [editingUrl, setEditingUrl] = useState<Url | null>(null);
  const [editValue, setEditValue] = useState("");
  const [updating, setUpdating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [createError, setCreateError] = useState("");
  const [editError, setEditError] = useState("");
  const [confirmLogout, setConfirmLogout] = useState(false);

  // Fetch URLs belonging to the authenticated user.
  const fetchUrls = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/urls", { params: { page, limit } });
      const result = response.data.data ?? response.data;
      setUrls(result.urls);
      setPagination(result.pagination);
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchUrls();
  }, [fetchUrls]);

  const handleCreateUrl = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const error = validateUrl(originalUrl);
    setCreateError(error);
    if (error) return;
    setCreating(true);
    try {
      await api.post("/urls", { originalUrl: originalUrl.trim() });
      toast.success("Short URL created successfully");
      setOriginalUrl("");
      if (page === 1) await fetchUrls();
      else setPage(1);
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = async (shortUrl: string) => {
    try {
      await navigator.clipboard.writeText(shortUrl);
      toast.success("Short URL copied!");
    } catch {
      toast.error("Unable to copy URL");
    }
  };

  const handleOpenUrl = (url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleEditClick = (url: Url) => {
    setEditingUrl(url);
    setEditValue(url.originalUrl);
    setEditError("");
  };

  const handleUpdateUrl = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingUrl) return;
    const error = validateUrl(editValue);
    setEditError(error);
    if (error) return;
    setUpdating(true);
    try {
      await api.patch(`/urls/${editingUrl.id}`, {
        originalUrl: editValue.trim(),
      });
      toast.success("URL updated successfully");
      setEditingUrl(null);
      setEditValue("");
      await fetchUrls();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteUrl = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this shortened URL?"))
      return;
    setDeletingId(id);
    try {
      await api.delete(`/urls/${id}`);
      toast.success("URL deleted successfully");
      // If the current page becomes empty, go to the previous page.
      if (urls.length === 1 && page > 1) setPage((prev) => prev - 1);
      else await fetchUrls();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeletingId(null);
    }
  };

  // Click total covers only the loaded page.
  const totalClicksOnPage = useMemo(
    () => urls.reduce((total, url) => total + url.clickCount, 0),
    [urls],
  );
  // Used to scale each row's click bar.
  const maxClicks = Math.max(1, ...urls.map((url) => url.clickCount));

  return (
    <div className="min-h-screen bg-[#f1f0fb] text-slate-900">
      <header className="bg-[#1d1650] text-white">
        <nav className="max-w-5xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xl font-bold tracking-tight">
            <Link2 size={26} className="text-[#ffd84d]" />
            SnapLink
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden sm:block text-violet-200">{user.name}</span>
            <button
              onClick={() => setConfirmLogout(true)}
              className={`flex items-center gap-2 rounded-full border border-white/25 px-4 py-2 hover:bg-white/10 ${focusRing}`}
            >
              <LogOut size={16} />
              Log out
            </button>
          </div>
        </nav>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-14">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
            Make a long link short
          </h1>
          <form
            onSubmit={handleCreateUrl}
            noValidate
            className="mt-7 flex flex-col sm:flex-row gap-2 bg-white p-2 rounded-3xl sm:rounded-full"
          >
            <input
              type="url"
              aria-label="Long URL"
              value={originalUrl}
              onChange={(e) => {
                setOriginalUrl(e.target.value);
                setCreateError("");
              }}
              aria-invalid={!!createError}
              aria-describedby={createError ? "create-error" : undefined}
              placeholder="Paste your long URL"
              required
              maxLength={2048}
              className={`flex-1 min-w-0 rounded-full px-5 py-3 text-slate-900 ${focusRing}`}
            />
            <button
              type="submit"
              disabled={creating}
              className={`flex items-center justify-center gap-2 rounded-full bg-[#ffd84d] px-8 py-3 font-bold text-[#1d1650] hover:bg-[#ffe27a] disabled:opacity-60 ${focusRing}`}
            >
              {creating && <Loader2 size={18} className="animate-spin" />}
              {creating ? "Shortening..." : "Shorten URL"}
            </button>
          </form>
          {createError && (
            <p
              id="create-error"
              role="alert"
              className="mt-3 px-5 text-sm text-rose-300"
            >
              {createError}
            </p>
          )}
          <p className="mt-6 text-violet-200">
            <strong className="text-white">
              {pagination.total.toLocaleString()}
            </strong>{" "}
            total links,{" "}
            <strong className="text-white">
              {totalClicksOnPage.toLocaleString()}
            </strong>{" "}
            clicks on this page
          </p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold">Your links</h2>
          <button
            onClick={fetchUrls}
            disabled={loading}
            className={iconButton}
            title="Refresh"
            aria-label="Refresh"
          >
            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
          </button>
        </div>

        {loading ? (
          <div className="py-16 flex justify-center gap-3 text-slate-500">
            <Loader2 className="animate-spin" />
            Loading your links...
          </div>
        ) : urls.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-violet-300 py-16 text-center">
            <h3 className="font-bold text-lg">No links yet</h3>
            <p className="text-slate-500 mt-1">
              Paste a URL above to create your first one.
            </p>
          </div>
        ) : (
          <>
            <ul className="bg-white rounded-3xl divide-y divide-violet-100 overflow-hidden">
              {urls.map((url) => (
                <li
                  key={url.id}
                  className="p-5 flex flex-col md:flex-row md:items-center gap-4 hover:bg-violet-50/60"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-lg text-violet-700 break-all">
                      {url.shortUrl}
                    </p>
                    <p
                      className="text-sm text-slate-600 truncate"
                      title={url.originalUrl}
                    >
                      {url.originalUrl}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Created {formatDate(url.createdAt)}
                    </p>
                  </div>

                  <div className="md:w-36">
                    <p className="text-sm text-slate-500">
                      <strong className="text-xl text-slate-900 tabular-nums">
                        {url.clickCount.toLocaleString()}
                      </strong>{" "}
                      clicks
                    </p>
                    <div className="mt-1 h-1.5 rounded-full bg-violet-100">
                      <div
                        className="h-full rounded-full bg-violet-500"
                        style={{
                          width: `${(url.clickCount / maxClicks) * 100}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleCopy(url.shortUrl)}
                      title="Copy short URL"
                      aria-label="Copy short URL"
                      className={iconButton}
                    >
                      <Copy size={18} />
                    </button>
                    <button
                      onClick={() => handleOpenUrl(url.shortUrl)}
                      title="Open short URL"
                      aria-label="Open short URL"
                      className={iconButton}
                    >
                      <ExternalLink size={18} />
                    </button>
                    <button
                      onClick={() => handleEditClick(url)}
                      title="Edit URL"
                      aria-label="Edit URL"
                      className={iconButton}
                    >
                      <Pencil size={18} />
                    </button>
                    <button
                      onClick={() => handleDeleteUrl(url.id)}
                      disabled={deletingId === url.id}
                      title="Delete URL"
                      aria-label="Delete URL"
                      className={`p-2 rounded-full text-rose-500 hover:bg-rose-100 disabled:opacity-50 ${focusRing}`}
                    >
                      {deletingId === url.id ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <Trash2 size={18} />
                      )}
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex items-center justify-between text-sm text-slate-500">
              <p>
                Page {pagination.page} of {pagination.totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((prev) => prev - 1)}
                  disabled={page <= 1 || loading}
                  aria-label="Previous page"
                  className={iconButton}
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  onClick={() => setPage((prev) => prev + 1)}
                  disabled={page >= pagination.totalPages || loading}
                  aria-label="Next page"
                  className={iconButton}
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>
          </>
        )}
      </main>

      {editingUrl && (
        <div className="fixed inset-0 z-50 bg-[#1d1650]/60 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-title"
            className="bg-white rounded-3xl w-full max-w-lg p-6"
          >
            <div className="flex items-center justify-between mb-5">
              <h2 id="edit-title" className="text-xl font-bold">
                Edit link
              </h2>
              <button
                onClick={() => setEditingUrl(null)}
                aria-label="Close"
                className={iconButton}
              >
                <X size={22} />
              </button>
            </div>
            <form onSubmit={handleUpdateUrl} noValidate>
              <label
                htmlFor="edit-url"
                className="block text-sm font-medium mb-2"
              >
                Original URL
              </label>
              <input
                id="edit-url"
                type="url"
                value={editValue}
                onChange={(e) => {
                  setEditValue(e.target.value);
                  setEditError("");
                }}
                aria-invalid={!!editError}
                aria-describedby={editError ? "edit-error" : undefined}
                required
                maxLength={2048}
                className={`w-full border border-violet-200 rounded-xl px-4 py-3 ${focusRing}`}
              />
              <p
                id="edit-error"
                role="alert"
                className="min-h-6 mt-1 mb-3 text-sm text-rose-600"
              >
                {editError}
              </p>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingUrl(null)}
                  className={`px-5 py-2 rounded-full border border-slate-300 hover:bg-slate-50 ${focusRing}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className={`px-5 py-2 rounded-full bg-violet-600 text-white font-semibold hover:bg-violet-700 disabled:opacity-60 flex items-center gap-2 ${focusRing}`}
                >
                  {updating && <Loader2 size={16} className="animate-spin" />}
                  {updating ? "Saving..." : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmLogout && (
        <div
          className="fixed inset-0 z-50 bg-[#1d1650]/60 flex items-center justify-center p-4"
          onKeyDown={(e) => e.key === "Escape" && setConfirmLogout(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            className="bg-white rounded-3xl w-full max-w-sm p-6"
          >
            <h2 id="logout-title" className="text-xl font-bold">
              Log out?
            </h2>
            <p className="mt-2 text-slate-600">
              You'll need to sign in again to manage your links.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                autoFocus
                onClick={() => setConfirmLogout(false)}
                className={`px-5 py-2 rounded-full border border-slate-300 hover:bg-slate-50 ${focusRing}`}
              >
                Cancel
              </button>
              <button
                onClick={onLogout}
                className={`px-5 py-2 rounded-full bg-rose-600 text-white font-semibold hover:bg-rose-700 ${focusRing}`}
              >
                Log out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
