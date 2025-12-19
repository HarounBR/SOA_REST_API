package com.university.grade.rest;

import com.university.grade.model.Grade;
import com.university.grade.service.GradeBusinessService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/v1/grades")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
@Slf4j
public class GradeRestController {

    private final GradeBusinessService gradeBusinessService;

    @GetMapping
    public ResponseEntity<List<Grade>> getAllGrades() {
        log.info("REST GET /api/grades");
        return ResponseEntity.ok(gradeBusinessService.getAllGrades());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Grade> getGrade(@PathVariable String id) {
        log.info("REST GET /api/grades/{}", id);
        return gradeBusinessService.getGradeById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/student/{studentId}")
    public ResponseEntity<Map<String, Object>> getStudentGrades(
            @PathVariable String studentId,
            @RequestParam(required = false) String semester,
            @RequestParam(required = false) String academicYear) {

        log.info("REST GET /api/grades/student/{}", studentId);

        List<Grade> grades = gradeBusinessService.getStudentGrades(studentId, semester, academicYear);
        double average = gradeBusinessService.calculateAverage(grades);

        Map<String, Object> response = new HashMap<>();
        response.put("grades", grades);
        response.put("average", average);
        response.put("totalGrades", grades.size());

        return ResponseEntity.ok(response);
    }

    @GetMapping("/bulletin/{studentId}")
    public ResponseEntity<com.university.grade.model.BulletinResponse> getStudentBulletin(
            @PathVariable String studentId) {
        log.info("REST GET /api/grades/bulletin/{}", studentId);
        return ResponseEntity.ok(gradeBusinessService.getStudentBulletin(studentId));
    }

    @GetMapping("/course/{courseId}")
    public ResponseEntity<Map<String, Object>> getCourseGrades(
            @PathVariable String courseId,
            @RequestParam(required = false) String academicYear) {

        log.info("REST GET /api/grades/course/{}", courseId);

        List<Grade> grades = gradeBusinessService.getCourseGrades(courseId, academicYear);
        double average = gradeBusinessService.calculateAverage(grades);
        long uniqueStudents = grades.stream()
                .map(Grade::getStudentId)
                .distinct()
                .count();

        Map<String, Object> response = new HashMap<>();
        response.put("grades", grades);
        response.put("average", average);
        response.put("totalStudents", uniqueStudents);

        return ResponseEntity.ok(response);
    }

    @PostMapping
    public ResponseEntity<?> addGrade(@RequestBody GradeRequest request) {
        log.info("REST POST /api/grades");

        try {
            Grade grade = gradeBusinessService.createGrade(
                    request.getStudentId(),
                    request.getCourseId(),
                    request.getValue(),
                    request.getSemester(),
                    request.getAcademicYear(),
                    request.getCreatedBy() != null ? request.getCreatedBy() : "system");

            return ResponseEntity.status(HttpStatus.CREATED).body(grade);

        } catch (IllegalArgumentException e) {
            Map<String, String> response = new HashMap<>();
            response.put("message", e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<Grade> updateGrade(@PathVariable String id, @RequestBody UpdateGradeRequest request) {
        log.info("REST PUT /api/grades/{}", id);

        try {
            Grade grade = gradeBusinessService.updateGrade(id, request.getValue());
            return ResponseEntity.ok(grade);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteGrade(@PathVariable String id) {
        log.info("REST DELETE /api/grades/{}", id);

        try {
            gradeBusinessService.deleteGrade(id);
            Map<String, String> response = new HashMap<>();
            response.put("message", "Grade deleted successfully");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/average/{studentId}")
    public ResponseEntity<Map<String, Object>> getStudentAverage(
            @PathVariable String studentId,
            @RequestParam(required = false) String semester,
            @RequestParam(required = false) String academicYear) {

        log.info("REST GET /api/grades/average/{}", studentId);

        List<Grade> grades = gradeBusinessService.getStudentGrades(studentId, semester, academicYear);
        double average = gradeBusinessService.calculateAverage(grades);

        Map<String, Object> response = new HashMap<>();
        response.put("studentId", studentId);
        response.put("average", average);
        response.put("gradeCount", grades.size());
        response.put("semester", semester);
        response.put("academicYear", academicYear);

        return ResponseEntity.ok(response);
    }

    // DTOs
    public static class GradeRequest {
        private String studentId;
        private String courseId;
        private Double value;
        private String semester;
        private String academicYear;
        private String createdBy;

        // Getters and Setters
        public String getStudentId() {
            return studentId;
        }

        public void setStudentId(String studentId) {
            this.studentId = studentId;
        }

        public String getCourseId() {
            return courseId;
        }

        public void setCourseId(String courseId) {
            this.courseId = courseId;
        }

        public Double getValue() {
            return value;
        }

        public void setValue(Double value) {
            this.value = value;
        }

        public String getSemester() {
            return semester;
        }

        public void setSemester(String semester) {
            this.semester = semester;
        }

        public String getAcademicYear() {
            return academicYear;
        }

        public void setAcademicYear(String academicYear) {
            this.academicYear = academicYear;
        }

        public String getCreatedBy() {
            return createdBy;
        }

        public void setCreatedBy(String createdBy) {
            this.createdBy = createdBy;
        }
    }

    public static class UpdateGradeRequest {
        private Double value;

        public Double getValue() {
            return value;
        }

        public void setValue(Double value) {
            this.value = value;
        }
    }
}
