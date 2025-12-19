package com.university.grade.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "grades")
public class Grade {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    private String studentId;
    private String courseId;
    private Double value;

    private String date;
    private String createdBy;
    private String semester;
    private String academicYear;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public Grade(String studentId, String courseId, Double value, String semester, String academicYear,
            String createdBy) {
        this.studentId = studentId;
        this.courseId = courseId;
        this.value = value;
        this.semester = semester;
        this.academicYear = academicYear;
        this.createdBy = createdBy;
        this.date = LocalDateTime.now().toString();
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
}
