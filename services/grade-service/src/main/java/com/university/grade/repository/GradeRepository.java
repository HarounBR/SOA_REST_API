package com.university.grade.repository;

import com.university.grade.model.Grade;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface GradeRepository extends JpaRepository<Grade, String> {

    List<Grade> findByStudentId(String studentId);

    List<Grade> findByStudentIdAndSemester(String studentId, String semester);

    List<Grade> findByStudentIdAndAcademicYear(String studentId, String academicYear);

    List<Grade> findByStudentIdAndSemesterAndAcademicYear(String studentId, String semester, String academicYear);

    List<Grade> findByCourseId(String courseId);

    List<Grade> findByCourseIdAndAcademicYear(String courseId, String academicYear);

    void deleteByStudentId(String studentId);

    void deleteByCourseId(String courseId);
}
