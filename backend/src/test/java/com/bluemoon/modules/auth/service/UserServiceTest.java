package com.bluemoon.modules.auth.service;

import com.bluemoon.common.enums.Role;
import com.bluemoon.entity.TaiKhoan;
import com.bluemoon.modules.auth.dto.ChangePasswordRequest;
import com.bluemoon.modules.auth.dto.UpdateProfileRequest;
import com.bluemoon.modules.auth.dto.UserResponse;
import com.bluemoon.repository.TaiKhoanRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private TaiKhoanRepository taiKhoanRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private UserService userService;

    @Test
    void updateProfile_validRequest_updatesFields() {
        TaiKhoan user = TaiKhoan.builder()
                .id(2L)
                .username("bqt01")
                .fullName("Old Name")
                .email("old@bluemoon.vn")
                .role(Role.BAN_QUAN_TRI)
                .build();

        when(taiKhoanRepository.findByUsername("bqt01")).thenReturn(Optional.of(user));
        when(taiKhoanRepository.existsByEmailAndIdNot("new@bluemoon.vn", 2L)).thenReturn(false);
        when(taiKhoanRepository.save(any(TaiKhoan.class))).thenAnswer(inv -> inv.getArgument(0));

        UserResponse updated = userService.updateProfile(
                "bqt01",
                new UpdateProfileRequest(" New Name ", " new@bluemoon.vn ", " 0909123456 ")
        );

        assertThat(updated.getFullName()).isEqualTo("New Name");
        assertThat(updated.getEmail()).isEqualTo("new@bluemoon.vn");
        assertThat(updated.getPhone()).isEqualTo("0909123456");
    }

    @Test
    void updateProfile_duplicateEmail_throwsIllegalArgument() {
        TaiKhoan user = TaiKhoan.builder().id(2L).username("bqt01").role(Role.BAN_QUAN_TRI).build();
        when(taiKhoanRepository.findByUsername("bqt01")).thenReturn(Optional.of(user));
        when(taiKhoanRepository.existsByEmailAndIdNot("admin@bluemoon.vn", 2L)).thenReturn(true);

        assertThatThrownBy(() -> userService.updateProfile(
                "bqt01",
                new UpdateProfileRequest("Name", "admin@bluemoon.vn", null)
        )).isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Email đã được sử dụng");
    }

    @Test
    void changePassword_wrongOldPassword_throwsIllegalArgument() {
        TaiKhoan user = TaiKhoan.builder().id(2L).username("bqt01").password("encoded-old").build();
        when(taiKhoanRepository.findByUsername("bqt01")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong", "encoded-old")).thenReturn(false);

        assertThatThrownBy(() -> userService.changePassword(
                "bqt01",
                new ChangePasswordRequest("wrong", "newpass123")
        )).isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Mật khẩu hiện tại không chính xác");
    }

    @Test
    void changePassword_correctOldPassword_encodesAndSaves() {
        TaiKhoan user = TaiKhoan.builder().id(2L).username("bqt01").password("encoded-old").build();
        when(taiKhoanRepository.findByUsername("bqt01")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("oldpass", "encoded-old")).thenReturn(true);
        when(passwordEncoder.encode("newpass123")).thenReturn("encoded-new");

        userService.changePassword("bqt01", new ChangePasswordRequest("oldpass", "newpass123"));

        assertThat(user.getPassword()).isEqualTo("encoded-new");
        verify(taiKhoanRepository).save(user);
    }

    @Test
    void getAllUsers_returnsMappedList() {
        when(taiKhoanRepository.findAll(any(Sort.class))).thenReturn(List.of(
                TaiKhoan.builder().id(1L).username("admin").fullName("Admin").role(Role.ADMIN).build(),
                TaiKhoan.builder().id(2L).username("bqt01").fullName("BQT").role(Role.BAN_QUAN_TRI).build()
        ));

        List<UserResponse> users = userService.getAllUsers();
        assertThat(users).hasSize(2);
        assertThat(users).extracting(UserResponse::getUsername).containsExactly("admin", "bqt01");
    }
}
