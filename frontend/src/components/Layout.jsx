import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { 
  BarChart3, 
  Calendar, 
  Users, 
  Clock, 
  Settings, 
  Menu,
  X
} from "lucide-react";

const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const navigation = [
    {
      name: "Dashboard Analis",
      href: "/dashboard",
      icon: BarChart3,
      current: location.pathname === "/dashboard" || location.pathname === "/"
    },
    {
      name: "Rekap Absensi",
      href: "/rekap-absensi", 
      icon: Calendar,
      current: location.pathname === "/rekap-absensi"
    },
    {
      name: "Data Guru",
      href: "/data-guru",
      icon: Users,
      current: location.pathname === "/data-guru"
    },
    {
      name: "Jadwal Kerja",
      href: "/jadwal-kerja",
      icon: Clock,
      current: location.pathname === "/jadwal-kerja"
    },
    {
      name: "Pengaturan Kalender",
      href: "/pengaturan-kalender",
      icon: Settings,
      current: location.pathname === "/pengaturan-kalender"
    }
  ];

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-20 bg-black bg-opacity-50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-30 w-64 transform transition-transform duration-300 ease-in-out lg:static lg:translate-x-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="glass-dark h-full flex flex-col shadow-2xl">
          {/* Logo/Header */}
          <div className="flex items-center justify-between h-16 px-6 border-b border-white/10">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center animate-bounce-slow">
                <Calendar className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold text-white">Aplikasi Absensi</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden text-white hover:bg-white/10"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
            {navigation.map((item, index) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={cn(
                    "group flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 animate-slide-in-left",
                    item.current
                      ? "bg-white/20 text-white shadow-lg transform scale-105"
                      : "text-white/70 hover:text-white hover:bg-white/10 hover:transform hover:scale-105"
                  )}
                  style={{ animationDelay: `${index * 0.1}s` }}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon className={cn(
                    "mr-3 h-5 w-5 flex-shrink-0 transition-colors",
                    item.current ? "text-white" : "text-white/60 group-hover:text-white"
                  )} />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-white/10">
            <p className="text-xs text-white/60 text-center">
              Format Rekap Absen TPG
            </p>
            <p className="text-xs text-white/40 text-center mt-1">
              © 2025 Semua Hak Dilindungi
            </p>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="glass h-16 flex items-center justify-between px-6 shadow-sm border-b border-white/20">
          <div className="flex items-center">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden mr-2 btn-hover"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </Button>
            <h1 className="text-xl font-semibold text-gray-900">
              {navigation.find(item => item.current)?.name || "Dashboard"}
            </h1>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="text-sm text-gray-600">
              {new Date().toLocaleDateString('id-ID', { 
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto p-6">
          <div className="animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;