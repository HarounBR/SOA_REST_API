package com.university.grade.grpc;

import com.university.grade.interceptor.JwtAuthInterceptor;
import com.university.grade.model.Grade;
import com.university.grade.proto.*;
import com.university.grade.service.GradeBusinessService;
import io.grpc.Context;
import io.grpc.Status;
import io.grpc.stub.StreamObserver;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.devh.boot.grpc.server.service.GrpcService;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@GrpcService
@RequiredArgsConstructor
@Slf4j
public class GradeServiceGrpcImpl extends GradeServiceGrpc.GradeServiceImplBase {

    private final GradeBusinessService gradeBusinessService;

    @Override
    public void getGrade(GetGradeRequest request, StreamObserver<GradeResponse> responseObserver) {
        log.info("gRPC GetGrade called for id: {}", request.getId());

        try {
            Optional<Grade> gradeOpt = gradeBusinessService.getGradeById(request.getId());

            if (gradeOpt.isEmpty()) {
                responseObserver.onError(Status.NOT_FOUND
                        .withDescription("Grade not found with id: " + request.getId())
                        .asRuntimeException());
                return;
            }

            GradeResponse response = GradeResponse.newBuilder()
                    .setGrade(mapToProto(gradeOpt.get()))
                    .setMessage("Grade retrieved successfully")
                    .build();

            responseObserver.onNext(response);
            responseObserver.onCompleted();

        } catch (Exception e) {
            log.error("Error getting grade: {}", e.getMessage());
            responseObserver.onError(Status.INTERNAL
                    .withDescription(e.getMessage())
                    .asRuntimeException());
        }
    }

    @Override
    public void getStudentGrades(StudentGradesRequest request, StreamObserver<StudentGradesResponse> responseObserver) {
        log.info("gRPC GetStudentGrades called for student: {}", request.getStudentId());

        try {
            List<Grade> grades = gradeBusinessService.getStudentGrades(
                    request.getStudentId(),
                    request.getSemester(),
                    request.getAcademicYear());

            double average = gradeBusinessService.calculateAverage(grades);

            StudentGradesResponse response = StudentGradesResponse.newBuilder()
                    .addAllGrades(grades.stream().map(this::mapToProto).collect(Collectors.toList()))
                    .setAverage(average)
                    .setTotalGrades(grades.size())
                    .build();

            responseObserver.onNext(response);
            responseObserver.onCompleted();

        } catch (Exception e) {
            log.error("Error getting student grades: {}", e.getMessage());
            responseObserver.onError(Status.INTERNAL
                    .withDescription(e.getMessage())
                    .asRuntimeException());
        }
    }

    @Override
    public void getCourseGrades(CourseGradesRequest request, StreamObserver<CourseGradesResponse> responseObserver) {
        log.info("gRPC GetCourseGrades called for course: {}", request.getCourseId());

        try {
            List<Grade> grades = gradeBusinessService.getCourseGrades(
                    request.getCourseId(),
                    request.getAcademicYear());

            double average = gradeBusinessService.calculateAverage(grades);
            long uniqueStudents = grades.stream()
                    .map(Grade::getStudentId)
                    .distinct()
                    .count();

            CourseGradesResponse response = CourseGradesResponse.newBuilder()
                    .addAllGrades(grades.stream().map(this::mapToProto).collect(Collectors.toList()))
                    .setAverage(average)
                    .setTotalStudents((int) uniqueStudents)
                    .build();

            responseObserver.onNext(response);
            responseObserver.onCompleted();

        } catch (Exception e) {
            log.error("Error getting course grades: {}", e.getMessage());
            responseObserver.onError(Status.INTERNAL
                    .withDescription(e.getMessage())
                    .asRuntimeException());
        }
    }

    @Override
    public void addGrade(AddGradeRequest request, StreamObserver<GradeResponse> responseObserver) {
        log.info("gRPC AddGrade called for student: {}, course: {}", request.getStudentId(), request.getCourseId());

        try {
            // Check if user has ADMIN or TEACHER role
            checkRole("admin", "teacher");

            String userEmail = JwtAuthInterceptor.USER_EMAIL_KEY.get(Context.current());

            Grade grade = gradeBusinessService.createGrade(
                    request.getStudentId(),
                    request.getCourseId(),
                    request.getValue(),
                    request.getSemester(),
                    request.getAcademicYear(),
                    userEmail);

            GradeResponse response = GradeResponse.newBuilder()
                    .setGrade(mapToProto(grade))
                    .setMessage("Grade added successfully")
                    .build();

            responseObserver.onNext(response);
            responseObserver.onCompleted();

        } catch (SecurityException e) {
            responseObserver.onError(Status.PERMISSION_DENIED
                    .withDescription(e.getMessage())
                    .asRuntimeException());
        } catch (IllegalArgumentException e) {
            responseObserver.onError(Status.INVALID_ARGUMENT
                    .withDescription(e.getMessage())
                    .asRuntimeException());
        } catch (Exception e) {
            log.error("Error adding grade: {}", e.getMessage());
            responseObserver.onError(Status.INTERNAL
                    .withDescription(e.getMessage())
                    .asRuntimeException());
        }
    }

    @Override
    public void updateGrade(UpdateGradeRequest request, StreamObserver<GradeResponse> responseObserver) {
        log.info("gRPC UpdateGrade called for id: {}", request.getId());

        try {
            // Check if user has ADMIN or TEACHER role
            checkRole("admin", "teacher");

            Grade grade = gradeBusinessService.updateGrade(request.getId(), request.getValue());

            GradeResponse response = GradeResponse.newBuilder()
                    .setGrade(mapToProto(grade))
                    .setMessage("Grade updated successfully")
                    .build();

            responseObserver.onNext(response);
            responseObserver.onCompleted();

        } catch (SecurityException e) {
            responseObserver.onError(Status.PERMISSION_DENIED
                    .withDescription(e.getMessage())
                    .asRuntimeException());
        } catch (IllegalArgumentException e) {
            responseObserver.onError(Status.INVALID_ARGUMENT
                    .withDescription(e.getMessage())
                    .asRuntimeException());
        } catch (Exception e) {
            log.error("Error updating grade: {}", e.getMessage());
            responseObserver.onError(Status.INTERNAL
                    .withDescription(e.getMessage())
                    .asRuntimeException());
        }
    }

    @Override
    public void deleteGrade(DeleteGradeRequest request, StreamObserver<DeleteResponse> responseObserver) {
        log.info("gRPC DeleteGrade called for id: {}", request.getId());

        try {
            // Check if user has ADMIN role
            checkRole("admin");

            gradeBusinessService.deleteGrade(request.getId());

            DeleteResponse response = DeleteResponse.newBuilder()
                    .setSuccess(true)
                    .setMessage("Grade deleted successfully")
                    .build();

            responseObserver.onNext(response);
            responseObserver.onCompleted();

        } catch (SecurityException e) {
            responseObserver.onError(Status.PERMISSION_DENIED
                    .withDescription(e.getMessage())
                    .asRuntimeException());
        } catch (Exception e) {
            log.error("Error deleting grade: {}", e.getMessage());
            responseObserver.onError(Status.INTERNAL
                    .withDescription(e.getMessage())
                    .asRuntimeException());
        }
    }

    @Override
    public void calculateStudentAverage(AverageRequest request, StreamObserver<AverageResponse> responseObserver) {
        log.info("gRPC CalculateStudentAverage called for student: {}", request.getStudentId());

        try {
            List<Grade> grades = gradeBusinessService.getStudentGrades(
                    request.getStudentId(),
                    request.getSemester(),
                    request.getAcademicYear());

            double average = gradeBusinessService.calculateAverage(grades);

            AverageResponse response = AverageResponse.newBuilder()
                    .setAverage(average)
                    .setGradeCount(grades.size())
                    .setStudentId(request.getStudentId())
                    .build();

            responseObserver.onNext(response);
            responseObserver.onCompleted();

        } catch (Exception e) {
            log.error("Error calculating average: {}", e.getMessage());
            responseObserver.onError(Status.INTERNAL
                    .withDescription(e.getMessage())
                    .asRuntimeException());
        }
    }

    @Override
    public void getAllGrades(GetAllGradesRequest request, StreamObserver<GetAllGradesResponse> responseObserver) {
        log.info("gRPC GetAllGrades called");

        try {
            // Check if user has ADMIN or TEACHER role
            checkRole("admin", "teacher");

            List<Grade> allGrades = gradeBusinessService.getAllGrades();

            GetAllGradesResponse response = GetAllGradesResponse.newBuilder()
                    .addAllGrades(allGrades.stream().map(this::mapToProto).collect(Collectors.toList()))
                    .setTotalCount(allGrades.size())
                    .setPage(request.getPage())
                    .build();

            responseObserver.onNext(response);
            responseObserver.onCompleted();

        } catch (SecurityException e) {
            responseObserver.onError(Status.PERMISSION_DENIED
                    .withDescription(e.getMessage())
                    .asRuntimeException());
        } catch (Exception e) {
            log.error("Error getting all grades: {}", e.getMessage());
            responseObserver.onError(Status.INTERNAL
                    .withDescription(e.getMessage())
                    .asRuntimeException());
        }
    }

    // Helper method to map entity to proto
    private com.university.grade.proto.Grade mapToProto(Grade entity) {
        return com.university.grade.proto.Grade.newBuilder()
                .setId(entity.getId())
                .setStudentId(entity.getStudentId())
                .setCourseId(entity.getCourseId())
                .setValue(entity.getValue())
                .setDate(entity.getDate())
                .setCreatedBy(entity.getCreatedBy())
                .setSemester(entity.getSemester() != null ? entity.getSemester() : "")
                .setAcademicYear(entity.getAcademicYear() != null ? entity.getAcademicYear() : "")
                .build();
    }

    // Helper method to check roles
    private void checkRole(String... allowedRoles) {
        List<String> userRoles = JwtAuthInterceptor.USER_ROLES_KEY.get(Context.current());

        if (userRoles == null) {
            throw new SecurityException("No roles found in context");
        }

        boolean hasRole = false;
        for (String role : allowedRoles) {
            if (userRoles.contains(role)) {
                hasRole = true;
                break;
            }
        }

        if (!hasRole) {
            throw new SecurityException("Insufficient permissions. Required roles: " + String.join(", ", allowedRoles));
        }
    }
}
