import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { 
  BarChart3, 
  Users, 
  Calendar, 
  TrendingUp, 
  CheckCircle, 
  AlertCircle, 
  Clock, 
  XCircle
} from "lucide-react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import axios from "axios";

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend
);

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('Oktober 2025');
  const [attendanceData, setAttendanceData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [teachers, setTeachers] = useState([]);

  // Fetch data
  const fetchData = async () => {
    try {
      setLoading(true);
      const [attendanceRes, teachersRes] = await Promise.all([
        axios.get(`${API}/attendance/monthly/2025/10`), // Default to October 2025
        axios.get(`${API}/teachers`)
      ]);
      
      setAttendanceData(attendanceRes.data);
      setTeachers(teachersRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Calculate overall statistics
  const calculateStats = () => {
    if (attendanceData.length === 0) {
      return {
        totalTeachers: teachers.length,
        totalWorkingDays: 0,
        totalPresent: 0,
        totalSick: 0,
        totalPermission: 0,
        totalAbsent: 0,
        attendancePercentage: 0
      };
    }

    const totals = attendanceData.reduce((acc, teacher) => {
      acc.totalWorkingDays += teacher.total_hari_kerja;
      acc.totalPresent += teacher.total_hadir;
      acc.totalSick += teacher.total_sakit;
      acc.totalPermission += teacher.total_izin;
      acc.totalAbsent += teacher.total_alpha;
      return acc;
    }, { totalWorkingDays: 0, totalPresent: 0, totalSick: 0, totalPermission: 0, totalAbsent: 0 });

    const attendancePercentage = totals.totalWorkingDays > 0 
      ? (totals.totalPresent / totals.totalWorkingDays * 100)
      : 0;

    return {
      totalTeachers: attendanceData.length,
      ...totals,
      attendancePercentage: Math.round(attendancePercentage * 10) / 10
    };
  };

  const stats = calculateStats();

  // Prepare chart data
  const prepareBarChartData = () => {
    const topTeachers = attendanceData
      .sort((a, b) => b.persentase_kehadiran - a.persentase_kehadiran)
      .slice(0, 10);

    return {
      labels: topTeachers.map(teacher => teacher.nama.split(' ').slice(0, 2).join(' ')),
      datasets: [
        {
          label: 'Persentase Kehadiran (%)',
          data: topTeachers.map(teacher => teacher.persentase_kehadiran),
          backgroundColor: 'rgba(34, 197, 94, 0.8)',
          borderColor: 'rgba(34, 197, 94, 1)',
          borderWidth: 2,
          borderRadius: 8,
          borderSkipped: false
        }
      ]
    };
  };

  const prepareDoughnutData = () => {
    return {
      labels: ['Hadir', 'Sakit', 'Izin', 'Alpha'],
      datasets: [
        {
          data: [stats.totalPresent, stats.totalSick, stats.totalPermission, stats.totalAbsent],
          backgroundColor: [
            'rgba(34, 197, 94, 0.8)',
            'rgba(59, 130, 246, 0.8)',
            'rgba(245, 158, 11, 0.8)',
            'rgba(239, 68, 68, 0.8)'
          ],
          borderColor: [
            'rgba(34, 197, 94, 1)',
            'rgba(59, 130, 246, 1)',
            'rgba(245, 158, 11, 1)',
            'rgba(239, 68, 68, 1)'
          ],
          borderWidth: 2
        }
      ]
    };
  };

  const prepareLineChartData = () => {
    // Mock trend data - in real app, this would come from monthly comparisons
    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const trendData = [92, 94, 96, stats.attendancePercentage, 95, 97];
    
    return {
      labels: months,
      datasets: [
        {
          label: 'Persentase Kehadiran (%)',
          data: trendData,
          borderColor: 'rgba(59, 130, 246, 1)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: 'rgba(59, 130, 246, 1)',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 6
        }
      ]
    };
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          usePointStyle: true,
          padding: 20,
          font: {
            size: 12,
            weight: 500
          }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(0, 0, 0, 0.05)'
        },
        ticks: {
          font: {
            size: 11
          }
        }
      },
      x: {
        grid: {
          display: false
        },
        ticks: {
          font: {
            size: 11
          }
        }
      }
    }
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          usePointStyle: true,
          padding: 15,
          font: {
            size: 12,
            weight: 500
          }
        }
      }
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Dashboard Analis</h2>
          <p className="text-gray-600 mt-1">Ringkasan dan Analisis Kehadiran Guru</p>
        </div>
        
        <div className="flex items-center gap-3">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Oktober 2025">Oktober 2025</SelectItem>
              <SelectItem value="September 2025">September 2025</SelectItem>
              <SelectItem value="Agustus 2025">Agustus 2025</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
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
                <p className="text-sm font-medium text-gray-600">Kehadiran</p>
                <p className="text-3xl font-bold text-green-600">{stats.attendancePercentage}%</p>
                <p className="text-xs text-green-500 mt-1 flex items-center">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  +2.1% dari bulan lalu
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '0.3s' }}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Hari Kerja</p>
                <p className="text-3xl font-bold text-purple-600">{Math.round(stats.totalWorkingDays / stats.totalTeachers) || 0}</p>
                <p className="text-xs text-gray-500 mt-1">Hari per Guru</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <Calendar className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '0.4s' }}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Absensi</p>
                <p className="text-3xl font-bold text-orange-600">{stats.totalSick + stats.totalPermission + stats.totalAbsent}</p>
                <p className="text-xs text-gray-500 mt-1">Sakit + Izin + Alpha</p>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Performance Bar Chart */}
        <Card className="lg:col-span-2 glass card-hover animate-slide-in-up" style={{ animationDelay: '0.5s' }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Performa Kehadiran per Guru ({selectedPeriod})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center items-center h-64">
                <div className="loading-spinner w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
              </div>
            ) : (
              <div className="h-64">
                <Bar data={prepareBarChartData()} options={chartOptions} />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Distribution Doughnut Chart */}
        <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '0.6s' }}>
          <CardHeader>
            <CardTitle>Distribusi Absensi ({selectedPeriod})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center items-center h-64">
                <div className="loading-spinner w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
              </div>
            ) : (
              <div className="h-64">
                <Doughnut data={prepareDoughnutData()} options={doughnutOptions} />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Trend Line Chart */}
      <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '0.7s' }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Tren Kehadiran (6 Bulan Terakhir)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="loading-spinner w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
            </div>
          ) : (
            <div className="h-64">
              <Line data={prepareLineChartData()} options={chartOptions} />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top Performers & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Performers */}
        <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '0.8s' }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              Guru Terpilih ({selectedPeriod})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {attendanceData
                .sort((a, b) => b.persentase_kehadiran - a.persentase_kehadiran)
                .slice(0, 5)
                .map((teacher, index) => (
                  <div key={teacher.teacher_id} className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center text-green-600 font-semibold text-sm">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{teacher.nama}</p>
                        <p className="text-sm text-gray-600">{teacher.mata_pelajaran}</p>
                      </div>
                    </div>
                    <Badge className="bg-green-100 text-green-800 border-green-200">
                      {teacher.persentase_kehadiran}%
                    </Badge>
                  </div>
                ))
              }
            </div>
          </CardContent>
        </Card>

        {/* Attention Required */}
        <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '0.9s' }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-600" />
              Perlu Perhatian
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {attendanceData
                .filter(teacher => teacher.persentase_kehadiran < 90)
                .sort((a, b) => a.persentase_kehadiran - b.persentase_kehadiran)
                .slice(0, 5)
                .map((teacher) => (
                  <div key={teacher.teacher_id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                        <AlertCircle className="w-4 h-4 text-red-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{teacher.nama}</p>
                        <p className="text-sm text-gray-600">
                          {teacher.total_sakit > 0 && `${teacher.total_sakit} Sakit `}
                          {teacher.total_izin > 0 && `${teacher.total_izin} Izin `}
                          {teacher.total_alpha > 0 && `${teacher.total_alpha} Alpha`}
                        </p>
                      </div>
                    </div>
                    <Badge className="bg-red-100 text-red-800 border-red-200">
                      {teacher.persentase_kehadiran}%
                    </Badge>
                  </div>
                ))
              }
              
              {attendanceData.filter(teacher => teacher.persentase_kehadiran < 90).length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <CheckCircle className="w-12 h-12 mx-auto mb-3 text-green-500" />
                  <p>Semua guru memiliki kehadiran yang baik!</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Summary Details */}
      <Card className="glass card-hover animate-slide-in-up" style={{ animationDelay: '1.0s' }}>
        <CardHeader>
          <CardTitle>Rincian Guru Terpilih ({selectedPeriod})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4 text-gray-600">
            <p className="mb-2">
              Pilih satu guru untuk melihat rincian perbandingan dengan data lain, untuk lebih memahami perkembangan.
            </p>
            <p className="text-sm text-gray-500">
              Fitur ini akan menampilkan analisis mendalam tentang pola kehadiran dan tren guru yang dipilih.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;