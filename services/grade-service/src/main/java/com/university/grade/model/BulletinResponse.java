package com.university.grade.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BulletinResponse {
    private String studentId;
    private String studentName; // Added field
    private List<BulletinGrade> grades;
    private Double average;
}
