
package com.playx.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.playx.dto.AuthDtos.*;
import com.playx.entity.JwtToken;
import com.playx.entity.OtpVerification;
import com.playx.entity.Role;
import com.playx.entity.User;
import com.playx.exception.ApiException;
import com.playx.repository.JwtTokenRepository;
import com.playx.repository.OtpVerificationRepository;
import com.playx.repository.RoleRepository;
import com.playx.repository.UserRepository;
import com.playx.security.JwtTokenProvider;
import com.playx.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final String PURPOSE_REGISTER = "REGISTER_VERIFY";
    private static final String PURPOSE_RESET = "PASSWORD_RESET";
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final OtpVerificationRepository otpRepository;
    private final JwtTokenRepository jwtTokenRepository;
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;
    private final SecurityUtils securityUtils;
    private final ObjectMapper objectMapper;

    @Value("${app.google.client-id:}")
    private String googleClientId;

    @Transactional
    public OtpResponse register(RegisterRequest req) {
        String email = req.getEmail().trim().toLowerCase();
        Optional<User> existingOpt = userRepository.findByEmail(email);

        User user;

        if (existingOpt.isPresent()) {
            User existing = existingOpt.get();

            if (Boolean.TRUE.equals(existing.getEmailVerified())) {
                throw new ApiException(
                        HttpStatus.CONFLICT,
                        "An account with this email already exists");
            }

            // Update unverified pending registration
            existing.setFullName(req.getFullName().trim());
            existing.setPassword(passwordEncoder.encode(req.getPassword()));
            user = userRepository.save(existing);

        } else {
            Role userRole = roleRepository.findByName("ROLE_USER")
                    .orElseGet(() -> roleRepository.save(
                            Role.builder().name("ROLE_USER").build()));

            user = userRepository.save(User.builder()
                    .fullName(req.getFullName().trim())
                    .email(email)
                    .password(passwordEncoder.encode(req.getPassword()))
                    .active(true)
                    .emailVerified(false)
                    .roles(Set.of(userRole))
                    .build());
        }

        return issueOtp(
                user,
                PURPOSE_REGISTER,
                "Verification OTP sent to " + email
                        + ". Please verify to complete registration.");
    }

    @Transactional
    public AuthResponse verifyRegistrationOtp(VerifyOtpRequest req) {
        String email = req.getEmail().trim().toLowerCase();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "Account not found for this email"));

        verifyAndConsumeOtp(email, req.getOtp().trim(), PURPOSE_REGISTER);

        user.setEmailVerified(true);
        userRepository.save(user);

        String token = jwtTokenProvider.generateTokenFromEmail(user.getEmail());
        saveJwtToken(user, token);

        return AuthResponse.builder()
                .token(token)
                .user(toUserDto(user))
                .build();
    }

    @Transactional
    public OtpResponse resendRegistrationOtp(EmailOnlyRequest req) {
        String email = req.getEmail().trim().toLowerCase();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "No account found with this email"));

        if (Boolean.TRUE.equals(user.getEmailVerified())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Email is already verified. Please login.");
        }

        return issueOtp(
                user,
                PURPOSE_REGISTER,
                "A new 6-digit OTP has been sent to " + email);
    }

    @Transactional
    public AuthResponse login(LoginRequest req) {
        String email = req.getEmail().trim().toLowerCase();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid email or password"));

        if (!Boolean.TRUE.equals(user.getEmailVerified())) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "Email not verified. Please verify the OTP sent to your email.");
        }

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        email,
                        req.getPassword()));

        String token = jwtTokenProvider.generateToken(authentication);
        saveJwtToken(user, token);

        // Send successful login notification through Brevo
        // Email failure must not block user login
        emailService.sendLoginSuccessEmail(user);

        return AuthResponse.builder()
                .token(token)
                .user(toUserDto(user))
                .build();
    }

    @Transactional
    public Map<String, String> logout(String authHeader) {
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7);

            jwtTokenRepository.findByToken(token).ifPresent(t -> {
                t.setRevoked(true);
                t.setExpired(true);
                jwtTokenRepository.save(t);
            });
        }

        return Map.of("message", "Logged out successfully");
    }

    private void saveJwtToken(User user, String token) {
        LocalDateTime expiresAt = LocalDateTime.now()
                .plusSeconds(jwtTokenProvider.getJwtExpirationMs() / 1000);

        jwtTokenRepository.save(JwtToken.builder()
                .user(user)
                .token(token)
                .tokenType("BEARER")
                .revoked(false)
                .expired(false)
                .expiresAt(expiresAt)
                .build());
    }

    @Transactional
    public OtpResponse forgotPassword(EmailOnlyRequest req) {
        String email = req.getEmail().trim().toLowerCase();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "No PlayX account found with this email address"));

        return issueOtp(
                user,
                PURPOSE_RESET,
                "Password reset OTP sent to " + email + ". Valid for 10 minutes.");
    }

    @Transactional
    public Map<String, String> resetPassword(ResetPasswordRequest req) {
        String email = req.getEmail().trim().toLowerCase();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "Account not found"));

        verifyAndConsumeOtp(email, req.getOtp().trim(), PURPOSE_RESET);

        user.setPassword(passwordEncoder.encode(req.getNewPassword()));
        user.setEmailVerified(true);
        userRepository.save(user);

        return Map.of(
                "message",
                "Password reset successfully! You can now login with your new password.");
    }

    @Transactional
    public Map<String, String> changePassword(ChangePasswordRequest req) {
        User user = securityUtils.getCurrentUser();

        if (!passwordEncoder.matches(
                req.getCurrentPassword(),
                user.getPassword())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Current password is incorrect");
        }

        if (req.getCurrentPassword().equals(req.getNewPassword())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "New password must be different from current password");
        }

        user.setPassword(passwordEncoder.encode(req.getNewPassword()));
        userRepository.save(user);

        return Map.of("message", "Password updated successfully!");
    }

    @Transactional
    public AuthResponse googleLogin(GoogleLoginRequest req) {
        try {
            String encodedToken = URLEncoder.encode(
                    req.getIdToken().trim(),
                    StandardCharsets.UTF_8);

            HttpClient client = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(10))
                    .build();

            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(
                            "https://oauth2.googleapis.com/tokeninfo?id_token="
                                    + encodedToken))
                    .GET()
                    .build();

            HttpResponse<String> response = client.send(
                    httpRequest,
                    HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() != 200) {
                throw new ApiException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid or expired Google Sign-In token");
            }

            JsonNode payload = objectMapper.readTree(response.body());

            String aud = payload.path("aud").asText("");
            String email = payload.path("email").asText("")
                    .trim().toLowerCase();
            String emailVerified = payload.path("email_verified")
                    .asText("false");
            String fullName = payload.path("name").asText("").trim();

            if (googleClientId != null
                    && !googleClientId.isBlank()
                    && !googleClientId.equals(aud)) {
                throw new ApiException(
                        HttpStatus.UNAUTHORIZED,
                        "Google Client ID mismatch");
            }

            if (email.isBlank()
                    || !"true".equalsIgnoreCase(emailVerified)) {
                throw new ApiException(
                        HttpStatus.UNAUTHORIZED,
                        "Verified Google email is required");
            }

            if (fullName.isBlank()) {
                fullName = email.substring(0, email.indexOf('@'));
            }

            final String resolvedName = fullName;

            User user = userRepository.findByEmail(email)
                    .orElseGet(() -> {
                        Role userRole = roleRepository.findByName("ROLE_USER")
                                .orElseGet(() -> roleRepository.save(
                                        Role.builder()
                                                .name("ROLE_USER")
                                                .build()));

                        return userRepository.save(User.builder()
                                .fullName(resolvedName)
                                .email(email)
                                .password(passwordEncoder.encode(
                                        "GOOGLE_" + UUID.randomUUID()))
                                .active(true)
                                .emailVerified(true)
                                .roles(Set.of(userRole))
                                .build());
                    });

            if (!Boolean.TRUE.equals(user.getEmailVerified())) {
                user.setEmailVerified(true);
                userRepository.save(user);
            }

            String jwt = jwtTokenProvider.generateTokenFromEmail(
                    user.getEmail());

            saveJwtToken(user, jwt);

            // Send successful Google login notification through Brevo
            // Email failure must not block Google login
            emailService.sendLoginSuccessEmail(user);

            return AuthResponse.builder()
                    .token(jwt)
                    .user(toUserDto(user))
                    .build();

        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ApiException(
                    HttpStatus.BAD_GATEWAY,
                    "Google authentication failed: " + ex.getMessage());
        }
    }

    public UserDto getCurrentUserProfile() {
        return toUserDto(securityUtils.getCurrentUser());
    }

    @Transactional
    public UserDto updateProfile(ProfileUpdateRequest req) {
        User user = securityUtils.getCurrentUser();

        user.setFullName(req.getFullName().trim());
        user.setPhone(req.getPhone());

        return toUserDto(userRepository.save(user));
    }

    private OtpResponse issueOtp(
            User user,
            String purpose,
            String message) {
        String otpCode = String.format(
                "%06d",
                SECURE_RANDOM.nextInt(1_000_000));

        otpRepository.save(OtpVerification.builder()
                .email(user.getEmail())
                .otpCode(otpCode)
                .purpose(purpose)
                .expiresAt(LocalDateTime.now().plusMinutes(10))
                .used(false)
                .build());

        boolean sent = emailService.sendOtpEmail(
                user.getEmail(),
                user.getFullName(),
                otpCode,
                purpose);

        return OtpResponse.builder()
                .message(sent
                        ? message
                        : "Email delivery failed. Please try resending the OTP.")
                .email(user.getEmail())
                .otpRequired(true)
                .emailSent(sent)
                // Never expose OTP in production API response
                .devOtp(null)
                .build();
    }

    private void verifyAndConsumeOtp(
            String email,
            String otpCode,
            String purpose) {
        OtpVerification record = otpRepository
                .findTopByEmailIgnoreCaseAndPurposeAndUsedFalseOrderByCreatedAtDesc(
                        email,
                        purpose)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "No active OTP found. Please request a new OTP."));

        if (record.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "OTP has expired. Please request a new OTP.");
        }

        if (!record.getOtpCode().equals(otpCode)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid OTP code. Please check and try again.");
        }

        record.setUsed(true);
        otpRepository.save(record);
    }

    public UserDto toUserDto(User user) {
        return UserDto.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .roles(user.getRoles()
                        .stream()
                        .map(Role::getName)
                        .collect(Collectors.toSet()))
                .build();
    }
}
