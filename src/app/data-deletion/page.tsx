import Link from "next/link";

export const metadata = {
  title: "Permintaan Penghapusan Data — Family Finance",
};

export default function DataDeletionPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow p-8 space-y-6">
        <h1 className="text-2xl font-bold">Permintaan Penghapusan Data</h1>
        <p className="text-sm text-gray-500">Halaman ini menjelaskan cara pengguna meminta penghapusan data mereka dari Family Finance.</p>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">1. Cara Meminta Penghapusan</h2>
          <p>Untuk meminta penghapusan seluruh data akun Anda (termasuk transaksi, rekening, dan bukti), kirim email ke pemilik akun keluarga atau hubungi kami melalui saluran yang tersedia. Sertakan alamat email yang terdaftar pada akun.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">2. Data yang Dihapus</h2>
          <p>Setelah permintaan diverifikasi, kami akan menghapus:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Akun pengguna dan keanggotaan keluarga.</li>
            <li>Seluruh transaksi, jurnal, dan bukti transaksi.</li>
            <li>Rekening, anggaran, dan target tabungan.</li>
            <li>Log audit terkait akun Anda.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">3. Waktu Proses</h2>
          <p>Permintaan akan diproses dalam waktu 30 hari kerja. Anda akan menerima konfirmasi setelah data dihapus.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">4. Penghapusan via Aplikasi</h2>
          <p>Pengguna yang sudah login dapat menghapus transaksi individual melalui dashboard. Untuk penghapusan akun penuh, hubungi pemilik akun keluarga.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">5. Callback Penghapusan Data (Meta)</h2>
          <p>Jika Anda menggunakan integrasi WhatsApp, permintaan penghapusan data juga dapat dikirim ke endpoint callback kami. Hubungi kami untuk detail lebih lanjut.</p>
        </section>

        <div className="pt-4 border-t">
          <Link href="/login" className="text-blue-600 hover:underline">← Kembali ke Login</Link>
        </div>
      </div>
    </div>
  );
}
