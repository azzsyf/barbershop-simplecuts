"use client";

import React, { useState, useEffect, useCallback } from "react";
import Toast, { ToastData } from "@/components/Toast";
import ConfirmModal from "@/components/ConfirmModal";
import {
  Scissors,
  RefreshCw,
  MessageCircle,
  Trash2,
  Lock,
  LogOut,
  Calendar,
  Settings,
  ListChecks,
  Save,
  Plus,
  X,
  Banknote,
  Clock,
  KeyRound,
  Eye,
  EyeOff,
  Search,
  Users,
  CheckCircle2,
  Wallet,
  Sparkles,
  Phone,
  ShieldCheck,
} from "lucide-react";

const DEFAULT_ADMIN_PIN = "1234";

const HARI_LIST = [
  { index: 1, name: "Senin" },
  { index: 2, name: "Selasa" },
  { index: 3, name: "Rabu" },
  { index: 4, name: "Kamis" },
  { index: 5, name: "Jumat" },
  { index: 6, name: "Sabtu" },
  { index: 0, name: "Minggu" },
];

type OperatingHoursMap = Record<number, { label: string; slots: string[] }>;

const DEFAULT_OPERATING_HOURS: OperatingHoursMap = {
  0: {
    label: "09:00 - 22:00 WIB",
    slots: [
      "09:00",
      "10:00",
      "11:00",
      "13:00",
      "14:00",
      "15:00",
      "16:00",
      "17:00",
      "19:00",
      "20:00",
      "21:00",
    ],
  },
  1: {
    label: "10:00 - 21:00 WIB",
    slots: [
      "10:00",
      "11:00",
      "12:00",
      "13:00",
      "14:00",
      "15:00",
      "16:00",
      "17:00",
      "19:00",
      "20:00",
    ],
  },
  2: {
    label: "10:00 - 21:00 WIB",
    slots: [
      "10:00",
      "11:00",
      "12:00",
      "13:00",
      "14:00",
      "15:00",
      "16:00",
      "17:00",
      "19:00",
      "20:00",
    ],
  },
  3: {
    label: "10:00 - 21:00 WIB",
    slots: [
      "10:00",
      "11:00",
      "12:00",
      "13:00",
      "14:00",
      "15:00",
      "16:00",
      "17:00",
      "19:00",
      "20:00",
    ],
  },
  4: {
    label: "10:00 - 21:00 WIB",
    slots: [
      "10:00",
      "11:00",
      "12:00",
      "13:00",
      "14:00",
      "15:00",
      "16:00",
      "17:00",
      "19:00",
      "20:00",
    ],
  },
  5: {
    label: "13:00 - 22:00 WIB",
    slots: [
      "13:00",
      "14:00",
      "15:00",
      "16:00",
      "17:00",
      "19:00",
      "20:00",
      "21:00",
    ],
  },
  6: {
    label: "09:00 - 22:00 WIB",
    slots: [
      "09:00",
      "10:00",
      "11:00",
      "13:00",
      "14:00",
      "15:00",
      "16:00",
      "17:00",
      "19:00",
      "20:00",
      "21:00",
    ],
  },
};

interface BookingItem {
  rowIndex: string | number;
  id: string;
  nama: string;
  noWa: string;
  tanggal: string;
  jam: string;
  tarif: number;
  status: string;
}

const formatRp = (n: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);

function normalizeWaNumber(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  if (digits.startsWith("62")) return digits;
  return "62" + digits;
}

export default function AdminBookingsPage() {
  const [authorized, setAuthorized] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [currentAdminPin, setCurrentAdminPin] = useState(DEFAULT_ADMIN_PIN);
  const [deleteTarget, setDeleteTarget] = useState<BookingItem | null>(null);

  // Toast state
  const [toast, setToast] = useState<ToastData | null>(null);
  const showToast = useCallback(
    (type: "success" | "error", message: string) => {
      setToast({ id: Date.now() + Math.random(), type, message });
    },
    [],
  );

  // Menu aktif: "bookings" | "settings"
  const [activeMenu, setActiveMenu] = useState<"bookings" | "settings">(
    "bookings",
  );

  // State Antrean
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [updatingRow, setUpdatingRow] = useState<string | number | null>(null);
  const [filterDate, setFilterDate] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // State Pengaturan Tarif, Keterangan & Jadwal Buka
  const [tarifSetting, setTarifSetting] = useState("15000");
  const [keteranganSetting, setKeteranganSetting] = useState("");
  const [operatingHours, setOperatingHours] = useState<OperatingHoursMap>(
    DEFAULT_OPERATING_HOURS,
  );
  const [newSlotInputs, setNewSlotInputs] = useState<Record<number, string>>(
    {},
  );
  const [savingSettings, setSavingSettings] = useState(false);

  // State Ganti Password / PIN Admin
  const [oldPinInput, setOldPinInput] = useState("");
  const [newPinInput, setNewPinInput] = useState("");
  const [confirmPinInput, setConfirmPinInput] = useState("");
  const [showPins, setShowPins] = useState(false);
  const [changingPin, setChangingPin] = useState(false);

  useEffect(() => {
    const savedAuth = sessionStorage.getItem("barber_admin_auth");
    if (savedAuth === "true") {
      setAuthorized(true);
    }
    const localToday = new Date().toLocaleDateString("en-CA");
    setFilterDate(localToday);
  }, []);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/bookings", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || "Gagal memuat data booking");
      }
      if (json.data) {
        const sorted = [...json.data].sort((a, b) =>
          `${a.tanggal} ${a.jam}`.localeCompare(`${b.tanggal} ${b.jam}`),
        );
        setBookings(sorted);
      }
    } catch (err: any) {
      console.error("Gagal memuat data booking:", err);
      showToast("error", err?.message || "Gagal memuat data antrean.");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      const json = await res.json();
      if (json.data) {
        setTarifSetting(String(json.data.tarif ?? 15000));
        setKeteranganSetting(json.data.keterangan || "");
        if (json.data.adminPin) {
          setCurrentAdminPin(String(json.data.adminPin));
        }
        if (json.data.operatingHours) {
          setOperatingHours(json.data.operatingHours);
        }
      }
    } catch (err) {
      console.error("Gagal memuat pengaturan:", err);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    if (authorized) {
      fetchBookings();
    }
  }, [authorized, fetchBookings]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    let expectedPin = currentAdminPin;
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      const json = await res.json();
      if (json?.data?.adminPin) {
        expectedPin = String(json.data.adminPin);
        setCurrentAdminPin(expectedPin);
      }
    } catch {
      // gunakan currentAdminPin yang sudah dimuat
    }

    if (pinInput === expectedPin) {
      sessionStorage.setItem("barber_admin_auth", "true");
      setAuthorized(true);
      setPinError("");
      showToast("success", "Berhasil masuk ke panel admin.");
    } else {
      setPinError("Password / PIN salah. Coba lagi.");
      showToast("error", "Password / PIN admin tidak sesuai.");
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("barber_admin_auth");
    setAuthorized(false);
    setPinInput("");
  };

  const handleStatusChange = async (
    rowIndex: string | number,
    newStatus: string,
  ) => {
    setUpdatingRow(rowIndex);
    try {
      const res = await fetch("/api/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rowIndex, status: newStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Gagal memperbarui status");
      }
      setBookings((prev) =>
        prev.map((item) =>
          item.rowIndex === rowIndex ? { ...item, status: newStatus } : item,
        ),
      );
      showToast("success", `Status diubah menjadi ${newStatus}.`);
    } catch (err: any) {
      showToast("error", err?.message || "Gagal memperbarui status.");
    } finally {
      setUpdatingRow(null);
    }
  };

  const handleDelete = (item: BookingItem) => {
    setDeleteTarget(item);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const item = deleteTarget;

    setUpdatingRow(item.rowIndex);
    try {
      const res = await fetch("/api/bookings", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rowIndex: item.rowIndex }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Gagal menghapus booking");
      }
      setDeleteTarget(null);
      await fetchBookings();
      showToast("success", `Booking ${item.nama} (${item.id}) dihapus.`);
    } catch (err: any) {
      showToast("error", err?.message || "Gagal menghapus booking.");
    } finally {
      setUpdatingRow(null);
    }
  };

  const toggleDayOpen = (dayIndex: number) => {
    setOperatingHours((prev) => {
      const current = prev[dayIndex] || { label: "Tutup", slots: [] };
      const isCurrentlyOpen = current.slots.length > 0;
      if (isCurrentlyOpen) {
        return {
          ...prev,
          [dayIndex]: { label: "Libur / Tutup", slots: [] },
        };
      }
      return {
        ...prev,
        [dayIndex]: {
          label: "10:00 - 21:00 WIB",
          slots: [
            "10:00",
            "11:00",
            "13:00",
            "14:00",
            "15:00",
            "16:00",
            "19:00",
            "20:00",
          ],
        },
      };
    });
  };

  const handleAddSlot = (dayIndex: number) => {
    const raw = (newSlotInputs[dayIndex] || "").trim();
    if (!raw) return;
    const formatted = raw.slice(0, 5);
    setOperatingHours((prev) => {
      const current = prev[dayIndex] || {
        label: "10:00 - 21:00 WIB",
        slots: [],
      };
      if (current.slots.includes(formatted)) {
        showToast("error", `Jam ${formatted} sudah tersedia.`);
        return prev;
      }
      const updatedSlots = [...current.slots, formatted].sort();
      return {
        ...prev,
        [dayIndex]: { ...current, slots: updatedSlots },
      };
    });
    setNewSlotInputs((prev) => ({ ...prev, [dayIndex]: "" }));
  };

  const handleRemoveSlot = (dayIndex: number, slotToRemove: string) => {
    setOperatingHours((prev) => {
      const current = prev[dayIndex] || { label: "", slots: [] };
      const updatedSlots = current.slots.filter((s) => s !== slotToRemove);
      return {
        ...prev,
        [dayIndex]: {
          label: updatedSlots.length === 0 ? "Libur / Tutup" : current.label,
          slots: updatedSlots,
        },
      };
    });
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tarif: Number(tarifSetting) || 0,
          keterangan: keteranganSetting,
          adminPin: currentAdminPin,
          operatingHours,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan pengaturan");
      showToast("success", "Pengaturan tarif & jadwal buka berhasil disimpan.");
    } catch (err: any) {
      showToast(
        "error",
        err?.message || "Terjadi kesalahan saat menyimpan pengaturan.",
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (oldPinInput !== currentAdminPin) {
      showToast("error", "Password / PIN lama tidak sesuai.");
      return;
    }

    const trimmedNew = newPinInput.trim();
    if (trimmedNew.length < 4) {
      showToast("error", "Password / PIN baru minimal 4 karakter.");
      return;
    }

    if (trimmedNew !== confirmPinInput.trim()) {
      showToast("error", "Konfirmasi password / PIN baru tidak cocok.");
      return;
    }

    setChangingPin(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tarif: Number(tarifSetting) || 0,
          keterangan: keteranganSetting,
          adminPin: trimmedNew,
          operatingHours,
        }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Gagal mengganti password admin");

      setCurrentAdminPin(trimmedNew);
      setOldPinInput("");
      setNewPinInput("");
      setConfirmPinInput("");
      showToast("success", "Password / PIN admin berhasil diperbarui.");
    } catch (err: any) {
      showToast(
        "error",
        err?.message || "Terjadi kesalahan saat mengganti password admin.",
      );
    } finally {
      setChangingPin(false);
    }
  };

  // Halaman Login Admin
  if (!authorized) {
    return (
      <div className="relative min-h-screen bg-[#0c0c0e] text-stone-100 flex items-center justify-center p-4 overflow-hidden">
        <div className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[480px] h-[240px] rounded-full bg-amber-500/10 blur-3xl" />

        <div className="relative w-full max-w-sm rounded-3xl bg-[#141417]/95 border border-stone-800/90 shadow-2xl shadow-black/60 overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-amber-600 via-amber-400 to-amber-600" />
          <form onSubmit={handleLogin} className="p-7 space-y-5">
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-stone-950 flex items-center justify-center shadow-lg shadow-amber-500/20">
                <Lock className="w-5 h-5" />
              </div>
              <div className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-widest text-amber-400 pt-1">
                <Sparkles className="w-3 h-3" />
                Admin Console
              </div>
              <h1 className="font-bold text-xl text-white tracking-tight">
                Simple Cuts
              </h1>
              <p className="text-xs text-stone-400">
                Masukkan password atau PIN untuk masuk ke panel pengelola
              </p>
            </div>

            <div>
              <input
                type="password"
                placeholder="••••••••"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="w-full text-center tracking-[0.25em] bg-stone-950/90 border border-stone-800 focus:border-amber-500/70 focus:outline-none rounded-xl px-4 py-3 text-sm text-stone-100 transition"
                required
              />
              {pinError && (
                <p className="text-xs text-rose-400 text-center mt-2">
                  {pinError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-stone-950 font-extrabold text-sm shadow-lg shadow-amber-500/15 transition cursor-pointer"
            >
              Masuk Dashboard
            </button>
          </form>
        </div>

        <Toast toast={toast} onClose={() => setToast(null)} />
      </div>
    );
  }

  // Filter data sesuai tanggal, status, dan pencarian
  const filteredBookings = bookings.filter((b) => {
    const matchDate = filterDate ? b.tanggal === filterDate : true;
    const matchStatus =
      filterStatus === "ALL" ? true : b.status === filterStatus;
    const q = searchQuery.trim().toLowerCase();
    const matchQuery = q
      ? b.nama.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q) ||
        b.noWa.toLowerCase().includes(q)
      : true;
    return matchDate && matchStatus && matchQuery;
  });

  const totalAntrean = filteredBookings.filter(
    (b) => b.status === "Confirmed",
  ).length;
  const totalSelesai = filteredBookings.filter(
    (b) => b.status === "Selesai",
  ).length;
  const omzetSelesai = filteredBookings
    .filter((b) => b.status === "Selesai")
    .reduce((sum, b) => sum + b.tarif, 0);

  return (
    <div className="min-h-screen bg-[#0c0c0e] text-stone-100 flex flex-col lg:flex-row pb-20 lg:pb-0">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#121215] border-r border-stone-800/80 z-30">
        <div className="h-1 w-full bg-gradient-to-r from-amber-600 via-amber-400 to-amber-600" />
        <div className="p-6 flex items-center gap-3 border-b border-stone-800/70">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-stone-950 flex items-center justify-center shadow-md shadow-amber-500/20 shrink-0">
            <Scissors className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-widest text-amber-400">
              Admin Panel
            </span>
            <h1 className="font-bold text-base text-white leading-tight">
              Simple Cuts
            </h1>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5">
          <button
            type="button"
            onClick={() => setActiveMenu("bookings")}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              activeMenu === "bookings"
                ? "bg-amber-500 text-stone-950 shadow-md shadow-amber-500/15"
                : "text-stone-400 hover:text-stone-100 hover:bg-stone-900/80"
            }`}
          >
            <ListChecks className="w-4 h-4 shrink-0" />
            <span>Antrean Booking</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMenu("settings")}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              activeMenu === "settings"
                ? "bg-amber-500 text-stone-950 shadow-md shadow-amber-500/15"
                : "text-stone-400 hover:text-stone-100 hover:bg-stone-900/80"
            }`}
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span>Pengaturan & Keamanan</span>
          </button>
        </nav>

        <div className="p-4 border-t border-stone-800/70 space-y-2">
          <button
            type="button"
            onClick={() => {
              fetchBookings();
              fetchSettings();
            }}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-300 text-xs font-medium transition cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Sinkronkan Data
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-rose-950/20 hover:bg-rose-950/40 border border-rose-500/20 text-rose-400 text-xs font-medium transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar Panel
          </button>
        </div>
      </aside>

      {/* Top Header Mobile */}
      <header className="lg:hidden sticky top-0 z-20 bg-[#121215]/95 backdrop-blur border-b border-stone-800/80">
        <div className="h-0.5 w-full bg-gradient-to-r from-amber-600 via-amber-400 to-amber-600" />
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-stone-950 flex items-center justify-center">
              <Scissors className="w-4 h-4" />
            </div>
            <div>
              <h1 className="font-bold text-sm text-white leading-none">
                Simple Cuts Admin
              </h1>
              <p className="text-[11px] text-stone-400 mt-0.5">
                {activeMenu === "bookings"
                  ? "Manajemen Antrean"
                  : "Tarif, Jadwal & Keamanan"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                fetchBookings();
                fetchSettings();
              }}
              disabled={loading}
              className="p-2 rounded-xl bg-stone-900 border border-stone-800 text-stone-300 cursor-pointer"
              title="Refresh"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
              />
            </button>
            <button
              onClick={handleLogout}
              className="p-2 rounded-xl bg-rose-950/30 border border-rose-500/20 text-rose-400 cursor-pointer"
              title="Keluar"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Konten Utama */}
      <main className="flex-1 lg:pl-64">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-10 space-y-6">
          {/* Judul Halaman Desktop */}
          <div className="hidden lg:flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                {activeMenu === "bookings"
                  ? "Daftar Antrean & Reservasi"
                  : "Pengaturan Layanan & Keamanan"}
              </h2>
              <p className="text-xs text-stone-400 mt-0.5">
                {activeMenu === "bookings"
                  ? "Pantau status pelanggan, konfirmasi via WhatsApp, dan rekap pendapatan."
                  : "Atur tarif cukur, keterangan layanan, jadwal buka harian, dan password admin."}
              </p>
            </div>
          </div>

          {activeMenu === "bookings" ? (
            <>
              {/* Kartu Statistik */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="rounded-2xl bg-[#141417] border border-stone-800/90 p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-stone-400">Menunggu / Aktif</p>
                    <p className="text-2xl font-extrabold text-amber-400 mt-1">
                      {totalAntrean}{" "}
                      <span className="text-xs font-normal text-stone-500">
                        pelanggan
                      </span>
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                    <Users className="w-5 h-5" />
                  </div>
                </div>

                <div className="rounded-2xl bg-[#141417] border border-stone-800/90 p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-stone-400">Selesai Cukur</p>
                    <p className="text-2xl font-extrabold text-emerald-400 mt-1">
                      {totalSelesai}{" "}
                      <span className="text-xs font-normal text-stone-500">
                        pelanggan
                      </span>
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                </div>

                <div className="rounded-2xl bg-[#141417] border border-stone-800/90 p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-stone-400">
                      Pendapatan (Selesai)
                    </p>
                    <p className="text-xl font-extrabold text-white mt-1">
                      {formatRp(omzetSelesai)}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-stone-800/80 border border-stone-700/60 text-amber-400 flex items-center justify-center">
                    <Wallet className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {/* Filter & Pencarian */}
              <div className="rounded-2xl bg-[#141417] border border-stone-800/90 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  {/* Pencarian */}
                  <div className="sm:col-span-5 relative">
                    <Search className="w-3.5 h-3.5 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Cari nama, kode (BRB-...), atau no. WA..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-stone-950/90 border border-stone-800 focus:border-amber-500/70 focus:outline-none rounded-xl pl-9 pr-3 py-2 text-xs text-stone-100 placeholder:text-stone-600"
                    />
                  </div>

                  {/* Filter Tanggal */}
                  <div className="sm:col-span-4 flex items-center gap-2">
                    <div className="relative flex-1">
                      <Calendar className="w-3.5 h-3.5 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="date"
                        value={filterDate}
                        onChange={(e) => setFilterDate(e.target.value)}
                        className="w-full bg-stone-950/90 border border-stone-800 focus:border-amber-500/70 focus:outline-none rounded-xl pl-8 pr-3 py-2 text-xs text-stone-100"
                      />
                    </div>
                    {filterDate && (
                      <button
                        type="button"
                        onClick={() => setFilterDate("")}
                        className="px-2.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 text-[11px] text-amber-400 font-medium whitespace-nowrap cursor-pointer"
                      >
                        Semua Tgl
                      </button>
                    )}
                  </div>

                  {/* Filter Status */}
                  <div className="sm:col-span-3 flex items-center justify-end gap-1">
                    {["ALL", "Confirmed", "Selesai", "Batal"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setFilterStatus(st)}
                        className={`flex-1 py-2 px-2 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
                          filterStatus === st
                            ? "bg-amber-500 border-amber-400 text-stone-950"
                            : "bg-stone-950/80 border-stone-800 text-stone-400 hover:text-stone-200"
                        }`}
                      >
                        {st === "ALL" ? "Semua" : st}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Daftar Booking */}
              {loading ? (
                <div className="rounded-2xl bg-[#141417] border border-stone-800/80 p-12 text-center text-xs text-stone-400">
                  Memuat data antrean...
                </div>
              ) : filteredBookings.length === 0 ? (
                <div className="rounded-2xl bg-[#141417]/60 border border-stone-800/80 p-12 text-center space-y-1">
                  <p className="text-sm font-semibold text-stone-300">
                    Belum ada antrean ditemukan
                  </p>
                  <p className="text-xs text-stone-500">
                    Coba ubah filter tanggal, status, atau kata kunci pencarian.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredBookings.map((item) => {
                    const waTarget = normalizeWaNumber(item.noWa);
                    const reminderMsg = `Halo *${item.nama}*, mengingatkan jadwal cukur Anda kode *${item.id}* pada *${item.tanggal}* pukul *${item.jam} WIB* (Tarif ${formatRp(item.tarif)}). Ditunggu kedatangannya!`;
                    const waHref = `https://wa.me/${waTarget}?text=${encodeURIComponent(reminderMsg)}`;

                    return (
                      <div
                        key={`${item.id}-${item.rowIndex}`}
                        className="rounded-2xl bg-[#141417] border border-stone-800/90 hover:border-stone-700/90 p-4 flex flex-col justify-between gap-4 transition"
                      >
                        <div className="space-y-2.5">
                          {/* Baris Waktu & Kode */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400">
                                {item.jam} WIB
                              </span>
                              <span className="text-xs text-stone-400">
                                {item.tanggal}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-stone-900 border border-stone-800 text-stone-400">
                              {item.id}
                            </span>
                          </div>

                          {/* Nama & Kontak */}
                          <div>
                            <h3 className="font-bold text-base text-white">
                              {item.nama}
                            </h3>
                            <div className="flex items-center justify-between mt-1 text-xs">
                              <span className="inline-flex items-center gap-1 text-stone-400">
                                <Phone className="w-3 h-3 text-stone-500" />
                                {item.noWa}
                              </span>
                              <span className="font-bold text-amber-400">
                                {formatRp(item.tarif)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Footer Aksi */}
                        <div className="pt-3 border-t border-stone-800/80 flex items-center justify-between gap-2">
                          <select
                            disabled={updatingRow === item.rowIndex}
                            value={item.status}
                            onChange={(e) =>
                              handleStatusChange(item.rowIndex, e.target.value)
                            }
                            className={`flex-1 text-xs font-semibold px-3 py-2 rounded-xl border bg-stone-950 focus:outline-none cursor-pointer ${
                              item.status === "Selesai"
                                ? "border-emerald-500/40 text-emerald-400"
                                : item.status === "Batal"
                                  ? "border-rose-500/40 text-rose-400"
                                  : "border-amber-500/40 text-amber-400"
                            }`}
                          >
                            <option value="Confirmed">Confirmed</option>
                            <option value="Selesai">Selesai</option>
                            <option value="Batal">Batal</option>
                          </select>

                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Chat WhatsApp Pelanggan"
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-400 text-xs font-semibold transition"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            Chat WA
                          </a>

                          <button
                            type="button"
                            disabled={updatingRow === item.rowIndex}
                            onClick={() => handleDelete(item)}
                            title="Hapus Booking"
                            className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            /* MENU PENGATURAN & KEAMANAN */
            <div className="space-y-6">
              {/* Grid Atas: Tarif & Keamanan Password */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Kartu Tarif & Keterangan */}
                <form
                  onSubmit={handleSaveSettings}
                  className="rounded-2xl bg-[#141417] border border-stone-800/90 p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-4">
                    <div className="flex items-center gap-2.5 border-b border-stone-800/80 pb-3">
                      <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center">
                        <Banknote className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-white">
                          Tarif & Info Layanan
                        </h3>
                        <p className="text-[11px] text-stone-400">
                          Tampil otomatis di halaman booking pelanggan
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-medium text-stone-300 mb-1.5">
                          Tarif Cukur Flat (Rp)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          value={tarifSetting}
                          onChange={(e) => setTarifSetting(e.target.value)}
                          className="w-full bg-stone-950/90 border border-stone-800 focus:border-amber-500/70 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm font-bold text-amber-400"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-stone-300 mb-1.5">
                          Keterangan / Promo (Opsional)
                        </label>
                        <textarea
                          rows={2}
                          placeholder="Contoh: Sudah termasuk hair tonic & pijat ringan"
                          value={keteranganSetting}
                          onChange={(e) => setKeteranganSetting(e.target.value)}
                          className="w-full bg-stone-950/90 border border-stone-800 focus:border-amber-500/70 focus:outline-none rounded-xl px-3.5 py-2.5 text-xs text-stone-100 placeholder:text-stone-600 resize-none"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 text-stone-950 font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    {savingSettings
                      ? "Menyimpan..."
                      : "Simpan Tarif & Keterangan"}
                  </button>
                </form>

                {/* Kartu Ganti Password / PIN Admin */}
                <form
                  onSubmit={handleChangePin}
                  className="rounded-2xl bg-[#141417] border border-stone-800/90 p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-stone-800/80 pb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center">
                          <ShieldCheck className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-bold text-sm text-white">
                            Keamanan Admin
                          </h3>
                          <p className="text-[11px] text-stone-400">
                            Ubah password / PIN akses dashboard
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowPins((prev) => !prev)}
                        className="inline-flex items-center gap-1 text-[11px] text-stone-400 hover:text-stone-200 cursor-pointer"
                      >
                        {showPins ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" /> Sembunyikan
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" /> Lihat
                          </>
                        )}
                      </button>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-stone-300 mb-1">
                          Password / PIN Lama
                        </label>
                        <input
                          type={showPins ? "text" : "password"}
                          placeholder="Masukkan password saat ini"
                          value={oldPinInput}
                          onChange={(e) => setOldPinInput(e.target.value)}
                          className="w-full bg-stone-950/90 border border-stone-800 focus:border-amber-500/70 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-stone-100"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-stone-300 mb-1">
                            Password Baru
                          </label>
                          <input
                            type={showPins ? "text" : "password"}
                            placeholder="Min. 4 karakter"
                            value={newPinInput}
                            onChange={(e) => setNewPinInput(e.target.value)}
                            className="w-full bg-stone-950/90 border border-stone-800 focus:border-amber-500/70 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-stone-100"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-stone-300 mb-1">
                            Konfirmasi Baru
                          </label>
                          <input
                            type={showPins ? "text" : "password"}
                            placeholder="Ulangi password"
                            value={confirmPinInput}
                            onChange={(e) => setConfirmPinInput(e.target.value)}
                            className="w-full bg-stone-950/90 border border-stone-800 focus:border-amber-500/70 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-stone-100"
                            required
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={changingPin}
                    className="w-full py-2.5 px-4 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-amber-400 font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" />
                    {changingPin ? "Menyimpan..." : "Update Password Admin"}
                  </button>
                </form>
              </div>

              {/* Kartu Jadwal Buka & Slot Jam per Hari */}
              <form
                onSubmit={handleSaveSettings}
                className="rounded-2xl bg-[#141417] border border-stone-800/90 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800/80 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-white">
                        Jadwal Operasional & Slot Jam
                      </h3>
                      <p className="text-[11px] text-stone-400">
                        Atur hari buka/libur serta pilihan jam yang tersedia
                      </p>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 text-stone-950 font-extrabold text-xs transition cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingSettings ? "Menyimpan..." : "Simpan Jadwal"}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {HARI_LIST.map(({ index, name }) => {
                    const config = operatingHours[index] || {
                      label: "Libur / Tutup",
                      slots: [],
                    };
                    const isOpen = config.slots.length > 0;

                    return (
                      <div
                        key={index}
                        className="rounded-xl bg-stone-950/90 border border-stone-800/90 p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => toggleDayOpen(index)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                                isOpen
                                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                                  : "bg-rose-500/15 border-rose-500/40 text-rose-400"
                              }`}
                            >
                              {isOpen ? "BUKA" : "LIBUR"}
                            </button>
                            <span className="font-bold text-sm text-white">
                              {name}
                            </span>
                          </div>

                          {isOpen && (
                            <input
                              type="text"
                              placeholder="10:00 - 21:00 WIB"
                              value={config.label}
                              onChange={(e) =>
                                setOperatingHours((prev) => ({
                                  ...prev,
                                  [index]: { ...config, label: e.target.value },
                                }))
                              }
                              className="bg-stone-900 border border-stone-800 rounded-lg px-2.5 py-1 text-[11px] text-amber-400 font-medium w-36 text-right focus:outline-none focus:border-amber-500"
                            />
                          )}
                        </div>

                        {isOpen ? (
                          <div className="space-y-2.5 pt-1">
                            <div className="flex flex-wrap gap-1.5">
                              {config.slots.map((slot) => (
                                <span
                                  key={slot}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-stone-900 border border-stone-800 text-[11px] font-mono text-stone-200"
                                >
                                  {slot}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRemoveSlot(index, slot)
                                    }
                                    className="text-stone-500 hover:text-rose-400 cursor-pointer"
                                    title="Hapus jam"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </span>
                              ))}
                            </div>

                            <div className="flex items-center gap-1.5 pt-1 border-t border-stone-900">
                              <input
                                type="time"
                                value={newSlotInputs[index] || ""}
                                onChange={(e) =>
                                  setNewSlotInputs((prev) => ({
                                    ...prev,
                                    [index]: e.target.value,
                                  }))
                                }
                                className="bg-stone-900 border border-stone-800 rounded-lg px-2.5 py-1 text-xs text-stone-200"
                              />
                              <button
                                type="button"
                                onClick={() => handleAddSlot(index)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-400 text-xs font-semibold cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                Tambah Slot
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-stone-500">
                            Hari libur — klik tombol{" "}
                            <span className="text-rose-400 font-semibold">
                              LIBUR
                            </span>{" "}
                            di atas untuk mengaktifkan jadwal.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </form>
            </div>
          )}
        </div>
      </main>

      {/* Bottom Navigation Mobile */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#121215]/95 backdrop-blur border-t border-stone-800/90 px-4 py-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setActiveMenu("bookings")}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeMenu === "bookings"
              ? "bg-amber-500 text-stone-950"
              : "bg-stone-900 text-stone-400"
          }`}
        >
          <ListChecks className="w-4 h-4" />
          Antrean
        </button>

        <button
          type="button"
          onClick={() => setActiveMenu("settings")}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeMenu === "settings"
              ? "bg-amber-500 text-stone-950"
              : "bg-stone-900 text-stone-400"
          }`}
        >
          <Settings className="w-4 h-4" />
          Pengaturan
        </button>
      </nav>

      {/* Modal Konfirmasi Hapus */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Data Booking"
        message={
          deleteTarget
            ? `Hapus booking ${deleteTarget.nama} (${deleteTarget.id}) pada ${deleteTarget.tanggal} jam ${deleteTarget.jam} WIB?`
            : ""
        }
        confirmText="Ya, Hapus"
        cancelText="Batal"
        loading={deleteTarget ? updatingRow === deleteTarget.rowIndex : false}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />

      {/* Komponen Toast */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
