package com.bluemoon.modules.auth.service;

import com.bluemoon.entity.TaiKhoan;
import com.bluemoon.modules.auth.dto.ChangePasswordRequest;
import com.bluemoon.modules.auth.dto.UpdateProfileRequest;
import com.bluemoon.modules.auth.dto.UserResponse;
import com.bluemoon.repository.TaiKhoanRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {

    private final TaiKhoanRepository taiKhoanRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(String username) {
        return UserResponse.fromEntity(findByUsernameOrThrow(username));
    }

    @Transactional
    public UserResponse updateProfile(String username, UpdateProfileRequest request) {
        TaiKhoan user = findByUsernameOrThrow(username);
        String email = trimToNull(request.getEmail());
        String phone = trimToNull(request.getPhone());

        if (email != null && taiKhoanRepository.existsByEmailAndIdNot(email, user.getId())) {
            throw new IllegalArgumentException("Email đã được sử dụng bởi tài khoản khác");
        }

        user.setFullName(request.getFullName().trim());
        user.setEmail(email);
        user.setPhone(phone);

        TaiKhoan updated = taiKhoanRepository.save(user);
        return UserResponse.fromEntity(updated);
    }

    @Transactional
    public void changePassword(String username, ChangePasswordRequest request) {
        TaiKhoan user = findByUsernameOrThrow(username);

        if (!passwordEncoder.matches(request.getOldPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Mật khẩu hiện tại không chính xác");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        taiKhoanRepository.save(user);
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return taiKhoanRepository.findAll(Sort.by(Sort.Direction.ASC, "id"))
                .stream()
                .map(UserResponse::fromEntity)
                .toList();
    }

    private TaiKhoan findByUsernameOrThrow(String username) {
        return taiKhoanRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản"));
    }

    static String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
