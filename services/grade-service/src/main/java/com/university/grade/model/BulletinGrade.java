package com.university.grade.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BulletinGrade {
    private String id;
    private String studentId;
    private String courseId;
    private String courseName;
    private int courseCredits;
    private Double value;
    private String semester;
    private String academicYear;
}
