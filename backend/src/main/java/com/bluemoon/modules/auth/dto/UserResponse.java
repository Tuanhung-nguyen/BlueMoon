package com.bluemoon.modules.auth.dto;

import com.bluemoon.common.enums.Role;
import com.bluemoon.entity.TaiKhoan;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserResponse {
    private Long id;
    private String username;
    private String fullName;
    private String email;
    private String phone;
    private Role role;
    private LocalDateTime createdAt;

    public static UserResponse fromEntity(TaiKhoan entity) {
        return UserResponse.builder()
                .id(entity.getId())
                .username(entity.getUsername())
                .fullName(entity.getFullName())
                .email(entity.getEmail())
                .phone(entity.getPhone())
                .role(entity.getRole())
                .createdAt(entity.getCreatedAt())
                .build();
    }
}
