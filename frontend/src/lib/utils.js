import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// Format date to Indonesian locale
export function formatDate(date, format = 'dd MMMM yyyy') {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long', 
    year: 'numeric'
  }).format(new Date(date));
}

// Format currency to Indonesian Rupiah
export function formatCurrency(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR'
  }).format(amount);
}

// Calculate working days in a month excluding weekends and holidays
export function calculateWorkingDays(year, month, holidays = []) {
  const daysInMonth = new Date(year, month, 0).getDate();
  let workingDays = 0;
  
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month - 1, day);
    const dayOfWeek = date.getDay();
    const dateString = date.toISOString().split('T')[0];
    
    // Skip weekends (Saturday = 6, Sunday = 0)
    if (dayOfWeek === 0 || dayOfWeek === 6) continue;
    
    // Skip holidays
    if (holidays.includes(dateString)) continue;
    
    workingDays++;
  }
  
  return workingDays;
}

// Generate attendance percentage color
export function getAttendanceColor(percentage) {
  if (percentage >= 95) return 'text-green-600';
  if (percentage >= 90) return 'text-blue-600';
  if (percentage >= 80) return 'text-yellow-600';
  return 'text-red-600';
}

// Get Indonesian month names
export const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

// Get Indonesian day names
export const DAY_NAMES = {
  SENIN: 'Senin',
  SELASA: 'Selasa',
  RABU: 'Rabu', 
  KAMIS: 'Kamis',
  JUMAT: 'Jumat',
  SABTU: 'Sabtu',
  MINGGU: 'Minggu'
};

// Attendance status constants
export const ATTENDANCE_STATUS = {
  HADIR: 'HADIR',
  SAKIT: 'S',
  IZIN: 'I', 
  ALPHA: 'A'
};

// Export utilities for PDF generation
export function prepareForPDF(data) {
  // Helper function to format data for PDF export
  return {
    ...data,
    timestamp: new Date().toISOString(),
    formatted_date: formatDate(new Date())
  };
}

// Debounce function for search inputs
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Generate random avatar colors
export function getAvatarColor(name) {
  const colors = [
    'bg-red-100 text-red-600',
    'bg-blue-100 text-blue-600',
    'bg-green-100 text-green-600',
    'bg-yellow-100 text-yellow-600',
    'bg-purple-100 text-purple-600',
    'bg-pink-100 text-pink-600',
    'bg-indigo-100 text-indigo-600',
    'bg-gray-100 text-gray-600'
  ];
  
  const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return colors[hash % colors.length];
}

// Validate email format
export function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Generate initials from name
export function getInitials(name) {
  return name
    .split(' ')
    .map(word => word[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();
}

// Format time to HH:MM
export function formatTime(time) {
  if (!time) return '';
  return time.substring(0, 5);
}

// Check if date is weekend
export function isWeekend(date) {
  const day = new Date(date).getDay();
  return day === 0 || day === 6; // Sunday = 0, Saturday = 6
}

// Export notification helper
export function showNotification(type, message) {
  // This will be used with sonner toast
  return {
    type,
    message,
    timestamp: Date.now()
  };
}
