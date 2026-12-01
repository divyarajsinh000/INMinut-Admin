import { API_ORIGIN } from "../config/env";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import axiosInstance from "../api/axiosInstance";
import { toast } from "react-toastify";
import { formatErrorMessage } from "../utils/errorMessage";
import MediaPreview from "../components/MediaPreview";
import ImageCropModal from "../components/ImageCropModal";
import ToggleSwitch from "../components/ToggleSwitch";

const API_BASE_URL = API_ORIGIN;

const getImageUrl = (url) => {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  return `${API_BASE_URL}${url}`;
};

const getCityIds = (cities = []) => {
  if (!Array.isArray(cities)) return [];
  return cities.map((city) => (typeof city === "string" ? city : city?._id)).filter(Boolean);
};

const EditAdvertisement = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [cities, setCities] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [bannerImage, setBannerImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [originalPreview, setOriginalPreview] = useState("");
  const [cropFile, setCropFile] = useState(null);
  const [form, setForm] = useState({
    name: "",
    label: "Advertisement",
    redirectUrl: "",
    cities: [],
    categories: [],
    positionAfterNews: 4,
    height: 250,
    isEnabled: true,
  });

  const fetchCities = async () => {
    try {
      const res = await axiosInstance.get("/locations/cities");
      setCities(res.data.data || []);
    } catch (error) {
      toast.error(formatErrorMessage(error, "Failed to load cities"));
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await axiosInstance.get("/categories?includeHidden=true");
      setCategories(res.data.data || []);
    } catch (error) {
      toast.error(formatErrorMessage(error, "Failed to load categories"));
    }
  };

  const fetchAdvertisement = async () => {
    try {
      const res = await axiosInstance.get(`/advertisements/${id}`);
      const ad = res.data.data;
      setForm({
        name: ad.name || "",
        label: ad.label || "Advertisement",
        redirectUrl: ad.redirectUrl || "",
        cities: getCityIds(ad.cities),
        categories: getCityIds(ad.categories),
        positionAfterNews: ad.positionAfterNews !== undefined ? ad.positionAfterNews : 4,
        height: Number(ad.height) || 250,
        isEnabled: Boolean(ad.isEnabled),
      });
      setPreview(getImageUrl(ad.bannerImage));
      setOriginalPreview(getImageUrl(ad.bannerImage));
    } catch (error) {
      toast.error(formatErrorMessage(error, "Failed to load advertisement"));
    } finally {
      setFetching(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (name === "cities" || name === "categories") {
      const values = Array.from(e.target.selectedOptions).map((option) => option.value);
      setForm((prev) => ({ ...prev, [name]: values }));
      return;
    }

    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select only image file");
      e.target.value = "";
      return;
    }

    setCropFile(file);
    e.target.value = "";
  };

  const handleCropDone = (croppedFile) => {
    setBannerImage(croppedFile);

    setCropFile(null);
  };

  const handleUseOriginalImage = () => {
    if (!cropFile) return;
    setBannerImage(cropFile);

    setCropFile(null);
  };

  useEffect(() => {
    if (!bannerImage) return;
    const url = URL.createObjectURL(bannerImage);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [bannerImage]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("name", form.name);
      formData.append("label", form.label);
      formData.append("redirectUrl", form.redirectUrl);
      formData.append("cities", JSON.stringify(form.cities || []));
      formData.append("categories", JSON.stringify(form.categories || []));
      formData.append("positionAfterNews", form.positionAfterNews);
      formData.append("height", Number(form.height));
      formData.append("isEnabled", form.isEnabled);
      if (bannerImage) formData.append("bannerImage", bannerImage);

      await axiosInstance.put(`/advertisements/${id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast.success("Advertisement updated successfully");
      navigate("/advertisements");
    } catch (error) {
      toast.error(formatErrorMessage(error, "Failed to update advertisement"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCities();
    fetchCategories();
    fetchAdvertisement();
  }, [id]);

  if (fetching) {
    return <AdminLayout title="Edit Advertisement"><p className="text-center text-slate-500 py-10 font-bold">Loading...</p></AdminLayout>;
  }

  return (
    <AdminLayout title="Edit Advertisement">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <div className="flex-1 bg-white rounded-2xl shadow-sm border border-red-100 p-6 w-full lg:max-w-3xl">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Name</label>
            <input name="name" value={form.name} onChange={handleChange} required className="w-full border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-red-500" />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Label</label>
            <input name="label" value={form.label} onChange={handleChange} className="w-full border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-red-500" />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Redirect URL</label>
            <input name="redirectUrl" value={form.redirectUrl} onChange={handleChange} required className="w-full border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-red-500" />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Cities</label>
            <select
              name="cities"
              value={form.cities || []}
              onChange={handleChange}
              multiple
              className="w-full min-h-36 border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-red-500"
            >
              {cities.map((city) => (
                <option key={city._id} value={city._id}>
                  {city.name}
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500 mt-1">Hold Ctrl on Windows to select multiple cities. Leave empty to show this ad to all city users.</p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Target Categories</label>
            <select
              name="categories"
              value={form.categories || []}
              onChange={handleChange}
              multiple
              className="w-full min-h-36 border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-red-500"
            >
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500 mt-1">Hold Ctrl (or Cmd) to select multiple. Leave empty to show in all categories.</p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-sm font-semibold text-slate-700">Automatic Image Height</p>
              <p className="mt-1 text-xs text-slate-500">The image fills the card width and keeps its original proportions. No manual height is required.</p>
            </div>

            <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Show after how many news?</label>
            <input name="positionAfterNews" type="number" min="0" value={form.positionAfterNews} onChange={handleChange} className="w-full border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-red-500" />
              <p className="text-xs text-slate-500 mt-1">Set 0 for the top of the feed.</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Banner Image</label>
            <input type="file" accept="image/*" onChange={handleFileChange} className="w-full border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-red-500" />
            {preview && (
              <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <MediaPreview src={preview} type="image" name={bannerImage?.name || "Advertisement banner"} showName className="h-72" />
                {bannerImage && <button type="button" disabled={loading} onClick={() => { setBannerImage(null); setPreview(originalPreview); }} className="mt-2 rounded-xl px-3 py-2 text-sm font-bold text-red-600 hover:bg-red-50">Discard new image</button>}
                {!bannerImage && <p className="mt-2 text-xs text-slate-500">A banner image is required. Choose a new image to replace the saved banner.</p>}
                <p className="mt-2 text-xs font-semibold text-slate-500">
                  Use crop before saving. You can also use original image from crop popup.
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4">
            <div>
              <p className="font-bold text-slate-800">Advertisement Status</p>
              <p className="text-xs text-slate-500">Turn off to hide advertisement in the app feed.</p>
            </div>
            <ToggleSwitch
              checked={form.isEnabled}
              onChange={(checked) => setForm((prev) => ({ ...prev, isEnabled: checked }))}
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button type="submit" disabled={loading} className="flex-1 bg-red-500 text-white py-3 rounded-xl font-bold hover:bg-red-600 disabled:opacity-60">
              {loading ? "Saving..." : "Update Advertisement"}
            </button>
            <button type="button" onClick={() => navigate("/advertisements")} className="px-6 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200">
              Cancel
            </button>
          </div>
        </form>
        </div>

        <div className="w-full shrink-0 lg:sticky lg:top-5 lg:w-[390px]">
          <div className="w-full rounded-[30px] border-4 border-slate-300 bg-slate-100 p-4 shadow-xl">
            <div className="mb-2 text-center">
              <span className="text-[11px] font-black uppercase tracking-widest text-slate-500">
                Live app preview
              </span>
            </div>

            <div className="h-[690px] overflow-y-auto rounded-[24px] bg-[#F8FAFC] p-2">
              <div className="overflow-hidden rounded-[24px] border border-[#E2E8F0] bg-white shadow-[0_12px_28px_rgba(14,165,233,0.14)]">
                <div
                  className="relative w-full overflow-hidden bg-slate-100"
                  style={preview ? undefined : { aspectRatio: "332 / 250" }}
                >
                  {preview ? (
                    <img
                      src={preview}
                      alt={form.name || "Advertisement preview"}
                      className="block w-full h-auto"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center px-6 text-center text-sm font-bold text-slate-400">
                      Select a banner image to preview the advertisement.
                    </div>
                  )}

                  <span className="absolute left-3 top-3 rounded-full bg-black/65 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white">
                    {form.label?.trim() || "Advertisement"}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-black text-slate-900">
                      {form.name?.trim() || "Advertisement title"}
                    </p>
                    <p className="mt-1 truncate text-[11px] font-semibold text-slate-400">
                      {form.redirectUrl?.trim() || "Tap opens the advertisement link"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1 rounded-xl bg-[#F97316] px-3 py-2 text-[11px] font-black text-white">
                    <span>OPEN</span>
                    <span aria-hidden="true">→</span>
                  </div>
                </div>
              </div>

              <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-white p-3 text-center text-xs font-semibold text-slate-500">
                Image height adjusts automatically to its original aspect ratio.
              </div>
            </div>
          </div>
        </div>
      </div>

      <ImageCropModal
        file={cropFile}
        title="Crop Advertisement Banner"
        aspect={undefined}
        cropShape="rect"
        onCropDone={handleCropDone}
        onUseOriginal={handleUseOriginalImage}
        onCancel={() => setCropFile(null)}
      />
    </AdminLayout>
  );
};

export default EditAdvertisement;
