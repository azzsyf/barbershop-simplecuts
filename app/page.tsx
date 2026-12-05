"use client";

import React, { useState, useEffect, useCallback } from "react";
import Toast, { ToastData } from "@/components/Toast";
import {
  Scissors,
  CheckCircle2,
  Send,
  Clock,
  Calendar,
  User,
  Phone,
  Sparkles,
  Info,
} from "lucide-react";

const BARBERSHOP_WA = "6285854204817";
const DEFAULT_TARIF = 15000;

type OperatingHoursMap = Record<number, { label: string; slots: string[] }>;

// Fallback jam operasional default (0 = Minggu, 1 = Senin, ..., 6 = Sabtu)
// Kosongkan slots ([]) jika hari tersebut libur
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

const HARI_ID = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

interface BookingRecord {
  tanggal: string;
  jam: string;
}

function getDayInfo(dateStr: string, hoursMap: OperatingHoursMap) {
  if (!dateStr) {
    return {
      dayName: "-",
      hoursLabel: "-",
      slots: [] as string[],
      isClosed: true,
    };
  }
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const dayIndex = dt.getDay();
  const config = hoursMap[dayIndex] || { label: "Libur / Tutup", slots: [] };
  const slots = Array.isArray(config.slots) ? config.slots : [];

  return {
    dayName: HARI_ID[dayIndex],
    hoursLabel: slots.length > 0 ? config.label || "Buka" : "Libur / Tutup",
    slots,
    isClosed: slots.length === 0,
  };
}

const formatRp = (n: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);

async function parseJsonSafe(res: Response) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(text.slice(0, 150) || "Respons server bukan JSON valid");
  }
}

export default function BarberBookingPage() {
  const [today, setToday] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [name, setName] = useState("");
  const [wa, setWa] = useState("");

  // State pengaturan dari admin (/api/settings)
  const [tarif, setTarif] = useState<number>(DEFAULT_TARIF);
  const [keterangan, setKeterangan] = useState<string>("");
  const [operatingHours, setOperatingHours] = useState<OperatingHoursMap>(
    DEFAULT_OPERATING_HOURS,
  );

  const [bookedSlots, setBookedSlots] = useState<BookingRecord[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [waUrl, setWaUrl] = useState("");
  const [savedId, setSavedId] = useState("");

  // Toast notification state
  const [toast, setToast] = useState<ToastData | null>(null);
  const showToast = useCallback(
    (type: "success" | "error", message: string) => {
      setToast({ id: Date.now() + Math.random(), type, message });
    },
    [],
  );

  const dayInfo = getDayInfo(date, operatingHours);

  useEffect(() => {
    const localToday = new Date().toLocaleDateString("en-CA");
    setToday(localToday);
    setDate((prev) => prev || localToday);

    // Ambil slot terisi
    fetch("/api/bookings", { cache: "no-store" })
      .then(async (res) => {
        const json = await parseJsonSafe(res);
        if (!res.ok) {
          console.warn(
            "Gagal load jadwal:",
            json?.error || `HTTP ${res.status}`,
          );
          return;
        }
        if (json?.data) setBookedSlots(json.data);
      })
      .catch((err) => console.warn("Gagal load jadwal:", err));

    // Ambil pengaturan tarif, keterangan & jadwal buka
    fetch("/api/settings", { cache: "no-store" })
      .then(async (res) => {
        const json = await parseJsonSafe(res);
        if (!res.ok || !json?.data) return;

        if (typeof json.data.tarif === "number") {
          setTarif(json.data.tarif);
        }
        if (typeof json.data.keterangan === "string") {
          setKeterangan(json.data.keterangan);
        }
        if (
          json.data.operatingHours &&
          typeof json.data.operatingHours === "object"
        ) {
          setOperatingHours(json.data.operatingHours);
        }
      })
      .catch((err) => console.warn("Gagal load pengaturan:", err));
  }, []);

  useEffect(() => {
    const available = dayInfo.slots.find(
      (slot) => !bookedSlots.some((b) => b.tanggal === date && b.jam === slot),
    );
    setTime(available || "");
  }, [date, bookedSlots, dayInfo.slots]);

  const isTaken = (slot: string) =>
    bookedSlots.some((b) => b.tanggal === date && b.jam === slot);

  const availableCount = dayInfo.slots.filter((slot) => !isTaken(slot)).length;

  const buildWaLink = (bookingId: string) => {
    const lines = [
      `*BOOKING SIMPLE CUTS*`,
      `Kode: *${bookingId}*`,
      `Nama: ${name}`,
      `No. WA: ${wa}`,
      `Jadwal: *${dayInfo.dayName}, ${date} • ${time} WIB*`,
      `Tarif: *${formatRp(tarif)}*`,
    ];

    if (keterangan.trim()) {
      lines.push(`Keterangan: ${keterangan.trim()}`);
    }

    return `https://wa.me/${BARBERSHOP_WA}?text=${encodeURIComponent(
      lines.join("\n"),
    )}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !name.trim() ||
      !wa.trim() ||
      !date ||
      !time ||
      dayInfo.isClosed ||
      isTaken(time)
    ) {
      showToast("error", "Lengkapi data dan pilih slot jam yang tersedia.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: name.trim(),
          noWa: wa.trim(),
          tanggal: date,
          jam: time,
          tarif,
          keterangan: keterangan.trim(),
        }),
      });

      const data = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(data?.error || `Gagal menyimpan (HTTP ${res.status})`);
      }

      const yy = date.slice(2, 4);
      const mm = date.slice(5, 7);
      const id = data?.id || `BRB-${yy}${mm}-001`;
      const link = buildWaLink(id);

      setSavedId(id);
      setWaUrl(link);
      setBookedSlots((prev) => [...prev, { tanggal: date, jam: time }]);

      showToast("success", `Booking berhasil disimpan dengan kode ${id}.`);
      window.open(link, "_blank", "noopener,noreferrer");
    } catch (err: any) {
      showToast(
        "error",
        err?.message || "Terjadi kesalahan saat menyimpan booking.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#0c0c0e] text-stone-100 py-8 px-4 flex items-center justify-center overflow-hidden">
      {/* Aksen cahaya halus */}
      <div className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[520px] h-[260px] rounded-full bg-amber-500/10 blur-3xl" />

      <div className="relative w-full max-w-lg rounded-3xl bg-[#141417]/95 border border-stone-800/90 shadow-2xl shadow-black/60 overflow-hidden">
        {/* Garis aksen atas */}
        <div className="h-1 w-full bg-gradient-to-r from-amber-600 via-amber-400 to-amber-600" />

        <div className="p-6 sm:p-7">
          {/* Header Brand */}
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-stone-800/80">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-stone-950 flex items-center justify-center shadow-lg shadow-amber-500/20 shrink-0">
                <Scissors className="w-6 h-6" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-amber-400">
                  <Sparkles className="w-3 h-3" />
                  Reservasi Antrean
                </div>
                <h1 className="text-xl font-bold tracking-tight text-white">
                  Simple Cuts
                </h1>
                <p className="text-xs text-stone-400 mt-0.5">
                  Atur jadwal potong rambut & konfirmasi ke WhatsApp
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-stone-900/90 border border-stone-800 px-3.5 py-2 text-right shrink-0">
              <span className="block text-[10px] font-medium uppercase tracking-wider text-stone-400">
                Tarif Flat
              </span>
              <span className="text-sm font-extrabold text-amber-400">
                {formatRp(tarif)}
              </span>
            </div>
          </div>

          {/* Keterangan Layanan (jika diatur admin) */}
          {keterangan.trim() && (
            <div className="mt-4 flex items-start gap-2.5 px-3.5 py-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200">
              <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{keterangan}</span>
            </div>
          )}

          {/* Notifikasi Sukses */}
          {savedId && (
            <div className="mt-5 p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Booking Tersimpan</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-xs font-bold">
                  {savedId}
                </span>
              </div>
              <p className="text-xs text-stone-300 leading-relaxed">
                Jika WhatsApp tidak terbuka otomatis, kirim detail antrean
                melalui tombol di bawah ini:
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs transition"
                >
                  <Send className="w-3.5 h-3.5" />
                  Buka WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setSavedId("");
                    setWaUrl("");
                    setName("");
                    setWa("");
                  }}
                  className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-medium text-xs transition cursor-pointer"
                >
                  Buat Booking Baru
                </button>
              </div>
            </div>
          )}

          {/* Form Booking */}
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {/* Tanggal & Jam Operasional */}
            <div className="space-y-2.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-300">
                <Calendar className="w-3.5 h-3.5 text-amber-400" />
                Tanggal Kunjungan
              </label>
              <input
                type="date"
                min={today || undefined}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl bg-stone-950/90 border border-stone-800 focus:border-amber-500/70 focus:outline-none px-3.5 py-2.5 text-sm text-stone-100 transition"
                required
              />

              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-stone-900/70 border border-stone-800/90 text-xs">
                <span className="flex items-center gap-1.5 text-stone-300">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    Buka <strong>{dayInfo.dayName}</strong>:
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  <span
                    className={`font-semibold ${
                      dayInfo.isClosed ? "text-rose-400" : "text-amber-400"
                    }`}
                  >
                    {dayInfo.hoursLabel}
                  </span>
                  {!dayInfo.isClosed && (
                    <span className="px-2 py-0.5 rounded-md bg-stone-800 text-stone-300 text-[11px]">
                      {availableCount} slot kosong
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Pilihan Jam */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-stone-300">
                  Pilih Jam
                </span>
                <span className="text-stone-400">
                  {time ? (
                    <>
                      Terpilih:{" "}
                      <strong className="text-amber-400">{time} WIB</strong>
                    </>
                  ) : (
                    "Belum ada slot dipilih"
                  )}
                </span>
              </div>

              {dayInfo.isClosed ? (
                <div className="rounded-2xl bg-rose-950/30 border border-rose-500/25 px-4 py-3 text-xs text-rose-300">
                  Barber tutup pada hari <strong>{dayInfo.dayName}</strong>.
                  Silakan pilih tanggal lain.
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {dayInfo.slots.map((slot) => {
                    const taken = isTaken(slot);
                    const active = time === slot && !taken;
                    return (
                      <button
                        type="button"
                        key={slot}
                        disabled={taken}
                        onClick={() => setTime(slot)}
                        className={`py-2.5 px-2 rounded-xl text-xs font-semibold border transition ${
                          taken
                            ? "bg-stone-950/40 border-stone-800/40 text-stone-600 line-through cursor-not-allowed"
                            : active
                              ? "bg-amber-500 border-amber-400 text-stone-950 shadow-md shadow-amber-500/20"
                              : "bg-stone-950/80 border-stone-800 text-stone-200 hover:border-amber-500/50 hover:text-amber-300 cursor-pointer"
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Data Pelanggan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-300 mb-1.5">
                  <User className="w-3.5 h-3.5 text-amber-400" />
                  Nama
                </label>
                <input
                  type="text"
                  placeholder="Nama pelanggan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl bg-stone-950/90 border border-stone-800 focus:border-amber-500/70 focus:outline-none px-3.5 py-2.5 text-sm text-stone-100 placeholder:text-stone-600 transition"
                  required
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-300 mb-1.5">
                  <Phone className="w-3.5 h-3.5 text-amber-400" />
                  No. WhatsApp
                </label>
                <input
                  type="tel"
                  placeholder="08123456789"
                  value={wa}
                  onChange={(e) => setWa(e.target.value)}
                  className="w-full rounded-xl bg-stone-950/90 border border-stone-800 focus:border-amber-500/70 focus:outline-none px-3.5 py-2.5 text-sm text-stone-100 placeholder:text-stone-600 transition"
                  required
                />
              </div>
            </div>

            {/* Ringkasan & Tombol Submit */}
            <div className="rounded-2xl bg-stone-900/80 border border-stone-800 p-3.5 flex items-center justify-between">
              <div>
                <span className="block text-[11px] text-stone-400">
                  Jadwal Dipilih
                </span>
                <span className="text-xs font-semibold text-stone-200">
                  {date && time
                    ? `${dayInfo.dayName}, ${date} • ${time} WIB`
                    : "Pilih tanggal & jam"}
                </span>
              </div>
              <div className="text-right">
                <span className="block text-[11px] text-stone-400">Total</span>
                <span className="text-sm font-extrabold text-amber-400">
                  {formatRp(tarif)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={
                submitting || dayInfo.isClosed || !time || isTaken(time)
              }
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 disabled:from-stone-800 disabled:to-stone-800 disabled:text-stone-500 text-stone-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/15 disabled:shadow-none transition cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
              {submitting ? "Menyimpan Booking..." : `Konfirmasi & Kirim WA`}
            </button>
          </form>
        </div>
      </div>

      {/* Komponen Toast */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
