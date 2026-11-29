import Link from "next/link";

export const metadata = {
  title: "Syarat & Ketentuan — Family Finance",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow p-8 space-y-6">
        <h1 className="text-2xl font-bold">Syarat & Ketentuan</h1>
        <p className="text-sm text-gray-500">Terakhir diperbarui: 30 November 2026</p>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">1. Penggunaan Layanan</h2>
          <p>Family Finance disediakan untuk pencatatan keuangan keluarga. Pengguna bertanggung jawab atas keakuratan data yang dimasukkan.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">2. Akun & Keamanan</h2>
          <p>Pengguna wajib menjaga kerahasiaan kredensial akun. Nomor WhatsApp yang terdaftar harus diverifikasi dan diotorisasi oleh pemilik akun.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">3. Data Keuangan</h2>
          <p>Data keuangan yang Anda masukkan adalah tanggung jawab Anda. Sistem menghitung saldo berdasarkan transaksi yang tercatat, tetapi tidak menggantikan pembukuan resmi.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">4. Pembatasan Tanggung Jawab</h2>
          <p>Kami tidak bertanggung jawab atas kerugian yang timbul dari penggunaan aplikasi, termasuk kesalahan input data atau gangguan layanan.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">5. Perubahan Layanan</h2>
          <p>Kami dapat mengubah atau menghentikan layanan kapan saja. Perubahan syarat akan diberitahukan melalui aplikasi.</p>
        </section>

        <div className="pt-4 border-t">
          <Link href="/login" className="text-blue-600 hover:underline">← Kembali ke Login</Link>
        </div>
      </div>
    </div>
  );
}
