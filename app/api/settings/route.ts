import { NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";

export const DEFAULT_OPERATING_HOURS: Record<
  number,
  { label: string; slots: string[] }
> = {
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

const DEFAULT_PIN = "1234";

export async function GET() {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return NextResponse.json({
        data: {
          tarif: 15000,
          keterangan: "",
          adminPin: DEFAULT_PIN,
          operatingHours: DEFAULT_OPERATING_HOURS,
        },
      });
    }

    return NextResponse.json({
      data: {
        tarif: data.tarif ?? 15000,
        keterangan: data.keterangan || "",
        adminPin: data.admin_pin || DEFAULT_PIN,
        operatingHours: data.operating_hours || DEFAULT_OPERATING_HOURS,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Gagal memuat pengaturan" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const supabase = getSupabaseClient();
    const body = await request.json();

    const tarif = Math.max(0, Number(body.tarif) || 0);
    const keterangan = String(body.keterangan || "").trim();
    const operatingHours = body.operatingHours || DEFAULT_OPERATING_HOURS;

    // Ambil PIN yang ada jika body.adminPin tidak dikirim
    let adminPin =
      typeof body.adminPin === "string" ? body.adminPin.trim() : "";
    if (!adminPin) {
      const { data: existing } = await supabase
        .from("settings")
        .select("admin_pin")
        .eq("id", 1)
        .maybeSingle();
      adminPin = existing?.admin_pin || DEFAULT_PIN;
    }

    const { error } = await supabase.from("settings").upsert(
      {
        id: 1,
        tarif,
        keterangan,
        admin_pin: adminPin,
        operating_hours: operatingHours,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );

    if (error) throw error;

    return NextResponse.json({ message: "Pengaturan berhasil disimpan" });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Gagal menyimpan pengaturan" },
      { status: 500 },
    );
  }
}
