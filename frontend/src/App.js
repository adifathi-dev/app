import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import RekapAbsensi from "@/pages/RekapAbsensi";
import DataGuru from "@/pages/DataGuru";
import JadwalKerja from "@/pages/JadwalKerja";
import PengaturanKalender from "@/pages/PengaturanKalender";
import "@/App.css";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/rekap-absensi" element={<RekapAbsensi />} />
            <Route path="/data-guru" element={<DataGuru />} />
            <Route path="/jadwal-kerja" element={<JadwalKerja />} />
            <Route path="/pengaturan-kalender" element={<PengaturanKalender />} />
          </Routes>
        </Layout>
        <Toaster richColors position="top-right" />
      </BrowserRouter>
    </div>
  );
}

export default App;
