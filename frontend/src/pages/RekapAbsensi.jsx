import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { 
  Calendar, 
  Users, 
  CheckCircle, 
  AlertCircle, 
  Clock, 
  XCircle,
  Download,
  Upload,
  Settings,
  Edit,
  Save
} from "lucide-react";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AttendanceStatus = {
  HADIR: "HADIR",
  SAKIT: "S", 
  IZIN: "I",
  ALPHA: "A"
};

const statusConfig = {
  [AttendanceStatus.HADIR]: {
    label: "Hadir",
    icon: CheckCircle,
    className: "status-hadir",
    bgColor: "bg-green-500",
    textColor: "text-green-600"
  },
  [AttendanceStatus.SAKIT]: {
    label: "Sakit",
    icon: AlertCircle,
    className: "status-sakit",
    bgColor: "bg-blue-500",
    textColor: "text-blue-600"
  },
  [AttendanceStatus.IZIN]: {
    label: "Izin",
    icon: Clock,
    className: "status-izin",
    bgColor: "bg-yellow-500",
    textColor: "text-yellow-600"
  },
  [AttendanceStatus.ALPHA]: {
    label: "Alpha",
    icon: XCircle,
    className: "status-alpha",
    bgColor: "bg-red-500",
    textColor: "text-red-600"
  }
};

const RekapAbsensi = () => {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [attendanceData, setAttendanceData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingCell, setEditingCell] = useState(null);
  const [bulkInputOpen, setBulkInputOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [schoolSettings, setSchoolSettings] = useState({});

  // Bulk input form state
  const [bulkForm, setBulkForm] = useState({
    teacher_ids: [],
    tanggal_mulai: '',
    tanggal_selesai: '',
    status: AttendanceStatus.HADIR,
    keterangan: ''
  });

  // Individual edit form state
  const [editForm, setEditForm] = useState({
    status: AttendanceStatus.HADIR,
    jam_masuk_aktual: '',
    jam_pulang_aktual: '',
    keterangan: ''
  });

  // Generate calendar days for the selected month
  const getDaysInMonth = () => {
    const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, i) => i + 1);
  };

  // Get weekday name for a specific date
  const getWeekday = (day) => {
    const date = new Date(selectedYear, selectedMonth - 1, day);
    const weekdays = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    return weekdays[date.getDay()];
  };

  // Check if a day is weekend
  const isWeekend = (day) => {
    const date = new Date(selectedYear, selectedMonth - 1, day);
    const dayOfWeek = date.getDay();
    return dayOfWeek === 0 || dayOfWeek === 6; // Sunday = 0, Saturday = 6
  };

  // Fetch attendance data
  const fetchAttendanceData = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/attendance/monthly/${selectedYear}/${selectedMonth}`);
      setAttendanceData(response.data);
    } catch (error) {
      console.error('Error fetching attendance data:', error);
      toast.error('Gagal memuat data absensi');
    } finally {
      setLoading(false);
    }
  };

  // Fetch school settings
  const fetchSchoolSettings = async () => {
    try {
      const response = await axios.get(`${API}/school-settings`);
      setSchoolSettings(response.data);
    } catch (error) {
      console.error('Error fetching school settings:', error);
    }
  };

  useEffect(() => {
    fetchAttendanceData();
    fetchSchoolSettings();
  }, [selectedMonth, selectedYear]);

  // Calculate summary statistics
  const calculateSummary = () => {
    if (attendanceData.length === 0) {
      return {
        total_kehadiran: 0,
        total_sakit: 0,
        total_izin: 0,
        total_alpha: 0,
        persentase_kehadiran: 0,
        total_hari_kerja: 0
      };
    }

    const totals = attendanceData.reduce((acc, teacher) => {
      acc.total_kehadiran += teacher.total_hadir;
      acc.total_sakit += teacher.total_sakit;
      acc.total_izin += teacher.total_izin;
      acc.total_alpha += teacher.total_alpha;
      acc.total_hari_kerja += teacher.total_hari_kerja;
      return acc;
    }, { total_kehadiran: 0, total_sakit: 0, total_izin: 0, total_alpha: 0, total_hari_kerja: 0 });

    const persentase_kehadiran = totals.total_hari_kerja > 0 
      ? (totals.total_kehadiran / totals.total_hari_kerja * 100).toFixed(1)
      : 0;

    return { ...totals, persentase_kehadiran };
  };

  const summary = calculateSummary();

  // Handle individual attendance edit
  const handleCellEdit = (teacherId, dateStr) => {
    const teacher = attendanceData.find(t => t.teacher_id === teacherId);
    if (!teacher) return;

    const dayData = teacher.attendance_data[dateStr] || {};
    setEditForm({
      status: dayData.status || AttendanceStatus.HADIR,
      jam_masuk_aktual: dayData.jam_masuk_aktual || teacher.jam_masuk || '07:00',
      jam_pulang_aktual: dayData.jam_pulang_aktual || teacher.jam_pulang || '15:00',
      keterangan: dayData.keterangan || ''
    });
    setEditingCell({ teacherId, dateStr });
  };

  // Save individual attendance
  const saveIndividualAttendance = async () => {
    if (!editingCell) return;

    try {
      await axios.post(`${API}/attendance`, {
        teacher_id: editingCell.teacherId,
        tanggal: editingCell.dateStr,
        status: editForm.status,
        jam_masuk_aktual: editForm.jam_masuk_aktual,
        jam_pulang_aktual: editForm.jam_pulang_aktual,
        keterangan: editForm.keterangan
      });

      toast.success('Absensi berhasil disimpan');
      setEditingCell(null);
      fetchAttendanceData();
    } catch (error) {
      console.error('Error saving attendance:', error);
      toast.error('Gagal menyimpan absensi');
    }
  };

  // Handle bulk attendance input
  const handleBulkInput = async () => {
    if (bulkForm.teacher_ids.length === 0 || !bulkForm.tanggal_mulai || !bulkForm.tanggal_selesai) {
      toast.error('Mohon lengkapi semua field yang diperlukan');
      return;
    }

    try {
      await axios.post(`${API}/attendance/bulk`, bulkForm);
      toast.success('Absensi massal berhasil disimpan');
      setBulkInputOpen(false);
      setBulkForm({
        teacher_ids: [],
        tanggal_mulai: '',
        tanggal_selesai: '',
        status: AttendanceStatus.HADIR,
        keterangan: ''
      });
      fetchAttendanceData();
    } catch (error) {
      console.error('Error saving bulk attendance:', error);
      toast.error('Gagal menyimpan absensi massal');
    }
  };

  const months = [
    { value: 1, label: 'Januari' },
    { value: 2, label: 'Februari' },
    { value: 3, label: 'Maret' },
    { value: 4, label: 'April' },
    { value: 5, label: 'Mei' },
    { value: 6, label: 'Juni' },
    { value: 7, label: 'Juli' },
    { value: 8, label: 'Agustus' },
    { value: 9, label: 'September' },
    { value: 10, label: 'Oktober' },
    { value: 11, label: 'November' },
    { value: 12, label: 'Desember' }
  ];

  const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 5 + i);
  const days = getDaysInMonth();

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Rekap Absensi</h2>
          <p className="text-gray-600 mt-1">Ringkasan Bulanan Kehadiran Guru</p>
        </div>
        
        <div className="flex items-center gap-3">
          <Select value={selectedMonth.toString()} onValueChange={(value) => setSelectedMonth(parseInt(value))}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {months.map((month) => (
                <SelectItem key={month.value} value={month.value.toString()}>
                  {month.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((year) => (
                <SelectItem key={year} value={year.toString()}>
                  {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '0.1s' }}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Persentase Kehadiran</p>
                <p className="text-3xl font-bold text-green-600">{summary.persentase_kehadiran}%</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '0.2s' }}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Sakit</p>
                <p className="text-3xl font-bold text-blue-600">{summary.total_sakit}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '0.3s' }}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Izin</p>
                <p className="text-3xl font-bold text-yellow-600">{summary.total_izin}</p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '0.4s' }}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Alpha</p>
                <p className="text-3xl font-bold text-red-600">{summary.total_alpha}</p>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <XCircle className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-3">
        <Dialog open={bulkInputOpen} onOpenChange={setBulkInputOpen}>
          <DialogTrigger asChild>
            <Button className="btn-hover bg-blue-600 hover:bg-blue-700">
              <Upload className="w-4 h-4 mr-2" />
              Input Absensi Massal
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Input Absensi Massal</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Pilih Guru</Label>
                <Select 
                  value={bulkForm.teacher_ids.join(',')} 
                  onValueChange={(value) => setBulkForm(prev => ({ 
                    ...prev, 
                    teacher_ids: value ? value.split(',') : [] 
                  }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih guru..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={attendanceData.map(t => t.teacher_id).join(',')}>
                      Semua Guru
                    </SelectItem>
                    {attendanceData.map((teacher) => (
                      <SelectItem key={teacher.teacher_id} value={teacher.teacher_id}>
                        {teacher.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Tanggal Mulai</Label>
                  <Input
                    type="date"
                    value={bulkForm.tanggal_mulai}
                    onChange={(e) => setBulkForm(prev => ({ ...prev, tanggal_mulai: e.target.value }))}
                  />
                </div>
                <div>
                  <Label>Tanggal Selesai</Label>
                  <Input
                    type="date"
                    value={bulkForm.tanggal_selesai}
                    onChange={(e) => setBulkForm(prev => ({ ...prev, tanggal_selesai: e.target.value }))}
                  />
                </div>
              </div>
              
              <div>
                <Label>Status</Label>
                <Select value={bulkForm.status} onValueChange={(value) => setBulkForm(prev => ({ ...prev, status: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(statusConfig).map(([key, config]) => (
                      <SelectItem key={key} value={key}>
                        {config.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label>Keterangan</Label>
                <Textarea
                  placeholder="Keterangan opsional..."
                  value={bulkForm.keterangan}
                  onChange={(e) => setBulkForm(prev => ({ ...prev, keterangan: e.target.value }))}
                />
              </div>
              
              <Button onClick={handleBulkInput} className="w-full btn-hover">
                Simpan Absensi Massal
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Button variant="outline" className="btn-hover">
          <Download className="w-4 h-4 mr-2" />
          Export PDF
        </Button>

        <Button variant="outline" className="btn-hover">
          <Download className="w-4 h-4 mr-2" />
          Export CSV
        </Button>

        <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="btn-hover">
              <Settings className="w-4 h-4 mr-2" />
              Pengaturan Cetak
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Pengaturan Cetak Laporan</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Nama Sekolah</Label>
                <Input
                  value={schoolSettings.nama_sekolah || ''}
                  onChange={(e) => setSchoolSettings(prev => ({ ...prev, nama_sekolah: e.target.value }))}
                  placeholder="SMK Negeri 1"
                />
              </div>
              <div>
                <Label>Alamat Sekolah</Label>
                <Input
                  value={schoolSettings.alamat_sekolah || ''}
                  onChange={(e) => setSchoolSettings(prev => ({ ...prev, alamat_sekolah: e.target.value }))}
                  placeholder="Jl. Pendidikan No. 1"
                />
              </div>
              <div>
                <Label>Nama Kota</Label>
                <Input
                  value={schoolSettings.nama_kota || ''}
                  onChange={(e) => setSchoolSettings(prev => ({ ...prev, nama_kota: e.target.value }))}
                  placeholder="Jakarta"
                />
              </div>
              <div>
                <Label>Tahun Pelajaran</Label>
                <Input
                  value={schoolSettings.tahun_pelajaran || ''}
                  onChange={(e) => setSchoolSettings(prev => ({ ...prev, tahun_pelajaran: e.target.value }))}
                  placeholder="2024/2025"
                />
              </div>
              <div>
                <Label>Nama Kepala Sekolah</Label>
                <Input
                  value={schoolSettings.nama_kepala_sekolah || ''}
                  onChange={(e) => setSchoolSettings(prev => ({ ...prev, nama_kepala_sekolah: e.target.value }))}
                  placeholder="Drs. H. Ahmad Sudrajat, M.Pd"
                />
              </div>
              <div>
                <Label>NIP Kepala Sekolah</Label>
                <Input
                  value={schoolSettings.nip_kepala_sekolah || ''}
                  onChange={(e) => setSchoolSettings(prev => ({ ...prev, nip_kepala_sekolah: e.target.value }))}
                  placeholder="196501011990031008"
                />
              </div>
              <Button 
                onClick={async () => {
                  try {
                    await axios.post(`${API}/school-settings`, schoolSettings);
                    toast.success('Pengaturan berhasil disimpan');
                    setSettingsOpen(false);
                  } catch (error) {
                    toast.error('Gagal menyimpan pengaturan');
                  }
                }}
                className="w-full btn-hover"
              >
                Simpan Pengaturan
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Attendance Table */}
      <Card className="glass animate-slide-in-up" style={{ animationDelay: '0.5s' }}>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">
            {months.find(m => m.value === selectedMonth)?.label} {selectedYear}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center h-32">
              <div className="loading-spinner w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className="text-left py-3 px-2 font-semibold">No</th>
                    <th className="text-left py-3 px-2 font-semibold">Nama Guru</th>
                    <th className="text-left py-3 px-2 font-semibold">Mata Pelajaran</th>
                    {days.map(day => (
                      <th key={day} className="text-center py-3 px-1 font-semibold min-w-[40px]">
                        <div className="text-xs">
                          <div>{day}</div>
                          <div className="text-gray-500 text-xs">{getWeekday(day)}</div>
                        </div>
                      </th>
                    ))}
                    <th className="text-center py-3 px-2 font-semibold">Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceData.map((teacher, index) => (
                    <tr key={teacher.teacher_id} className="table-row border-b border-gray-100">
                      <td className="py-3 px-2">{index + 1}</td>
                      <td className="py-3 px-2">
                        <div className="flex items-center space-x-3">
                          {teacher.foto_url ? (
                            <img 
                              src={teacher.foto_url} 
                              alt={teacher.nama}
                              className="w-8 h-8 rounded-full object-cover avatar-border"
                            />
                          ) : (
                            <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                              <Users className="w-4 h-4 text-gray-600" />
                            </div>
                          )}
                          <span className="font-medium">{teacher.nama}</span>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-gray-600">{teacher.mata_pelajaran}</td>
                      
                      {days.map(day => {
                        const dateStr = `${selectedYear}-${selectedMonth.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
                        const dayData = teacher.attendance_data[dateStr];
                        const isWeekendDay = isWeekend(day);
                        
                        return (
                          <td key={day} className={`py-1 px-1 text-center ${isWeekendDay ? 'bg-gray-50' : ''}`}>
                            {isWeekendDay ? (
                              <div className="text-gray-400 text-xs">Libur</div>
                            ) : dayData ? (
                              <div 
                                className="cursor-pointer hover:scale-110 transition-transform"
                                onClick={() => handleCellEdit(teacher.teacher_id, dateStr)}
                              >
                                {dayData.status === AttendanceStatus.HADIR ? (
                                  <div className="text-xs">
                                    <div className="font-semibold text-green-600">✓</div>
                                    <div className="text-gray-500">
                                      {dayData.jam_masuk_aktual?.substring(0,5)}
                                    </div>
                                    <div className="text-gray-500">
                                      {dayData.jam_pulang_aktual?.substring(0,5)}
                                    </div>
                                  </div>
                                ) : (
                                  <Badge className={`text-xs px-1 py-0 ${statusConfig[dayData.status]?.className}`}>
                                    {dayData.status}
                                  </Badge>
                                )}
                              </div>
                            ) : (
                              <div 
                                className="text-xs cursor-pointer hover:bg-gray-100 p-1 rounded"
                                onClick={() => handleCellEdit(teacher.teacher_id, dateStr)}
                              >
                                <div className="text-green-600 font-semibold">✓</div>
                                <div className="text-gray-500">{teacher.jam_masuk?.substring(0,5) || '07:00'}</div>
                                <div className="text-gray-500">{teacher.jam_pulang?.substring(0,5) || '15:00'}</div>
                              </div>
                            )}
                          </td>
                        );
                      })}
                      
                      <td className="py-3 px-2 text-center">
                        <div className="text-xs space-y-1">
                          <div><strong>{teacher.total_hari_kerja}</strong> <span className="text-gray-500">Hari</span></div>
                          <div><strong>{teacher.total_hadir}</strong> <span className="text-green-600">H</span></div>
                          <div><strong>{teacher.total_sakit}</strong> <span className="text-blue-600">S</span></div>
                          <div><strong>{teacher.total_izin}</strong> <span className="text-yellow-600">I</span></div>
                          <div><strong>{teacher.total_alpha}</strong> <span className="text-red-600">A</span></div>
                          <div className="text-sm font-semibold text-green-600">{teacher.persentase_kehadiran}%</div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Individual Attendance Dialog */}
      <Dialog open={!!editingCell} onOpenChange={(open) => !open && setEditingCell(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Absensi</DialogTitle>
          </DialogHeader>
          {editingCell && (
            <div className="space-y-4">
              <div>
                <Label>Status Kehadiran</Label>
                <Select value={editForm.status} onValueChange={(value) => setEditForm(prev => ({ ...prev, status: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(statusConfig).map(([key, config]) => (
                      <SelectItem key={key} value={key}>
                        {config.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {editForm.status === AttendanceStatus.HADIR && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Jam Masuk</Label>
                    <Input
                      type="time"
                      value={editForm.jam_masuk_aktual}
                      onChange={(e) => setEditForm(prev => ({ ...prev, jam_masuk_aktual: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label>Jam Pulang</Label>
                    <Input
                      type="time"
                      value={editForm.jam_pulang_aktual}
                      onChange={(e) => setEditForm(prev => ({ ...prev, jam_pulang_aktual: e.target.value }))}
                    />
                  </div>
                </div>
              )}
              
              <div>
                <Label>Keterangan</Label>
                <Textarea
                  placeholder="Keterangan opsional..."
                  value={editForm.keterangan}
                  onChange={(e) => setEditForm(prev => ({ ...prev, keterangan: e.target.value }))}
                />
              </div>
              
              <Button onClick={saveIndividualAttendance} className="w-full btn-hover">
                <Save className="w-4 h-4 mr-2" />
                Simpan
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RekapAbsensi;