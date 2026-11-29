import Link from "next/link";

export const metadata = {
  title: "Kebijakan Privasi — Family Finance",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow p-8 space-y-6">
        <h1 className="text-2xl font-bold">Kebijakan Privasi</h1>
        <p className="text-sm text-gray-500">Terakhir diperbarui: 30 November 2026</p>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">1. Data yang Kami Kumpulkan</h2>
          <p>Family Finance mengumpulkan data yang Anda berikan saat mendaftar dan menggunakan aplikasi, termasuk nama, email, nomor WhatsApp, data transaksi keuangan, rekening, anggaran, dan bukti transaksi yang Anda unggah.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">2. Penggunaan Data</h2>
          <p>Data digunakan untuk menyediakan layanan pencatatan keuangan keluarga, menghitung saldo, membuat laporan, serta mengirim balasan melalui WhatsApp. Kami tidak menjual data Anda kepada pihak ketiga.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">3. Penyimpanan & Keamanan</h2>
          <p>Data disimpan pada server yang aman dengan enkripsi koneksi (HTTPS). Akses data dibatasi per keluarga. Kami menerapkan autentikasi, otorisasi, dan audit log.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">4. Integrasi WhatsApp</h2>
          <p>Pesan WhatsApp yang Anda kirim ke nomor terdaftar diproses untuk mencatat transaksi. Hanya nomor WhatsApp yang terverifikasi yang dapat mengakses data keluarga.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">5. Hak Anda</h2>
          <p>Anda dapat meminta penghapusan akun dan data Anda kapan saja dengan menghubungi kami. Data yang dihapus tidak dapat dipulihkan.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">6. Kontak</h2>
          <p>Pertanyaan terkait privasi: hubungi pemilik akun keluarga.</p>
        </section>

        <div className="pt-4 border-t">
          <Link href="/login" className="text-blue-600 hover:underline">← Kembali ke Login</Link>
        </div>
      </div>
    </div>
  );
}
