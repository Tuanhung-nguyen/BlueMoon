package com.bluemoon.modules.auth.service;

import com.bluemoon.common.enums.Role;
import com.bluemoon.config.JwtTokenProvider;
import com.bluemoon.entity.TaiKhoan;
import com.bluemoon.modules.auth.dto.AuthResponse;
import com.bluemoon.modules.auth.dto.LoginRequest;
import com.bluemoon.modules.auth.dto.RegisterRequest;
import com.bluemoon.modules.auth.dto.UserResponse;
import com.bluemoon.repository.TaiKhoanRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final TaiKhoanRepository taiKhoanRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String username = request.getUsername().trim();

        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(username, request.getPassword())
        );

        TaiKhoan taiKhoan = taiKhoanRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản"));

        String token = jwtTokenProvider.generateToken(taiKhoan.getUsername(), taiKhoan.getRole().name());

        return AuthResponse.builder()
                .accessToken(token)
                .tokenType("Bearer")
                .user(UserResponse.fromEntity(taiKhoan))
                .build();
    }

    @Transactional
    public UserResponse register(RegisterRequest request) {
        String username = request.getUsername().trim();
        String fullName = request.getFullName().trim();
        String email = UserService.trimToNull(request.getEmail());
        String phone = UserService.trimToNull(request.getPhone());

        if (taiKhoanRepository.existsByUsername(username)) {
            throw new IllegalArgumentException("Tên đăng nhập đã tồn tại");
        }
        if (email != null && taiKhoanRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email đã được sử dụng");
        }

        TaiKhoan taiKhoan = TaiKhoan.builder()
                .username(username)
                .password(passwordEncoder.encode(request.getPassword()))
                .fullName(fullName)
                .email(email)
                .phone(phone)
                .role(Role.BAN_QUAN_TRI)
                .build();

        TaiKhoan saved = taiKhoanRepository.save(taiKhoan);
        return UserResponse.fromEntity(saved);
    }
}
