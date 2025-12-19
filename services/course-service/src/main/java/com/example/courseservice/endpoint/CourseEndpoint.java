package com.example.courseservice.endpoint;

import com.example.courseservice.GetCourseRequest;
import com.example.courseservice.GetCourseResponse;
import com.example.courseservice.GetAllCoursesRequest;
import com.example.courseservice.GetAllCoursesResponse;
import com.example.courseservice.AddCourseRequest;
import com.example.courseservice.AddCourseResponse;
import com.example.courseservice.DeleteCourseRequest;
import com.example.courseservice.DeleteCourseResponse;
// Import the generated SOAP Course object
import com.example.courseservice.Course;

import com.example.courseservice.repository.CourseRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.ws.server.endpoint.annotation.Endpoint;
import org.springframework.ws.server.endpoint.annotation.PayloadRoot;
import org.springframework.ws.server.endpoint.annotation.RequestPayload;
import org.springframework.ws.server.endpoint.annotation.ResponsePayload;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.security.access.prepost.PreAuthorize;

@Endpoint
public class CourseEndpoint {
    private static final String NAMESPACE_URI = "http://example.com/courseservice";

    private final CourseRepository courseRepository;

    @Autowired
    public CourseEndpoint(CourseRepository courseRepository) {
        this.courseRepository = courseRepository;
    }

    @PayloadRoot(namespace = NAMESPACE_URI, localPart = "getCourseRequest")
    @ResponsePayload
    @PreAuthorize("hasAnyRole('STUDENT', 'ADMIN','TEACHER')")
    public GetCourseResponse getCourse(@RequestPayload GetCourseRequest request) {
        GetCourseResponse response = new GetCourseResponse();
        // ID in SOAP is String, but in DB it is Long. Need parsing.
        try {
            Long id = Long.parseLong(request.getId());
            Optional<com.example.courseservice.model.Course> courseEntityOpt = courseRepository.findById(id);
            if (courseEntityOpt.isPresent()) {
                response.setCourse(mapToSoapCourse(courseEntityOpt.get()));
            } else {
                throw new IllegalArgumentException("Course not found with ID: " + id);
            }
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException(
                    "Invalid Course ID format. ID must be a number, received: " + request.getId());
        }
        return response;
    }

    @PayloadRoot(namespace = NAMESPACE_URI, localPart = "getAllCoursesRequest")
    @ResponsePayload
    @PreAuthorize("hasAnyRole('STUDENT', 'ADMIN', 'TEACHER')")
    public GetAllCoursesResponse getAllCourses(@RequestPayload GetAllCoursesRequest request) {
        GetAllCoursesResponse response = new GetAllCoursesResponse();
        List<com.example.courseservice.model.Course> courseEntities = courseRepository.findAll();

        List<Course> soapCourses = courseEntities.stream()
                .map(this::mapToSoapCourse)
                .collect(Collectors.toList());

        response.getCourse().addAll(soapCourses);
        return response;
    }

    @PayloadRoot(namespace = NAMESPACE_URI, localPart = "addCourseRequest")
    @ResponsePayload
    @PreAuthorize("hasRole('ADMIN')")
    public AddCourseResponse addCourse(@RequestPayload AddCourseRequest request) {
        // Validation
        if (request.getTitle() == null || request.getTitle().trim().isEmpty()) {
            throw new IllegalArgumentException("Title cannot be empty");
        }
        if (request.getCredits() < 0) {
            throw new IllegalArgumentException("Credits cannot be negative");
        }

        AddCourseResponse response = new AddCourseResponse();
        com.example.courseservice.model.Course newCourseEntity = new com.example.courseservice.model.Course(
                request.getTitle(),
                request.getDescription(),
                request.getCredits());
        com.example.courseservice.model.Course savedEntity = courseRepository.save(newCourseEntity);
        response.setCourse(mapToSoapCourse(savedEntity));
        return response;
    }

    @PayloadRoot(namespace = NAMESPACE_URI, localPart = "deleteCourseRequest")
    @ResponsePayload
    @PreAuthorize("hasRole('ADMIN')")
    public DeleteCourseResponse deleteCourse(@RequestPayload DeleteCourseRequest request) {
        DeleteCourseResponse response = new DeleteCourseResponse();
        try {
            Long id = Long.parseLong(request.getId());
            courseRepository.deleteById(id);
            response.setMessage("Course deleted successfully");
        } catch (NumberFormatException e) {
            response.setMessage("Invalid ID format");
        } catch (Exception e) {
            response.setMessage("Error deleting course");
        }
        return response;
    }

    private Course mapToSoapCourse(com.example.courseservice.model.Course entity) {
        Course course = new Course();
        course.setId(String.valueOf(entity.getId()));
        course.setTitle(entity.getTitle());
        course.setDescription(entity.getDescription());
        course.setCredits(entity.getCredits());
        return course;
    }
}
