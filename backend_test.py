import requests
import sys
import json
from datetime import datetime, date
from typing import Dict, List

class AbsensiTPGAPITester:
    def __init__(self, base_url="https://absen-tpg.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        self.created_teacher_ids = []

    def log_test(self, name: str, success: bool, details: str = "", response_data: Dict = None):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
        
        result = {
            "test_name": name,
            "success": success,
            "details": details,
            "response_data": response_data
        }
        self.test_results.append(result)
        
        status = "✅ PASSED" if success else "❌ FAILED"
        print(f"{status} - {name}")
        if details:
            print(f"   Details: {details}")
        if not success and response_data:
            print(f"   Response: {response_data}")
        print()

    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, data: Dict = None, headers: Dict = None) -> tuple:
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        if headers is None:
            headers = {'Content-Type': 'application/json'}

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)
            else:
                raise ValueError(f"Unsupported method: {method}")

            success = response.status_code == expected_status
            response_data = {}
            
            try:
                response_data = response.json()
            except:
                response_data = {"raw_response": response.text}

            details = f"Status: {response.status_code} (expected {expected_status})"
            self.log_test(name, success, details, response_data if not success else None)
            
            return success, response_data

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test API health check"""
        print("🔍 Testing API Health Check...")
        success, data = self.run_test(
            "API Health Check",
            "GET",
            "",
            200
        )
        return success

    def test_teacher_crud(self):
        """Test Teacher CRUD operations"""
        print("🔍 Testing Teacher CRUD Operations...")
        
        # Test Create Teacher
        teacher_data = {
            "nama": "Test Guru API",
            "mata_pelajaran": "Matematika",
            "foto_url": "https://example.com/photo.jpg",
            "work_days": ["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT"],
            "jam_masuk": "07:00",
            "jam_pulang": "15:00"
        }
        
        success, response = self.run_test(
            "Create Teacher",
            "POST",
            "teachers",
            200,
            teacher_data
        )
        
        if success and 'id' in response:
            teacher_id = response['id']
            self.created_teacher_ids.append(teacher_id)
            
            # Test Get Single Teacher
            self.run_test(
                "Get Single Teacher",
                "GET",
                f"teachers/{teacher_id}",
                200
            )
            
            # Test Update Teacher
            update_data = {
                "nama": "Test Guru API Updated",
                "mata_pelajaran": "Fisika"
            }
            self.run_test(
                "Update Teacher",
                "PUT",
                f"teachers/{teacher_id}",
                200,
                update_data
            )
        
        # Test Get All Teachers
        self.run_test(
            "Get All Teachers",
            "GET",
            "teachers",
            200
        )

    def test_attendance_operations(self):
        """Test Attendance operations"""
        print("🔍 Testing Attendance Operations...")
        
        if not self.created_teacher_ids:
            print("⚠️  No teachers available for attendance testing")
            return
        
        teacher_id = self.created_teacher_ids[0]
        today = date.today().isoformat()
        
        # Test Individual Attendance Creation
        attendance_data = {
            "teacher_id": teacher_id,
            "tanggal": today,
            "status": "HADIR",
            "jam_masuk_aktual": "07:15",
            "jam_pulang_aktual": "15:30",
            "keterangan": "Test attendance"
        }
        
        self.run_test(
            "Create Individual Attendance",
            "POST",
            "attendance",
            200,
            attendance_data
        )
        
        # Test Bulk Attendance Creation
        bulk_data = {
            "teacher_ids": [teacher_id],
            "tanggal_mulai": today,
            "tanggal_selesai": today,
            "status": "HADIR",
            "keterangan": "Bulk test"
        }
        
        self.run_test(
            "Create Bulk Attendance",
            "POST",
            "attendance/bulk",
            200,
            bulk_data
        )
        
        # Test Monthly Attendance Summary
        current_year = datetime.now().year
        current_month = datetime.now().month
        
        self.run_test(
            "Get Monthly Attendance Summary",
            "GET",
            f"attendance/monthly/{current_year}/{current_month}",
            200
        )

    def test_holiday_management(self):
        """Test Holiday management"""
        print("🔍 Testing Holiday Management...")
        
        # Test Create Holiday
        holiday_data = {
            "tanggal": "2025-12-25",
            "nama": "Hari Natal",
            "jenis": "libur_nasional",
            "keterangan": "Test holiday"
        }
        
        self.run_test(
            "Create Holiday",
            "POST",
            "holidays",
            200,
            holiday_data
        )
        
        # Test Get Holidays
        self.run_test(
            "Get All Holidays",
            "GET",
            "holidays",
            200
        )

    def test_school_settings(self):
        """Test School settings"""
        print("🔍 Testing School Settings...")
        
        # Test Create/Update School Settings
        settings_data = {
            "nama_sekolah": "SMK Test API",
            "alamat_sekolah": "Jl. Test API No. 123",
            "nama_kota": "Jakarta",
            "tahun_pelajaran": "2024/2025",
            "nama_kepala_sekolah": "Drs. Test API, M.Pd",
            "nip_kepala_sekolah": "123456789012345678"
        }
        
        self.run_test(
            "Create/Update School Settings",
            "POST",
            "school-settings",
            200,
            settings_data
        )
        
        # Test Get School Settings
        self.run_test(
            "Get School Settings",
            "GET",
            "school-settings",
            200
        )

    def test_error_handling(self):
        """Test error handling scenarios"""
        print("🔍 Testing Error Handling...")
        
        # Test Get Non-existent Teacher
        self.run_test(
            "Get Non-existent Teacher",
            "GET",
            "teachers/non-existent-id",
            404
        )
        
        # Test Create Attendance with Invalid Teacher ID
        invalid_attendance = {
            "teacher_id": "invalid-id",
            "tanggal": date.today().isoformat(),
            "status": "HADIR"
        }
        
        self.run_test(
            "Create Attendance with Invalid Teacher",
            "POST",
            "attendance",
            404,
            invalid_attendance
        )
        
        # Test Create Teacher with Missing Required Fields
        invalid_teacher = {
            "mata_pelajaran": "Test Subject"
            # Missing required 'nama' field
        }
        
        self.run_test(
            "Create Teacher with Missing Fields",
            "POST",
            "teachers",
            422,
            invalid_teacher
        )

    def cleanup_test_data(self):
        """Clean up test data"""
        print("🧹 Cleaning up test data...")
        
        for teacher_id in self.created_teacher_ids:
            success, _ = self.run_test(
                f"Delete Test Teacher {teacher_id}",
                "DELETE",
                f"teachers/{teacher_id}",
                200
            )

    def run_all_tests(self):
        """Run all tests"""
        print("🚀 Starting Absensi TPG API Tests...")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        try:
            # Core functionality tests
            if not self.test_health_check():
                print("❌ API Health Check failed. Stopping tests.")
                return False
            
            self.test_teacher_crud()
            self.test_attendance_operations()
            self.test_holiday_management()
            self.test_school_settings()
            self.test_error_handling()
            
            # Cleanup
            self.cleanup_test_data()
            
        except Exception as e:
            print(f"❌ Test suite failed with exception: {str(e)}")
            return False
        
        # Print summary
        print("=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed / self.tests_run * 100):.1f}%")
        
        # Print failed tests
        failed_tests = [test for test in self.test_results if not test['success']]
        if failed_tests:
            print("\n❌ FAILED TESTS:")
            for test in failed_tests:
                print(f"  - {test['test_name']}: {test['details']}")
        
        return self.tests_passed == self.tests_run

def main():
    """Main test runner"""
    tester = AbsensiTPGAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/test_reports/backend_api_results.json', 'w') as f:
        json.dump({
            'timestamp': datetime.now().isoformat(),
            'total_tests': tester.tests_run,
            'passed_tests': tester.tests_passed,
            'success_rate': (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0,
            'test_results': tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())