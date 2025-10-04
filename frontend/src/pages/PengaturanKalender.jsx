import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Calendar as CalendarIcon } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import { 
  Calendar, 
  Plus, 
  Settings, 
  Trash2,
  Edit2,
  CalendarDays,
  AlertTriangle
} from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from "date-fns";
import { id } from "date-fns/locale";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const HolidayTypes = {
  libur_nasional: 'Libur Nasional',
  cuti_bersama: 'Cuti Bersama',
  libur_akhir_pekan: 'Libur Akhir Pekan'
};

const PengaturanKalender = () => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [holidayToDelete, setHolidayToDelete] = useState(null);
  
  const [formData, setFormData] = useState({
    tanggal: '',
    nama: '',
    jenis: 'libur_nasional',
    keterangan: ''
  });

  // Get current month date range
  const monthStart = startOfMonth(selectedDate);
  const monthEnd = endOfMonth(selectedDate);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Fetch holidays data
  const fetchHolidays = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/holidays`);
      setHolidays(response.data);
    } catch (error) {
      console.error('Error fetching holidays:', error);
      toast.error('Gagal memuat data libur');
    } finally {
      setLoading(false);
    }
  };

  // Initialize sample holidays
  const initializeSampleHolidays = async () => {
    if (holidays.length > 0) return;

    const sampleHolidays = [
      {
        tanggal: '2025-10-01',
        nama: 'Hari Pancasila',
        jenis: 'libur_nasional',
        keterangan: 'Peringatan Hari Lahir Pancasila'
      },
      {
        tanggal: '2025-10-17',
        nama: 'Maulid Nabi Muhammad SAW',
        jenis: 'libur_nasional',
        keterangan: 'Peringatan Maulid Nabi Muhammad SAW'
      },
      {
        tanggal: '2025-10-25',
        nama: 'Hari Guru Nasional',
        jenis: 'libur_nasional',
        keterangan: 'Peringatan Hari Guru Nasional'
      }
    ];

    try {
      for (const holidayData of sampleHolidays) {
        await axios.post(`${API}/holidays`, holidayData);
      }
      fetchHolidays();
      toast.success('Data sample libur berhasil ditambahkan');
    } catch (error) {
      console.error('Error creating sample holidays:', error);
    }
  };

  useEffect(() => {
    fetchHolidays();
  }, []);

  useEffect(() => {
    if (!loading && holidays.length === 0) {
      initializeSampleHolidays();
    }
  }, [loading, holidays.length]);

  // Check if a date is a holiday
  const getHolidayForDate = (date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return holidays.find(holiday => holiday.tanggal === dateStr);
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      tanggal: '',
      nama: '',
      jenis: 'libur_nasional',
      keterangan: ''
    });
    setEditingHoliday(null);
  };

  // Handle create/edit holiday
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.tanggal || !formData.nama.trim()) {
      toast.error('Tanggal dan nama libur harus diisi');
      return;
    }

    try {
      if (editingHoliday) {
        await axios.put(`${API}/holidays/${editingHoliday.id}`, formData);
        toast.success('Data libur berhasil diperbarui');
      } else {
        await axios.post(`${API}/holidays`, formData);
        toast.success('Libur berhasil ditambahkan');
      }
      
      setDialogOpen(false);
      resetForm();
      fetchHolidays();
    } catch (error) {
      console.error('Error saving holiday:', error);
      toast.error('Gagal menyimpan data libur');
    }
  };

  // Handle edit
  const handleEdit = (holiday) => {
    setFormData({
      tanggal: holiday.tanggal,
      nama: holiday.nama,
      jenis: holiday.jenis,
      keterangan: holiday.keterangan || ''
    });
    setEditingHoliday(holiday);
    setDialogOpen(true);
  };

  // Handle delete
  const handleDelete = async () => {
    if (!holidayToDelete) return;

    try {
      await axios.delete(`${API}/holidays/${holidayToDelete.id}`);
      toast.success('Libur berhasil dihapus');
      setDeleteConfirmOpen(false);
      setHolidayToDelete(null);
      fetchHolidays();
    } catch (error) {
      console.error('Error deleting holiday:', error);
      toast.error('Gagal menghapus libur');
    }
  };

  // Get holiday type color
  const getHolidayTypeColor = (type) => {
    switch (type) {
      case 'libur_nasional':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'cuti_bersama':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'libur_akhir_pekan':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Calculate statistics
  const calculateStats = () => {
    const currentMonth = format(selectedDate, 'yyyy-MM');
    const monthHolidays = holidays.filter(holiday => holiday.tanggal.startsWith(currentMonth));
    
    const typeStats = Object.keys(HolidayTypes).reduce((acc, type) => {
      acc[type] = monthHolidays.filter(holiday => holiday.jenis === type).length;
      return acc;
    }, {});

    return {
      total: monthHolidays.length,
      ...typeStats
    };
  };

  const stats = calculateStats();

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Pengaturan Kalender</h2>
          <p className="text-gray-600 mt-1">Kelola hari libur dan kalender akademik</p>
        </div>
        
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="btn-hover bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              Tambah Libur
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingHoliday ? 'Edit Hari Libur' : 'Tambah Hari Libur'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="tanggal">Tanggal*</Label>
                <Input
                  id="tanggal"
                  type="date"
                  value={formData.tanggal}
                  onChange={(e) => setFormData(prev => ({ ...prev, tanggal: e.target.value }))}
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="nama">Nama Libur*</Label>
                <Input
                  id="nama"
                  value={formData.nama}
                  onChange={(e) => setFormData(prev => ({ ...prev, nama: e.target.value }))}
                  placeholder="Masukkan nama hari libur"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="jenis">Jenis Libur</Label>
                <Select value={formData.jenis} onValueChange={(value) => setFormData(prev => ({ ...prev, jenis: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(HolidayTypes).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="keterangan">Keterangan</Label>
                <Textarea
                  id="keterangan"
                  placeholder="Keterangan opsional..."
                  value={formData.keterangan}
                  onChange={(e) => setFormData(prev => ({ ...prev, keterangan: e.target.value }))}
                />
              </div>
              
              <div className="flex gap-3 pt-4">
                <Button type="submit" className="flex-1 btn-hover">
                  {editingHoliday ? 'Perbarui' : 'Tambah'} Libur
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setDialogOpen(false)}
                  className="flex-1"
                >
                  Batal
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '0.1s' }}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Libur</p>
                <p className="text-3xl font-bold text-blue-600">{stats.total}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {format(selectedDate, 'MMMM yyyy', { locale: id })}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Calendar className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '0.2s' }}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Libur Nasional</p>
                <p className="text-3xl font-bold text-red-600">{stats.libur_nasional}</p>
                <p className="text-xs text-gray-500 mt-1">Hari</p>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '0.3s' }}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Cuti Bersama</p>
                <p className="text-3xl font-bold text-orange-600">{stats.cuti_bersama}</p>
                <p className="text-xs text-gray-500 mt-1">Hari</p>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                <CalendarDays className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '0.4s' }}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Hari Efektif</p>
                <p className="text-3xl font-bold text-green-600">{monthDays.length - stats.total}</p>
                <p className="text-xs text-gray-500 mt-1">Hari Kerja</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <Settings className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar View */}
        <Card className="lg:col-span-2 glass card-hover animate-slide-in-up" style={{ animationDelay: '0.5s' }}>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Kalender {format(selectedDate, 'MMMM yyyy', { locale: id })}
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1, 1))}
                >
                  ←
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 1))}
                >
                  →
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="calendar-grid grid-cols-7 gap-2">
              {/* Day headers */}
              {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((day) => (
                <div key={day} className="p-2 text-center font-semibold text-gray-600 bg-gray-50 rounded">
                  {day}
                </div>
              ))}
              
              {/* Empty cells for proper alignment */}
              {Array.from({ length: monthStart.getDay() }).map((_, index) => (
                <div key={index} className="calendar-cell bg-gray-50"></div>
              ))}
              
              {/* Month days */}
              {monthDays.map((day) => {
                const holiday = getHolidayForDate(day);
                const isWeekend = day.getDay() === 0 || day.getDay() === 6;
                
                return (
                  <div
                    key={day.toISOString()}
                    className={`calendar-cell cursor-pointer p-2 ${
                      holiday ? 'bg-red-50 border-red-200' :
                      isWeekend ? 'bg-blue-50 border-blue-200' :
                      'bg-white hover:bg-gray-50'
                    }`}
                    onClick={() => {
                      setFormData(prev => ({ 
                        ...prev, 
                        tanggal: format(day, 'yyyy-MM-dd')
                      }));
                      setDialogOpen(true);
                    }}
                  >
                    <div className="text-sm font-medium">{format(day, 'd')}</div>
                    {holiday && (
                      <div className="mt-1">
                        <Badge className={`text-xs px-1 py-0 ${getHolidayTypeColor(holiday.jenis)}`}>
                          {holiday.nama.length > 8 ? holiday.nama.substring(0, 8) + '...' : holiday.nama}
                        </Badge>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Holiday List */}
        <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '0.6s' }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5" />
              Daftar Libur
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center items-center h-32">
                <div className="loading-spinner w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {holidays
                  .filter(holiday => holiday.tanggal.startsWith(format(selectedDate, 'yyyy-MM')))
                  .sort((a, b) => new Date(a.tanggal) - new Date(b.tanggal))
                  .map((holiday) => (
                    <div key={holiday.id} className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900">{holiday.nama}</h4>
                          <p className="text-sm text-gray-600">
                            {format(new Date(holiday.tanggal), 'dd MMMM yyyy', { locale: id })}
                          </p>
                        </div>
                        <div className="flex gap-1 ml-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEdit(holiday)}
                            className="p-1 h-auto"
                          >
                            <Edit2 className="w-3 h-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setHolidayToDelete(holiday);
                              setDeleteConfirmOpen(true);
                            }}
                            className="p-1 h-auto hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <Badge className={`text-xs ${getHolidayTypeColor(holiday.jenis)}`}>
                          {HolidayTypes[holiday.jenis]}
                        </Badge>
                      </div>
                      
                      {holiday.keterangan && (
                        <p className="text-xs text-gray-500 mt-2">{holiday.keterangan}</p>
                      )}
                    </div>
                  ))
                }
                
                {holidays.filter(holiday => holiday.tanggal.startsWith(format(selectedDate, 'yyyy-MM'))).length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p className="text-sm">Belum ada hari libur untuk bulan ini</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Legend */}
      <Card className="glass animate-slide-in-up" style={{ animationDelay: '0.7s' }}>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-6 justify-center">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-50 border border-red-200 rounded"></div>
              <span className="text-sm text-gray-600">Libur Nasional</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-orange-50 border border-orange-200 rounded"></div>
              <span className="text-sm text-gray-600">Cuti Bersama</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-50 border border-blue-200 rounded"></div>
              <span className="text-sm text-gray-600">Akhir Pekan</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-white border border-gray-200 rounded"></div>
              <span className="text-sm text-gray-600">Hari Kerja</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Konfirmasi Hapus</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-gray-600">
              Apakah Anda yakin ingin menghapus hari libur <strong>{holidayToDelete?.nama}</strong>? 
              Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex gap-3">
              <Button
                onClick={handleDelete}
                variant="destructive"
                className="flex-1 btn-hover"
              >
                Hapus
              </Button>
              <Button
                onClick={() => setDeleteConfirmOpen(false)}
                variant="outline"
                className="flex-1"
              >
                Batal
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PengaturanKalender;