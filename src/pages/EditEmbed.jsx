import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import axiosInstance from "../api/axiosInstance";
import { toast } from "react-toastify";
import { formatErrorMessage } from "../utils/errorMessage";
import ToggleSwitch from "../components/ToggleSwitch";


import EmbedAppPreview from "../components/EmbedAppPreview";
import EmbedCategoryPicker from "../components/EmbedCategoryPicker";
import { validateUniversalEmbed } from "../utils/universalEmbed";

const EditEmbed = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [loadedId, setLoadedId] = useState(null);
  const fetching = loadedId !== id;
  const [originalCode, setOriginalCode] = useState("");
  const [renderMode, setRenderMode] = useState("legacy");
  const [form, setForm] = useState({
    title: "",
    embedCode: "",
    shareUrl: "",
    height: 250,
    width: "",
    autoSize: false,
    widthMode: "contain",
    paddingHorizontal: 8,
    paddingVertical: 8,
    alignment: "center",
    positionAfterNews: 5,
    isEnabled: true,
    categories: [],
  });

  const [categories, setCategories] = useState([]);
  const [categoriesReady, setCategoriesReady] = useState(false);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await axiosInstance.get("/categories?includeHidden=true");
        const payload = res?.data?.data ?? res?.data;
        const list = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.results)
            ? payload.results
            : [];

        setCategories(list);
        setCategoriesReady(true);
      } catch (error) {
        setCategories([]);
        console.error("Failed to load categories", {
          status: error?.response?.status,
          data: error?.response?.data,
          message: error?.message,
        });
        toast.error(formatErrorMessage(error, "Failed to load categories"));
      }
    };
    fetchCategories();
  }, []);

  useEffect(() => {
    let active = true;
    axiosInstance.get(`/embeds/${id}/source`)
      .then((res) => {
        if (!active) return;
        const data = res.data.data;
        if (!data) throw new Error("Embed details are missing");
        setOriginalCode(data.embedCode || "");
        setRenderMode(data.renderMode || "legacy");
        setForm({
          title: data.title || "",
          embedCode: data.embedCode || "",
          shareUrl: data.shareUrl || "",
          height: Math.max(80, Math.min(4000, Number(data.height) || 250)),
          width: data.width ?? "",
          autoSize: data.autoSize === true,
          widthMode: data.widthMode ?? "contain",
          paddingHorizontal: data.paddingHorizontal ?? 8,
          paddingVertical: data.paddingVertical ?? 8,
          alignment: data.alignment ?? "center",
          positionAfterNews: data.positionAfterNews !== undefined ? data.positionAfterNews : 5,
          isEnabled: data.isEnabled ?? true,
          categories: data.categories ? data.categories.map(c => c._id || c) : [],
        });
        setLoadedId(id);
      })
      .catch((error) => {
        if (!active) return;
        toast.error(formatErrorMessage(error, "Failed to load embed details"));
        navigate("/embeds");
      });
    return () => { active = false; };
  }, [id, navigate]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!categoriesReady) { toast.error("Categories are not loaded. Please reload before saving."); return; }
    if (!form.title.trim() || !form.embedCode.trim()) {
      toast.error("Title and Embed Code are required");
      return;
    }

    const sourceChanged = form.embedCode !== originalCode;
    if (sourceChanged) {
      const sourceError = validateUniversalEmbed(form.embedCode);
      if (sourceError) { toast.error(sourceError); return; }
    }

    try {
      setLoading(true);
      await axiosInstance.put(`/embeds/${id}`, {
        title: form.title,
        ...(sourceChanged ? { embedCode: form.embedCode, renderMode: "isolated" } : {}),
        shareUrl: form.shareUrl.trim(),
        height: Number(form.height),
        width: form.width === "" ? null : Number(form.width),
        autoSize: form.autoSize,
        widthMode: form.widthMode,
        paddingHorizontal: Number(form.paddingHorizontal),
        paddingVertical: Number(form.paddingVertical),
        alignment: form.alignment,
        positionAfterNews: Number(form.positionAfterNews),
        isEnabled: form.isEnabled,
        categories: form.categories || [],
      });

      toast.success("Embed card updated successfully");
      navigate("/embeds");
    } catch (error) {
      toast.error(formatErrorMessage(error, "Failed to update embed card"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout title="Edit Embed Code">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <div className="flex-1 bg-white rounded-2xl shadow-sm border border-red-100 p-6 w-full lg:max-w-3xl">
        {fetching ? (
          <p className="text-center text-slate-500 py-10 font-bold">Loading details...</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Title</label>
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                required
                placeholder="e.g. Twitter/X Feed Widget"
                className="w-full border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-red-500"
              />
              <p className="text-xs text-slate-500 mt-1">For internal identification in admin lists.</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Embed HTML Code</label>
              <textarea
                name="embedCode"
                value={form.embedCode}
                onChange={handleChange}
                required
                rows="6"
                placeholder="Paste <iframe>, <script> block, HTML, or a direct URL link here..."
                className="w-full border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-red-500 font-mono text-sm"
              />
              <p className="text-xs text-slate-500 mt-1">HTML, external scripts, inline scripts, iframes and HTTPS URLs are accepted (up to 256 KB).</p>
              {renderMode === "isolated" || form.embedCode !== originalCode ? (
                <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Only publish code from a source you trust. This universal widget requires the updated mobile renderer; older apps display an update notice if enabled.</p>
              ) : (
                <p className="mt-2 text-xs text-slate-500">Existing legacy widget. Changes to title, sizing or categories alone preserve its current mobile behavior. Changing the code saves it as a universal widget.</p>
              )}
            </div>

            <div className="space-y-3 rounded-xl border border-slate-200 p-4">
            <label className="block text-sm font-semibold text-slate-700">Display sizing</label>
            <select name="sizingMode" value={form.autoSize ? "auto" : "manual"} onChange={(e) => setForm(prev => ({ ...prev, autoSize: e.target.value === "auto" }))} className="w-full rounded-lg border px-3 py-2">
              <option value="manual">Custom / fixed height</option>
              <option value="auto">Auto Fit (supported HTML)</option>
            </select>
            <label className="block text-sm font-semibold text-slate-700">Widget design width (px, optional)</label>
            <input name="width" type="number" min="50" max="2000" step="1" value={form.width} onChange={handleChange} placeholder="Automatic / full available width" className="w-full rounded-lg border px-3 py-2" />
            <label className="block text-sm font-semibold text-slate-700">Width display mode</label>
            <select name="widthMode" value={form.widthMode} onChange={handleChange} className="w-full rounded-lg border px-3 py-2">
              <option value="contain">Fit Inside — scale down only</option>
              <option value="fill">Full Width — scale up or down</option>
              <option value="original">Original Size — scroll if wider than card</option>
            </select>
            <div className="grid grid-cols-2 gap-3">
              {[["paddingHorizontal", "Horizontal padding"], ["paddingVertical", "Vertical padding"]].map(([name, label]) => (
                <label key={name} className="block text-sm font-semibold text-slate-700">
                  {label} (px)
                  <input name={name} type="number" min="0" max="50" step="1" required value={form[name]} onChange={handleChange} className="mt-1 w-full rounded-lg border px-3 py-2" />
                </label>
              ))}
            </div>
            <label className="block text-sm font-semibold text-slate-700">Content alignment</label>
            <select name="alignment" value={form.alignment} onChange={handleChange} className="w-full rounded-lg border px-3 py-2">
              <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
            </select>
            <button type="button" onClick={() => setForm(prev => ({ ...prev, autoSize: false, width: "", height: 250, widthMode: "contain", paddingHorizontal: 8, paddingVertical: 8, alignment: "center" }))} className="text-sm font-semibold text-slate-600 underline">Reset display settings</button>
            <p className="text-xs text-slate-500">Auto Fit measures outer content; remote iframe content may require manual height.</p>
            { /cdorgapi\.b-cdn\.net\/widgets\/(?:score|v?matchlist)\.js/i.test(form.embedCode) && <button type="button" onClick={() => setForm(prev => ({ ...prev, autoSize: true, width: "", widthMode: "fill", paddingHorizontal: 0, paddingVertical: 0, alignment: "center", height: /\/vmatchlist\.js/i.test(prev.embedCode) ? 620 : 320 }))} className="text-sm font-bold text-red-600 underline">Use CricketData recommended sizing</button> }
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Fallback / Manual Height (px)</label>
                <input
                  name="height"
                  type="number"
                  min="80"
                max="4000"
                step="1"
                  value={form.height}
                  onChange={handleChange}
                  required
                  className="w-full border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-red-500"
                />
                <p className="text-xs text-slate-500 mt-1">Used in Manual mode or when Auto Fit cannot measure the content.</p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Show after how many news items?</label>
                <input
                  name="positionAfterNews"
                  type="number"
                  min="0"
                  value={form.positionAfterNews}
                  onChange={handleChange}
                  required
                  className="w-full border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-red-500"
                />
                <p className="text-xs text-slate-500 mt-1">Set to 0 to show at the very top of the feed, or 5 to show after 5 news items.</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Share URL (Optional)</label>
              <input type="url" name="shareUrl" value={form.shareUrl} onChange={handleChange} placeholder="https://example.com/content" className="w-full border rounded-xl px-4 py-3" />
              <p className="text-xs text-slate-500 mt-1">Public link sent when sharing this embed.</p>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Target Categories</label>
              <EmbedCategoryPicker categories={categories} value={form.categories} ready={categoriesReady} onChange={(values) => setForm((prev) => ({ ...prev, categories: values }))} />
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4">
              <div>
                <p className="font-bold text-slate-800">Display Embed In App</p>
                <p className="text-xs text-slate-500">Turn off to hide embed in the app.</p>
              </div>
              <ToggleSwitch
                checked={form.isEnabled}
                onChange={(checked) => setForm((prev) => ({ ...prev, isEnabled: checked }))}
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-3 border-t border-slate-100">
              <button
                type="submit"
                disabled={loading || !categoriesReady}
                className="flex-1 bg-red-500 text-white py-3 rounded-xl font-bold hover:bg-red-600 disabled:opacity-60"
              >
                {loading ? "Saving..." : "Update Embed"}
              </button>
              <button
                type="button"
                onClick={() => navigate("/embeds")}
                className="px-6 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
        </div>

        {!fetching && (
          <div className="w-full shrink-0 lg:sticky lg:top-5 lg:w-[390px]">
            <EmbedAppPreview form={form} />
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default EditEmbed;
