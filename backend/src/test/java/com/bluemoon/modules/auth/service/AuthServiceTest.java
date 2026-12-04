package com.bluemoon.modules.auth.service;

import com.bluemoon.common.enums.Role;
import com.bluemoon.config.JwtTokenProvider;
import com.bluemoon.entity.TaiKhoan;
import com.bluemoon.modules.auth.dto.AuthResponse;
import com.bluemoon.modules.auth.dto.LoginRequest;
import com.bluemoon.modules.auth.dto.RegisterRequest;
import com.bluemoon.modules.auth.dto.UserResponse;
import com.bluemoon.repository.TaiKhoanRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private TaiKhoanRepository taiKhoanRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtTokenProvider jwtTokenProvider;

    @InjectMocks
    private AuthService authService;

    @Test
    void login_validCredentials_returnsTokenAndUser() {
        TaiKhoan user = TaiKhoan.builder()
                .id(1L)
                .username("admin")
                .password("encoded")
                .fullName("Trưởng BQT")
                .role(Role.ADMIN)
                .build();

        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenReturn(new UsernamePasswordAuthenticationToken("admin", null));
        when(taiKhoanRepository.findByUsername("admin")).thenReturn(Optional.of(user));
        when(jwtTokenProvider.generateToken("admin", "ADMIN")).thenReturn("jwt-token");

        AuthResponse response = authService.login(new LoginRequest(" admin ", "admin123"));

        assertThat(response.getAccessToken()).isEqualTo("jwt-token");
        assertThat(response.getTokenType()).isEqualTo("Bearer");
        assertThat(response.getUser().getUsername()).isEqualTo("admin");
        assertThat(response.getUser().getRole()).isEqualTo(Role.ADMIN);
    }

    @Test
    void login_badCredentials_throwsBadCredentials() {
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenThrow(new BadCredentialsException("Bad credentials"));

        assertThatThrownBy(() -> authService.login(new LoginRequest("admin", "wrong")))
                .isInstanceOf(BadCredentialsException.class);
    }

    @Test
    void register_validRequest_encodesPasswordAndDefaultsRole() {
        RegisterRequest request = new RegisterRequest(" bqt02 ", "secret123", " Nguyễn Văn B ", "   ", "");

        when(taiKhoanRepository.existsByUsername("bqt02")).thenReturn(false);
        when(passwordEncoder.encode("secret123")).thenReturn("encoded-secret");
        when(taiKhoanRepository.save(any(TaiKhoan.class))).thenAnswer(inv -> {
            TaiKhoan saved = inv.getArgument(0);
            saved.setId(10L);
            return saved;
        });

        UserResponse response = authService.register(request);

        ArgumentCaptor<TaiKhoan> captor = ArgumentCaptor.forClass(TaiKhoan.class);
        verify(taiKhoanRepository).save(captor.capture());

        TaiKhoan saved = captor.getValue();
        assertThat(saved.getUsername()).isEqualTo("bqt02");
        assertThat(saved.getPassword()).isEqualTo("encoded-secret");
        assertThat(saved.getFullName()).isEqualTo("Nguyễn Văn B");
        assertThat(saved.getEmail()).isNull();
        assertThat(saved.getPhone()).isNull();
        assertThat(saved.getRole()).isEqualTo(Role.BAN_QUAN_TRI);

        assertThat(response.getId()).isEqualTo(10L);
        assertThat(response.getRole()).isEqualTo(Role.BAN_QUAN_TRI);
    }

    @Test
    void register_duplicateUsername_throwsIllegalArgument() {
        when(taiKhoanRepository.existsByUsername("admin")).thenReturn(true);

        RegisterRequest request = new RegisterRequest("admin", "secret123", "Test", "a@b.vn", null);
        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Tên đăng nhập đã tồn tại");
    }

    @Test
    void register_duplicateEmail_throwsIllegalArgument() {
        when(taiKhoanRepository.existsByUsername("bqt02")).thenReturn(false);
        when(taiKhoanRepository.existsByEmail("admin@bluemoon.vn")).thenReturn(true);

        RegisterRequest request = new RegisterRequest("bqt02", "secret123", "Test", "admin@bluemoon.vn", null);
        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Email đã được sử dụng");
    }
}
