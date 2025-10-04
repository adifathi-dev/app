import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { 
  Clock, 
  Users, 
  Calendar,
  Check,
  X,
  Edit,
  Save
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

const JadwalKerja = () => {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [tempSchedule, setTempSchedule] = useState({});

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

  useEffect(() => {
    fetchTeachers();
  }, []);

  // Handle schedule toggle
  const toggleWorkDay = (teacherId, day) => {
    if (editingTeacher !== teacherId) return;
    
    setTempSchedule(prev => {
      const currentSchedule = prev[teacherId] || teachers.find(t => t.id === teacherId)?.work_days || [];
      const newSchedule = currentSchedule.includes(day)
        ? currentSchedule.filter(d => d !== day)
        : [...currentSchedule, day];
      
      return {
        ...prev,
        [teacherId]: newSchedule
      };
    });
  };

  // Start editing
  const startEditing = (teacherId) => {
    setEditingTeacher(teacherId);
    const teacher = teachers.find(t => t.id === teacherId);
    setTempSchedule({
      [teacherId]: teacher?.work_days || []
    });
  };

  // Save changes
  const saveChanges = async (teacherId) => {
    try {
      const newWorkDays = tempSchedule[teacherId];
      await axios.put(`${API}/teachers/${teacherId}`, {
        work_days: newWorkDays
      });
      
      toast.success('Jadwal kerja berhasil diperbarui');
      setEditingTeacher(null);
      setTempSchedule({});
      fetchTeachers();
    } catch (error) {
      console.error('Error saving schedule:', error);
      toast.error('Gagal menyimpan jadwal kerja');
    }
  };

  // Cancel editing
  const cancelEditing = () => {
    setEditingTeacher(null);
    setTempSchedule({});
  };

  // Get current schedule for display
  const getTeacherSchedule = (teacher) => {
    if (editingTeacher === teacher.id) {
      return tempSchedule[teacher.id] || teacher.work_days || [];
    }
    return teacher.work_days || [];
  };

  // Calculate schedule statistics
  const calculateStats = () => {
    const totalTeachers = teachers.length;
    const averageWorkDays = teachers.length > 0
      ? teachers.reduce((sum, teacher) => sum + (teacher.work_days?.length || 0), 0) / teachers.length
      : 0;
    
    const dayStats = Object.keys(WorkDays).reduce((acc, day) => {
      acc[day] = teachers.filter(teacher => teacher.work_days?.includes(day)).length;
      return acc;
    }, {});

    return {
      totalTeachers,
      averageWorkDays: Math.round(averageWorkDays * 10) / 10,
      dayStats
    };
  };

  const stats = calculateStats();

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Jadwal Kerja Guru</h2>
          <p className="text-gray-600 mt-1">Atur hari kerja untuk setiap guru</p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '0.1s' }}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Guru</p>
                <p className="text-3xl font-bold text-blue-600">{stats.totalTeachers}</p>
                <p className="text-xs text-gray-500 mt-1">Guru Aktif</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '0.2s' }}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Rata-rata Hari Kerja</p>
                <p className="text-3xl font-bold text-green-600">{stats.averageWorkDays}</p>
                <p className="text-xs text-gray-500 mt-1">Hari per Guru</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <Calendar className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '0.3s' }}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Hari Tersibuk</p>
                <p className="text-3xl font-bold text-purple-600">
                  {Object.entries(stats.dayStats).reduce((max, [day, count]) => 
                    count > (stats.dayStats[max] || 0) ? day : max
                  , 'SENIN')}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {Math.max(...Object.values(stats.dayStats))} Guru
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <Clock className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Daily Statistics */}
      <Card className="glass animate-slide-in-up" style={{ animationDelay: '0.4s' }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Statistik Hari Kerja
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            {Object.entries(WorkDays).map(([key, label]) => (
              <div key={key} className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-gray-800 mb-1">
                  {stats.dayStats[key] || 0}
                </div>
                <div className="text-sm text-gray-600 mb-2">{label}</div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ 
                      width: `${stats.totalTeachers > 0 ? (stats.dayStats[key] / stats.totalTeachers) * 100 : 0}%` 
                    }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Schedule Table */}
      <Card className="glass animate-slide-in-up" style={{ animationDelay: '0.5s' }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Atur Jadwal Kerja Guru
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
                    <th className="text-left py-3 px-2 font-semibold">Nama Guru</th>
                    {Object.entries(WorkDays).map(([key, label]) => (
                      <th key={key} className="text-center py-3 px-2 font-semibold min-w-[60px]">
                        {label.substring(0, 3)}
                      </th>
                    ))}
                    <th className="text-center py-3 px-2 font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.map((teacher) => {
                    const currentSchedule = getTeacherSchedule(teacher);
                    const isEditing = editingTeacher === teacher.id;
                    
                    return (
                      <tr key={teacher.id} className="table-row border-b border-gray-100">
                        <td className="py-4 px-2">
                          <div className="flex items-center space-x-3">
                            <Avatar className="w-10 h-10">
                              <AvatarImage src={teacher.foto_url} alt={teacher.nama} />
                              <AvatarFallback className="bg-blue-100 text-blue-600 font-semibold">
                                {teacher.nama.split(' ').map(name => name[0]).join('').substring(0, 2)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-semibold text-gray-900">{teacher.nama}</p>
                              <p className="text-sm text-gray-600">{teacher.mata_pelajaran}</p>
                            </div>
                          </div>
                        </td>
                        
                        {Object.entries(WorkDays).map(([dayKey]) => {
                          const isScheduled = currentSchedule.includes(dayKey);
                          
                          return (
                            <td key={dayKey} className="py-4 px-2 text-center">
                              {isEditing ? (
                                <Button
                                  size="sm"
                                  variant={isScheduled ? "default" : "outline"}
                                  className={`w-8 h-8 p-0 btn-hover ${
                                    isScheduled 
                                      ? "bg-green-600 hover:bg-green-700 text-white" 
                                      : "hover:bg-gray-100"
                                  }`}
                                  onClick={() => toggleWorkDay(teacher.id, dayKey)}
                                >
                                  {isScheduled ? (
                                    <Check className="w-4 h-4" />
                                  ) : (
                                    <X className="w-4 h-4" />
                                  )}
                                </Button>
                              ) : (
                                <div className={`w-8 h-8 mx-auto rounded-lg flex items-center justify-center ${
                                  isScheduled 
                                    ? "bg-green-100 text-green-600" 
                                    : "bg-gray-100 text-gray-400"
                                }`}>
                                  {isScheduled ? (
                                    <Check className="w-4 h-4" />
                                  ) : (
                                    <X className="w-4 h-4" />
                                  )}
                                </div>
                              )}
                            </td>
                          );
                        })}
                        
                        <td className="py-4 px-2">
                          <div className="flex items-center justify-center gap-2">
                            {isEditing ? (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() => saveChanges(teacher.id)}
                                  className="btn-hover bg-green-600 hover:bg-green-700"
                                >
                                  <Save className="w-4 h-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={cancelEditing}
                                  className="btn-hover"
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => startEditing(teacher.id)}
                                className="btn-hover"
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              
              {teachers.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <Clock className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p className="text-lg font-medium">Belum ada data guru</p>
                  <p className="text-sm">Silakan tambah guru terlebih dahulu di menu Data Guru</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Legend */}
      <Card className="glass animate-slide-in-up" style={{ animationDelay: '0.6s' }}>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-6 justify-center">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-100 text-green-600 rounded flex items-center justify-center">
                <Check className="w-3 h-3" />
              </div>
              <span className="text-sm text-gray-600">Hari Kerja</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-gray-100 text-gray-400 rounded flex items-center justify-center">
                <X className="w-3 h-3" />
              </div>
              <span className="text-sm text-gray-600">Libur</span>
            </div>
            <div className="flex items-center gap-2">
              <Edit className="w-4 h-4 text-blue-600" />
              <span className="text-sm text-gray-600">Klik untuk edit jadwal</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default JadwalKerja;