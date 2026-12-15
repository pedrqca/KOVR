package br.dev.kovr.api.session;

import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.dev.kovr.api.auth.JwtService;
import br.dev.kovr.api.config.SecurityConfig;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;

@WebMvcTest(SessaoTreinoController.class)
@AutoConfigureMockMvc
@Import(SecurityConfig.class)
@WithMockUser
class SessaoTreinoControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private SessaoTreinoService sessaoService;

    @MockitoBean
    private JwtService jwtService;

    @Test
    void postWithoutBodyStartsSessionWithDefaultRequest() throws Exception {
        when(sessaoService.start(isNull())).thenReturn(new SessionDtos.SessionResponse(
                UUID.randomUUID(), null, LocalDate.of(2026, 12, 14), null, null, null, null));

        mockMvc.perform(post("/api/v1/sessions"))
                .andExpect(status().isCreated());

        verify(sessaoService).start(isNull());
    }

    @Test
    void deleteReturnsNoContent() throws Exception {
        var id = UUID.randomUUID();

        mockMvc.perform(delete("/api/v1/sessions/{id}", id))
                .andExpect(status().isNoContent());

        verify(sessaoService).delete(id);
    }
}
