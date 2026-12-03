package com.bluemoon.modules.auth.controller;

import com.bluemoon.common.GlobalExceptionHandler;
import com.bluemoon.common.enums.Role;
import com.bluemoon.config.JwtAuthenticationFilter;
import com.bluemoon.config.JwtTokenProvider;
import com.bluemoon.config.SecurityConfig;
import com.bluemoon.entity.TaiKhoan;
import com.bluemoon.modules.auth.dto.AuthResponse;
import com.bluemoon.modules.auth.dto.LoginRequest;
import com.bluemoon.modules.auth.dto.UserResponse;
import com.bluemoon.modules.auth.service.AuthService;
import com.bluemoon.modules.auth.service.CustomUserDetailsService;
import com.bluemoon.modules.auth.service.UserService;
import com.bluemoon.repository.TaiKhoanRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {AuthController.class, UserController.class})
@Import({
        SecurityConfig.class,
        JwtTokenProvider.class,
        JwtAuthenticationFilter.class,
        CustomUserDetailsService.class,
        GlobalExceptionHandler.class
})
class AuthSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private AuthService authService;

    @MockBean
    private UserService userService;

    @MockBean
    private TaiKhoanRepository taiKhoanRepository;

    @Test
    void login_publicEndpoint_returns200() throws Exception {
        AuthResponse response = AuthResponse.builder()
                .accessToken("token")
                .tokenType("Bearer")
                .user(UserResponse.builder().id(1L).username("admin").role(Role.ADMIN).build())
                .build();
        when(authService.login(any(LoginRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("admin", "admin123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.accessToken").value("token"));
    }

    @Test
    void login_badCredentials_returns401() throws Exception {
        when(authService.login(any(LoginRequest.class)))
                .thenThrow(new BadCredentialsException("Bad credentials"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("admin", "wrong"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value(401));
    }

    @Test
    void getCurrentUser_withoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value(401));
    }

    @Test
    void getCurrentUser_withValidJwt_returns200() throws Exception {
        TaiKhoan bqt = TaiKhoan.builder()
                .id(2L)
                .username("bqt01")
                .password("encoded")
                .fullName("Kế Toán")
                .role(Role.BAN_QUAN_TRI)
                .build();
        when(taiKhoanRepository.findByUsername("bqt01")).thenReturn(Optional.of(bqt));
        when(userService.getCurrentUser("bqt01")).thenReturn(UserResponse.fromEntity(bqt));

        String token = jwtTokenProvider.generateToken("bqt01", "BAN_QUAN_TRI");

        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.username").value("bqt01"));
    }

    @Test
    void getAllUsers_asNonAdmin_returns403() throws Exception {
        TaiKhoan bqt = TaiKhoan.builder()
                .id(2L)
                .username("bqt01")
                .password("encoded")
                .fullName("Kế Toán")
                .role(Role.BAN_QUAN_TRI)
                .build();
        when(taiKhoanRepository.findByUsername("bqt01")).thenReturn(Optional.of(bqt));

        String token = jwtTokenProvider.generateToken("bqt01", "BAN_QUAN_TRI");

        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(403));
    }

    @Test
    void getAllUsers_asAdmin_returns200() throws Exception {
        TaiKhoan admin = TaiKhoan.builder()
                .id(1L)
                .username("admin")
                .password("encoded")
                .fullName("Admin")
                .role(Role.ADMIN)
                .build();
        when(taiKhoanRepository.findByUsername("admin")).thenReturn(Optional.of(admin));
        when(userService.getAllUsers()).thenReturn(List.of(UserResponse.fromEntity(admin)));

        String token = jwtTokenProvider.generateToken("admin", "ADMIN");

        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data[0].username").value("admin"));
    }
}
