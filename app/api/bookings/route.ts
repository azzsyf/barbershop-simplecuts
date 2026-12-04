import { NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";

function getYearMonthPrefix(dateStr?: string) {
  const baseDate = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date();
  const yy = String(baseDate.getFullYear()).slice(-2);
  const mm = String(baseDate.getMonth() + 1).padStart(2, "0");
  return `BRB-${yy}${mm}`;
}

export async function GET() {
  try {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .order("tanggal", { ascending: true })
      .order("jam", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const bookings = (data || []).map((row) => ({
      rowIndex: row.id,
      id: row.kode_antrian,
      nama: row.nama,
      noWa: row.no_wa,
      tanggal: row.tanggal,
      jam: row.jam,
      tarif: row.tarif ?? 15000,
      keterangan: row.keterangan || "",
      status: row.status,
    }));

    return NextResponse.json({ data: bookings });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const supabase = getSupabaseClient();
    const body = await request.json();
    const { nama, noWa, tanggal, jam, tarif, keterangan } = body;
    const nominalTarif = Number(tarif) || 15000;

    const prefix = getYearMonthPrefix(tanggal);
    const { data: existingData, error: fetchError } = await supabase
      .from("bookings")
      .select("kode_antrian")
      .like("kode_antrian", `${prefix}-%`);

    if (fetchError) throw fetchError;

    let maxSeq = 0;
    for (const row of existingData || []) {
      const parts = String(row.kode_antrian || "").split("-");
      const num = parseInt(parts[parts.length - 1], 10);
      if (!Number.isNaN(num) && num > maxSeq) {
        maxSeq = num;
      }
    }

    const nextSeq = String(maxSeq + 1).padStart(3, "0");
    const kodeAntrian = `${prefix}-${nextSeq}`;

    const { error: insertError } = await supabase.from("bookings").insert([
      {
        kode_antrian: kodeAntrian,
        nama,
        no_wa: noWa,
        tanggal,
        jam,
        tarif: nominalTarif,
        keterangan: keterangan || "",
        status: "Confirmed",
      },
    ]);

    if (insertError) throw insertError;

    return NextResponse.json({
      message: "Booking berhasil",
      id: kodeAntrian,
      tarif: nominalTarif,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const supabase = getSupabaseClient();
    const { rowIndex, status, tarif, keterangan } = await request.json();

    if (!rowIndex) {
      return NextResponse.json({ error: "ID wajib diisi" }, { status: 400 });
    }

    const updates: Record<string, any> = {};
    if (status !== undefined) updates.status = status;
    if (tarif !== undefined) updates.tarif = Number(tarif) || 0;
    if (keterangan !== undefined) updates.keterangan = String(keterangan);

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "Tidak ada data yang diperbarui" },
        { status: 400 },
      );
    }

    const { error } = await supabase
      .from("bookings")
      .update(updates)
      .eq("id", rowIndex);

    if (error) throw error;

    return NextResponse.json({ message: "Data booking berhasil diperbarui" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const supabase = getSupabaseClient();
    const { rowIndex } = await request.json();
    if (!rowIndex) {
      return NextResponse.json({ error: "ID wajib diisi" }, { status: 400 });
    }

    const { error } = await supabase
      .from("bookings")
      .delete()
      .eq("id", rowIndex);

    if (error) throw error;

    return NextResponse.json({ message: "Booking berhasil dihapus" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
