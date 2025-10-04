import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Search, 
  Users,
  BookOpen,
  Clock
} from "lucide-react";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const WorkDays = {
  SENIN: 'Senin',
  SELASA: 'Selasa',
  RABU: 'Rabu',
  KAMIS: 'Kamis',
  JUMAT: 'Jumat',
  SABTU: 'Sabtu',
  MINGGU: 'Minggu'
};

const DataGuru = () => {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [teacherToDelete, setTeacherToDelete] = useState(null);
  
  const [formData, setFormData] = useState({
    nama: '',
    mata_pelajaran: '',
    foto_url: '',
    work_days: ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'],
    jam_masuk: '07:00',
    jam_pulang: '15:00'
  });

  // Sample teacher photos for demo
  const samplePhotos = [
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
    'https://images.unsplash.com/photo-1494790108755-2616b332c563?w=150&h=150&fit=crop&crop=face',
    'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
    'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face',
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=face',
    'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&h=150&fit=crop&crop=face',
    'https://images.unsplash.com/photo-1544725176-7c40e5a71c5e?w=150&h=150&fit=crop&crop=face'
  ];

  // Fetch teachers data
  const fetchTeachers = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/teachers`);
      setTeachers(response.data);
    } catch (error) {
      console.error('Error fetching teachers:', error);
      toast.error('Gagal memuat data guru');
    } finally {
      setLoading(false);
    }
  };

  // Initialize sample data if no teachers exist
  const initializeSampleData = async () => {
    if (teachers.length > 0) return;

    const sampleTeachers = [
      {
        nama: 'Komarodin, S.Pd.I',
        mata_pelajaran: 'Kepala Sekolah',
        foto_url: samplePhotos[0],
        work_days: ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'],
        jam_masuk: '07:00',
        jam_pulang: '15:00'
      },
      {
        nama: 'Rikki Iskandar, S.Sy',
        mata_pelajaran: 'TIK',
        foto_url: samplePhotos[1],
        work_days: ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'],
        jam_masuk: '07:00',
        jam_pulang: '15:00'
      },
      {
        nama: 'M. Abdul Syukur, S.Sos',
        mata_pelajaran: 'Kargraf & Etika',
        foto_url: samplePhotos[2],
        work_days: ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'],
        jam_masuk: '07:00',
        jam_pulang: '15:00'
      },
      {
        nama: 'Gita Permatasan, S.Pd',
        mata_pelajaran: 'PAI',
        foto_url: samplePhotos[3],
        work_days: ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'],
        jam_masuk: '07:00',
        jam_pulang: '15:00'
      },
      {
        nama: 'Kamilah, S.Sos',
        mata_pelajaran: 'Seni Budaya',
        foto_url: samplePhotos[4],
        work_days: ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'],
        jam_masuk: '07:00',
        jam_pulang: '15:00'
      },
      {
        nama: 'Jajang Nurjaman, S.Pd',
        mata_pelajaran: 'PAI & PJOK',
        foto_url: samplePhotos[5],
        work_days: ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'],
        jam_masuk: '07:00',
        jam_pulang: '15:00'
      },
      {
        nama: 'Ai Syifa Nurdiana, S.Pd',
        mata_pelajaran: 'B. Inggris',
        foto_url: samplePhotos[6],
        work_days: ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'],
        jam_masuk: '07:00',
        jam_pulang: '15:00'
      },
      {
        nama: 'Fitri Noor Fitriani Rukhyat, S.Pd',
        mata_pelajaran: 'IPS',
        foto_url: samplePhotos[7],
        work_days: ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'],
        jam_masuk: '07:00',
        jam_pulang: '15:00'
      }
    ];

    try {
      for (const teacherData of sampleTeachers) {
        await axios.post(`${API}/teachers`, teacherData);
      }
      fetchTeachers();
      toast.success('Data sample guru berhasil ditambahkan');
    } catch (error) {
      console.error('Error creating sample teachers:', error);
    }
  };

  useEffect(() => {
    fetchTeachers();
  }, []);

  useEffect(() => {
    if (!loading && teachers.length === 0) {
      initializeSampleData();
    }
  }, [loading, teachers.length]);

  // Filter teachers based on search term
  const filteredTeachers = teachers.filter(teacher => 
    teacher.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
    teacher.mata_pelajaran.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Reset form
  const resetForm = () => {
    setFormData({
      nama: '',
      mata_pelajaran: '',
      foto_url: '',
      work_days: ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'],
      jam_masuk: '07:00',
      jam_pulang: '15:00'
    });
    setEditingTeacher(null);
  };

  // Handle create/edit teacher
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.nama.trim() || !formData.mata_pelajaran.trim()) {
      toast.error('Nama dan mata pelajaran harus diisi');
      return;
    }

    try {
      if (editingTeacher) {
        await axios.put(`${API}/teachers/${editingTeacher.id}`, formData);
        toast.success('Data guru berhasil diperbarui');
      } else {
        await axios.post(`${API}/teachers`, formData);
        toast.success('Guru berhasil ditambahkan');
      }
      
      setDialogOpen(false);
      resetForm();
      fetchTeachers();
    } catch (error) {
      console.error('Error saving teacher:', error);
      toast.error('Gagal menyimpan data guru');
    }
  };

  // Handle edit
  const handleEdit = (teacher) => {
    setFormData({
      nama: teacher.nama,
      mata_pelajaran: teacher.mata_pelajaran,
      foto_url: teacher.foto_url || '',
      work_days: teacher.work_days || ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'],
      jam_masuk: teacher.jam_masuk || '07:00',
      jam_pulang: teacher.jam_pulang || '15:00'
    });
    setEditingTeacher(teacher);
    setDialogOpen(true);
  };

  // Handle delete
  const handleDelete = async () => {
    if (!teacherToDelete) return;

    try {
      await axios.delete(`${API}/teachers/${teacherToDelete.id}`);
      toast.success('Guru berhasil dihapus');
      setDeleteConfirmOpen(false);
      setTeacherToDelete(null);
      fetchTeachers();
    } catch (error) {
      console.error('Error deleting teacher:', error);
      toast.error('Gagal menghapus guru');
    }
  };

  // Handle work day toggle
  const handleWorkDayToggle = (day) => {
    setFormData(prev => ({
      ...prev,
      work_days: prev.work_days.includes(day)
        ? prev.work_days.filter(d => d !== day)
        : [...prev.work_days, day]
    }));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Data Guru</h2>
          <p className="text-gray-600 mt-1">Kelola informasi guru dan jadwal kerja</p>
        </div>
        
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="btn-hover bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              Tambah Guru
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingTeacher ? 'Edit Data Guru' : 'Tambah Guru Baru'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="nama">Nama Lengkap*</Label>
                  <Input
                    id="nama"
                    value={formData.nama}
                    onChange={(e) => setFormData(prev => ({ ...prev, nama: e.target.value }))}
                    placeholder="Masukkan nama lengkap"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="mata_pelajaran">Mata Pelajaran*</Label>
                  <Input
                    id="mata_pelajaran"
                    value={formData.mata_pelajaran}
                    onChange={(e) => setFormData(prev => ({ ...prev, mata_pelajaran: e.target.value }))}
                    placeholder="Masukkan mata pelajaran"
                    required
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="foto_url">URL Foto</Label>
                <Input
                  id="foto_url"
                  type="url"
                  value={formData.foto_url}
                  onChange={(e) => setFormData(prev => ({ ...prev, foto_url: e.target.value }))}
                  placeholder="https://example.com/photo.jpg"
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="jam_masuk">Jam Masuk</Label>
                  <Input
                    id="jam_masuk"
                    type="time"
                    value={formData.jam_masuk}
                    onChange={(e) => setFormData(prev => ({ ...prev, jam_masuk: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="jam_pulang">Jam Pulang</Label>
                  <Input
                    id="jam_pulang"
                    type="time"
                    value={formData.jam_pulang}
                    onChange={(e) => setFormData(prev => ({ ...prev, jam_pulang: e.target.value }))}
                  />
                </div>
              </div>
              
              <div>
                <Label>Hari Kerja</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-2">
                  {Object.entries(WorkDays).map(([key, label]) => (
                    <div key={key} className="flex items-center space-x-2">
                      <Checkbox
                        id={key}
                        checked={formData.work_days.includes(key)}
                        onCheckedChange={() => handleWorkDayToggle(key)}
                      />
                      <Label htmlFor={key} className="text-sm">{label}</Label>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="flex gap-3 pt-4">
                <Button type="submit" className="flex-1 btn-hover">
                  {editingTeacher ? 'Perbarui' : 'Tambah'} Guru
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

      {/* Search */}
      <Card className="glass">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Cari guru berdasarkan nama atau mata pelajaran..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Teachers List */}
      <Card className="glass animate-slide-in-up" style={{ animationDelay: '0.2s' }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Daftar Guru ({filteredTeachers.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center h-32">
              <div className="loading-spinner w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className="text-left py-3 px-2 font-semibold">No</th>
                    <th className="text-left py-3 px-2 font-semibold">Foto</th>
                    <th className="text-left py-3 px-2 font-semibold">Nama Guru</th>
                    <th className="text-left py-3 px-2 font-semibold">Mata Pelajaran</th>
                    <th className="text-left py-3 px-2 font-semibold">Jadwal</th>
                    <th className="text-center py-3 px-2 font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTeachers.map((teacher, index) => (
                    <tr key={teacher.id} className="table-row border-b border-gray-100">
                      <td className="py-4 px-2 text-gray-600">{index + 1}</td>
                      <td className="py-4 px-2">
                        <Avatar className="w-12 h-12">
                          <AvatarImage src={teacher.foto_url} alt={teacher.nama} />
                          <AvatarFallback className="bg-blue-100 text-blue-600 font-semibold">
                            {teacher.nama.split(' ').map(name => name[0]).join('').substring(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                      </td>
                      <td className="py-4 px-2">
                        <div>
                          <p className="font-semibold text-gray-900">{teacher.nama}</p>
                          <p className="text-sm text-gray-600">
                            {teacher.jam_masuk} - {teacher.jam_pulang}
                          </p>
                        </div>
                      </td>
                      <td className="py-4 px-2">
                        <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                          <BookOpen className="w-3 h-3 mr-1" />
                          {teacher.mata_pelajaran}
                        </Badge>
                      </td>
                      <td className="py-4 px-2">
                        <div className="flex flex-wrap gap-1">
                          {teacher.work_days?.map(day => (
                            <Badge key={day} variant="outline" className="text-xs">
                              {WorkDays[day]?.substring(0, 3)}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="py-4 px-2">
                        <div className="flex items-center justify-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEdit(teacher)}
                            className="btn-hover"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setTeacherToDelete(teacher);
                              setDeleteConfirmOpen(true);
                            }}
                            className="btn-hover hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {filteredTeachers.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p className="text-lg font-medium">Tidak ada guru ditemukan</p>
                  <p className="text-sm">Silakan tambah guru baru atau ubah kata kunci pencarian</p>
                </div>
              )}
            </div>
          )}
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
              Apakah Anda yakin ingin menghapus guru <strong>{teacherToDelete?.nama}</strong>? 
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

export default DataGuru;