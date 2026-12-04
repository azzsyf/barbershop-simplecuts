"use client";

import React, { useState, useEffect, useCallback } from "react";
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
      if (json.data) {
        const sorted = [...json.data].sort((a, b) =>
          `${a.tanggal} ${a.jam}`.localeCompare(`${b.tanggal} ${b.jam}`),
        );
        setBookings(sorted);
      }
    } catch (err) {
      console.error("Gagal memuat data booking:", err);
    } finally {
      setLoading(false);
    }
  }, []);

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
    } else {
      setPinError("Password / PIN salah. Coba lagi.");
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
      if (res.ok) {
        setBookings((prev) =>
          prev.map((item) =>
            item.rowIndex === rowIndex ? { ...item, status: newStatus } : item,
          ),
        );
      }
    } catch {
      alert("Gagal memperbarui status.");
    } finally {
      setUpdatingRow(null);
    }
  };

  const handleDelete = async (item: BookingItem) => {
    const ok = confirm(`Hapus booking ${item.nama} (${item.id})?`);
    if (!ok) return;

    setUpdatingRow(item.rowIndex);
    try {
      const res = await fetch("/api/bookings", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rowIndex: item.rowIndex }),
      });
      if (res.ok) {
        await fetchBookings();
      }
    } catch {
      alert("Gagal menghapus booking.");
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
      if (current.slots.includes(formatted)) return prev;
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
      alert("Pengaturan tarif & jadwal buka berhasil disimpan!");
    } catch (err: any) {
      alert(err.message || "Terjadi kesalahan saat menyimpan pengaturan.");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (oldPinInput !== currentAdminPin) {
      alert("Password / PIN lama tidak sesuai.");
      return;
    }

    const trimmedNew = newPinInput.trim();
    if (trimmedNew.length < 4) {
      alert("Password / PIN baru minimal 4 karakter.");
      return;
    }

    if (trimmedNew !== confirmPinInput.trim()) {
      alert("Konfirmasi password / PIN baru tidak cocok.");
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
      alert("Password / PIN admin berhasil diperbarui!");
    } catch (err: any) {
      alert(err.message || "Terjadi kesalahan saat mengganti password admin.");
    } finally {
      setChangingPin(false);
    }
  };

  // Halaman Login Admin
  if (!authorized) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-xs bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4"
        >
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <div className="text-center">
            <h1 className="font-bold text-base">Admin Simple Cuts</h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              Masukkan password / PIN untuk mengelola barbershop
            </p>
          </div>
          <div>
            <input
              type="password"
              placeholder="Masukkan Password / PIN"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              className="w-full text-center tracking-widest bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-amber-500"
              required
            />
            {pinError && (
              <p className="text-xs text-rose-400 text-center mt-1.5">
                {pinError}
              </p>
            )}
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-sm transition cursor-pointer"
          >
            Masuk Dashboard
          </button>
        </form>
      </div>
    );
  }

  const filteredBookings = bookings.filter((b) => {
    const matchDate = filterDate ? b.tanggal === filterDate : true;
    const matchStatus =
      filterStatus === "ALL" ? true : b.status === filterStatus;
    return matchDate && matchStatus;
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
    <div className="min-h-screen bg-zinc-950 text-zinc-100 pb-16">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-900/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-zinc-950 flex items-center justify-center">
              <Scissors className="w-4 h-4" />
            </div>
            <div>
              <h1 className="font-bold text-base leading-none">
                Admin Simple Cuts
              </h1>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Panel Manajemen Antrean & Operasional
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                fetchBookings();
                fetchSettings();
              }}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium transition cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-400 text-xs transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </div>

        {/* Menu Navigasi Tab */}
        <div className="max-w-5xl mx-auto px-4 flex gap-2 border-t border-zinc-800/70 pt-2 pb-2.5">
          <button
            type="button"
            onClick={() => setActiveMenu("bookings")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
              activeMenu === "bookings"
                ? "bg-amber-500 text-zinc-950"
                : "bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
            }`}
          >
            <ListChecks className="w-3.5 h-3.5" />
            Antrean Booking
          </button>

          <button
            type="button"
            onClick={() => setActiveMenu("settings")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
              activeMenu === "settings"
                ? "bg-amber-500 text-zinc-950"
                : "bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            Pengaturan & Keamanan
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-6 space-y-6">
        {activeMenu === "bookings" ? (
          <>
            {/* Ringkasan Statistik */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                <p className="text-xs text-zinc-400">Menunggu / Aktif</p>
                <p className="text-xl font-bold text-amber-400 mt-1">
                  {totalAntrean}{" "}
                  <span className="text-xs font-normal text-zinc-500">
                    orang
                  </span>
                </p>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                <p className="text-xs text-zinc-400">Selesai Cukur</p>
                <p className="text-xl font-bold text-emerald-400 mt-1">
                  {totalSelesai}{" "}
                  <span className="text-xs font-normal text-zinc-500">
                    orang
                  </span>
                </p>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                <p className="text-xs text-zinc-400">Pendapatan (Selesai)</p>
                <p className="text-lg sm:text-xl font-bold text-zinc-100 mt-1">
                  {formatRp(omzetSelesai)}
                </p>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="date"
                    value={filterDate}
                    onChange={(e) => setFilterDate(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-lg pl-8 pr-3 py-1.5 text-xs"
                  />
                </div>
                {filterDate && (
                  <button
                    onClick={() => setFilterDate("")}
                    className="text-xs text-amber-400 hover:underline px-2 cursor-pointer"
                  >
                    Tampilkan Semua Tanggal
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                {["ALL", "Confirmed", "Selesai", "Batal"].map((st) => (
                  <button
                    key={st}
                    onClick={() => setFilterStatus(st)}
                    className={`px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                      filterStatus === st
                        ? "bg-amber-500 border-amber-500 text-zinc-950 font-bold"
                        : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700"
                    }`}
                  >
                    {st === "ALL" ? "Semua" : st}
                  </button>
                ))}
              </div>
            </div>

            {/* Daftar Booking */}
            {loading ? (
              <div className="text-center py-12 text-sm text-zinc-400">
                Memuat data booking...
              </div>
            ) : filteredBookings.length === 0 ? (
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-10 text-center text-sm text-zinc-400">
                Tidak ada data booking untuk filter ini.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredBookings.map((item) => {
                  const waTarget = normalizeWaNumber(item.noWa);
                  const reminderMsg = `Halo *${item.nama}*, mengingatkan jadwal cukur Anda kode *${item.id}* pada *${item.tanggal}* pukul *${item.jam} WIB* (Tarif ${formatRp(item.tarif)}). Ditunggu kedatangannya!`;
                  const waHref = `https://wa.me/${waTarget}?text=${encodeURIComponent(reminderMsg)}`;

                  return (
                    <div
                      key={`${item.id}-${item.rowIndex}`}
                      className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs px-2 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-amber-400">
                            {item.jam} WIB
                          </span>
                          <span className="text-xs text-zinc-400">
                            {item.tanggal}
                          </span>
                          <span className="text-[11px] font-mono text-zinc-500">
                            • {item.id}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-base text-zinc-100">
                            {item.nama}
                          </h3>
                          <span className="text-xs text-zinc-400">
                            ({item.noWa})
                          </span>
                        </div>

                        <p className="text-xs text-amber-400 font-medium">
                          Tarif: {formatRp(item.tarif)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          disabled={updatingRow === item.rowIndex}
                          value={item.status}
                          onChange={(e) =>
                            handleStatusChange(item.rowIndex, e.target.value)
                          }
                          className={`text-xs font-semibold px-3 py-2 rounded-lg border bg-zinc-950 focus:outline-none ${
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
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-400 text-xs font-medium transition"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WA
                        </a>

                        <button
                          type="button"
                          disabled={updatingRow === item.rowIndex}
                          onClick={() => handleDelete(item)}
                          title="Hapus Booking"
                          className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 transition cursor-pointer"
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
          /* MENU PENGATURAN TARIF, KETERANGAN, JADWAL BUKA & GANTI PASSWORD ADMIN */
          <div className="space-y-6">
            <form onSubmit={handleSaveSettings} className="space-y-6">
              {/* Pengaturan Tarif & Keterangan */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
                  <Banknote className="w-4 h-4 text-amber-400" />
                  <h2 className="font-bold text-sm">
                    Tarif & Keterangan Layanan
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1.5">
                      Tarif Cukur (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={tarifSetting}
                      onChange={(e) => setTarifSetting(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm font-semibold text-amber-400"
                      required
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs text-zinc-400 mb-1.5">
                      Keterangan Tarif / Info ke Pelanggan
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Sudah termasuk hair tonic & pijat ringan"
                      value={keteranganSetting}
                      onChange={(e) => setKeteranganSetting(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600"
                    />
                  </div>
                </div>
              </div>

              {/* Pengaturan Jadwal Buka per Hari */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-400" />
                    <h2 className="font-bold text-sm">
                      Jadwal Buka & Slot Jam per Hari
                    </h2>
                  </div>
                  <span className="text-[11px] text-zinc-400">
                    Klik tanda × untuk hapus jam
                  </span>
                </div>

                <div className="space-y-3">
                  {HARI_LIST.map(({ index, name }) => {
                    const config = operatingHours[index] || {
                      label: "Libur / Tutup",
                      slots: [],
                    };
                    const isOpen = config.slots.length > 0;

                    return (
                      <div
                        key={index}
                        className="rounded-xl bg-zinc-950/90 border border-zinc-800 p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => toggleDayOpen(index)}
                              className={`px-3 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                                isOpen
                                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                                  : "bg-rose-500/15 border-rose-500/40 text-rose-400"
                              }`}
                            >
                              {isOpen ? "BUKA" : "LIBUR"}
                            </button>
                            <span className="font-bold text-sm text-zinc-100">
                              {name}
                            </span>
                          </div>

                          {isOpen && (
                            <input
                              type="text"
                              placeholder="Label jam (mis. 10:00 - 21:00 WIB)"
                              value={config.label}
                              onChange={(e) =>
                                setOperatingHours((prev) => ({
                                  ...prev,
                                  [index]: { ...config, label: e.target.value },
                                }))
                              }
                              className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-amber-400 font-medium w-48 focus:outline-none focus:border-amber-500"
                            />
                          )}
                        </div>

                        {isOpen && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {config.slots.map((slot) => (
                              <span
                                key={slot}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-mono text-zinc-200"
                              >
                                {slot}
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSlot(index, slot)}
                                  className="text-zinc-500 hover:text-rose-400 cursor-pointer"
                                  title="Hapus jam"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}

                            <div className="inline-flex items-center gap-1">
                              <input
                                type="time"
                                value={newSlotInputs[index] || ""}
                                onChange={(e) =>
                                  setNewSlotInputs((prev) => ({
                                    ...prev,
                                    [index]: e.target.value,
                                  }))
                                }
                                className="bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-zinc-200"
                              />
                              <button
                                type="button"
                                onClick={() => handleAddSlot(index)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-400 text-xs font-semibold cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                Tambah
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-800 text-zinc-950 font-extrabold text-sm transition cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {savingSettings ? "Menyimpan..." : "Simpan Pengaturan"}
                </button>
              </div>
            </form>

            {/* Form Ganti Password / PIN Admin */}
            <form
              onSubmit={handleChangePin}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-amber-400" />
                  <h2 className="font-bold text-sm">
                    Ganti Password / PIN Admin
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPins((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
                >
                  {showPins ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" /> Sembunyikan
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" /> Tampilkan
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">
                    Password / PIN Lama
                  </label>
                  <input
                    type={showPins ? "text" : "password"}
                    placeholder="Password lama"
                    value={oldPinInput}
                    onChange={(e) => setOldPinInput(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-zinc-100"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">
                    Password / PIN Baru (min. 4 karakter)
                  </label>
                  <input
                    type={showPins ? "text" : "password"}
                    placeholder="Password baru"
                    value={newPinInput}
                    onChange={(e) => setNewPinInput(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-zinc-100"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">
                    Konfirmasi Password / PIN Baru
                  </label>
                  <input
                    type={showPins ? "text" : "password"}
                    placeholder="Ulangi password baru"
                    value={confirmPinInput}
                    onChange={(e) => setConfirmPinInput(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-zinc-100"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={changingPin}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-400 font-bold text-xs sm:text-sm transition cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  {changingPin ? "Mengubah..." : "Update Password Admin"}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
