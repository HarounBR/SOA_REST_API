package com.university.grade.service;

import com.university.grade.model.Grade;
import com.university.grade.repository.GradeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@Service
@RequiredArgsConstructor
@Slf4j
public class GradeBusinessService {

    private final GradeRepository gradeRepository;
    private final org.springframework.web.client.RestTemplate restTemplate;

    public Grade createGrade(String studentId, String courseId, Double value,
            String semester, String academicYear, String createdBy) {
        log.info("Creating grade for student: {}, course: {}", studentId, courseId);

        // Extract headers
        HttpHeaders headers = new HttpHeaders();
        try {
            HttpServletRequest request = ((ServletRequestAttributes) RequestContextHolder.currentRequestAttributes())
                    .getRequest();
            String token = request.getHeader("Authorization");
            if (token != null) {
                headers.set("Authorization", token);
            }
        } catch (Exception e) {
            log.warn("Could not extract auth token", e);
        }
        HttpEntity<String> entity = new HttpEntity<>(headers);

        // Verify Student exists
        try {
            restTemplate.exchange("http://student-service:3002/v1/students/oneStudent/" + studentId, HttpMethod.GET,
                    entity, Object.class);
        } catch (Exception e) {
            log.error("Error verifying student: ", e);
            throw new IllegalArgumentException("Student not found with ID: " + studentId);
        }

        // Verify Course exists
        try {
            restTemplate.exchange("http://course-service:8082/api/courses/verify/" + courseId, HttpMethod.GET,
                    entity, Void.class);
        } catch (Exception e) {
            log.error("Error verifying course: ", e);
            throw new IllegalArgumentException("Course not found with ID: " + courseId);
        }
        if (value < 0 || value > 20) {
            throw new IllegalArgumentException("Grade value must be between 0 and 20");
        }

        Grade grade = new Grade(studentId, courseId, value, semester, academicYear, createdBy);
        return gradeRepository.save(grade);
    }

    public Optional<Grade> getGradeById(String id) {
        return gradeRepository.findById(id);
    }

    public List<Grade> getAllGrades() {
        return gradeRepository.findAll();
    }

    public List<Grade> getStudentGrades(String studentId, String semester, String academicYear) {
        if (semester != null && !semester.isEmpty() && academicYear != null && !academicYear.isEmpty()) {
            return gradeRepository.findByStudentIdAndSemesterAndAcademicYear(studentId, semester, academicYear);
        } else if (semester != null && !semester.isEmpty()) {
            return gradeRepository.findByStudentIdAndSemester(studentId, semester);
        } else if (academicYear != null && !academicYear.isEmpty()) {
            return gradeRepository.findByStudentIdAndAcademicYear(studentId, academicYear);
        } else {
            return gradeRepository.findByStudentId(studentId);
        }
    }

    public List<Grade> getCourseGrades(String courseId, String academicYear) {
        if (academicYear != null && !academicYear.isEmpty()) {
            return gradeRepository.findByCourseIdAndAcademicYear(courseId, academicYear);
        } else {
            return gradeRepository.findByCourseId(courseId);
        }
    }

    public Grade updateGrade(String id, Double newValue) {
        log.info("Updating grade: {} with new value: {}", id, newValue);

        if (newValue < 0 || newValue > 20) {
            throw new IllegalArgumentException("Grade value must be between 0 and 20");
        }

        Grade grade = gradeRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Grade not found with id: " + id));

        grade.setValue(newValue);
        grade.setUpdatedAt(LocalDateTime.now());
        grade.setDate(LocalDateTime.now().toString());

        return gradeRepository.save(grade);
    }

    public void deleteGrade(String id) {
        log.info("Deleting grade: {}", id);
        gradeRepository.deleteById(id);
    }

    public com.university.grade.model.BulletinResponse getStudentBulletin(String studentId) {
        List<Grade> grades = gradeRepository.findByStudentId(studentId);

        List<com.university.grade.model.BulletinGrade> bulletinGrades = grades.stream().map(grade -> {
            String courseName = "Unknown Course";
            int credits = 0;

            try {
                HttpHeaders headers = new HttpHeaders();
                HttpServletRequest request = ((ServletRequestAttributes) RequestContextHolder
                        .currentRequestAttributes())
                        .getRequest();
                String token = request.getHeader("Authorization");
                if (token != null) {
                    headers.set("Authorization", token);
                }
                HttpEntity<String> entity = new HttpEntity<>(headers);

                org.springframework.http.ResponseEntity<com.university.grade.model.CourseDTO> response = restTemplate
                        .exchange(
                                "http://course-service:8082/api/courses/" + grade.getCourseId(),
                                HttpMethod.GET,
                                entity,
                                com.university.grade.model.CourseDTO.class);

                if (response.getBody() != null) {
                    courseName = response.getBody().getTitle();
                    credits = response.getBody().getCredits();
                }
            } catch (Exception e) {
                log.warn("Failed to fetch course details for courseId: {}", grade.getCourseId());
            }

            return new com.university.grade.model.BulletinGrade(
                    grade.getId(),
                    grade.getStudentId(),
                    grade.getCourseId(),
                    courseName,
                    credits,
                    grade.getValue(),
                    grade.getSemester(),
                    grade.getAcademicYear());
        }).collect(java.util.stream.Collectors.toList());

        double average = calculateWeightedAverage(bulletinGrades);

        // Fetch Student Name
        String studentName = "Unknown Student";
        try {
            HttpHeaders headers = new HttpHeaders();
            HttpServletRequest request = ((ServletRequestAttributes) RequestContextHolder.currentRequestAttributes())
                    .getRequest();
            String token = request.getHeader("Authorization");
            if (token != null) {
                headers.set("Authorization", token);
            }
            HttpEntity<String> entity = new HttpEntity<>(headers);

            org.springframework.http.ResponseEntity<com.university.grade.model.StudentDTO> response = restTemplate
                    .exchange(
                            "http://student-service:3002/v1/students/oneStudent/" + studentId,
                            HttpMethod.GET,
                            entity,
                            com.university.grade.model.StudentDTO.class);

            if (response.getBody() != null) {
                studentName = response.getBody().getPrenom() + " " + response.getBody().getNom();
            }
        } catch (Exception e) {
            log.warn("Failed to fetch student details for studentId: {}", studentId);
        }

        return new com.university.grade.model.BulletinResponse(studentId, studentName, bulletinGrades, average);
    }

    private double calculateWeightedAverage(List<com.university.grade.model.BulletinGrade> grades) {
        double totalScore = 0.0;
        int totalCredits = 0;

        for (com.university.grade.model.BulletinGrade grade : grades) {
            totalScore += grade.getValue() * grade.getCourseCredits();
            totalCredits += grade.getCourseCredits();
        }

        return totalCredits == 0 ? 0.0 : totalScore / totalCredits;
    }

    public double calculateAverage(List<Grade> grades) {
        if (grades.isEmpty()) {
            return 0.0;
        }

        return grades.stream()
                .mapToDouble(Grade::getValue)
                .average()
                .orElse(0.0);
    }
}
