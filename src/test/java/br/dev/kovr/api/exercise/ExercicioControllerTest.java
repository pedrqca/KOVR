package br.dev.kovr.api.exercise;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.dev.kovr.api.auth.JwtService;
import br.dev.kovr.api.config.SecurityConfig;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.security.test.context.support.WithAnonymousUser;

@WebMvcTest(ExercicioController.class)
@AutoConfigureMockMvc
@Import(SecurityConfig.class)
@WithMockUser
class ExercicioControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ExercicioService exercicioService;

    @MockitoBean
    private JwtService jwtService;

    @Test
    @WithAnonymousUser
    void protectedRouteRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/exercises"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void createReturnsCreated() throws Exception {
        when(exercicioService.create(any())).thenReturn(
                new ExerciseDtos.ExerciseResponse(UUID.randomUUID(), "Supino", "Peito", null, false));

        mockMvc.perform(post("/api/v1/exercises")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Supino","grupoMuscular":"Peito"}
                                """))
                .andExpect(status().isCreated());
    }

    @Test
    void updateReturnsOk() throws Exception {
        var id = UUID.randomUUID();
        when(exercicioService.update(any(), any())).thenReturn(
                new ExerciseDtos.ExerciseResponse(id, "Supino inclinado", "Peito", null, false));

        mockMvc.perform(put("/api/v1/exercises/{id}", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Supino inclinado","grupoMuscular":"Peito"}
                                """))
                .andExpect(status().isOk());
    }

    @Test
    void deleteReturnsNoContent() throws Exception {
        mockMvc.perform(delete("/api/v1/exercises/{id}", UUID.randomUUID()))
                .andExpect(status().isNoContent());
    }

    @Test
    void deleteInUseReturnsConflictProblemDetail() throws Exception {
        var id = UUID.randomUUID();
        doThrow(new DataIntegrityViolationException("foreign key"))
                .when(exercicioService).delete(id);

        mockMvc.perform(delete("/api/v1/exercises/{id}", id))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(
                        "Não é possível excluir este exercício porque ele está em uso em planos ou treinos registrados."))
                .andExpect(jsonPath("$.status").value(409));
    }
}
