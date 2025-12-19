package com.university.grade.interceptor;

import com.university.grade.config.JwtUtil;
import io.grpc.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.devh.boot.grpc.server.interceptor.GrpcGlobalServerInterceptor;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@GrpcGlobalServerInterceptor
@RequiredArgsConstructor
@Slf4j
public class JwtAuthInterceptor implements ServerInterceptor {

    private final JwtUtil jwtUtil;

    public static final Context.Key<String> USER_EMAIL_KEY = Context.key("userEmail");
    public static final Context.Key<List<String>> USER_ROLES_KEY = Context.key("userRoles");

    @Override
    public <ReqT, RespT> ServerCall.Listener<ReqT> interceptCall(
            ServerCall<ReqT, RespT> call,
            Metadata headers,
            ServerCallHandler<ReqT, RespT> next) {

        String authHeader = headers.get(Metadata.Key.of("authorization", Metadata.ASCII_STRING_MARSHALLER));

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            log.warn("Missing or invalid authorization header");
            call.close(Status.UNAUTHENTICATED.withDescription("Missing or invalid authorization header"), headers);
            return new ServerCall.Listener<>() {
            };
        }

        String token = authHeader.substring(7);

        try {
            if (!jwtUtil.validateToken(token)) {
                log.warn("Invalid JWT token");
                call.close(Status.UNAUTHENTICATED.withDescription("Invalid JWT token"), headers);
                return new ServerCall.Listener<>() {
                };
            }

            String email = jwtUtil.extractEmail(token);
            List<String> roles = jwtUtil.extractRoles(token);

            log.info("Authenticated user: {} with roles: {}", email, roles);

            // Attach user info to context
            Context context = Context.current()
                    .withValue(USER_EMAIL_KEY, email)
                    .withValue(USER_ROLES_KEY, roles);

            return Contexts.interceptCall(context, call, headers, next);

        } catch (Exception e) {
            log.error("Error validating token: {}", e.getMessage());
            call.close(Status.UNAUTHENTICATED.withDescription("Error validating token"), headers);
            return new ServerCall.Listener<>() {
            };
        }
    }
}
