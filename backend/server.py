from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict
import uuid
from datetime import datetime, date, timezone
from enum import Enum

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Enums for attendance status
class AttendanceStatus(str, Enum):
    HADIR = "HADIR"  # Present
    SAKIT = "S"      # Sick
    IZIN = "I"       # Excused absence
    ALPHA = "A"      # Unexcused absence

class WorkDay(str, Enum):
    SENIN = "SENIN"
    SELASA = "SELASA"
    RABU = "RABU"
    KAMIS = "KAMIS"
    JUMAT = "JUMAT"
    SABTU = "SABTU"
    MINGGU = "MINGGU"

# Helper functions for MongoDB serialization
def prepare_for_mongo(data):
    """Convert date/time objects to ISO strings for MongoDB storage"""
    if isinstance(data, dict):
        for key, value in data.items():
            if isinstance(value, (date, datetime)):
                data[key] = value.isoformat()
            elif isinstance(value, dict):
                data[key] = prepare_for_mongo(value)
            elif isinstance(value, list):
                data[key] = [prepare_for_mongo(item) if isinstance(item, dict) else item for item in value]
    return data

def parse_from_mongo(item):
    """Parse date strings back from MongoDB"""
    if isinstance(item, dict):
        for key, value in item.items():
            if key.endswith('_date') or key == 'tanggal':
                if isinstance(value, str):
                    try:
                        item[key] = datetime.fromisoformat(value).date()
                    except:
                        pass
            elif isinstance(value, dict):
                item[key] = parse_from_mongo(value)
            elif isinstance(value, list):
                item[key] = [parse_from_mongo(i) if isinstance(i, dict) else i for i in value]
    return item

# Models
class TeacherBase(BaseModel):
    nama: str
    mata_pelajaran: str
    foto_url: Optional[str] = None
    work_days: List[WorkDay] = [WorkDay.SENIN, WorkDay.SELASA, WorkDay.RABU, WorkDay.KAMIS, WorkDay.JUMAT]
    jam_masuk: str = "07:00"
    jam_pulang: str = "15:00"

class Teacher(TeacherBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TeacherCreate(TeacherBase):
    pass

class TeacherUpdate(BaseModel):
    nama: Optional[str] = None
    mata_pelajaran: Optional[str] = None
    foto_url: Optional[str] = None
    work_days: Optional[List[WorkDay]] = None
    jam_masuk: Optional[str] = None
    jam_pulang: Optional[str] = None

class AttendanceRecord(BaseModel):
    teacher_id: str
    tanggal: date
    status: AttendanceStatus
    jam_masuk_aktual: Optional[str] = None
    jam_pulang_aktual: Optional[str] = None
    keterangan: Optional[str] = None

class AttendanceCreate(BaseModel):
    teacher_id: str
    tanggal: str  # Accept as string, will be converted
    status: AttendanceStatus
    jam_masuk_aktual: Optional[str] = None
    jam_pulang_aktual: Optional[str] = None
    keterangan: Optional[str] = None

class AttendanceBulkCreate(BaseModel):
    teacher_ids: List[str]
    tanggal_mulai: str
    tanggal_selesai: str
    status: AttendanceStatus
    keterangan: Optional[str] = None

class MonthlyAttendanceSummary(BaseModel):
    teacher_id: str
    nama: str
    mata_pelajaran: str
    foto_url: Optional[str]
    total_hari_kerja: int
    total_hadir: int
    total_sakit: int
    total_izin: int
    total_alpha: int
    persentase_kehadiran: float
    attendance_data: Dict[str, Dict]  # Date as key, attendance details as value

class HolidaySettings(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tanggal: date
    nama: str
    jenis: str  # "libur_nasional", "cuti_bersama", "libur_akhir_pekan"
    keterangan: Optional[str] = None

class SchoolSettings(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nama_sekolah: str
    alamat_sekolah: str
    nama_kota: str
    tahun_pelajaran: str
    nama_kepala_sekolah: str
    nip_kepala_sekolah: Optional[str] = None

# Teacher endpoints
@api_router.post("/teachers", response_model=Teacher)
async def create_teacher(teacher_data: TeacherCreate):
    teacher_dict = teacher_data.dict()
    teacher = Teacher(**teacher_dict)
    teacher_mongo = prepare_for_mongo(teacher.dict())
    result = await db.teachers.insert_one(teacher_mongo)
    return teacher

@api_router.get("/teachers", response_model=List[Teacher])
async def get_teachers():
    teachers = await db.teachers.find().to_list(length=None)
    return [Teacher(**parse_from_mongo(teacher)) for teacher in teachers]

@api_router.get("/teachers/{teacher_id}", response_model=Teacher)
async def get_teacher(teacher_id: str):
    teacher = await db.teachers.find_one({"id": teacher_id})
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return Teacher(**parse_from_mongo(teacher))

@api_router.put("/teachers/{teacher_id}", response_model=Teacher)
async def update_teacher(teacher_id: str, teacher_update: TeacherUpdate):
    update_data = {k: v for k, v in teacher_update.dict().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No data to update")
    
    update_data = prepare_for_mongo(update_data)
    result = await db.teachers.update_one({"id": teacher_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Teacher not found")
    
    updated_teacher = await db.teachers.find_one({"id": teacher_id})
    return Teacher(**parse_from_mongo(updated_teacher))

@api_router.delete("/teachers/{teacher_id}")
async def delete_teacher(teacher_id: str):
    result = await db.teachers.delete_one({"id": teacher_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return {"message": "Teacher deleted successfully"}

# Attendance endpoints
@api_router.post("/attendance")
async def create_attendance(attendance_data: AttendanceCreate):
    # Convert string date to date object
    try:
        tanggal_obj = datetime.fromisoformat(attendance_data.tanggal).date()
    except:
        raise HTTPException(status_code=400, detail="Invalid date format")
    
    # Check if teacher exists
    teacher = await db.teachers.find_one({"id": attendance_data.teacher_id})
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    
    # Create attendance record
    attendance = AttendanceRecord(
        teacher_id=attendance_data.teacher_id,
        tanggal=tanggal_obj,
        status=attendance_data.status,
        jam_masuk_aktual=attendance_data.jam_masuk_aktual,
        jam_pulang_aktual=attendance_data.jam_pulang_aktual,
        keterangan=attendance_data.keterangan
    )
    
    attendance_mongo = prepare_for_mongo(attendance.dict())
    
    # Upsert: update if exists, insert if not
    result = await db.attendance.update_one(
        {"teacher_id": attendance_data.teacher_id, "tanggal": tanggal_obj.isoformat()},
        {"$set": attendance_mongo},
        upsert=True
    )
    
    return {"message": "Attendance recorded successfully"}

@api_router.post("/attendance/bulk")
async def create_bulk_attendance(bulk_data: AttendanceBulkCreate):
    # Parse dates
    try:
        start_date = datetime.fromisoformat(bulk_data.tanggal_mulai).date()
        end_date = datetime.fromisoformat(bulk_data.tanggal_selesai).date()
    except:
        raise HTTPException(status_code=400, detail="Invalid date format")
    
    # Validate teachers
    teachers = await db.teachers.find({"id": {"$in": bulk_data.teacher_ids}}).to_list(length=None)
    if len(teachers) != len(bulk_data.teacher_ids):
        raise HTTPException(status_code=400, detail="One or more teachers not found")
    
    # Create attendance records for date range
    current_date = start_date
    records_created = 0
    
    while current_date <= end_date:
        for teacher_id in bulk_data.teacher_ids:
            attendance = AttendanceRecord(
                teacher_id=teacher_id,
                tanggal=current_date,
                status=bulk_data.status,
                keterangan=bulk_data.keterangan
            )
            
            attendance_mongo = prepare_for_mongo(attendance.dict())
            
            await db.attendance.update_one(
                {"teacher_id": teacher_id, "tanggal": current_date.isoformat()},
                {"$set": attendance_mongo},
                upsert=True
            )
            records_created += 1
        
        current_date = datetime(current_date.year, current_date.month, current_date.day + 1).date()
    
    return {"message": f"Bulk attendance created successfully. {records_created} records processed."}

@api_router.get("/attendance/monthly/{year}/{month}", response_model=List[MonthlyAttendanceSummary])
async def get_monthly_attendance(year: int, month: int):
    # Get all teachers
    teachers = await db.teachers.find().to_list(length=None)
    
    # Calculate working days in month (excluding weekends for now)
    from calendar import monthrange
    import calendar
    
    first_day = date(year, month, 1)
    last_day = date(year, month, monthrange(year, month)[1])
    
    # Get attendance records for the month
    start_date_str = first_day.isoformat()
    end_date_str = last_day.isoformat()
    
    attendance_records = await db.attendance.find({
        "tanggal": {"$gte": start_date_str, "$lte": end_date_str}
    }).to_list(length=None)
    
    # Get holidays for the month
    holidays = await db.holidays.find({
        "tanggal": {"$gte": start_date_str, "$lte": end_date_str}
    }).to_list(length=None)
    
    holiday_dates = {holiday["tanggal"] for holiday in holidays}
    
    monthly_summaries = []
    
    for teacher in teachers:
        teacher_data = parse_from_mongo(teacher)
        teacher_id = teacher_data["id"]
        
        # Filter attendance for this teacher
        teacher_attendance = [record for record in attendance_records if record["teacher_id"] == teacher_id]
        
        # Calculate working days for this teacher
        working_days = []
        current_date = first_day
        
        while current_date <= last_day:
            # Check if it's a working day for this teacher
            weekday = calendar.day_name[current_date.weekday()].upper()
            
            # Convert English day names to Indonesian
            day_mapping = {
                "MONDAY": "SENIN",
                "TUESDAY": "SELASA", 
                "WEDNESDAY": "RABU",
                "THURSDAY": "KAMIS",
                "FRIDAY": "JUMAT",
                "SATURDAY": "SABTU",
                "SUNDAY": "MINGGU"
            }
            
            indo_day = day_mapping.get(weekday)
            
            # Check if this day is in teacher's work days and not a holiday
            if (indo_day in teacher_data.get("work_days", []) and 
                current_date.isoformat() not in holiday_dates):
                working_days.append(current_date)
            
            current_date = datetime(current_date.year, current_date.month, current_date.day + 1).date()
        
        # Count attendance by status
        total_hadir = 0
        total_sakit = 0
        total_izin = 0
        total_alpha = 0
        
        # Create attendance data dictionary
        attendance_data = {}
        
        for work_day in working_days:
            date_str = work_day.isoformat()
            # Find attendance record for this date
            day_record = next((record for record in teacher_attendance if record["tanggal"] == date_str), None)
            
            if day_record:
                status = day_record["status"]
                attendance_data[date_str] = {
                    "status": status,
                    "jam_masuk_aktual": day_record.get("jam_masuk_aktual"),
                    "jam_pulang_aktual": day_record.get("jam_pulang_aktual"),
                    "keterangan": day_record.get("keterangan"),
                    "jam_masuk_jadwal": teacher_data.get("jam_masuk", "07:00"),
                    "jam_pulang_jadwal": teacher_data.get("jam_pulang", "15:00")
                }
                
                if status == AttendanceStatus.HADIR:
                    total_hadir += 1
                elif status == AttendanceStatus.SAKIT:
                    total_sakit += 1
                elif status == AttendanceStatus.IZIN:
                    total_izin += 1
                elif status == AttendanceStatus.ALPHA:
                    total_alpha += 1
            else:
                # Assume present if no record (default behavior)
                attendance_data[date_str] = {
                    "status": AttendanceStatus.HADIR,
                    "jam_masuk_aktual": teacher_data.get("jam_masuk", "07:00"),
                    "jam_pulang_aktual": teacher_data.get("jam_pulang", "15:00"),
                    "keterangan": None,
                    "jam_masuk_jadwal": teacher_data.get("jam_masuk", "07:00"),
                    "jam_pulang_jadwal": teacher_data.get("jam_pulang", "15:00")
                }
                total_hadir += 1
        
        # Calculate attendance percentage
        total_hari_kerja = len(working_days)
        persentase_kehadiran = (total_hadir / total_hari_kerja * 100) if total_hari_kerja > 0 else 0
        
        summary = MonthlyAttendanceSummary(
            teacher_id=teacher_id,
            nama=teacher_data["nama"],
            mata_pelajaran=teacher_data["mata_pelajaran"],
            foto_url=teacher_data.get("foto_url"),
            total_hari_kerja=total_hari_kerja,
            total_hadir=total_hadir,
            total_sakit=total_sakit,
            total_izin=total_izin,
            total_alpha=total_alpha,
            persentase_kehadiran=round(persentase_kehadiran, 1),
            attendance_data=attendance_data
        )
        
        monthly_summaries.append(summary)
    
    return monthly_summaries

# Holiday management endpoints
@api_router.post("/holidays")
async def create_holiday(holiday_data: dict):
    # Convert date string to date object
    try:
        holiday_data["tanggal"] = datetime.fromisoformat(holiday_data["tanggal"]).date()
    except:
        raise HTTPException(status_code=400, detail="Invalid date format")
    
    holiday = HolidaySettings(**holiday_data)
    holiday_mongo = prepare_for_mongo(holiday.dict())
    result = await db.holidays.insert_one(holiday_mongo)
    return {"message": "Holiday created successfully"}

@api_router.get("/holidays")
async def get_holidays():
    holidays = await db.holidays.find().to_list(length=None)
    return [parse_from_mongo(holiday) for holiday in holidays]

# School settings endpoints
@api_router.post("/school-settings")
async def create_school_settings(settings_data: dict):
    settings = SchoolSettings(**settings_data)
    settings_mongo = prepare_for_mongo(settings.dict())
    result = await db.school_settings.update_one(
        {},
        {"$set": settings_mongo},
        upsert=True
    )
    return {"message": "School settings saved successfully"}

@api_router.get("/school-settings")
async def get_school_settings():
    settings = await db.school_settings.find_one()
    if not settings:
        # Return default settings
        return {
            "nama_sekolah": "SMK Negeri 1",
            "alamat_sekolah": "Jl. Pendidikan No. 1",
            "nama_kota": "Jakarta",
            "tahun_pelajaran": "2024/2025",
            "nama_kepala_sekolah": "Drs. H. Ahmad Sudrajat, M.Pd",
            "nip_kepala_sekolah": "196501011990031008"
        }
    return parse_from_mongo(settings)

# Health check endpoint
@api_router.get("/")
async def root():
    return {"message": "Aplikasi Absensi TPG API"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
